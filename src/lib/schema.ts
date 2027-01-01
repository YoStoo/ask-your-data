export const AS_OF_DATE = "2027-01-01";
export const LAST_QUARTER_START = "2026-10-01";
export const LAST_QUARTER_END = "2026-12-31";
export const MODEL_ID = "claude-sonnet-5-6";
export const MAX_ROWS = 100;
export const QUERY_TIMEOUT_MS = 2500;
export const MAX_QUESTION_CHARS = 500;

export const SCHEMA_TEXT = `
Database: sample online store, snapshot date ${AS_OF_DATE}.
"Last quarter" means ${LAST_QUARTER_START} through ${LAST_QUARTER_END}.
"This year" and "2026" mean calendar year 2026 unless the question names another year.
Dates are ISO text, YYYY-MM-DD. Compare them as text.

warehouses(warehouse_id, name, city, state, region)
  Four distribution centers: Indianapolis DC, Reno DC, Atlanta DC, Newark DC.

products(product_id, sku, name, category, unit_price, unit_cost)
  Categories: Kitchen, Outdoor, Bedding, Storage, Lighting, Office.

customers(customer_id, full_name, email, city, state, segment, signup_date)
  state is a two-letter code such as IN or NC.
  segment is consumer, small_business, or wholesale.

orders(order_id, customer_id, order_date, status, channel)
  status is placed, shipped, delivered, cancelled, or returned.
  In this snapshot, status is cancelled, returned, shipped, or delivered.
  channel is web, mobile, or marketplace.

order_items(order_item_id, order_id, product_id, quantity, unit_price)
  unit_price is the price charged on that line. Revenue for a line is quantity * unit_price.
  Revenue questions should exclude cancelled orders unless the question asks about cancelled orders.
  Returned orders still count as sales unless the question asks to exclude returns.

inventory(warehouse_id, product_id, quantity_on_hand, reorder_point)
  A row is below reorder point when quantity_on_hand < reorder_point.

shipments(shipment_id, order_id, warehouse_id, carrier, shipped_date, promised_date, delivered_date, status)
  One shipment per non-cancelled order.
  carrier is UPS, FedEx, USPS, or OnTrac.
  status is in_transit, late, or delivered.
  A shipment is late when delivered_date > promised_date,
  or when delivered_date is null and promised_date < '${AS_OF_DATE}'.
  A shipment is on time when delivered_date is not null and delivered_date <= promised_date.
  Last quarter for shipments uses promised_date unless the question names another date.
`.trim();

export const EXAMPLE_QUESTIONS = [
  "Which 5 products had the most late shipments last quarter?",
  "What was total revenue in 2026?",
  "Which warehouse shipped the most orders last quarter?",
  "Which products are below reorder point?",
  "Which carrier has the highest late delivery rate?",
  "How many orders came from the mobile channel in Q4 2026?",
];
