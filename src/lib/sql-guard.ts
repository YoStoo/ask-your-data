const FORBIDDEN =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|TRUNCATE|GRANT|REVOKE|REPLACE\s+INTO|LOAD_EXTENSION)\b/i;

export type GuardResult =
  | { ok: true; sql: string }
  | { ok: false; reason: string };

function stripComments(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .trim();
}

function stripStrings(sql: string): string {
  return sql.replace(/'(?:''|[^'])*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""');
}

export function guardSelect(rawSql: string, maxRows: number): GuardResult {
  if (!rawSql || !rawSql.trim()) {
    return { ok: false, reason: "The model did not return a SQL query." };
  }

  let sql = stripComments(rawSql).replace(/;+\s*$/g, "").trim();
  if (!sql) {
    return { ok: false, reason: "The model did not return a SQL query." };
  }

  const withoutStrings = stripStrings(sql);
  if (withoutStrings.includes(";")) {
    return { ok: false, reason: "Only one SELECT statement is allowed." };
  }

  const first = withoutStrings.trim().split(/\s+/)[0]?.toUpperCase();
  if (first !== "SELECT" && first !== "WITH") {
    return { ok: false, reason: "Only read-only SELECT queries are allowed." };
  }

  if (FORBIDDEN.test(withoutStrings)) {
    return { ok: false, reason: "That query would change data or is not a plain SELECT." };
  }

  sql = `SELECT * FROM (${sql}) AS guarded_result LIMIT ${maxRows}`;
  return { ok: true, sql };
}

export function looksLikeWriteRequest(question: string): boolean {
  return /\b(delete|drop|truncate|insert|update|alter|attach|detach|replace into|create table|pragma)\b/i.test(
    question,
  );
}
