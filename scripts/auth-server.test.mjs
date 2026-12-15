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
    body: JSON.stringify({ name: 'Test Traveller', email: 'traveller@example.com', phone: '9876543210', password: 'SafePass123!' }),
  });
  assert.equal(registration.status, 201);
  const regJson = await registration.json();
  assert.equal(regJson.user.name, 'Test Traveller');
  assert.equal(regJson.user.phone, '+919876543210');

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

  const profileRes = await fetch(`${baseUrl}/api/auth/profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify({
      homeLocation: 'Mumbai, Maharashtra',
      bloodGroup: 'O+',
      emergencyContactName: 'Parent',
      emergencyPhone: '9811122334',
    }),
  });
  assert.equal(profileRes.status, 200);
  const profileJson = await profileRes.json();
  assert.equal(profileJson.user.homeLocation, 'Mumbai, Maharashtra');
  assert.equal(profileJson.user.bloodGroup, 'O+');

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

    // Verify visitor beacon + separate owner/admin login & overview isolation
    const unauthOverview = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/overview`, { headers: { cookie } });
    assert.equal(unauthOverview.status, 401);

    const visitRes = await fetch(`http://127.0.0.1:${restartedPort}/api/metrics/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: '/dashboard', visitorId: 'visitor-test-1' }),
    });
    assert.equal(visitRes.status, 201);
    assert.equal((await visitRes.json()).totalVisits, 1);

    const badAdmin = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@safara.app', password: 'wrong' }),
    });
    assert.equal(badAdmin.status, 401);

    const adminLogin = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@safara.app', password: 'SafaraOwner@2026' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.headers.get('set-cookie');
    assert.match(adminCookie, /safara_admin_session=/);

    const overviewRes = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/overview`, { headers: { cookie: adminCookie } });
    assert.equal(overviewRes.status, 200);
    const overview = await overviewRes.json();
    assert.equal(overview.visitors.totalVisits, 1);
    assert.equal(overview.customers.total, 2);
    assert.equal(overview.customers.records[0].passwordHash, undefined);
    assert.equal(typeof overview.safety.sosTotal, 'number');
    assert.ok(overview.safety.sosTotal >= 0);

    // Verify Owner password change and Office Staff RBAC isolation
    const changePw = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ currentPassword: 'SafaraOwner@2026', newPassword: 'NewOwnerStrong#2026' }),
    });
    assert.equal(changePw.status, 200);

    const oldLogin = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@safara.app', password: 'SafaraOwner@2026' }),
    });
    assert.equal(oldLogin.status, 401);

    const addStaff = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/staff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ name: 'Office Desk Member', email: 'desk@safara.app', role: 'office_ops', password: 'OfficePass#2026' }),
    });
    assert.equal(addStaff.status, 201);

    const staffLogin = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'desk@safara.app', password: 'OfficePass#2026' }),
    });
    assert.equal(staffLogin.status, 200);
    const staffCookie = staffLogin.headers.get('set-cookie');

    const revokeStaff = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/staff/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ email: 'desk@safara.app' }),
    });
    assert.equal(revokeStaff.status, 200);

    const revokedCheck = await fetch(`http://127.0.0.1:${restartedPort}/api/admin/session`, { headers: { cookie: staffCookie } });
    assert.equal(revokedCheck.status, 401);
  } finally {
    restartedServer.closeAllConnections?.();
    await new Promise((resolve) => restartedServer.close(resolve));
  }
});
