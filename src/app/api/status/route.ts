import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { connection } from "next/server";
import { hasClaudeKey } from "@/lib/claude";
import { AS_OF_DATE } from "@/lib/schema";

export async function GET() {
  await connection();
  const db = new DatabaseSync(path.join(process.cwd(), "data", "store.sqlite"), { readOnly: true });
  try {
    const counts = {
      customers: db.prepare("SELECT COUNT(*) AS n FROM customers").get() as { n: number },
      orders: db.prepare("SELECT COUNT(*) AS n FROM orders").get() as { n: number },
      products: db.prepare("SELECT COUNT(*) AS n FROM products").get() as { n: number },
      shipments: db.prepare("SELECT COUNT(*) AS n FROM shipments").get() as { n: number },
    };
    return Response.json({
      claudeReady: hasClaudeKey(),
      asOf: AS_OF_DATE,
      counts: {
        customers: counts.customers.n,
        orders: counts.orders.n,
        products: counts.products.n,
        shipments: counts.shipments.n,
      },
    });
  } finally {
    db.close();
  }
}
