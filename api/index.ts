import http from 'node:http';
import { createApiApp } from '../server/apiApp.ts';
import { getMomoDb } from '../server/db.ts';
import { attachGeminiLiveWebSocket } from '../server/voiceRealtime.ts';

/**
 * Vercel Fluid Compute Function entry point for all /api/* REST routes
 * (plus WebSocket upgrade support if routed through /api/index).
 * GEMINI_API_KEY remains strictly server-side in Vercel Environment Variables.
 */
const app = createApiApp();
const server = http.createServer(app);
attachGeminiLiveWebSocket(server, getMomoDb());

export default server;
