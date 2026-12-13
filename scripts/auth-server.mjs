import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const defaultDataFile = resolve(scriptDirectory, '..', 'data', 'users.json');
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;

function openAuthDb(dataFile) {
  const dbPath = join(dirname(dataFile), 'safara-auth.db');
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
  `);
  return db;
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

function json(response, status, payload, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(JSON.stringify(payload));
}

function parseCookies(request) {
  return Object.fromEntries(
    (request.headers.cookie || '')
      .split(';')
      .map((cookie) => cookie.trim())
      .filter(Boolean)
      .map((cookie) => {
        const separator = cookie.indexOf('=');
        return separator === -1
          ? [cookie, '']
          : [cookie.slice(0, separator), decodeURIComponent(cookie.slice(separator + 1))];
      }),
  );
}

async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 65_536) throw new Error('Request body is too large.');
  }
  try {
    return JSON.parse(body || '{}');
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
}

async function loadUsers(dataFile) {
  try {
    const users = JSON.parse(await readFile(dataFile, 'utf8'));
    return Array.isArray(users) ? users : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function saveUsers(dataFile, users) {
  await mkdir(dirname(dataFile), { recursive: true });
  const temporaryFile = `${dataFile}.${process.pid}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(users, null, 2)}\n`, 'utf8');
  await rename(temporaryFile, dataFile);
}

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return { salt, passwordHash: scryptSync(password, salt, 64).toString('hex') };
}

function verifyPassword(password, user) {
  const storedHash = Buffer.from(user.passwordHash, 'hex');
  const suppliedHash = scryptSync(password, user.salt, storedHash.length);
  return storedHash.length === suppliedHash.length && timingSafeEqual(storedHash, suppliedHash);
}

function validateRegistration({ name, email, password }) {
  const normalizedName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (normalizedName.length < 2 || normalizedName.length > 80) return { error: 'Enter a name between 2 and 80 characters.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return { error: 'Enter a valid email address.' };
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) return { error: 'Password must be between 8 and 128 characters.' };
  return { name: normalizedName, email: normalizedEmail, password };
}

function corsHeaders(request) {
  const origin = request.headers.origin;
  const configuredOrigins = (
    process.env.AUTH_ALLOWED_ORIGINS ||
    'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5177,http://localhost:5178,http://127.0.0.1:5173,http://127.0.0.1:5178'
  )
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (!origin || !configuredOrigins.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    Vary: 'Origin',
  };
}

export function createAuthServer({ dataFile = process.env.SAFARA_AUTH_DATA_FILE || defaultDataFile } = {}) {
  const db = openAuthDb(dataFile);
  const insertSession = db.prepare('INSERT OR REPLACE INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)');
  const findSession = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?');
  const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');

  const server = createServer(async (request, response) => {
    const cors = corsHeaders(request);
    if (request.method === 'OPTIONS') {
      response.writeHead(204, cors);
      response.end();
      return;
    }

    const url = new URL(request.url || '/', 'http://localhost');
    try {
      if (request.method === 'GET' && url.pathname === '/api/auth/health') {
        json(response, 200, { ok: true, storage: 'sqlite+json' }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/register') {
        const registration = validateRegistration(await readBody(request));
        if (registration.error) {
          json(response, 400, { error: registration.error }, cors);
          return;
        }
        const users = await loadUsers(dataFile);
        if (users.some((user) => user.email === registration.email)) {
          json(response, 409, { error: 'An account with this email already exists.' }, cors);
          return;
        }
        const password = hashPassword(registration.password);
        const user = {
          id: randomUUID(),
          name: registration.name,
          email: registration.email,
          ...password,
          createdAt: new Date().toISOString(),
        };
        users.push(user);
        await saveUsers(dataFile, users);
        json(response, 201, { user: publicUser(user), message: 'Registration successful. Please sign in.' }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/login') {
        const body = await readBody(request);
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';
        const users = await loadUsers(dataFile);
        const user = users.find((candidate) => candidate.email === email);
        if (!user || !verifyPassword(password, user)) {
          json(response, 401, { error: 'Invalid email or password.' }, cors);
          return;
        }
        const token = randomBytes(32).toString('hex');
        insertSession.run(token, user.id, Date.now() + sessionLifetimeMs);
        const secure = process.env.AUTH_COOKIE_SECURE === 'true' ? '; Secure' : '';
        json(response, 200, { user: publicUser(user) }, {
          ...cors,
          'Set-Cookie': `safara_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(sessionLifetimeMs / 1000)}${secure}`,
        });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/api/auth/session') {
        const token = parseCookies(request).safara_session;
        const row = token ? findSession.get(token) : null;
        if (!row || Number(row.expires_at) <= Date.now()) {
          if (token) deleteSession.run(token);
          json(response, 401, { error: 'Authentication required.' }, cors);
          return;
        }
        const users = await loadUsers(dataFile);
        const user = users.find((candidate) => candidate.id === row.user_id);
        if (!user) {
          deleteSession.run(token);
          json(response, 401, { error: 'Authentication required.' }, cors);
          return;
        }
        json(response, 200, { user: publicUser(user) }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/google') {
        const body = await readBody(request);
        const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
        const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
        let verifiedEmail = '';
        let verifiedName = '';

        if (idToken) {
          const tokenRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
          if (!tokenRes.ok) {
            json(response, 401, { error: 'Invalid Google sign-in token.' }, cors);
            return;
          }
          const info = await tokenRes.json();
          if (googleClientId && info.aud !== googleClientId) {
            json(response, 401, { error: 'Google token audience mismatch.' }, cors);
            return;
          }
          verifiedEmail = String(info.email || '').trim().toLowerCase();
          verifiedName = String(info.name || verifiedEmail.split('@')[0] || 'SAFARA Explorer').trim();
        } else if (process.env.NODE_ENV !== 'production' && !googleClientId) {
          verifiedEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
          verifiedName = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verifiedEmail)) {
            json(response, 400, { error: 'Enter a valid Google email address.' }, cors);
            return;
          }
          if (!verifiedName || verifiedName.length < 2) {
            verifiedName = verifiedEmail.split('@')[0];
          }
        } else {
          json(response, 503, { error: 'Google OAuth requires GOOGLE_CLIENT_ID and idToken verification in production.' }, cors);
          return;
        }

        const users = await loadUsers(dataFile);
        let user = users.find((candidate) => candidate.email === verifiedEmail);
        if (!user) {
          const randomSecret = hashPassword(randomBytes(24).toString('hex'));
          user = {
            id: randomUUID(),
            name: verifiedName,
            email: verifiedEmail,
            provider: 'google',
            ...randomSecret,
            createdAt: new Date().toISOString(),
          };
          users.push(user);
          await saveUsers(dataFile, users);
        }
        const token = randomBytes(32).toString('hex');
        insertSession.run(token, user.id, Date.now() + sessionLifetimeMs);
        const secure = process.env.AUTH_COOKIE_SECURE === 'true' ? '; Secure' : '';
        json(response, 200, { user: publicUser(user), provider: 'google' }, {
          ...cors,
          'Set-Cookie': `safara_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(sessionLifetimeMs / 1000)}${secure}`,
        });
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/logout') {
        const token = parseCookies(request).safara_session;
        if (token) deleteSession.run(token);
        json(response, 200, { ok: true }, {
          ...cors,
          'Set-Cookie': 'safara_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
        });
        return;
      }

      json(response, 404, { error: 'Not found.' }, cors);
    } catch (error) {
      console.error('[SAFARA Auth]', error);
      json(response, 500, { error: 'Authentication service error.' }, cors);
    }
  });
  server.on('close', () => {
    try { db.close(); } catch { /* ignore */ }
  });
  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const port = Number(process.env.AUTH_API_PORT || 5179);
  createAuthServer().listen(port, '0.0.0.0', () => {
    console.log(`SAFARA Auth API listening on http://0.0.0.0:${port}`);
  });
}
