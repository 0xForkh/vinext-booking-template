import Database from "better-sqlite3";
import { readFileSync } from "fs";
import { resolve } from "path";

/**
 * Minimal D1Database mock backed by better-sqlite3 (in-memory).
 * Implements the subset of D1 API used by our lib code.
 */
export function createMockD1(): D1Database {
  const sqlite = new Database(":memory:");
  sqlite.pragma("journal_mode = WAL");

  return {
    prepare(sql: string) {
      return createStatement(sqlite, sql);
    },
    batch: async (stmts: D1PreparedStatement[]) => {
      return stmts.map((s) => (s as ReturnType<typeof createStatement>)._runSync());
    },
    exec: async (sql: string) => {
      sqlite.exec(sql);
      return { count: 0, duration: 0 };
    },
    dump: async () => new ArrayBuffer(0),
  } as unknown as D1Database;
}

function createStatement(sqlite: Database.Database, sql: string) {
  let bindings: unknown[] = [];

  const stmt = {
    bind(...args: unknown[]) {
      bindings = args;
      return stmt;
    },
    async first<T = Record<string, unknown>>(col?: string): Promise<T | null> {
      const prepared = sqlite.prepare(sql);
      const row = prepared.get(...bindings) as Record<string, unknown> | undefined;
      if (!row) return null;
      if (col) return (row[col] ?? null) as T;
      return row as T;
    },
    async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
      const prepared = sqlite.prepare(sql);
      const rows = prepared.all(...bindings) as T[];
      return {
        results: rows,
        success: true,
        meta: { duration: 0, last_row_id: null, changes: null, served_by: "", rows_read: 0, rows_written: 0 },
      } as D1Result<T>;
    },
    async run(): Promise<D1Result> {
      return stmt._runSync();
    },
    _runSync(): D1Result {
      const prepared = sqlite.prepare(sql);
      const info = prepared.run(...bindings);
      return {
        results: [],
        success: true,
        meta: {
          duration: 0,
          last_row_id: info.lastInsertRowid as number,
          changes: info.changes,
          served_by: "",
          rows_read: 0,
          rows_written: 0,
        },
      } as D1Result;
    },
  };

  return stmt;
}

/**
 * Initialize the mock environment: set up D1, run schema, inject env globals.
 */
export function initTestEnv() {
  const db = createMockD1();

  const schema = readFileSync(resolve(import.meta.dirname, "..", "db", "schema.sql"), "utf-8");
  const statements = schema
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // Execute schema synchronously using the underlying better-sqlite3
  const sqliteDb = new Database(":memory:");
  sqliteDb.pragma("journal_mode = WAL");
  for (const sql of statements) {
    sqliteDb.prepare(sql).run();
  }

  // Build a proper mock D1 using this initialized DB
  const mockDb = createMockD1FromSqlite(sqliteDb);

  const env = {
    BOOKING_DB: mockDb,
    BUSINESS_NAME: "Test Business",
    BUSINESS_EMAIL: "test@example.com",
    BUSINESS_PHONE: "+1234567890",
    BUSINESS_ADDRESS: "123 Test St",
    BUSINESS_TIMEZONE: "UTC",
    ADMIN_PASSWORD: "testpass",
    SMTP_HOST: "",
    SMTP_PORT: "587",
    SMTP_USER: "",
    SMTP_PASS: "",
    FROM_EMAIL: "noreply@test.com",
  };

  (globalThis as Record<string, unknown>).__env = env;
  return { db: mockDb, env, sqliteDb };
}

function createMockD1FromSqlite(sqlite: Database.Database): D1Database {
  return {
    prepare(sql: string) {
      return createStatement(sqlite, sql);
    },
    batch: async (stmts: D1PreparedStatement[]) => {
      return stmts.map((s) => (s as ReturnType<typeof createStatement>)._runSync());
    },
    exec: async (sql: string) => {
      sqlite.exec(sql);
      return { count: 0, duration: 0 };
    },
    dump: async () => new ArrayBuffer(0),
  } as unknown as D1Database;
}
