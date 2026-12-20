import { Pool } from 'pg';
import { Customer, Property, Certificate, BusinessSettings, Invoice, InvoiceLineItem } from '../src/types';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set. Point it at your Postgres instance (Render/Supabase/Neon).');
}

// On Netlify the API runs as a serverless function that is frozen between
// requests. A connection left open in the pool can be dead when the function
// wakes up, and without time limits a query on it hangs until the function is
// killed. So: one connection per function instance, idle connections closed
// quickly, and every connect/query given a deadline well inside Netlify's 10s
// function limit, so a bad connection fails fast and is replaced.
const isServerless = !!process.env.AWS_LAMBDA_FUNCTION_NAME || !!process.env.NETLIFY;

export const pool = new Pool({
  connectionString,
  ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
  max: isServerless ? 1 : 10,
  idleTimeoutMillis: isServerless ? 5000 : 30000,
  connectionTimeoutMillis: 5000,
  query_timeout: 8000,
  keepAlive: true,
});

// Without this, an error on an idle connection (e.g. the database closing it)
// is an unhandled 'error' event and crashes the whole server process.
pool.on('error', (err) => {
  console.error('Idle database connection error:', err.message);
});

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

// Error carrying an HTTP status, so routes can return 400/409 instead of 500.
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const LAST_PAPER_INVOICE_NO = 580;

