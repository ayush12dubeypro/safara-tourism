import { createServer } from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const defaultDataFile = resolve(scriptDirectory, '..', 'data', 'users.json');
const defaultSmartPlanningDb = resolve(scriptDirectory, '..', 'Smart_Planning', 'server', 'data', 'smart-planning.db');
const defaultSafetyDataFile = resolve(scriptDirectory, '..', 'Safety_Center', 'server', 'data', 'safety-center.json');
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const adminSessionLifetimeMs = 12 * 60 * 60 * 1000;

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
    CREATE TABLE IF NOT EXISTS admin_users (
      email TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      admin_email TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
  return db;
}

function safeTextEqual(left, right) {
  const leftHash = createHash('sha256').update(String(left || '')).digest();
  const rightHash = createHash('sha256').update(String(right || '')).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    emergencyPhone: user.emergencyPhone || '',
    emergencyContactName: user.emergencyContactName || '',
    homeLocation: user.homeLocation || '',
    bloodGroup: user.bloodGroup || '',
    medicalNote: user.medicalNote || '',
    createdAt: user.createdAt,
  };
}

function normalizePhone(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (/^\d{10}$/.test(digits)) return `+91${digits}`;
  if (/^\+[1-9]\d{7,14}$/.test(digits)) return digits;
  return null;
}

