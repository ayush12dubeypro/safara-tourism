import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const defaultDbPath = resolve(dir, '..', 'data', 'smart-planning.db');

export function createPlanningStore(dbPath = process.env.SMART_PLANNING_DB_FILE || defaultDbPath) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_trips (
      id TEXT PRIMARY KEY,
      destination TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payment_orders (
      order_id TEXT PRIMARY KEY,
      idempotency_key TEXT UNIQUE,
      amount_inr INTEGER NOT NULL,
      currency TEXT NOT NULL,
      trip_id TEXT,
      gateway TEXT NOT NULL,
      status TEXT NOT NULL,
      upi_intent TEXT,
      payment_id TEXT,
      created_at TEXT NOT NULL,
      verified_at TEXT
    );
  `);

  const sandboxSecret = process.env.RAZORPAY_KEY_SECRET || process.env.PAYMENT_SANDBOX_SECRET || 'safara-free-sandbox-secret';

  return {
    listTrips() {
      return db
        .prepare('SELECT id, destination, payload_json, updated_at FROM saved_trips ORDER BY updated_at DESC')
        .all()
        .map((row) => ({
          id: row.id,
          destination: row.destination,
          updatedAt: row.updated_at,
          ...JSON.parse(row.payload_json),
        }));
    },
    saveTrip(trip) {
      const id = String(trip.id || `SFR-${randomUUID().slice(0, 8).toUpperCase()}`);
      const destination = String(trip.plan?.destination || trip.destination || 'Goa');
      const updatedAt = new Date().toISOString();
      db.prepare('INSERT OR REPLACE INTO saved_trips (id, destination, payload_json, updated_at) VALUES (?, ?, ?, ?)')
        .run(id, destination, JSON.stringify({ ...trip, id }), updatedAt);
      return { id, destination, updatedAt };
    },
    createPaymentOrder({ amountInr, tripId = '', idempotencyKey = '' }) {
      if (idempotencyKey) {
        const existing = db.prepare('SELECT * FROM payment_orders WHERE idempotency_key = ?').get(idempotencyKey);
        if (existing) return existing;
      }
      const orderId = `order_${randomUUID().replace(/-/g, '').slice(0, 14)}`;
      const gateway = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? 'razorpay' : 'upi_test';
      const upiVpa = process.env.SAFARA_UPI_VPA || 'safara@upi';
      const upiIntent = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=SAFARA%20Tourism&am=${amountInr}&cu=INR&tr=${orderId}`;
      const createdAt = new Date().toISOString();
      db.prepare(
        `INSERT INTO payment_orders (order_id, idempotency_key, amount_inr, currency, trip_id, gateway, status, upi_intent, created_at)
         VALUES (?, ?, ?, 'INR', ?, ?, 'created', ?, ?)`
      ).run(orderId, idempotencyKey || null, amountInr, tripId, gateway, upiIntent, createdAt);
      return db.prepare('SELECT * FROM payment_orders WHERE order_id = ?').get(orderId);
    },
    signTestPayment(orderId, paymentId) {
      return createHmac('sha256', sandboxSecret).update(`${orderId}|${paymentId}`).digest('hex');
    },
    verifyPayment({ orderId, paymentId, signature }) {
      const order = db.prepare('SELECT * FROM payment_orders WHERE order_id = ?').get(orderId);
      if (!order) return { ok: false, status: 404, message: 'Payment order not found.' };
      const expected = createHmac('sha256', sandboxSecret).update(`${orderId}|${paymentId}`).digest('hex');
      const a = Buffer.from(expected, 'utf8');
      const b = Buffer.from(String(signature || ''), 'utf8');
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return { ok: false, status: 400, message: 'Invalid payment signature.' };
      }
      const nextStatus = order.gateway === 'razorpay' ? 'paid' : 'paid_test';
      const verifiedAt = new Date().toISOString();
      db.prepare('UPDATE payment_orders SET status = ?, payment_id = ?, verified_at = ? WHERE order_id = ?')
        .run(nextStatus, paymentId, verifiedAt, orderId);
      return {
        ok: true,
        order: db.prepare('SELECT * FROM payment_orders WHERE order_id = ?').get(orderId),
      };
    },
    getOrder(orderId) {
      return db.prepare('SELECT * FROM payment_orders WHERE order_id = ?').get(orderId) || null;
    },
    close() {
      db.close();
    },
  };
}
