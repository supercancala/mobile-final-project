import express from 'express';
import cors from 'cors';
import { HOST, PORT } from './config';
import { db, initializeDatabase } from './db';
import authRoutes from './routes/auth';
import venueRoutes from './routes/venues';
import reservationRoutes from './routes/reservations';

initializeDatabase();

const app = express();

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  res.on('finish', () => {
    const idempotencyNote = req.header('Idempotency-Key')
      ? ` [Idempotency-Key: ${req.header('Idempotency-Key')}]`
      : '';
    console.log(
      `[SYNC/API] ${req.method} ${req.originalUrl} -> ${res.statusCode}${idempotencyNote}`
    );
  });
  next();
});

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'parkiate-api' });
});

app.use('/auth', authRoutes);
app.use('/venues', venueRoutes);
app.use('/reservations', reservationRoutes);

const server = app.listen(PORT, HOST, () => {
  console.log(`[SYNC/API] Parkiate API listening on http://${HOST}:${PORT}`);
});

function shutdown(signal: string): void {
  console.log(`[SYNC/API] Received ${signal}, shutting down cleanly...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
