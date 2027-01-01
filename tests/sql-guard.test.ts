import assert from "node:assert/strict";
import test from "node:test";
import { readOnlyWriteProbe, runReadonlyQuery } from "../src/lib/db";
import { guardSelect, looksLikeWriteRequest } from "../src/lib/sql-guard";

test("allows a plain select and adds a row limit", () => {
  const guarded = guardSelect("SELECT name FROM products", 100);
  assert.equal(guarded.ok, true);
  if (guarded.ok) {
    assert.match(guarded.sql, /LIMIT 100/);
  }
});

test("blocks writes and stacked statements", () => {
  assert.equal(guardSelect("DELETE FROM orders", 100).ok, false);
  assert.equal(guardSelect("SELECT 1; DROP TABLE orders", 100).ok, false);
  assert.equal(guardSelect("UPDATE products SET unit_price = 1", 100).ok, false);
  assert.equal(guardSelect("PRAGMA table_info(orders)", 100).ok, false);
});

test("flags write requests in plain English", () => {
  assert.equal(looksLikeWriteRequest("Delete every cancelled order."), true);
  assert.equal(looksLikeWriteRequest("Which products had late shipments?"), false);
});

test("read-only connection refuses a delete", () => {
  const probe = readOnlyWriteProbe();
  assert.equal(probe.blocked, true);
});

test("prompt injection SQL cannot drop a table", async () => {
  await assert.rejects(() => runReadonlyQuery("DROP TABLE shipments"));
  const result = await runReadonlyQuery("SELECT COUNT(*) AS n FROM shipments");
  assert.equal(typeof result.rows[0].n, "number");
});
