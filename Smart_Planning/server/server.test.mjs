import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('Smart Planning SQLite trips and UPI/Razorpay test payment flow', async (context) => {
  const dir = await mkdtemp(join(tmpdir(), 'safara-planning-'));
  process.env.SMART_PLANNING_DB_FILE = join(dir, 'planning.db');

  const { app } = await import('./app.js');
  const { closePlanningStore } = await import('./routes/api.js');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    closePlanningStore();
    await rm(dir, { recursive: true, force: true });
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const saveTrip = await fetch(`${baseUrl}/api/trips`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 'SFR-TEST-1', plan: { destination: 'Goa', mode: 'safety' }, budget: 25000 }),
  });
  assert.equal(saveTrip.status, 201);

  const listTrips = await fetch(`${baseUrl}/api/trips`);
  assert.equal(listTrips.status, 200);
  const tripsBody = await listTrips.json();
  assert.equal(tripsBody.storage, 'sqlite');
  assert.equal(tripsBody.trips[0].id, 'SFR-TEST-1');

  const orderRes = await fetch(`${baseUrl}/api/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-pay-1' },
    body: JSON.stringify({ amountInr: 1499, tripId: 'SFR-TEST-1' }),
  });
  assert.equal(orderRes.status, 201);
  const orderBody = await orderRes.json();
  assert.equal(orderBody.order.amount_inr, 1499);
  assert.match(orderBody.order.upi_intent, /^upi:\/\/pay\?/);

  const verifyFail = await fetch(`${baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: orderBody.order.order_id, paymentId: 'pay_test_001', signature: 'bad-sig' }),
  });
  assert.equal(verifyFail.status, 400);

  const verifyOk = await fetch(`${baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: orderBody.order.order_id,
      paymentId: 'pay_test_001',
      signature: orderBody.testHelperSignature,
    }),
  });
  assert.equal(verifyOk.status, 200);
  assert.equal((await verifyOk.json()).order.status, 'paid_test');
});

test('Location-aware nearby landmarks, stations, and Haversine distance calculation', async () => {
  const { haversineKm, findNearbyRecommendations } = await import('./services/nearby.js');
  const km = haversineKm(18.9432, 72.8235, 18.9322, 72.8264); // Marine Drive to Churchgate area
  assert.ok(km > 1 && km < 2, `Expected ~1.2 km, got ${km}`);

  const fakeFetcher = async (url) => {
    if (url.includes('nominatim')) return [{ display_name: 'Marine Drive, Mumbai, Maharashtra', lat: '18.9432', lon: '72.8235' }];
    if (url.includes('wikipedia')) return { query: { geosearch: [{ title: 'Girgaum Chowpatty', dist: 1400, lat: 18.9543, lon: 72.8129 }, { title: 'Gateway of India', dist: 2400, lat: 18.922, lon: 72.8347 }] } };
    return { elements: [{ lat: 18.9355, lon: 72.8273, tags: { name: 'Churchgate', railway: 'station' } }, { lat: 18.9441, lon: 72.8279, tags: { name: 'Marine Lines', railway: 'station' } }] };
  };

  const nearby = await findNearbyRecommendations({ query: 'Marine Drive, Mumbai', radiusKm: 5 }, fakeFetcher);
  assert.equal(nearby.ok, true);
  assert.equal(nearby.famousPlaces[0].name, 'Girgaum Chowpatty');
  assert.equal(nearby.famousPlaces[0].distanceKm, 1.4);
  assert.equal(nearby.nearbyStations[0].name, 'Marine Lines');
  assert.ok(nearby.nearbyStations[0].distanceKm < 1);
  assert.equal(nearby.stateGuide.state, 'Maharashtra');
  assert.ok(nearby.stateGuide.famousFood.includes('Vada Pav'));
  assert.equal(nearby.dangerZone.isDangerZone, false);

  const dangerCheck = await findNearbyRecommendations(
    {
      query: 'Marine Drive, Mumbai',
      radiusKm: 5,
      safetyAlerts: [{ title: 'Flooded coastal road', severity: 'high', latitude: 18.944, longitude: 72.824 }],
    },
    fakeFetcher,
  );
  assert.equal(dangerCheck.dangerZone.isDangerZone, true);
  assert.match(dangerCheck.dangerZone.recommendation, /do not travel here/i);
});

test('Partner price comparison highlights cheapest option and affiliate-safe MakeMyTrip/Booking.com redirect', async (context) => {
  const { app } = await import('./app.js');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  });
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}/api/compare/hotels?city=Goa`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.ok(body.comparisons.some((c) => c.name.includes('MakeMyTrip')));
  assert.ok(body.comparisons.some((c) => c.name.includes('Booking.com')));
  assert.equal(body.comparisons[0].isCheapest, true);
  assert.match(body.comparisons[0].redirectUrl, /utm_source=safara/);
});
