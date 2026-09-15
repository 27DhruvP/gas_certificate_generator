-- Gas Safety Certificate app schema (Postgres / Render / Supabase / Neon compatible)
-- Run once against your database: psql $DATABASE_URL -f server/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'engineer', -- 'admin' | 'engineer'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Migration for databases created before this column became nullable
-- (accounts can now be created by an admin with just an email, and the
-- user sets their own password the first time they sign in). Safe to
-- re-run any number of times.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY DEFAULT 'default-settings',
  reg_no TEXT DEFAULT '',
  engineer_name TEXT DEFAULT '',
  gas_safe_licence_no TEXT DEFAULT '',
  company_name TEXT DEFAULT '',
  company_address TEXT DEFAULT '',
  company_postcode TEXT DEFAULT '',
  company_tel TEXT DEFAULT '',
  default_signature_data TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS counters (
  id TEXT PRIMARY KEY DEFAULT 'default',
  last_serial_no INTEGER NOT NULL DEFAULT 46
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name_and_title TEXT DEFAULT '',
  address TEXT NOT NULL,
  postcode TEXT DEFAULT '',
  tel TEXT DEFAULT '',
  is_rented BOOLEAN NOT NULL DEFAULT true,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  serial_no TEXT NOT NULL,
  certificate_date DATE,
  next_inspection_date DATE,
  customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT DEFAULT '',
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  data JSONB NOT NULL, -- full certificate payload (appliances, pipework, faults, sign-off, etc.)
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_properties_customer ON properties(customer_id);
CREATE INDEX IF NOT EXISTS idx_certificates_customer ON certificates(customer_id);
CREATE INDEX IF NOT EXISTS idx_certificates_property ON certificates(property_id);

INSERT INTO counters (id, last_serial_no) VALUES ('default', 46)
  ON CONFLICT (id) DO NOTHING;

INSERT INTO settings (id) VALUES ('default-settings')
  ON CONFLICT (id) DO NOTHING;
