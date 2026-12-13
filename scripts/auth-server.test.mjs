import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createAuthServer } from './auth-server.mjs';

test('registers, verifies and protects a SAFARA user session', async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'safara-auth-'));
  const dataFile = join(directory, 'users.json');
  const server = createAuthServer({ dataFile });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(async () => {
    if (server.listening) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
    await rm(directory, { recursive: true, force: true });
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const unauthorized = await fetch(`${baseUrl}/api/auth/session`);
  assert.equal(unauthorized.status, 401);

  const registration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test Traveller', email: 'traveller@example.com', password: 'SafePass123!' }),
  });
  assert.equal(registration.status, 201);
  assert.equal((await registration.json()).user.name, 'Test Traveller');

  const storedUsers = JSON.parse(await readFile(dataFile, 'utf8'));
  assert.equal(storedUsers.length, 1);
  assert.equal(storedUsers[0].name, 'Test Traveller');
  assert.equal(storedUsers[0].password, undefined);
  assert.notEqual(storedUsers[0].passwordHash, 'SafePass123!');

  const duplicate = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Another Name', email: 'traveller@example.com', password: 'SafePass123!' }),
  });
  assert.equal(duplicate.status, 409);

  const rejectedLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'traveller@example.com', password: 'wrong-password' }),
  });
  assert.equal(rejectedLogin.status, 401);

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'traveller@example.com', password: 'SafePass123!' }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /safara_session=/);

  const session = await fetch(`${baseUrl}/api/auth/session`, { headers: { cookie } });
  assert.equal(session.status, 200);
  assert.equal((await session.json()).user.name, 'Test Traveller');

  const googleRes = await fetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Ayush Dubey', email: 'ayush.google@gmail.com' }),
  });
  assert.equal(googleRes.status, 200);
  const googleCookie = googleRes.headers.get('set-cookie');
  assert.match(googleCookie, /safara_session=/);
  const googleSession = await fetch(`${baseUrl}/api/auth/session`, { headers: { cookie: googleCookie } });
  assert.equal(googleSession.status, 200);
  assert.equal((await googleSession.json()).user.name, 'Ayush Dubey');

  // Verify SQLite session persistence across server restarts
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
  const restartedServer = createAuthServer({ dataFile });
  await new Promise((resolve) => restartedServer.listen(0, '127.0.0.1', resolve));
  try {
    const restartedPort = restartedServer.address().port;
    const persistedSession = await fetch(`http://127.0.0.1:${restartedPort}/api/auth/session`, { headers: { cookie } });
    assert.equal(persistedSession.status, 200);
    assert.equal((await persistedSession.json()).user.name, 'Test Traveller');
  } finally {
    restartedServer.closeAllConnections?.();
    await new Promise((resolve) => restartedServer.close(resolve));
  }
});
