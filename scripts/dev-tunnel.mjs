// One command dev launcher: tunnel -> read URL -> start API + Expo with that URL.
// Usage (from repo root): node scripts/dev-tunnel.mjs
import { spawn, execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = process.env.PORT || '3000';
const children = [];

function run(name, cmd, cwd, env = {}) {
  const child = spawn(cmd, { cwd, shell: true, env: { ...process.env, ...env } });
  children.push(child);
  child.on('exit', (code) => console.log(`[${name}] exited (${code})`));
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

// 1. API
const api = run('api', 'npm run dev', path.join(root, 'parkiate-api'));
api.stdout.on('data', (d) => process.stdout.write(`[api] ${d}`));
api.stderr.on('data', (d) => process.stderr.write(`[api] ${d}`));

// 2. Tunnel -> parse URL from output
console.log('[tunnel] starting cloudflared quick tunnel...');
const tunnel = run('tunnel', `npx --yes cloudflared tunnel --url http://localhost:${PORT}`, root);
let started = false;
const timeout = setTimeout(() => {
  if (!started) { console.error('[tunnel] no URL after 60s, giving up'); killAll(); process.exit(1); }
}, 60000);

function onTunnelOutput(d) {
  const text = d.toString();
  const m = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  if (m && !started) {
    started = true;
    clearTimeout(timeout);
    const url = m[0];
    console.log(`\n[tunnel] API public URL: ${url}`);
    console.log(`[tunnel] health check:   ${url}/health\n`);
    // 3. Expo, with the fresh URL baked in; --clear so Metro doesn't reuse the old URL
    const expo = run('expo', 'npx expo start --clear', path.join(root, 'parkiate-app'), {
      EXPO_PUBLIC_API_URL: url,
    });
    expo.stdout.on('data', (d) => process.stdout.write(`[expo] ${d}`));
    expo.stderr.on('data', (d) => process.stderr.write(`[expo] ${d}`));
  }
}
tunnel.stdout.on('data', onTunnelOutput);
tunnel.stderr.on('data', onTunnelOutput);
