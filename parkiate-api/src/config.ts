import crypto from 'node:crypto';

const envSecret = process.env.JWT_SECRET?.trim();

if (!envSecret) {
  console.warn(
    '[SYNC/API] JWT_SECRET not set; generating ephemeral runtime secret for this session.'
  );
}

export const PORT = Number(process.env.PORT) || 3000;
export const HOST = '0.0.0.0';
export const JWT_SECRET = envSecret || crypto.randomBytes(32).toString('hex');
export const JWT_EXPIRES_IN = '7d';
export const DB_PATH = process.env.PARKIATE_DB_PATH || 'parkiate_server.db';
