// One command dev launcher: API -> cloudflared tunnel -> wait until it answers -> Expo.
// Usage (from repo root):  node scripts/dev-tunnel.mjs
//
// Expo gets the real terminal (stdio: 'inherit') so its URL, QR code and the
// interactive menu (r = reload, m = menu...) work. API logs go to a file so they
// never scroll the QR away:  Get-Content .dev-logs/api.log -Wait   (PowerShell)
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = process.env.PORT || '3000';
const logDir = path.join(root, '.dev-logs');
const children = [];

fs.mkdirSync(logDir, { recursive: true });
const apiLog = fs.createWriteStream(path.join(logDir, 'api.log'), { flags: 'w' });

function run(cmd, cwd, { env = {}, stdio = 'pipe' } = {}) {
  const child = spawn(cmd, { cwd, shell: true, stdio, env: { ...process.env, ...env } });
  children.push(child);
  return child;
}

function killAll() {
  for (const c of children) {
    try {
      if (process.platform === 'win32') execSync(`taskkill /pid ${c.pid} /T /F`, { stdio: 'ignore' });
      else c.kill('SIGTERM');
    } catch {}
  }
}
process.on('SIGINT', () => { killAll(); process.exit(0); });
process.on('SIGTERM', () => { killAll(); process.exit(0); });
process.on('exit', killAll);

async function waitForHealth(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(4000) });
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

// 1. API (logs to file)
const api = run('npm run dev', path.join(root, 'parkiate-api'));
api.stdout.on('data', (d) => apiLog.write(d));
api.stderr.on('data', (d) => apiLog.write(d));

// 2. Tunnel -> parse URL
console.log('[dev] starting API and cloudflared tunnel...');
const tunnel = run(`npx --yes cloudflared tunnel --url http://localhost:${PORT}`, root);
let started = false;
const giveUp = setTimeout(() => {
  if (!started) {
    console.error('[dev] no tunnel URL after 60s, giving up');
    killAll();
    process.exit(1);
  }
}, 60000);

async function onTunnelOutput(d) {
  if (started) return;
  const m = d.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  if (!m) return;
  started = true;
  clearTimeout(giveUp);
  const url = m[0];
  console.log(`[dev] tunnel URL: ${url}`);
  console.log('[dev] waiting for the tunnel to answer...');

  const healthy = await waitForHealth(url);
  console.log(
    healthy
      ? `[dev] API reachable through the tunnel: ${url}/health`
      : '[dev] WARNING: tunnel did not answer /health yet; the app may show offline for a few seconds'
  );
  console.log('[dev] API logs: .dev-logs/api.log');
  console.log('[dev] Phone must be on the SAME WiFi as this PC to load the Expo QR.');
  console.log('[dev] Every restart creates a NEW tunnel URL: re-scan the QR / press r so the app picks it up.\n');

  // 3. Expo owns the terminal so it can print the URL + QR and take keypresses.
  run('npx expo start --clear', path.join(root, 'parkiate-app'), {
    stdio: 'inherit',
    env: { EXPO_PUBLIC_API_URL: url, CI: '0' },
  });
}
tunnel.stdout.on('data', onTunnelOutput);
tunnel.stderr.on('data', onTunnelOutput);