function rowToCustomer(row: any): Customer {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    email: row.email || '',
    notes: row.notes || '',
    address: row.address || '',
    postcode: row.postcode || '',
    ...(row.first_property_address !== undefined && {
      first_property_address: row.first_property_address || '',
      first_property_postcode: row.first_property_postcode || '',
    }),
    is_archived: row.is_archived,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function rowToProperty(row: any): Property {
  return {
    id: row.id,
    customer_id: row.customer_id,
    name_and_title: row.name_and_title || '',
    address: row.address,
    postcode: row.postcode || '',
    tel: row.tel || '',
    is_rented: row.is_rented,
    notes: row.notes || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function rowToCertificate(row: any): Certificate {
  return {
    ...row.data,
    id: row.id,
    serial_no: row.serial_no,
    certificate_date: row.certificate_date,
    next_inspection_date: row.next_inspection_date,
    customer_id: row.customer_id,
    customer_name: row.customer_name,
    property_id: row.property_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function toAmount(value: unknown): number | null {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const n = typeof value === 'number' ? value : parseFloat(String(value).replace(/[£,\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

function rowToInvoice(row: any): Invoice {
  return {
    terms: '', // invoices saved before the Terms field existed
    ...row.data,
    id: row.id,
    invoice_no: row.invoice_no,
    // Use the YYYY-MM-DD string from the payload: pg turns DATE columns into
    // JS Dates at local midnight, which can shift a day when serialised.
    invoice_date: row.data?.invoice_date || row.invoice_date,
    customer_id: row.customer_id,
    customer_name: row.customer_name,
    property_id: row.property_id,
    total: Number(row.total),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export const db = {
  // ---- Users (auth) ----
  async findUserByEmail(email: string) {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    return rows[0];
  },

  async createUser(payload: { name: string; email: string; passwordHash: string | null; role: 'admin' | 'engineer' }) {
    const id = newId('user');
    const { rows } = await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, role, created_at`,
      [id, payload.name.trim(), payload.email.trim().toLowerCase(), payload.passwordHash, payload.role]
    );
    return rows[0];
  },

  async listUsers() {
    const { rows } = await pool.query(
      `SELECT id, name, email, role, (password_hash IS NOT NULL) AS has_password, created_at FROM users ORDER BY created_at ASC`
    );
    return rows;
  },

  async countUsers(): Promise<number> {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM users');
    return rows[0].count;
  },

  async findUserById(id: string) {
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return rows[0];
  },

  async updateUserPassword(id: string, passwordHash: string): Promise<boolean> {
    const { rowCount } = await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2',
      [passwordHash, id]
    );
    return (rowCount || 0) > 0;
  },

  // Sets a password only if one isn't already set — used for a brand-new,
  // admin-created account's very first sign-in. Guards against overwriting
  // an existing password on an account someone else already activated.
  async setPasswordIfUnset(id: string, passwordHash: string): Promise<boolean> {
    const { rowCount } = await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2 AND password_hash IS NULL',
      [passwordHash, id]
    );
    return (rowCount || 0) > 0;
  },

  // ---- Settings ----
  async getSettings(): Promise<BusinessSettings> {
    const { rows } = await pool.query('SELECT * FROM settings WHERE id = $1', ['default-settings']);
    return rows[0];
  },

  async updateSettings(update: Partial<BusinessSettings>): Promise<BusinessSettings> {
    const current = await this.getSettings();
    const merged = { ...current, ...update };
    const { rows } = await pool.query(
      `UPDATE settings SET reg_no=$1, engineer_name=$2, gas_safe_licence_no=$3, company_name=$4,
       company_address=$5, company_postcode=$6, company_tel=$7, default_signature_data=$8,
       company_email=$9, bank_account_name=$10, bank_sort_code=$11, bank_account_number=$12,
       invoice_logo_data=$13, invoice_gas_safe_logo_data=$14, updated_at=now()
       WHERE id='default-settings' RETURNING *`,
      [
        merged.reg_no, merged.engineer_name, merged.gas_safe_licence_no, merged.company_name,
        merged.company_address, merged.company_postcode, merged.company_tel, merged.default_signature_data || null,
        merged.company_email || '', merged.bank_account_name || '', merged.bank_sort_code || '',
        merged.bank_account_number || '', merged.invoice_logo_data || null,
        merged.invoice_gas_safe_logo_data || null,
      ]
    );
    return rows[0];
  },

  // ---- Customers ----
  async getCustomers(search?: string, includeArchived = false): Promise<Customer[]> {
    const conditions: string[] = [];
    const params: any[] = [];
    if (!includeArchived) conditions.push('c.is_archived = false');
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(c.name) LIKE ${p} OR LOWER(c.phone) LIKE ${p} OR LOWER(c.email) LIKE ${p} OR LOWER(c.address) LIKE ${p} OR LOWER(c.postcode) LIKE ${p} OR LOWER(fp.address) LIKE ${p} OR LOWER(fp.postcode) LIKE ${p})`
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT c.*, fp.address AS first_property_address, fp.postcode AS first_property_postcode
       FROM customers c
       LEFT JOIN LATERAL (
         SELECT address, postcode FROM properties WHERE customer_id = c.id ORDER BY created_at ASC LIMIT 1
       ) fp ON true
       ${where} ORDER BY c.name ASC`,
      params
    );
    return rows.map(rowToCustomer);
  },

  async getCustomerById(id: string): Promise<Customer | undefined> {
    const { rows } = await pool.query('SELECT * FROM customers WHERE id = $1', [id]);
    return rows[0] ? rowToCustomer(rows[0]) : undefined;
  },

  async findCustomerByName(name: string): Promise<Customer | undefined> {
    const { rows } = await pool.query(
      'SELECT * FROM customers WHERE LOWER(name) = LOWER($1) AND is_archived = false',
      [name.trim()]
    );
    return rows[0] ? rowToCustomer(rows[0]) : undefined;
  },

  async createCustomer(payload: Omit<Customer, 'id' | 'created_at' | 'updated_at' | 'is_archived'>): Promise<Customer> {
    const id = newId('cust');
    const { rows } = await pool.query(
      `INSERT INTO customers (id, name, phone, email, notes, address, postcode) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        id, payload.name.trim(), payload.phone || '', payload.email || '', payload.notes || '',
        (payload.address || '').trim(), (payload.postcode || '').trim().toUpperCase(),
      ]
    );
    return rowToCustomer(rows[0]);
  },

  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | null> {
    const current = await this.getCustomerById(id);
    if (!current) return null;
    const merged = { ...current, ...updates };
    const { rows } = await pool.query(
      `UPDATE customers SET name=$1, phone=$2, email=$3, notes=$4, is_archived=$5, address=$6, postcode=$7, updated_at=now()
       WHERE id=$8 RETURNING *`,
      [
        merged.name, merged.phone || '', merged.email || '', merged.notes || '', merged.is_archived,
        (merged.address || '').trim(), (merged.postcode || '').trim().toUpperCase(), id,
      ]
    );
    return rowToCustomer(rows[0]);
  },

  async archiveCustomer(id: string): Promise<boolean> {
    const { rowCount } = await pool.query(`UPDATE customers SET is_archived=true, updated_at=now() WHERE id=$1`, [id]);
    return (rowCount || 0) > 0;
  },

  async unarchiveCustomer(id: string): Promise<boolean> {
    const { rowCount } = await pool.query(`UPDATE customers SET is_archived=false, updated_at=now() WHERE id=$1`, [id]);
    return (rowCount || 0) > 0;
  },

  async deleteCustomer(id: string): Promise<{ success: boolean; reason?: string }> {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM certificates WHERE customer_id = $1', [id]);
    if (rows[0].count > 0) {
      return {
        success: false,
        reason: `Cannot permanently delete: customer has ${rows[0].count} gas safety certificate(s) on record. Please archive them instead to retain legal audit records.`,
      };
    }
    const { rows: invRows } = await pool.query('SELECT COUNT(*)::int AS count FROM invoices WHERE customer_id = $1', [id]);
    if (invRows[0].count > 0) {
      return {
        success: false,
        reason: `Cannot permanently delete: customer has ${invRows[0].count} invoice(s) on record. Please archive them instead to keep your accounts complete.`,
      };
    }
    await pool.query('DELETE FROM properties WHERE customer_id = $1', [id]);
    await pool.query('DELETE FROM customers WHERE id = $1', [id]);
    return { success: true };
  },

  // ---- Properties ----
  async getProperties(customerId?: string, search?: string): Promise<Property[]> {
    const conditions: string[] = [];
    const params: any[] = [];
    if (customerId) {
      params.push(customerId);
      conditions.push(`customer_id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(address) LIKE $${params.length} OR LOWER(postcode) LIKE $${params.length} OR LOWER(name_and_title) LIKE $${params.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT * FROM properties ${where} ORDER BY created_at DESC`, params);
    return rows.map(rowToProperty);
  },

  async getPropertyById(id: string): Promise<Property | undefined> {
    const { rows } = await pool.query('SELECT * FROM properties WHERE id = $1', [id]);
    return rows[0] ? rowToProperty(rows[0]) : undefined;
  },

  async findPropertyByAddress(customerId: string, address: string, postcode: string): Promise<Property | undefined> {
    const cleanPostcode = postcode.trim().toLowerCase().replace(/\s+/g, '');
    const { rows } = await pool.query(
      `SELECT * FROM properties WHERE customer_id = $1 AND (LOWER(address) = LOWER($2) OR REPLACE(LOWER(postcode),' ','') = $3)`,
      [customerId, address.trim(), cleanPostcode]
    );
    return rows[0] ? rowToProperty(rows[0]) : undefined;
  },

  async createProperty(payload: Omit<Property, 'id' | 'created_at' | 'updated_at'>): Promise<Property> {
    const id = newId('prop');
    const { rows } = await pool.query(
      `INSERT INTO properties (id, customer_id, name_and_title, address, postcode, tel, is_rented, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        id, payload.customer_id, payload.name_and_title || '', payload.address.trim(),
        (payload.postcode || '').trim().toUpperCase(), payload.tel || '', payload.is_rented ?? true, payload.notes || '',
      ]
    );
    return rowToProperty(rows[0]);
  },

  async updateProperty(id: string, updates: Partial<Property>): Promise<Property | null> {
    const current = await this.getPropertyById(id);
    if (!current) return null;
    const merged = { ...current, ...updates };
    const { rows } = await pool.query(
      `UPDATE properties SET name_and_title=$1, address=$2, postcode=$3, tel=$4, is_rented=$5, notes=$6, updated_at=now()
       WHERE id=$7 RETURNING *`,
      [merged.name_and_title || '', merged.address, merged.postcode, merged.tel || '', merged.is_rented, merged.notes || '', id]
    );
    return rowToProperty(rows[0]);
  },

  // ---- Certificates ----
  async getCertificates(customerId?: string, propertyId?: string, search?: string): Promise<Certificate[]> {
    const conditions: string[] = [];
    const params: any[] = [];
    if (customerId) {
      params.push(customerId);
      conditions.push(`customer_id = $${params.length}`);
    }
    if (propertyId) {
      params.push(propertyId);
      conditions.push(`property_id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(serial_no) LIKE $${params.length} OR LOWER(customer_name) LIKE $${params.length} OR LOWER(data->>'inspection_address') LIKE $${params.length} OR LOWER(data->>'inspection_postcode') LIKE $${params.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT * FROM certificates ${where} ORDER BY COALESCE(certificate_date, created_at) DESC`,
      params
    );
    return rows.map(rowToCertificate);
  },

  async getCertificateById(id: string): Promise<Certificate | undefined> {
    const { rows } = await pool.query('SELECT * FROM certificates WHERE id = $1', [id]);
    return rows[0] ? rowToCertificate(rows[0]) : undefined;
  },

  async getLatestCertificateForProperty(propertyId: string): Promise<Certificate | undefined> {
    const { rows } = await pool.query(
      `SELECT * FROM certificates WHERE property_id = $1 ORDER BY COALESCE(certificate_date, created_at) DESC LIMIT 1`,
      [propertyId]
    );
    return rows[0] ? rowToCertificate(rows[0]) : undefined;
  },

  async getNextSerialNo(): Promise<string> {
    const { rows } = await pool.query(`SELECT last_serial_no FROM counters WHERE id = 'default'`);
    return String((rows[0]?.last_serial_no || 46) + 1);
  },

  async saveCertificate(certPayload: any, userId?: string): Promise<{ certificate: Certificate; customer: Customer; property: Property }> {
    // 1. Resolve or create customer
    let customer: Customer | undefined;
    if (certPayload.customer_id) customer = await this.getCustomerById(certPayload.customer_id);
    if (!customer && certPayload.customer_name) customer = await this.findCustomerByName(certPayload.customer_name);
    if (!customer) {
      customer = await this.createCustomer({
        name: certPayload.customer_name || 'Unnamed Customer',
        phone: certPayload.inspection_tel || certPayload.landlord_tel || '',
        email: '',
        notes: '',
      });
    }

    // Remember the customer's billing address for invoices, if we don't have one yet:
    // the landlord's address when given, otherwise the home address of an owner-occupier.
    if (!customer.address) {
      let billing: { address: string; postcode: string } | null = null;
      if (certPayload.landlord_different && certPayload.landlord_address) {
        billing = { address: certPayload.landlord_address, postcode: certPayload.landlord_postcode || '' };
      } else if (certPayload.inspection_rented === 'No' && certPayload.inspection_address) {
        billing = { address: certPayload.inspection_address, postcode: certPayload.inspection_postcode || '' };
      }
      if (billing) customer = (await this.updateCustomer(customer.id, billing)) || customer;
    }

    // 2. Resolve or create property
    let property: Property | undefined;
    if (certPayload.property_id) property = await this.getPropertyById(certPayload.property_id);
    if (!property && certPayload.inspection_address) {
      property = await this.findPropertyByAddress(customer.id, certPayload.inspection_address, certPayload.inspection_postcode || '');
    }
    if (!property) {
      property = await this.createProperty({
        customer_id: customer.id,
        name_and_title: certPayload.inspection_name_title || '',
        address: certPayload.inspection_address || '',
        postcode: certPayload.inspection_postcode || '',
        tel: certPayload.inspection_tel || '',
        is_rented: certPayload.inspection_rented === 'Yes',
        notes: '',
      });
    }

    // 3. Serial number handling
    const { rows: counterRows } = await pool.query(`SELECT last_serial_no FROM counters WHERE id='default'`);
    let lastSerial = counterRows[0]?.last_serial_no || 46;
    let serial = certPayload.serial_no;
    if (!serial || String(serial).trim() === '') {
      lastSerial += 1;
      serial = String(lastSerial);
      await pool.query(`UPDATE counters SET last_serial_no=$1 WHERE id='default'`, [lastSerial]);
    } else {
      const parsed = parseInt(serial, 10);
      if (!isNaN(parsed) && parsed > lastSerial) {
        await pool.query(`UPDATE counters SET last_serial_no=$1 WHERE id='default'`, [parsed]);
      }
    }

    // 4. Build full certificate object (settings fallback)
    const settings = await this.getSettings();
    const now = new Date().toISOString();
    const certId = certPayload.id || newId('cert');
    const existing = certPayload.id ? await this.getCertificateById(certPayload.id) : undefined;

    const fullCert: Certificate = {
      id: certId,
      serial_no: serial,
      certificate_date: certPayload.certificate_date || now.split('T')[0],
      next_inspection_date: certPayload.next_inspection_date || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
      customer_id: customer.id,
      customer_name: customer.name,
      property_id: property.id,
      business_reg_no: certPayload.business_reg_no || settings?.reg_no || '',
      engineer_name: certPayload.engineer_name || settings?.engineer_name || '',
      gas_safe_licence_no: certPayload.gas_safe_licence_no || settings?.gas_safe_licence_no || '',
      company_name: certPayload.company_name || settings?.company_name || '',
      company_address: certPayload.company_address || settings?.company_address || '',
      company_postcode: certPayload.company_postcode || settings?.company_postcode || '',
      company_tel: certPayload.company_tel || settings?.company_tel || '',
      inspection_rented: certPayload.inspection_rented || 'Yes',
      inspection_name_title: certPayload.inspection_name_title || '',
      inspection_address: certPayload.inspection_address || '',
      inspection_postcode: certPayload.inspection_postcode || '',
      inspection_tel: certPayload.inspection_tel || '',
      landlord_different: !!certPayload.landlord_different,
      landlord_name_title: certPayload.landlord_name_title || '',
      landlord_address: certPayload.landlord_address || '',
      landlord_postcode: certPayload.landlord_postcode || '',
      landlord_tel: certPayload.landlord_tel || '',
      work_description: certPayload.work_description || '',
      appliances: (certPayload.appliances || []).map((app: any, idx: number) => ({ ...app, row_number: idx + 1 })),
      pipework: certPayload.pipework || {
        visual_inspection_satisfactory: 'Yes',
        emergency_control_accessible: 'Yes',
        gas_tightness_satisfactory: 'Yes',
        bonding_satisfactory: 'Yes',
      },
      faults: certPayload.faults || [],
      appliances_tested_count: certPayload.appliances_tested_count || (certPayload.appliances?.length || 0),
      engineer_signed_name: certPayload.engineer_signed_name || certPayload.engineer_name || '',
      engineer_signature_data: certPayload.engineer_signature_data || settings?.default_signature_data || '',
      engineer_sign_date: certPayload.engineer_sign_date || certPayload.certificate_date || now.split('T')[0],
      received_by_name: certPayload.received_by_name || '',
      received_by_signature_data: certPayload.received_by_signature_data || '',
      received_by_capacity: certPayload.received_by_capacity || 'Tenant',
      received_by_date: certPayload.received_by_date || certPayload.certificate_date || now.split('T')[0],
      created_at: existing?.created_at || now,
      updated_at: now,
    };

    await pool.query(
      `INSERT INTO certificates (id, serial_no, certificate_date, next_inspection_date, customer_id, customer_name, property_id, data, created_by, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (id) DO UPDATE SET
         serial_no=$2, certificate_date=$3, next_inspection_date=$4, customer_id=$5, customer_name=$6,
         property_id=$7, data=$8, updated_at=$11`,
      [
        certId, fullCert.serial_no, fullCert.certificate_date, fullCert.next_inspection_date,
        customer.id, customer.name, property.id, JSON.stringify(fullCert), userId || null,
        fullCert.created_at, fullCert.updated_at,
      ]
    );

    return { certificate: fullCert, customer, property };
  },

  async deleteCertificate(id: string): Promise<boolean> {
    const { rowCount } = await pool.query('DELETE FROM certificates WHERE id = $1', [id]);
    return (rowCount || 0) > 0;
  },

  // ---- Invoices ----
  async getInvoices(customerId?: string, search?: string): Promise<Invoice[]> {
    const conditions: string[] = [];
    const params: any[] = [];
    if (customerId) {
      params.push(customerId);
      conditions.push(`customer_id = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(invoice_no) LIKE ${p} OR LOWER(customer_name) LIKE ${p} OR LOWER(data->>'bill_to_name') LIKE ${p} OR LOWER(data->>'site_address') LIKE ${p} OR LOWER(data->>'site_postcode') LIKE ${p})`
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT * FROM invoices ${where} ORDER BY COALESCE(invoice_date, created_at::date) DESC, created_at DESC`,
      params
    );
    return rows.map(rowToInvoice);
  },

  async getInvoiceById(id: string): Promise<Invoice | undefined> {
    const { rows } = await pool.query('SELECT * FROM invoices WHERE id = $1', [id]);
    return rows[0] ? rowToInvoice(rows[0]) : undefined;
  },

  async getNextInvoiceNo(): Promise<string> {
    const { rows } = await pool.query(`SELECT last_serial_no FROM counters WHERE id = 'invoice'`);
    return String((rows[0]?.last_serial_no ?? LAST_PAPER_INVOICE_NO) + 1);
  },

  async saveInvoice(payload: any, userId?: string): Promise<{ invoice: Invoice; customer: Customer; property: Property | null }> {
    const billToName = String(payload.bill_to_name || payload.customer_name || '').trim();
    if (!billToName) throw new HttpError(400, 'Who the invoice is to is required');

    const items: InvoiceLineItem[] = (Array.isArray(payload.items) ? payload.items : [])
      .map((item: any, idx: number) => ({
        id: item.id || `item-${idx + 1}`,
        date: item.date || '',
        activity: String(item.activity || '').trim(),
        description: String(item.description || '').trim(),
        amount: toAmount(item.amount),
      }))
      .filter((item: InvoiceLineItem) => item.activity || item.description || item.amount !== null);
    if (items.length === 0) throw new HttpError(400, 'Add at least one line to the invoice');

    const billToAddress = String(payload.bill_to_address || '').trim();
    const billToPostcode = String(payload.bill_to_postcode || '').trim().toUpperCase();

    const invoiceId = payload.id || newId('inv');
    let invoiceNo = String(payload.invoice_no || '').trim();
    const assertNumberFree = async (no: string) => {
      const { rows } = await pool.query('SELECT id FROM invoices WHERE invoice_no = $1 AND id <> $2', [no, invoiceId]);
      if (rows.length > 0) throw new HttpError(409, `Invoice number ${no} is already used by another invoice`);
    };
    if (invoiceNo) await assertNumberFree(invoiceNo);

    // 1. Resolve or create the customer being billed
    let customer: Customer | undefined;
    if (payload.customer_id) customer = await this.getCustomerById(payload.customer_id);
    if (!customer) customer = await this.findCustomerByName(billToName);
    if (!customer) {
      customer = await this.createCustomer({ name: billToName, address: billToAddress, postcode: billToPostcode });
    } else if (billToAddress && (!customer.address || payload.save_bill_to_on_customer)) {
      customer = (await this.updateCustomer(customer.id, { address: billToAddress, postcode: billToPostcode })) || customer;
    }

    // 2. Resolve the site address. Empty means the work was done at the billing address.
    const siteAddress = String(payload.site_address || '').trim();
    const sitePostcode = String(payload.site_postcode || '').trim().toUpperCase();
    let property: Property | null = null;
    if (siteAddress && payload.property_id) property = (await this.getPropertyById(payload.property_id)) || null;
    if (siteAddress && !property) {
      // Match on the exact address (not just postcode: flats in one building share a postcode)
      const { rows: match } = await pool.query(
        'SELECT * FROM properties WHERE customer_id = $1 AND LOWER(TRIM(address)) = LOWER($2) ORDER BY created_at DESC LIMIT 1',
        [customer.id, siteAddress]
      );
      property =
        (match[0] ? rowToProperty(match[0]) : null) ||
        (await this.createProperty({
          customer_id: customer.id,
          name_and_title: '',
          address: siteAddress,
          postcode: sitePostcode,
          tel: '',
          is_rented: true,
          notes: '',
        }));
    }

    // 3. Invoice number: take the next one unless the user typed one in
    if (!invoiceNo) {
      const { rows } = await pool.query(
        `INSERT INTO counters (id, last_serial_no) VALUES ('invoice', $1)
         ON CONFLICT (id) DO UPDATE SET last_serial_no = counters.last_serial_no + 1
         RETURNING last_serial_no`,
        [LAST_PAPER_INVOICE_NO + 1]
      );
      invoiceNo = String(rows[0].last_serial_no);
      await assertNumberFree(invoiceNo);
    }
    const parsedNo = parseInt(invoiceNo, 10);
    if (!isNaN(parsedNo)) {
      await pool.query(
        `INSERT INTO counters (id, last_serial_no) VALUES ('invoice', $1)
         ON CONFLICT (id) DO UPDATE SET last_serial_no = GREATEST(counters.last_serial_no, $1)`,
        [parsedNo]
      );
    }

    // 4. Sender details: keep what an existing invoice was sent with, fill gaps from settings
    const settings = await this.getSettings();
    const existing = payload.id ? await this.getInvoiceById(payload.id) : undefined;
    const keep = (key: keyof Invoice, fallback: string | undefined) => (existing?.[key] as string) || fallback || '';

    const now = new Date().toISOString();
    const invoiceDate = payload.invoice_date || now.split('T')[0];
    const total = Math.round(items.reduce((sum, item) => sum + (item.amount || 0), 0) * 100) / 100;

    const invoice: Invoice = {
      id: invoiceId,
      invoice_no: invoiceNo,
      invoice_date: invoiceDate,
      customer_id: customer.id,
      customer_name: customer.name,
      bill_to_name: billToName,
      bill_to_address: billToAddress,
      bill_to_postcode: billToPostcode,
      property_id: property?.id || null,
      site_address: siteAddress,
      site_postcode: sitePostcode,
      items: items.map((item) => ({ ...item, date: item.date || invoiceDate })),
      notes: String(payload.notes || '').trim(),
      terms: String(payload.terms ?? '').trim(),
      total,
      from_name: keep('from_name', settings?.company_name || settings?.engineer_name),
      from_address: keep('from_address', settings?.company_address),
      from_postcode: keep('from_postcode', settings?.company_postcode),
      from_email: keep('from_email', settings?.company_email),
      from_tel: keep('from_tel', settings?.company_tel),
      gas_safe_reg_no: keep('gas_safe_reg_no', settings?.reg_no),
      bank_account_name: keep('bank_account_name', settings?.bank_account_name),
      bank_sort_code: keep('bank_sort_code', settings?.bank_sort_code),
      bank_account_number: keep('bank_account_number', settings?.bank_account_number),
      created_at: existing?.created_at || now,
      updated_at: now,
    };

    await pool.query(
      `INSERT INTO invoices (id, invoice_no, invoice_date, customer_id, customer_name, property_id, total, data, created_by, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (id) DO UPDATE SET
         invoice_no=$2, invoice_date=$3, customer_id=$4, customer_name=$5, property_id=$6, total=$7, data=$8, updated_at=$11`,
      [
        invoiceId, invoiceNo, invoiceDate, customer.id, customer.name, invoice.property_id, total,
        JSON.stringify(invoice), userId || null, invoice.created_at, invoice.updated_at,
      ]
    );

    return { invoice, customer, property };
  },

  async deleteInvoice(id: string): Promise<boolean> {
    const { rowCount } = await pool.query('DELETE FROM invoices WHERE id = $1', [id]);
    return (rowCount || 0) > 0;
  },
};
