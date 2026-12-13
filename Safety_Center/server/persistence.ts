import fs from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';

export type RecordValue = Record<string, any>;

export interface Store {
  contacts: RecordValue[];
  sosEvents: RecordValue[];
  trackingSessions: RecordValue[];
  shares: RecordValue[];
  checkIns: RecordValue[];
  checkInSchedules: RecordValue[];
  routeAlerts: RecordValue[];
  notificationSubscriptions: RecordValue[];
  incidents: RecordValue[];
  evidence: RecordValue[];
  audit: RecordValue[];
  idempotency: Record<string, { resource: string; id: string }>;
}

export const emptyStore = (): Store => ({
  contacts: [], sosEvents: [], trackingSessions: [], shares: [], checkIns: [],
  checkInSchedules: [], routeAlerts: [], notificationSubscriptions: [], incidents: [], evidence: [], audit: [], idempotency: {},
});

export interface Persistence {
  readonly provider: 'json' | 'postgresql';
  load(): Promise<Store>;
  save(store: Store): Promise<void>;
  close(): Promise<void>;
}

class JsonPersistence implements Persistence {
  readonly provider = 'json' as const;
  private writing = Promise.resolve();
  constructor(private readonly file: string) {}
  async load() {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    try { return { ...emptyStore(), ...JSON.parse(await fs.readFile(this.file, 'utf8')) } as Store; }
    catch (error: any) {
      if (error.code !== 'ENOENT') throw error;
      const value = emptyStore(); await this.save(value); return value;
    }
  }
  save(store: Store) {
    const snapshot = JSON.stringify(store, null, 2);
    this.writing = this.writing.then(async () => {
      const temporary = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(temporary, snapshot, { mode: 0o600 });
      await fs.rename(temporary, this.file);
    });
    return this.writing;
  }
  async close() { await this.writing; }
}

class PostgresPersistence implements Persistence {
  readonly provider = 'postgresql' as const;
  private readonly pool: Pool;
  private writing = Promise.resolve();
  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString, max: Number(process.env.DATABASE_POOL_SIZE || 10), ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' } });
  }
  async load() {
    await this.pool.query(`CREATE TABLE IF NOT EXISTS safara_safety_state (
      id smallint PRIMARY KEY CHECK (id = 1), payload jsonb NOT NULL,
      schema_version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    const result = await this.pool.query<{ payload: Store }>('SELECT payload FROM safara_safety_state WHERE id = 1');
    if (result.rowCount) return { ...emptyStore(), ...result.rows[0].payload };
    const value = emptyStore();
    await this.pool.query('INSERT INTO safara_safety_state (id, payload) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING', [JSON.stringify(value)]);
    return value;
  }
  save(store: Store) {
    const snapshot = JSON.stringify(store);
    this.writing = this.writing.then(async () => {
      await this.pool.query('UPDATE safara_safety_state SET payload = $1::jsonb, updated_at = now() WHERE id = 1', [snapshot]);
    });
    return this.writing;
  }
  async close() { await this.writing; await this.pool.end(); }
}

export function createPersistence(dataFile: string): Persistence {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return new PostgresPersistence(url);
  if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is required in production.');
  return new JsonPersistence(dataFile);
}
