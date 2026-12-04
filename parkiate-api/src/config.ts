import crypto from 'node:crypto';
import path from 'node:path';

// Load .env from the API folder or the repo root (Node 22 built-in, no dependency).
// Values already set in the real environment win over the file.
for (const file of [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '..', '.env')]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // file missing: try the next location
  }
}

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
