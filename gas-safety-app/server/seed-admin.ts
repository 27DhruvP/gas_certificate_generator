/**
 * One-off script to create (or update) an admin account directly in the database.
 *
 * Usage:
 *   DATABASE_URL="..." npm run seed:admin
 *
 * By default it creates:
 *   email:    dhruvbtw@gmail.com
 *   password: password123   (temporary — change it after logging in)
 *
 * You can override any of these without editing the file:
 *   ADMIN_NAME="Dhruv" ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="something" npm run seed:admin
 *
 * Safe to re-run: if the email already exists, it just resets that user's
 * password + role to admin instead of failing.
 */
import 'dotenv/config';
import { hashPassword } from './auth.ts';
import { pool } from './db.ts';

async function main() {
  const name = process.env.ADMIN_NAME || 'Dhruv';
  const email = (process.env.ADMIN_EMAIL || 'dhruvbtw@gmail.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'password123';

  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  const passwordHash = await hashPassword(password);

  const { rows: existing } = await pool.query('SELECT id FROM users WHERE email = $1', [email]);

  if (existing[0]) {
    await pool.query(
      `UPDATE users SET name = $1, password_hash = $2, role = 'admin', updated_at = now() WHERE email = $3`,
      [name, passwordHash, email]
    );
    console.log(`Updated existing user ${email} -> role=admin, password reset.`);
  } else {
    const id = `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role) VALUES ($1,$2,$3,$4,'admin')`,
      [id, name, email, passwordHash]
    );
    console.log(`Created new admin user ${email}.`);
  }

  console.log('\nLogin with:');
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log('\nRemember to change this password once you log in (change it via a fresh "add user" + delete old,');
  console.log('or update it directly with another run of this script using ADMIN_PASSWORD=... ).');

  await pool.end();
}

main().catch((err) => {
  console.error('Failed to seed admin user:', err);
  process.exit(1);
});
