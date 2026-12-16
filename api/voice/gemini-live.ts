import http from 'node:http';
import { getMomoDb } from '../../server/db.ts';
import {
  attachGeminiLiveWebSocket,
  GEMINI_LIVE_MODEL,
  GEMINI_LIVE_WS_PATH,
  getVoiceRealtimeStatus,
} from '../../server/voiceRealtime.ts';

/**
 * Dedicated Vercel Fluid Compute WebSocket Function for /api/voice/gemini-live.
 * - Upgrades incoming WSS requests via `ws` and bridges audio/transcripts/tools to
 *   Google Gemini Live API (`gemini-4-live`, `apiVersion: "v1beta"`) on the server.
 * - Responds to plain HTTP GET diagnostic checks with HTTP 426 JSON (never exposing secrets).
 */
const server = http.createServer((_req, res) => {
  const status = getVoiceRealtimeStatus();
  res.writeHead(426, {
    'Content-Type': 'application/json',
    Upgrade: 'websocket',
  });
  res.end(
    JSON.stringify({
      ok: true,
      upgradeRequired: true,
      endpoint: GEMINI_LIVE_WS_PATH,
      geminiLiveConfigured: status.geminiLiveConfigured,
      model: GEMINI_LIVE_MODEL,
      runtime: 'vercel-fluid-compute',
      message: 'Connect via WebSocket (wss://) to open a Gemini Live voice session.',
    })
  );
});

attachGeminiLiveWebSocket(server, getMomoDb(), { matchAnyPath: true });

export default server;
