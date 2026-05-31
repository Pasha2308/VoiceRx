import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import appointmentsRouter from './routes/appointments.js';
import clinicsRouter from './routes/clinics.js';
import voiceRouter from './routes/voice.js';
import { handleWebSocketConnection } from './services/wsHandler.js';

dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '../.env') });

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3001;

// CORS - allow localhost in dev, Firebase Hosting in prod
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://gen-lang-client-0121009752.web.app',
  'https://gen-lang-client-0121009752.firebaseapp.com',
  'https://voicerx.web.app',
  'https://voicerx.firebaseapp.com',
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }
    // Allow any Firebase App Hosting or Cloud Run URL
    if (origin.includes('.run.app') || origin.includes('.web.app') || origin.includes('.firebaseapp.com')) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));


app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'VoiceRx API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/appointments', appointmentsRouter);
app.use('/api/clinics', clinicsRouter);
app.use('/api/voice', voiceRouter);

// Serve static files from the React frontend app
app.use(express.static(join(dirname(fileURLToPath(import.meta.url)), 'public')));

// Anything that doesn't match the API routes, send back index.html
app.get('*', (req, res) => {
  res.sendFile(join(dirname(fileURLToPath(import.meta.url)), 'public/index.html'));
});

// WebSocket server for real-time voice streaming
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  console.log(`[WS] New connection from ${req.socket.remoteAddress}`);
  handleWebSocketConnection(ws, req);
});

wss.on('error', (err) => {
  console.error('[WS] Server error:', err);
});

server.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║         VoiceRx Server v1.0           ║
  ║   AI Voice Receptionist for Clinics   ║
  ╠═══════════════════════════════════════╣
  ║  HTTP:  http://localhost:${PORT}         ║
  ║  WS:    ws://localhost:${PORT}/ws        ║
  ╚═══════════════════════════════════════╝
  `);
});

export default app;
