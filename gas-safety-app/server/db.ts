import { Pool } from 'pg';
import { Customer, Property, Certificate, BusinessSettings } from '../src/types';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set. Point it at your Postgres instance (Render/Supabase/Neon).');
}

export const pool = new Pool({
  connectionString,
  ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
});

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function rowToCustomer(row: any): Customer {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    email: row.email || '',
    notes: row.notes || '',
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
       company_address=$5, company_postcode=$6, company_tel=$7, default_signature_data=$8, updated_at=now()
       WHERE id='default-settings' RETURNING *`,
      [
        merged.reg_no, merged.engineer_name, merged.gas_safe_licence_no, merged.company_name,
        merged.company_address, merged.company_postcode, merged.company_tel, merged.default_signature_data || null,
      ]
    );
    return rows[0];
  },

  // ---- Customers ----
  async getCustomers(search?: string, includeArchived = false): Promise<Customer[]> {
    const conditions: string[] = [];
    const params: any[] = [];
    if (!includeArchived) conditions.push('is_archived = false');
    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(name) LIKE $${params.length} OR LOWER(phone) LIKE $${params.length} OR LOWER(email) LIKE $${params.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT * FROM customers ${where} ORDER BY name ASC`, params);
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
      `INSERT INTO customers (id, name, phone, email, notes) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [id, payload.name.trim(), payload.phone || '', payload.email || '', payload.notes || '']
    );
    return rowToCustomer(rows[0]);
  },

  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | null> {
    const current = await this.getCustomerById(id);
    if (!current) return null;
    const merged = { ...current, ...updates };
    const { rows } = await pool.query(
      `UPDATE customers SET name=$1, phone=$2, email=$3, notes=$4, is_archived=$5, updated_at=now() WHERE id=$6 RETURNING *`,
      [merged.name, merged.phone || '', merged.email || '', merged.notes || '', merged.is_archived, id]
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
};
