import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApp } from './server/app.ts';

// Entry point for running this as a normal always-on Node server
// (local `npm run dev`, or a host like Render/Fly/a VPS).
// Netlify does NOT run this file — see netlify/functions/api.ts instead.

const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gas Safety Certificate server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
