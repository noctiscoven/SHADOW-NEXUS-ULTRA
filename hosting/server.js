import 'dotenv/config';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes, createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'hosting', 'public');
const DATA_DIR = path.resolve(process.env.HOSTING_DATA_DIR || './hosting-data');
const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');
const REGISTRY = path.join(DATA_DIR, 'registry.json');
const PORT = Number(process.env.PORT || process.env.HOSTING_PORT || 3000);
const MAX_SESSIONS = Math.max(1, Number(process.env.MAX_HOSTED_SESSIONS || 10));
const MAX_BODY = 8192;
const sessions = new Map();
const createLimits = new Map();

const hashToken = token => createHash('sha256').update(token).digest('hex');
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
};
const json = (res, status, data) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
};
const cleanLog = line => String(line)
  .replace(/Code:\s*[A-Z0-9-]{6,16}/gi, 'Code: [HIDDEN]')
  .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[HIDDEN]')
  .replace(/((?:api.?key|token|secret|password|authorization)\s*[:=]\s*)[^\s,;]+/gi, '$1[HIDDEN]');

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw new Error('Request body too large.');
  }
  return raw ? JSON.parse(raw) : {};
}
async function saveRegistry() {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  const rows = [...sessions.values()].map(s => ({
    id: s.id, number: s.number, tokenHash: s.tokenHash,
    desiredRunning: s.desiredRunning, createdAt: s.createdAt,
  }));
  await writeFile(REGISTRY, JSON.stringify(rows, null, 2), { mode: 0o600 });
}
function publicSession(s) {
  return { id: s.id, number: s.number, status: s.status, createdAt: s.createdAt, pairingCode: s.pairingCode || null, logs: s.logs.slice(-30) };
}
function authorized(req, session) {
  const supplied = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return Boolean(supplied && session && safeEqual(hashToken(supplied), session.tokenHash));
}
function addLog(s, line) {
  const safe = cleanLog(line).slice(0, 1000);
  if (!safe.trim()) return;
  s.logs.push(new Date().toISOString() + ' ' + safe);
  if (s.logs.length > 200) s.logs.splice(0, s.logs.length - 200);
  if (/connection authenticated and open|SYSTEM READY/i.test(line)) {
    s.status = 'connected'; s.pairingCode = null;
  } else if (/Code:\s*[A-Z0-9-]{6,16}/i.test(line)) {
    const match = line.match(/Code:\s*([A-Z0-9-]{6,16})/i);
    if (match) { s.pairingCode = match[1]; s.status = 'pairing'; }
  } else if (/WhatsApp disconnected|reconnecting/i.test(line)) s.status = 'reconnecting';
}
async function startWorker(s) {
  if (s.child && s.child.exitCode === null) return;
  s.status = 'starting'; s.pairingCode = null;
  const dir = path.join(SESSIONS_DIR, s.id);
  let sessionId;
  try { sessionId = (await readFile(path.join(dir, 'session-id'), 'utf8')).trim(); }
  catch { s.status = 'error'; addLog(s, 'SESSION_ID is missing. Pair at the official pairing site and submit the SESSION_ID.'); return; }
  const env = {
    ...process.env, SESSION_ID: sessionId, OWNER_NUMBER: s.number,
    SESSION_DIR: path.join(dir, 'auth'), BOT_DATA_DIR: dir,
    DB_PATH: path.join(dir, 'database.json'), CRASH_LOG_PATH: path.join(dir, 'crash.log'),
  };
  const child = spawn(process.execPath, [path.join(ROOT, 'index.js')], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  s.child = child;
  const consume = stream => {
    let pending = '';
    stream.setEncoding('utf8');
    stream.on('data', chunk => {
      pending += chunk;
      const lines = pending.split(/\r?\n/); pending = lines.pop() || '';
      for (const line of lines) addLog(s, line);
    });
    stream.on('end', () => { if (pending) addLog(s, pending); });
  };
  consume(child.stdout); consume(child.stderr);
  child.on('error', error => { addLog(s, 'Worker error: ' + error.message); s.status = 'error'; });
  child.on('exit', (code, signal) => {
    s.child = null;
    s.status = s.desiredRunning ? (code === 0 ? 'stopped' : 'error') : 'stopped';
    addLog(s, 'Worker exited (code=' + code + ', signal=' + (signal || 'none') + ').');
  });
}
function stopWorker(s) {
  s.desiredRunning = false;
  if (s.child && s.child.exitCode === null) {
    s.status = 'stopping'; s.child.kill('SIGTERM');
    const child = s.child;
    const timer = setTimeout(() => { if (child.exitCode === null) child.kill('SIGKILL'); }, 10000);
    timer.unref?.();
  } else s.status = 'stopped';
}
function rateAllowed(ip) {
  const now = Date.now(); const item = createLimits.get(ip) || { count: 0, reset: now + 900000 };
  if (now > item.reset) { item.count = 0; item.reset = now + 900000; }
  item.count += 1; createLimits.set(ip, item); return item.count <= 5;
}
async function serveStatic(res, pathname) {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(PUBLIC, '.' + requested);
  if (!file.startsWith(PUBLIC + path.sep)) return json(res, 403, { error: 'Forbidden' });
  try {
    const body = await readFile(file);
    const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.css') ? 'text/css; charset=utf-8' : file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'application/octet-stream';
    res.writeHead(200, { 'content-type': type, 'x-content-type-options': 'nosniff' }); res.end(body);
  } catch { json(res, 404, { error: 'Not found' }); }
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const parts = url.pathname.split('/').filter(Boolean);
  try {
    if (req.method === 'GET' && url.pathname === '/api/health') {
      return json(res, 200, { status: 'online', active: [...sessions.values()].filter(s => s.status === 'connected').length });
    }
    if (req.method === 'POST' && url.pathname === '/api/sessions') {
      const ip = req.socket.remoteAddress || 'unknown';
      if (!rateAllowed(ip)) return json(res, 429, { error: 'Too many session requests. Try again later.' });
      if (sessions.size >= MAX_SESSIONS) return json(res, 503, { error: 'Hosting capacity is full.' });
      const body = await readBody(req); const digits = String(body.number || '').replace(/\D/g, '');
      const sessionId = String(body.sessionId || '').trim();
      if (!/^\d{8,15}$/.test(digits)) return json(res, 400, { error: 'Enter the WhatsApp number used on the pairing website, including country code.' });
      if (!sessionId || sessionId.length > 20000) return json(res, 400, { error: 'Paste the SESSION_ID delivered by the official pairing website.' });
      const base64Value = sessionId.replace(/^data:application\/json;base64,/i, '').replace(/^base64:/i, '');
      let validSession = false;
      const candidates = [sessionId];
      if (base64Value !== sessionId || /^[A-Za-z0-9+/_=-]+$/.test(base64Value)) candidates.push(Buffer.from(base64Value, 'base64').toString('utf8'));
      for (const candidate of candidates) { try { const parsed = JSON.parse(candidate); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) validSession = true; } catch {} }
      if (!validSession) return json(res, 400, { error: 'SESSION_ID format is invalid. Copy the complete SESSION_ID from the pairing website delivery message.' });
      if ([...sessions.values()].some(s => s.number === digits && s.desiredRunning)) return json(res, 409, { error: 'That number already has an active hosted session.' });
      const id = randomUUID(); const token = randomBytes(32).toString('base64url');
      const s = { id, number: digits, tokenHash: hashToken(token), desiredRunning: true, createdAt: new Date().toISOString(), status: 'queued', pairingCode: null, logs: [], child: null };
      sessions.set(id, s);
      const sessionDir = path.join(SESSIONS_DIR, id);
      await mkdir(sessionDir, { recursive: true, mode: 0o700 });
      await writeFile(path.join(sessionDir, 'session-id'), sessionId, { mode: 0o600 });
      await saveRegistry();
      await startWorker(s);
      return json(res, 201, { session: publicSession(s), managementToken: token });
    }
    if (parts[0] === 'api' && parts[1] === 'sessions' && parts[2]) {
      const s = sessions.get(parts[2]);
      if (!s) return json(res, 404, { error: 'Session not found.' });
      if (!authorized(req, s)) return json(res, 401, { error: 'Invalid session management token.' });
      if (req.method === 'GET' && parts.length === 3) return json(res, 200, { session: publicSession(s) });
      if (req.method === 'GET' && parts[3] === 'logs') return json(res, 200, { logs: s.logs.slice(-100) });
      if (req.method === 'POST' && parts[3] === 'stop') { stopWorker(s); await saveRegistry(); return json(res, 200, { session: publicSession(s) }); }
      if (req.method === 'POST' && parts[3] === 'start') { s.desiredRunning = true; await startWorker(s); await saveRegistry(); return json(res, 200, { session: publicSession(s) }); }
      if (req.method === 'DELETE' && parts.length === 3) {
        stopWorker(s); sessions.delete(s.id); await saveRegistry();
        const timer = setTimeout(() => rm(path.join(SESSIONS_DIR, s.id), { recursive: true, force: true }).catch(() => {}), 12000);
        timer.unref?.(); return json(res, 200, { ok: true });
      }
    }
    if (req.method === 'GET') return serveStatic(res, url.pathname);
    return json(res, 404, { error: 'Route not found.' });
  } catch (error) { return json(res, 400, { error: error.message || 'Request failed.' }); }
});
await mkdir(SESSIONS_DIR, { recursive: true, mode: 0o700 });
try {
  const rows = JSON.parse(await readFile(REGISTRY, 'utf8'));
  for (const row of rows) {
    if (!row.id || !row.tokenHash || !/^\d{8,15}$/.test(row.number || '')) continue;
    const s = { ...row, status: 'queued', pairingCode: null, logs: [], child: null };
    sessions.set(s.id, s); if (s.desiredRunning) void startWorker(s);
  }
} catch (error) { if (error.code !== 'ENOENT') console.error('[HOST] Could not load session registry:', error.message); }
server.listen(PORT, '0.0.0.0', () => {
  console.log('[HOST] SHADOW NEXUS hosting panel listening on port ' + PORT);
  console.log('[HOST] Session capacity: ' + MAX_SESSIONS);
});


function shutdown() {
  for (const session of sessions.values()) stopWorker(session);
  server.close(() => process.exit(0));
  const forceExit = setTimeout(() => process.exit(1), 12000);
  forceExit.unref?.();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
