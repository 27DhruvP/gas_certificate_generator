import express from 'express';
import { db, HttpError } from './db.ts';
import { hashPassword, verifyPassword, signToken, requireAuth, requireAdmin, AuthedRequest } from './auth.ts';

// All API routes live here, with no listen()/vite/static wiring, so this
// same app can be run by a normal Node server (server.ts) OR wrapped as a
// Netlify Function (netlify/functions/api.ts).
export function createApp() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // 0. Health check (no auth)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // ---- Auth routes (no auth required) ----

  // Lets the frontend decide whether to show "create the first admin
  // account" or the normal email-first sign-in flow.
  app.get('/api/auth/status', async (req, res) => {
    try {
      const count = await db.countUsers();
      res.json({ setupComplete: count > 0 });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/setup', async (req, res) => {
    try {
      const count = await db.countUsers();
      if (count > 0) {
        return res.status(403).json({ error: 'Setup already completed. Ask an existing admin to create your account.' });
      }
      const { name, email, password } = req.body;
      if (!name || !email || !password || password.length < 8) {
        return res.status(400).json({ error: 'Name, email and a password of at least 8 characters are required' });
      }
      const passwordHash = await hashPassword(password);
      const user = await db.createUser({ name, email, passwordHash, role: 'admin' });
      const token = signToken({ id: user.id, name: user.name, email: user.email, role: 'admin' });
      res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: 'admin' } });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Step 1 of sign-in: given an email, tell the frontend whether an account
  // exists and whether it already has a password (so it knows whether to
  // show "create your password" or the normal password field next).
  app.post('/api/auth/check-email', async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Email is required' });
      const user = await db.findUserByEmail(email);
      if (!user) return res.json({ exists: false });
      res.json({ exists: true, hasPassword: !!user.password_hash });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
      const user = await db.findUserByEmail(email);
      if (!user || !user.password_hash) return res.status(401).json({ error: 'Invalid email or password' });
      const ok = await verifyPassword(password, user.password_hash);
      if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
      const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Step 2 of sign-in, first time only: a user whose account was created by
  // an admin (email only, no password) chooses their own password here.
  app.post('/api/auth/set-password', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password || password.length < 8) {
        return res.status(400).json({ error: 'Email and a password of at least 8 characters are required' });
      }
      const user = await db.findUserByEmail(email);
      if (!user) return res.status(404).json({ error: 'No account found with that email' });
      if (user.password_hash) {
        return res.status(409).json({ error: 'This account already has a password. Please sign in instead.' });
      }
      const passwordHash = await hashPassword(password);
      const applied = await db.setPasswordIfUnset(user.id, passwordHash);
      if (!applied) {
        return res.status(409).json({ error: 'This account already has a password. Please sign in instead.' });
      }
      const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/users', requireAuth, requireAdmin, async (req: AuthedRequest, res) => {
    try {
      const { name, email, role } = req.body;
      if (!name || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
      }
      const existing = await db.findUserByEmail(email);
      if (existing) return res.status(409).json({ error: 'A user with that email already exists' });
      const user = await db.createUser({ name, email, passwordHash: null, role: role === 'admin' ? 'admin' : 'engineer' });
      res.status(201).json(user);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/auth/users', requireAuth, requireAdmin, async (req, res) => {
    try {
      res.json(await db.listUsers());
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/auth/me/password', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword || newPassword.length < 8) {
        return res.status(400).json({ error: 'Current password and a new password of at least 8 characters are required' });
      }
      const user = await db.findUserById(req.user!.id);
      if (!user) return res.status(404).json({ error: 'User not found' });
      const ok = await verifyPassword(currentPassword, user.password_hash);
      if (!ok) return res.status(401).json({ error: 'Current password is incorrect' });
      const passwordHash = await hashPassword(newPassword);
      await db.updateUserPassword(user.id, passwordHash);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ---- Everything below requires a logged-in user ----
  app.use('/api', requireAuth);

  // Settings
  app.get('/api/settings', async (req, res) => {
    try { res.json(await db.getSettings()); }
    catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/settings', async (req, res) => {
    try { res.json(await db.updateSettings(req.body)); }
    catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  // Customers
  app.get('/api/customers', async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const includeArchived = req.query.includeArchived === 'true';
      res.json(await db.getCustomers(search, includeArchived));
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/customers/:id', async (req, res) => {
    try {
      const customer = await db.getCustomerById(req.params.id);
      if (!customer) return res.status(404).json({ error: 'Customer not found' });
      const properties = await db.getProperties(customer.id);
      const certificates = await db.getCertificates(customer.id);
      const invoices = await db.getInvoices(customer.id);
      res.json({ ...customer, properties, certificates, invoices });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/customers', async (req, res) => {
    try {
      if (!req.body.name || !req.body.name.trim()) {
        return res.status(400).json({ error: 'Customer name is required' });
      }
      res.status(201).json(await db.createCustomer(req.body));
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/customers/:id', async (req, res) => {
    try {
      const updated = await db.updateCustomer(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Customer not found' });
      res.json(updated);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.delete('/api/customers/:id', async (req, res) => {
    try {
      const action = req.query.action as string;
      if (action === 'archive') {
        const ok = await db.archiveCustomer(req.params.id);
        return res.json({ success: ok });
      }
      const result = await db.deleteCustomer(req.params.id);
      if (!result.success) return res.status(400).json({ error: result.reason });
      res.json({ success: true });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/customers/:id/unarchive', async (req, res) => {
    try { res.json({ success: await db.unarchiveCustomer(req.params.id) }); }
    catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  // Properties
  app.get('/api/properties', async (req, res) => {
    try {
      const customerId = req.query.customerId as string | undefined;
      const search = req.query.search as string | undefined;
      res.json(await db.getProperties(customerId, search));
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/properties/:id', async (req, res) => {
    try {
      const property = await db.getPropertyById(req.params.id);
      if (!property) return res.status(404).json({ error: 'Property not found' });
      const certificates = await db.getCertificates(undefined, property.id);
      res.json({ ...property, certificates });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/properties/:id/certificates/latest', async (req, res) => {
    try {
      const latest = await db.getLatestCertificateForProperty(req.params.id);
      if (!latest) return res.status(404).json({ error: 'No previous certificates found for this property' });
      res.json(latest);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/properties', async (req, res) => {
    try {
      if (!req.body.customer_id || !req.body.address) {
        return res.status(400).json({ error: 'Customer ID and Address are required' });
      }
      res.status(201).json(await db.createProperty(req.body));
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.put('/api/properties/:id', async (req, res) => {
    try {
      const updated = await db.updateProperty(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: 'Property not found' });
      res.json(updated);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  // Certificates
  app.get('/api/certificates', async (req, res) => {
    try {
      const customerId = req.query.customerId as string | undefined;
      const propertyId = req.query.propertyId as string | undefined;
      const search = req.query.search as string | undefined;
      res.json(await db.getCertificates(customerId, propertyId, search));
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/certificates/next-serial', async (req, res) => {
    try { res.json({ nextSerialNo: await db.getNextSerialNo() }); }
    catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/certificates/:id', async (req, res) => {
    try {
      const cert = await db.getCertificateById(req.params.id);
      if (!cert) return res.status(404).json({ error: 'Certificate not found' });
      res.json(cert);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/certificates', async (req: AuthedRequest, res) => {
    try {
      const result = await db.saveCertificate(req.body, req.user?.id);
      res.status(201).json(result);
    } catch (err: any) {
      console.error('Error saving certificate:', err);
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/certificates/:id', async (req, res) => {
    try {
      const ok = await db.deleteCertificate(req.params.id);
      if (!ok) return res.status(404).json({ error: 'Certificate not found' });
      res.json({ success: true });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  // Invoices
  app.get('/api/invoices', async (req, res) => {
    try {
      const customerId = req.query.customerId as string | undefined;
      const search = req.query.search as string | undefined;
      res.json(await db.getInvoices(customerId, search));
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/invoices/next-number', async (req, res) => {
    try { res.json({ nextInvoiceNo: await db.getNextInvoiceNo() }); }
    catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.get('/api/invoices/:id', async (req, res) => {
    try {
      const invoice = await db.getInvoiceById(req.params.id);
      if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
      res.json(invoice);
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  app.post('/api/invoices', async (req: AuthedRequest, res) => {
    try {
      const result = await db.saveInvoice(req.body, req.user?.id);
      res.status(201).json(result);
    } catch (err: any) {
      if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
      console.error('Error saving invoice:', err);
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/invoices/:id', async (req, res) => {
    try {
      const ok = await db.deleteInvoice(req.params.id);
      if (!ok) return res.status(404).json({ error: 'Invoice not found' });
      res.json({ success: true });
    } catch (err: any) { res.status(500).json({ error: err.message }); }
  });

  return app;
}