function json(response, status, payload, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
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

function validateRegistration({ name, email, password, phone, emergencyPhone }) {
  const normalizedName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const normalizedPhone = normalizePhone(phone);
  const normalizedEmergencyPhone = normalizePhone(emergencyPhone);
  if (normalizedName.length < 2 || normalizedName.length > 80) return { error: 'Enter a name between 2 and 80 characters.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return { error: 'Enter a valid email address.' };
  if (phone && normalizedPhone === null) return { error: 'Enter a valid 10-digit Indian or E.164 phone number (+91...).' };
  if (emergencyPhone && normalizedEmergencyPhone === null) return { error: 'Enter a valid alternate family/friend phone number (+91...).' };
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) return { error: 'Password must be between 8 and 128 characters.' };
  return {
    name: normalizedName,
    email: normalizedEmail,
    phone: normalizedPhone || '',
    emergencyPhone: normalizedEmergencyPhone || '',
    password,
  };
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

export function createAuthServer({
  dataFile = process.env.SAFARA_AUTH_DATA_FILE || defaultDataFile,
  smartPlanningDbPath = process.env.SMART_PLANNING_DB_FILE || defaultSmartPlanningDb,
  safetyDataFile = process.env.SAFETY_CENTER_DATA_FILE || defaultSafetyDataFile,
} = {}) {
  const db = openAuthDb(dataFile);
  const insertSession = db.prepare('INSERT OR REPLACE INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)');
  const findSession = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?');
  const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');
  const insertAdminSession = db.prepare('INSERT OR REPLACE INTO admin_sessions (token, admin_email, expires_at) VALUES (?, ?, ?)');
  const findAdminSession = db.prepare('SELECT admin_email, expires_at FROM admin_sessions WHERE token = ?');
  const deleteAdminSession = db.prepare('DELETE FROM admin_sessions WHERE token = ?');
  const findAdminUser = db.prepare('SELECT email, name, role, salt, password_hash AS passwordHash, created_at AS createdAt FROM admin_users WHERE email = ?');
  const insertAdminUser = db.prepare('INSERT OR REPLACE INTO admin_users (email, name, role, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  const deleteAdminUser = db.prepare('DELETE FROM admin_users WHERE email = ?');
  const deleteAdminSessionsForEmail = db.prepare('DELETE FROM admin_sessions WHERE admin_email = ?');
  const listAdminUsers = db.prepare('SELECT email, name, role, created_at AS createdAt FROM admin_users ORDER BY created_at ASC');
  const insertVisit = db.prepare('INSERT INTO visits (path, visitor_id, user_agent, created_at) VALUES (?, ?, ?, ?)');
  const configuredAdminEmail = (process.env.ADMIN_EMAIL || 'owner@safara.app').trim().toLowerCase();
  const configuredAdminPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'SafaraOwner@2026');

  const existingAdminCount = Number(db.prepare('SELECT COUNT(*) AS count FROM admin_users').get()?.count || 0);
  if (existingAdminCount === 0 && configuredAdminPassword) {
    const initialCreds = hashPassword(configuredAdminPassword);
    insertAdminUser.run(configuredAdminEmail, 'SAFARA Owner', 'owner', initialCreds.salt, initialCreds.passwordHash, new Date().toISOString());
  }

  function requireAdminSession(request) {
    const token = parseCookies(request).safara_admin_session;
    const row = token ? findAdminSession.get(token) : null;
    if (!row || Number(row.expires_at) <= Date.now()) {
      if (token) deleteAdminSession.run(token);
      return null;
    }
    const adminUser = findAdminUser.get(row.admin_email);
    if (!adminUser) {
      deleteAdminSession.run(token);
      return null;
    }
    return { token, email: adminUser.email, name: adminUser.name, role: adminUser.role };
  }
  const authBuckets = new Map();
  const AUTH_LIMIT_WINDOW_MS = 10 * 60_000;
  const AUTH_LIMIT_MAX = 25;

  function isRateLimited(request) {
    const ip = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim() || request.socket?.remoteAddress || 'local';
    const now = Date.now();
    if (authBuckets.size >= 5000) {
      for (const [k, v] of authBuckets.entries()) {
        if (now > v.resetAt) authBuckets.delete(k);
      }
    }
    const bucket = authBuckets.get(ip) || { count: 0, resetAt: now + AUTH_LIMIT_WINDOW_MS };
    if (now > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = now + AUTH_LIMIT_WINDOW_MS;
    }
    bucket.count += 1;
    authBuckets.set(ip, bucket);
    return bucket.count > AUTH_LIMIT_MAX;
  }

  const server = createServer(async (request, response) => {
    const cors = corsHeaders(request);
    if (request.method === 'OPTIONS') {
      response.writeHead(204, cors);
      response.end();
      return;
    }

    const url = new URL(request.url || '/', 'http://localhost');
    if (request.method === 'POST' && ['/api/auth/login', '/api/auth/register', '/api/auth/google', '/api/admin/login'].includes(url.pathname) && isRateLimited(request)) {
      json(response, 429, { error: 'Too many authentication attempts. Please wait a few minutes and try again.' }, {
        ...cors,
        'Retry-After': '60',
      });
      return;
    }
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
          phone: registration.phone,
          emergencyPhone: registration.emergencyPhone,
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
        const identifier = typeof body.email === 'string' ? body.email.trim() : '';
        const normalizedEmail = identifier.toLowerCase();
        const normalizedPhone = normalizePhone(identifier);
        const password = typeof body.password === 'string' ? body.password : '';
        const users = await loadUsers(dataFile);
        const user = users.find(
          (candidate) =>
            candidate.email === normalizedEmail ||
            (normalizedPhone && candidate.phone && candidate.phone === normalizedPhone),
        );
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

      if (request.method === 'POST' && url.pathname === '/api/auth/profile') {
        const token = parseCookies(request).safara_session;
        const row = token ? findSession.get(token) : null;
        if (!row || Number(row.expires_at) <= Date.now()) {
          if (token) deleteSession.run(token);
          json(response, 401, { error: 'Authentication required.' }, cors);
          return;
        }
        const users = await loadUsers(dataFile);
        const idx = users.findIndex((candidate) => candidate.id === row.user_id);
        if (idx === -1) {
          json(response, 401, { error: 'Authentication required.' }, cors);
          return;
        }
        const body = await readBody(request);
        const nextName = typeof body.name === 'string' && body.name.trim().length >= 2 ? body.name.trim().slice(0, 80) : users[idx].name;
        const nextPhone = body.phone !== undefined ? (normalizePhone(body.phone) ?? users[idx].phone) : users[idx].phone;
        const nextEmergencyPhone = body.emergencyPhone !== undefined ? (normalizePhone(body.emergencyPhone) ?? users[idx].emergencyPhone) : users[idx].emergencyPhone;
        users[idx] = {
          ...users[idx],
          name: nextName,
          phone: nextPhone || '',
          emergencyPhone: nextEmergencyPhone || '',
          emergencyContactName: typeof body.emergencyContactName === 'string' ? body.emergencyContactName.trim().slice(0, 80) : (users[idx].emergencyContactName || ''),
          homeLocation: typeof body.homeLocation === 'string' ? body.homeLocation.trim().slice(0, 120) : (users[idx].homeLocation || ''),
          bloodGroup: typeof body.bloodGroup === 'string' ? body.bloodGroup.trim().slice(0, 10) : (users[idx].bloodGroup || ''),
          medicalNote: typeof body.medicalNote === 'string' ? body.medicalNote.trim().slice(0, 200) : (users[idx].medicalNote || ''),
        };
        await saveUsers(dataFile, users);
        json(response, 200, { ok: true, user: publicUser(users[idx]) }, cors);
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
        const googlePhone = normalizePhone(body.phone) || '';
        const googleEmergencyPhone = normalizePhone(body.emergencyPhone) || '';
        let user = users.find((candidate) => candidate.email === verifiedEmail);
        if (!user) {
          const randomSecret = hashPassword(randomBytes(24).toString('hex'));
          user = {
            id: randomUUID(),
            name: verifiedName,
            email: verifiedEmail,
            phone: googlePhone,
            emergencyPhone: googleEmergencyPhone,
            provider: 'google',
            ...randomSecret,
            createdAt: new Date().toISOString(),
          };
          users.push(user);
          await saveUsers(dataFile, users);
        } else if ((googlePhone && !user.phone) || (googleEmergencyPhone && !user.emergencyPhone)) {
          if (googlePhone && !user.phone) user.phone = googlePhone;
          if (googleEmergencyPhone && !user.emergencyPhone) user.emergencyPhone = googleEmergencyPhone;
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

      if (request.method === 'POST' && url.pathname === '/api/metrics/visit') {
        const body = await readBody(request);
        const path = String(body.path || '/').slice(0, 120) || '/';
        const visitorId = String(body.visitorId || `anon-${randomUUID().slice(0, 8)}`).slice(0, 80);
        const ua = String(request.headers['user-agent'] || '').slice(0, 160);
        insertVisit.run(path, visitorId, ua, new Date().toISOString());
        const totals = db.prepare('SELECT COUNT(*) AS totalVisits, COUNT(DISTINCT visitor_id) AS uniqueVisitors FROM visits').get();
        json(response, 201, {
          ok: true,
          totalVisits: Number(totals?.totalVisits || 0),
          uniqueVisitors: Number(totals?.uniqueVisitors || 0),
        }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/admin/login') {
        const body = await readBody(request);
        const suppliedEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const suppliedPassword = typeof body.password === 'string' ? body.password : '';
        const adminAccount = suppliedEmail ? findAdminUser.get(suppliedEmail) : null;
        if (!adminAccount) {
          const totalAdmins = Number(db.prepare('SELECT COUNT(*) AS count FROM admin_users').get()?.count || 0);
          if (totalAdmins === 0 && !configuredAdminPassword) {
            json(response, 503, { error: 'ADMIN_PASSWORD must be configured in production.' }, cors);
            return;
          }
          json(response, 401, { error: 'Invalid administrator credentials.' }, cors);
          return;
        }
        if (!verifyPassword(suppliedPassword, adminAccount)) {
          json(response, 401, { error: 'Invalid administrator credentials.' }, cors);
          return;
        }
        const token = randomBytes(32).toString('hex');
        insertAdminSession.run(token, adminAccount.email, Date.now() + adminSessionLifetimeMs);
        const secure = process.env.AUTH_COOKIE_SECURE === 'true' ? '; Secure' : '';
        json(response, 200, {
          admin: { email: adminAccount.email, name: adminAccount.name, role: adminAccount.role },
        }, {
          ...cors,
          'Set-Cookie': `safara_admin_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(adminSessionLifetimeMs / 1000)}${secure}`,
        });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/api/admin/session') {
        const activeAdmin = requireAdminSession(request);
        if (!activeAdmin) {
          json(response, 401, { error: 'Administrator authentication required.' }, cors);
          return;
        }
        json(response, 200, {
          admin: { email: activeAdmin.email, name: activeAdmin.name, role: activeAdmin.role },
        }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/admin/change-password') {
        const activeAdmin = requireAdminSession(request);
        if (!activeAdmin) {
          json(response, 401, { error: 'Administrator authentication required.' }, cors);
          return;
        }
        const body = await readBody(request);
        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
        const record = findAdminUser.get(activeAdmin.email);
        if (!record || !verifyPassword(currentPassword, record)) {
          json(response, 401, { error: 'Current password is incorrect.' }, cors);
          return;
        }
        if (newPassword.length < 8 || newPassword.length > 128) {
          json(response, 400, { error: 'New password must be between 8 and 128 characters.' }, cors);
          return;
        }
        const nextCreds = hashPassword(newPassword);
        insertAdminUser.run(record.email, record.name, record.role, nextCreds.salt, nextCreds.passwordHash, record.createdAt);
        json(response, 200, { ok: true, message: 'Admin password updated securely.' }, cors);
        return;
      }

      if (request.method === 'GET' && url.pathname === '/api/admin/staff') {
        const activeAdmin = requireAdminSession(request);
        if (!activeAdmin) {
          json(response, 401, { error: 'Administrator authentication required.' }, cors);
          return;
        }
        json(response, 200, { staff: listAdminUsers.all() }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/admin/staff') {
        const activeAdmin = requireAdminSession(request);
        if (!activeAdmin || activeAdmin.role !== 'owner') {
          json(response, 403, { error: 'Only the SAFARA Owner account can add office team logins.' }, cors);
          return;
        }
        const body = await readBody(request);
        const staffName = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
        const staffEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const staffRole = typeof body.role === 'string' && ['office_ops', 'safety_desk'].includes(body.role) ? body.role : 'office_ops';
        const staffPassword = typeof body.password === 'string' ? body.password : '';
        if (staffName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffEmail)) {
          json(response, 400, { error: 'Enter a valid office member name and email.' }, cors);
          return;
        }
        if (staffPassword.length < 8 || staffPassword.length > 128) {
          json(response, 400, { error: 'Office password must be at least 8 characters.' }, cors);
          return;
        }
        if (findAdminUser.get(staffEmail)) {
          json(response, 409, { error: 'An office login with this email already exists.' }, cors);
          return;
        }
        const creds = hashPassword(staffPassword);
        insertAdminUser.run(staffEmail, staffName, staffRole, creds.salt, creds.passwordHash, new Date().toISOString());
        json(response, 201, { ok: true, staff: listAdminUsers.all() }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/admin/staff/remove') {
        const activeAdmin = requireAdminSession(request);
        if (!activeAdmin || activeAdmin.role !== 'owner') {
          json(response, 403, { error: 'Only the SAFARA Owner account can revoke office logins.' }, cors);
          return;
        }
        const body = await readBody(request);
        const targetEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        if (!targetEmail || targetEmail === activeAdmin.email) {
          json(response, 400, { error: 'Cannot remove your own active Owner account.' }, cors);
          return;
        }
        deleteAdminSessionsForEmail.run(targetEmail);
        deleteAdminUser.run(targetEmail);
        json(response, 200, { ok: true, staff: listAdminUsers.all() }, cors);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/admin/logout') {
        const token = parseCookies(request).safara_admin_session;
        if (token) deleteAdminSession.run(token);
        json(response, 200, { ok: true }, {
          ...cors,
          'Set-Cookie': 'safara_admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
        });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/api/admin/overview') {
        const activeAdmin = requireAdminSession(request);
        if (!activeAdmin) {
          json(response, 401, { error: 'Administrator authentication required.' }, cors);
          return;
        }

        const users = await loadUsers(dataFile);
        const customerRecords = users
          .map((u) => ({
            ...publicUser(u),
            provider: u.provider === 'google' ? 'google' : u.phone ? 'phone+password' : 'email+password',
          }))
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

        const activeSessionsRow = db.prepare('SELECT COUNT(*) AS count FROM sessions WHERE expires_at > ?').get(Date.now());
        const visitTotals = db.prepare('SELECT COUNT(*) AS totalVisits, COUNT(DISTINCT visitor_id) AS uniqueVisitors FROM visits').get();
        const todayPrefix = new Date().toISOString().slice(0, 10);
        const todayVisitsRow = db.prepare('SELECT COUNT(*) AS count FROM visits WHERE created_at LIKE ?').get(`${todayPrefix}%`);
        const visitsByPath = db.prepare('SELECT path, COUNT(*) AS count FROM visits GROUP BY path ORDER BY count DESC LIMIT 8').all();
        const recentVisits = db.prepare('SELECT path, visitor_id AS visitorId, created_at AS createdAt FROM visits ORDER BY id DESC LIMIT 20').all();

        let applications = {
          savedTripsTotal: 0,
          paymentOrdersTotal: 0,
          paidOrdersTotal: 0,
          pendingOrdersTotal: 0,
          revenueInr: 0,
          byDestination: [],
          recentTrips: [],
          recentOrders: [],
        };
        if (existsSync(smartPlanningDbPath)) {
          let planningDb;
          try {
            planningDb = new DatabaseSync(smartPlanningDbPath, { readOnly: true });
            const trips = planningDb.prepare('SELECT id, destination, payload_json, updated_at FROM saved_trips ORDER BY updated_at DESC').all();
            const orders = planningDb.prepare('SELECT order_id, amount_inr, currency, trip_id, gateway, status, created_at, verified_at FROM payment_orders ORDER BY created_at DESC').all();
            const destMap = new Map();
            for (const t of trips) {
              const dest = String(t.destination || 'Other');
              destMap.set(dest, (destMap.get(dest) || 0) + 1);
            }
            const paidOrders = orders.filter((o) => String(o.status).toLowerCase() === 'paid');
            applications = {
              savedTripsTotal: trips.length,
              paymentOrdersTotal: orders.length,
              paidOrdersTotal: paidOrders.length,
              pendingOrdersTotal: orders.length - paidOrders.length,
              revenueInr: paidOrders.reduce((sum, o) => sum + Number(o.amount_inr || 0), 0),
              byDestination: Array.from(destMap.entries()).map(([destination, count]) => ({ destination, count })).slice(0, 8),
              recentTrips: trips.slice(0, 12).map((t) => {
                let title = t.destination;
                try {
                  const parsed = JSON.parse(t.payload_json || '{}');
                  title = parsed.plan?.title || parsed.title || t.destination;
                } catch { /* ignore */ }
                return { id: t.id, destination: t.destination, title, updatedAt: t.updated_at };
              }),
              recentOrders: orders.slice(0, 12).map((o) => ({
                orderId: o.order_id,
                amountInr: Number(o.amount_inr || 0),
                currency: o.currency || 'INR',
                tripId: o.trip_id || '',
                gateway: o.gateway || 'upi',
                status: o.status || 'created',
                createdAt: o.created_at,
                verifiedAt: o.verified_at || null,
              })),
            };
          } catch {
            /* graceful fallback if db empty or busy */
          } finally {
            try { planningDb?.close(); } catch { /* ignore */ }
          }
        }

        let safety = {
          sosTotal: 0,
          sosActive: 0,
          incidentsTotal: 0,
          trustedContactsTotal: 0,
          routeAlertsTotal: 0,
          trackingSessionsTotal: 0,
          trackingActive: 0,
          checkInsTotal: 0,
          auditLogsTotal: 0,
          recentSos: [],
          recentIncidents: [],
        };
        try {
          const rawSafety = JSON.parse(await readFile(safetyDataFile, 'utf8'));
          const sosEvents = Array.isArray(rawSafety.sosEvents) ? rawSafety.sosEvents : [];
          const incidents = Array.isArray(rawSafety.incidents) ? rawSafety.incidents : [];
          const contacts = Array.isArray(rawSafety.contacts) ? rawSafety.contacts : [];
          const routeAlerts = Array.isArray(rawSafety.routeAlerts) ? rawSafety.routeAlerts : [];
          const tracking = Array.isArray(rawSafety.trackingSessions) ? rawSafety.trackingSessions : [];
          const checkIns = Array.isArray(rawSafety.checkIns) ? rawSafety.checkIns : [];
          const audit = Array.isArray(rawSafety.audit) ? rawSafety.audit : [];
          safety = {
            sosTotal: sosEvents.length,
            sosActive: sosEvents.filter((e) => !e.status || e.status === 'active' || e.status === 'triggered').length,
            incidentsTotal: incidents.length,
            trustedContactsTotal: contacts.length,
            routeAlertsTotal: routeAlerts.length,
            trackingSessionsTotal: tracking.length,
            trackingActive: tracking.filter((s) => s.active !== false && s.status !== 'stopped').length,
            checkInsTotal: checkIns.length,
            auditLogsTotal: audit.length,
            recentSos: sosEvents.slice(-10).reverse().map((e) => ({
              id: e.id || 'sos',
              trigger: e.trigger || e.source || 'manual',
              status: e.status || 'active',
              location: e.location?.label || e.area || 'GPS Recorded',
              createdAt: e.createdAt || e.timestamp || '',
            })),
            recentIncidents: incidents.slice(-10).reverse().map((i) => ({
              id: i.id || 'inc',
              category: i.category || i.type || 'Safety Report',
              severity: i.severity || 'medium',
              location: i.location || i.area || 'India',
              createdAt: i.createdAt || i.timestamp || '',
            })),
          };
        } catch {
          /* Safety store optional if untouched */
        }

        // 7-day trend aggregation across visits, signups, bookings, and safety events
        const days = [];
        for (let offset = 6; offset >= 0; offset -= 1) {
          const d = new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
          days.push({
            date: d,
            label: d.slice(5),
            visits: 0,
            customers: 0,
            applications: 0,
            safetyEvents: 0,
          });
        }
        const dayIndex = new Map(days.map((d) => [d.date, d]));
        for (const v of db.prepare('SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count FROM visits GROUP BY day').all()) {
          if (dayIndex.has(v.day)) dayIndex.get(v.day).visits = Number(v.count || 0);
        }
        for (const c of customerRecords) {
          const d = String(c.createdAt || '').slice(0, 10);
          if (dayIndex.has(d)) dayIndex.get(d).customers += 1;
        }
        for (const t of applications.recentTrips) {
          const d = String(t.updatedAt || '').slice(0, 10);
          if (dayIndex.has(d)) dayIndex.get(d).applications += 1;
        }
        for (const o of applications.recentOrders) {
          const d = String(o.createdAt || '').slice(0, 10);
          if (dayIndex.has(d)) dayIndex.get(d).applications += 1;
        }
        for (const s of [...safety.recentSos, ...safety.recentIncidents]) {
          const d = String(s.createdAt || '').slice(0, 10);
          if (dayIndex.has(d)) dayIndex.get(d).safetyEvents += 1;
        }

        json(response, 200, {
          generatedAt: new Date().toISOString(),
          admin: { email: activeAdmin.email, name: activeAdmin.name, role: activeAdmin.role },
          officeStaff: listAdminUsers.all(),
          visitors: {
            totalVisits: Number(visitTotals?.totalVisits || 0),
            uniqueVisitors: Number(visitTotals?.uniqueVisitors || 0),
            todayVisits: Number(todayVisitsRow?.count || 0),
            byPath: visitsByPath.map((r) => ({ path: r.path, count: Number(r.count || 0) })),
            recentVisits,
          },
          customers: {
            total: customerRecords.length,
            withPhone: customerRecords.filter((c) => Boolean(c.phone && c.phone !== 'Not provided')).length,
            googleAccounts: customerRecords.filter((c) => c.provider === 'google').length,
            activeSessions: Number(activeSessionsRow?.count || 0),
            records: customerRecords,
          },
          applications,
          safety,
          chartSeries: days,
        }, cors);
        return;
      }

      json(response, 404, { error: 'Not found.' }, cors);
    } catch (error) {
      console.error('[SAFARA Auth]', error);
      json(response, 500, { error: 'Authentication service error.' }, cors);
    }
  });
  server.headersTimeout = 10_000;
  server.requestTimeout = 15_000;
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
