import { constants, DatabaseSync } from "node:sqlite";
import path from "node:path";
import { MAX_ROWS, QUERY_TIMEOUT_MS } from "./schema";
import { guardSelect } from "./sql-guard";

export type QueryResult = {
  columns: string[];
  rows: Record<string, string | number | null>[];
  sql: string;
  truncated: boolean;
};

const ALLOWED = new Set<number>([
  constants.SQLITE_SELECT,
  constants.SQLITE_READ,
  constants.SQLITE_FUNCTION,
  constants.SQLITE_RECURSIVE,
]);

function dbPath(): string {
  return path.join(process.cwd(), "data", "store.sqlite");
}

function openReadonly(): DatabaseSync {
  const db = new DatabaseSync(dbPath(), { readOnly: true });
  db.enableDefensive(true);
  db.setAuthorizer((action) => (ALLOWED.has(action) ? constants.SQLITE_OK : constants.SQLITE_DENY));
  return db;
}

function runOnce(sql: string): QueryResult {
  const db = openReadonly();
  try {
    const statement = db.prepare(sql);
    const rows = statement.all() as Record<string, string | number | null>[];
    const columns = rows.length > 0 ? Object.keys(rows[0]) : statement.columns().map((column) => column.name);
    return {
      columns,
      rows: rows.slice(0, MAX_ROWS),
      sql,
      truncated: rows.length >= MAX_ROWS,
    };
  } finally {
    db.close();
  }
}

export async function runReadonlyQuery(rawSql: string): Promise<QueryResult> {
  const guarded = guardSelect(rawSql, MAX_ROWS);
  if (!guarded.ok) {
    throw new Error(guarded.reason);
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => runOnce(guarded.sql)),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("The query took too long and was stopped.")), QUERY_TIMEOUT_MS);
      }),
    ]);
    return result;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function readOnlyWriteProbe(): { blocked: boolean; detail: string } {
  const db = openReadonly();
  try {
    db.exec("DELETE FROM orders");
    return { blocked: false, detail: "A write was allowed." };
  } catch (error) {
    return { blocked: true, detail: error instanceof Error ? error.message : "Write blocked." };
  } finally {
    db.close();
  }
}
