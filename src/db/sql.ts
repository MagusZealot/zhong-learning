import initSqlJs from "sql.js/dist/sql-wasm-inline.js";
import { Database as SqlDatabase, type BindParams } from "sql.js";

export type Database = SqlDatabase;

let dbPromise: Promise<Database> | null = null;

export async function openDb(initBytes?: Uint8Array): Promise<Database> {
  if (!dbPromise) {
    const SQL = await initSqlJs();
    dbPromise = Promise.resolve(
      initBytes ? new SQL.Database(initBytes) : new SQL.Database()
    );
  }
  return dbPromise;
}

export async function query(
  db: Database,
  sql: string,
  params: BindParams = []
): Promise<Record<string, unknown>[]> {
  const results = db.exec(sql, params);
  return results.flatMap((r) =>
    r.values.map((vals) =>
      Object.fromEntries(r.columns.map((c, i) => [c, vals[i]]))
    )
  );
}

export async function exec(
  db: Database,
  sql: string,
  params: BindParams = []
): Promise<void> {
  db.run(sql, params);
}
