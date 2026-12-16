import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createApiApp, createRateLimiter } from './server/apiApp.ts';
import { getMomoDb } from './server/db.ts';
import { attachGeminiLiveWebSocket } from './server/voiceRealtime.ts';

export { createApiApp, createRateLimiter };

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = createApiApp();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const httpServer = http.createServer(app);
  attachGeminiLiveWebSocket(httpServer, getMomoDb());

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`PocketBuddy AI — Momo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PocketBuddy AI — Momo server:', err);
  process.exit(1);
});
