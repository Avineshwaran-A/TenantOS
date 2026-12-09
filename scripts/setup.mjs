#!/usr/bin/env node
/**
 * One-command local setup:  npm run setup
 *  1. Checks the Node.js version.
 *  2. Creates backend/.env and frontend/.env from the .env.example files (never overwrites existing ones).
 *     A NEW backend/.env points at local MongoDB with company registration enabled, so a fresh clone
 *     works out of the box. If you later point MONGO_URI at a shared/cloud cluster, review that flag.
 *  3. Installs both apps' dependencies from their lockfiles (npm ci).
 *  4. Checks whether MongoDB is reachable.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const log = (msg) => console.log(`\x1b[36m›\x1b[0m ${msg}`);
const warn = (msg) => console.log(`\x1b[33m!\x1b[0m ${msg}`);

const major = Number(process.versions.node.split('.')[0]);
if (major < 20) {
  console.error(`Node.js 20 or newer is required (found ${process.versions.node}). See .nvmrc.`);
  process.exit(1);
}

for (const app of ['backend', 'frontend']) {
  const example = join(root, app, '.env.example');
  const target = join(root, app, '.env');
  if (existsSync(target)) {
    log(`${app}/.env already exists — left unchanged`);
    continue;
  }
  copyFileSync(example, target);
  if (app === 'backend') {
    const env = readFileSync(target, 'utf8').replace(/^ALLOW_TENANT_PROVISIONING=.*$/m, 'ALLOW_TENANT_PROVISIONING=true');
    writeFileSync(target, env);
    log('created backend/.env (local MongoDB, company registration enabled)');
  } else {
    log('created frontend/.env');
  }
}

for (const app of ['backend', 'frontend']) {
  log(`installing ${app} dependencies…`);
  execSync('npm ci --no-audit --no-fund', { cwd: join(root, app), stdio: 'inherit' });
}

const mongoUp = await new Promise((resolve) => {
  const s = net.connect({ host: '127.0.0.1', port: 27017, timeout: 1500 });
  s.once('connect', () => { s.destroy(); resolve(true); });
  s.once('timeout', () => { s.destroy(); resolve(false); });
  s.once('error', () => resolve(false));
});
if (mongoUp) log('MongoDB is reachable at 127.0.0.1:27017');
else warn('MongoDB is not reachable at 127.0.0.1:27017. Start it, or set MONGO_URI in backend/.env (see backend/docs/MONGODB_ATLAS.md).');

console.log(`
Done. Start the apps in two terminals:
  npm run dev:backend
  npm run dev:frontend
Then open http://localhost:5173/register to create your first company.`);
