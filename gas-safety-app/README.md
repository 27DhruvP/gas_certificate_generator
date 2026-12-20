# Gas Safety Certificate Generator

A mobile-first web app for issuing UK Gas Safety Certificates (CP12). Engineers fill in the inspection (appliances, flue and combustion tests, pipework and tightness test, faults, alarms, sign-off), keep a database of customers and properties, and generate a fixed-template A4 landscape PDF.

- **Frontend:** React, Vite and Tailwind (`src/`)
- **Backend:** Express API with JWT auth and admin/engineer roles (`server/`)
- **Database:** Postgres (`server/schema.sql`)

## Run locally

**Prerequisites:** Node.js and a Postgres database.

1. Install dependencies:
   `npm install`
2. Create the tables once:
   `psql "$DATABASE_URL" -f server/schema.sql`
3. Set `DATABASE_URL` and `JWT_SECRET` in your environment (see [.env.example](.env.example)).
4. Start the dev server (API and frontend on http://localhost:3000):
   `npm run dev`
5. Open the app. If no users exist yet, the login screen offers to create the first admin account. Alternatively, run `npm run seed:admin`.

## Deploy

See [DEPLOY.md](DEPLOY.md) for deploying to Netlify with a Supabase Postgres database.
