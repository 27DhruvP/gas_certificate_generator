# Deploying to Netlify (free) with Supabase Postgres (free)

## 1. Create the database (Supabase)
1. supabase.com → New project (free tier).
2. Once ready, go to Project Settings → Database → Connection string → copy the **URI** (use the "Transaction" pooler connection string, port 6543, if offered — better suited to serverless functions than the direct connection).
3. Run the schema once against it:
   ```bash
   psql "<your Supabase connection string>" -f server/schema.sql
   ```

## 2. Deploy to Netlify
1. Push this repo to GitHub, then Netlify dashboard → Add new site → Import from Git.
2. Netlify reads `netlify.toml` automatically:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
3. Site settings → Environment variables, add:
   - `DATABASE_URL` = your Supabase connection string
   - `JWT_SECRET` = a long random string (generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `NODE_ENV` = `production`
4. Deploy.

## 3. First login
1. Visit your Netlify URL. No users exist yet, so click "Create the admin account" on the login screen.
2. That account is created with `role: admin`.
3. As admin, call `POST /api/auth/users` to create accounts for the rest of the team (`role: engineer` by default, or `admin`).

## How the routing works
- `/api/*` requests are redirected (see `netlify.toml`) to a single Netlify Function at `netlify/functions/api.ts`, which wraps the same Express app (`server/app.ts`) via `serverless-http`.
- Everything else falls back to `index.html` so the React app's client-side routing works.
- `server.ts` (plain Node entry point) is unused on Netlify — it's kept only if you ever want to run this on a normal always-on host (Render, Fly, a VPS) instead; point it at the same `DATABASE_URL`.

## Things to know about this setup
- **Cold starts**: the function spins up on first request after idling — similar to Render's free tier behaviour, usually a second or two.
- **Connection pooling matters**: serverless functions can open many short-lived DB connections. Supabase's pooled connection string (port 6543) is built for this; use it instead of the direct one.
- **Free tier limits**: Netlify's free tier and Supabase's free tier are both generous for a small team, but check their current limits before scaling up usage.
