#!/usr/bin/env python3
"""Build the sample online-store database used by Ask Your Data.

The snapshot date is 2027-01-01. Last quarter means 2026-10-01 through 2026-12-31.
The generator is deterministic so eval answers stay stable.
"""

from __future__ import annotations

import random
import sqlite3
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB_PATH = ROOT / "data" / "store.sqlite"
AS_OF = date(2027, 1, 1)
RNG = random.Random(20270101)

WAREHOUSES = [
    (1, "Indianapolis DC", "Indianapolis", "IN", "Midwest"),
    (2, "Reno DC", "Reno", "NV", "West"),
    (3, "Atlanta DC", "Atlanta", "GA", "South"),
    (4, "Newark DC", "Newark", "NJ", "Northeast"),
]

PRODUCTS = [
    ("KIT-100", "Cast Iron Skillet", "Kitchen", 42.00, 18.50),
    ("KIT-101", "Pour Over Kettle", "Kitchen", 36.00, 14.20),
    ("KIT-102", "Ceramic Mixing Bowl", "Kitchen", 24.00, 9.10),
    ("KIT-103", "Walnut Cutting Board", "Kitchen", 48.00, 19.40),
    ("KIT-104", "Stoneware Dinner Plate", "Kitchen", 18.00, 6.40),
    ("KIT-105", "Glass Storage Jar", "Kitchen", 14.00, 4.80),
    ("KIT-106", "Chef Knife", "Kitchen", 64.00, 27.00),
    ("KIT-107", "Linen Apron", "Kitchen", 28.00, 10.50),
    ("OUT-200", "Canvas Camp Chair", "Outdoor", 54.00, 22.00),
    ("OUT-201", "Insulated Bottle", "Outdoor", 26.00, 9.80),
    ("OUT-202", "Trail Daypack", "Outdoor", 72.00, 31.00),
    ("OUT-203", "Picnic Blanket", "Outdoor", 38.00, 15.20),
    ("OUT-204", "LED Lantern", "Outdoor", 32.00, 12.40),
    ("OUT-205", "Hammock", "Outdoor", 58.00, 23.50),
    ("OUT-206", "Cooler Tote", "Outdoor", 34.00, 13.10),
    ("OUT-207", "Rain Shell", "Outdoor", 88.00, 36.00),
    ("BED-300", "Cotton Sheet Set", "Bedding", 79.00, 32.00),
    ("BED-301", "Down Alternative Pillow", "Bedding", 34.00, 12.80),
    ("BED-302", "Wool Throw", "Bedding", 68.00, 27.50),
    ("BED-303", "Linen Duvet Cover", "Bedding", 96.00, 41.00),
    ("BED-304", "Mattress Pad", "Bedding", 52.00, 21.00),
    ("BED-305", "Quilted Sham", "Bedding", 22.00, 8.10),
    ("STO-400", "Stacking Bin", "Storage", 16.00, 5.40),
    ("STO-401", "Cedar Closet Box", "Storage", 29.00, 11.20),
    ("STO-402", "Rolling Cart", "Storage", 64.00, 26.00),
    ("STO-403", "Underbed Bag", "Storage", 21.00, 7.60),
    ("STO-404", "Pantry Canister Set", "Storage", 33.00, 12.90),
    ("STO-405", "Wall Shelf", "Storage", 44.00, 17.80),
    ("LGT-500", "Ceramic Table Lamp", "Lighting", 74.00, 29.00),
    ("LGT-501", "Brass Desk Lamp", "Lighting", 82.00, 33.40),
    ("LGT-502", "Paper Pendant", "Lighting", 58.00, 22.10),
    ("LGT-503", "LED Floor Lamp", "Lighting", 110.00, 46.00),
    ("LGT-504", "Clip Light", "Lighting", 19.00, 6.70),
    ("OFF-600", "Oak Desk Organizer", "Office", 27.00, 10.20),
    ("OFF-601", "Hardcover Notebook", "Office", 16.00, 5.10),
    ("OFF-602", "Felt Laptop Sleeve", "Office", 31.00, 11.80),
    ("OFF-603", "Standing Desk Mat", "Office", 46.00, 18.00),
    ("OFF-604", "Monitor Riser", "Office", 39.00, 15.40),
    ("OFF-605", "Cable Tray", "Office", 23.00, 8.40),
    ("OFF-606", "Weekly Planner", "Office", 18.00, 6.20),
]

FIRST = [
    "Ava", "Noah", "Mia", "Liam", "Zoe", "Ethan", "Ivy", "Owen", "Lila", "Caleb",
    "Nora", "Jonah", "Ruby", "Miles", "Elena", "Hugo", "Clara", "Felix", "June", "Adrian",
    "Sofia", "Leo", "Hazel", "Mateo", "Iris", "Julian", "Vera", "Simon", "Ada", "Theo",
]
LAST = [
    "Bennett", "Cole", "Diaz", "Ellis", "Frost", "Grant", "Hayes", "Ingram", "Jensen", "Khan",
    "Lopez", "Meyer", "Nash", "Ortiz", "Patel", "Quinn", "Reed", "Shaw", "Turner", "Vega",
    "Walsh", "Young", "Brooks", "Carter", "Dunn", "Foster", "Gibson", "Harper", "Keller", "Lane",
]
CITIES = [
    ("Indianapolis", "IN"), ("Chicago", "IL"), ("Columbus", "OH"), ("Detroit", "MI"),
    ("Nashville", "TN"), ("Atlanta", "GA"), ("Charlotte", "NC"), ("Raleigh", "NC"),
    ("Austin", "TX"), ("Dallas", "TX"), ("Denver", "CO"), ("Phoenix", "AZ"),
    ("Seattle", "WA"), ("Portland", "OR"), ("Los Angeles", "CA"), ("San Diego", "CA"),
    ("Boston", "MA"), ("New York", "NY"), ("Philadelphia", "PA"), ("Newark", "NJ"),
]
CARRIERS = ["UPS", "FedEx", "USPS", "OnTrac"]
CHANNELS = ["web", "mobile", "marketplace"]
SEGMENTS = ["consumer", "small_business", "wholesale"]


def daterange_days(start: date, end: date) -> int:
    return (end - start).days


def iso(d: date) -> str:
    return d.isoformat()


def main() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(
        """
        CREATE TABLE warehouses (
          warehouse_id INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          region TEXT NOT NULL
        );
        CREATE TABLE products (
          product_id INTEGER PRIMARY KEY,
          sku TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          unit_price REAL NOT NULL,
          unit_cost REAL NOT NULL
        );
        CREATE TABLE customers (
          customer_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          segment TEXT NOT NULL,
          signup_date TEXT NOT NULL
        );
        CREATE TABLE orders (
          order_id INTEGER PRIMARY KEY,
          customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
          order_date TEXT NOT NULL,
          status TEXT NOT NULL,
          channel TEXT NOT NULL
        );
        CREATE TABLE order_items (
          order_item_id INTEGER PRIMARY KEY,
          order_id INTEGER NOT NULL REFERENCES orders(order_id),
          product_id INTEGER NOT NULL REFERENCES products(product_id),
          quantity INTEGER NOT NULL,
          unit_price REAL NOT NULL
        );
        CREATE TABLE inventory (
          warehouse_id INTEGER NOT NULL REFERENCES warehouses(warehouse_id),
          product_id INTEGER NOT NULL REFERENCES products(product_id),
          quantity_on_hand INTEGER NOT NULL,
          reorder_point INTEGER NOT NULL,
          PRIMARY KEY (warehouse_id, product_id)
        );
        CREATE TABLE shipments (
          shipment_id INTEGER PRIMARY KEY,
          order_id INTEGER NOT NULL REFERENCES orders(order_id),
          warehouse_id INTEGER NOT NULL REFERENCES warehouses(warehouse_id),
          carrier TEXT NOT NULL,
          shipped_date TEXT,
          promised_date TEXT NOT NULL,
          delivered_date TEXT,
          status TEXT NOT NULL
        );
        """
    )

    conn.executemany(
        "INSERT INTO warehouses VALUES (?, ?, ?, ?, ?)",
        WAREHOUSES,
    )
    conn.executemany(
        "INSERT INTO products (sku, name, category, unit_price, unit_cost) VALUES (?, ?, ?, ?, ?)",
        PRODUCTS,
    )

    customers = []
    used_emails: set[str] = set()
    for i in range(1, 361):
        first = RNG.choice(FIRST)
        last = RNG.choice(LAST)
        email = f"{first.lower()}.{last.lower()}{i}@mailbox.example"
        while email in used_emails:
            email = f"{first.lower()}.{last.lower()}{i}{RNG.randint(1, 9)}@mailbox.example"
        used_emails.add(email)
        city, state = RNG.choice(CITIES)
        segment = RNG.choices(SEGMENTS, weights=[72, 20, 8])[0]
        signup = date(2024, 6, 1) + timedelta(days=RNG.randint(0, 900))
        if signup >= AS_OF:
            signup = AS_OF - timedelta(days=1)
        customers.append((i, f"{first} {last}", email, city, state, segment, iso(signup)))
    conn.executemany("INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?, ?)", customers)

    # Inventory: a handful of product and warehouse pairs sit below reorder point.
    inventory_rows = []
    low_stock = {
        (1, 6),   # Chef Knife at Indianapolis
        (1, 18),  # Cotton Sheet Set
        (2, 11),  # Trail Daypack at Reno
        (3, 29),  # Ceramic Table Lamp at Atlanta
        (4, 33),  # LED Floor Lamp at Newark
        (2, 22),  # Wool Throw at Reno
        (3, 3),   # Ceramic Mixing Bowl
        (4, 15),  # Picnic Blanket
    }
    for warehouse_id, *_ in WAREHOUSES:
        for product_id in range(1, len(PRODUCTS) + 1):
            reorder = RNG.randint(12, 28)
            if (warehouse_id, product_id) in low_stock:
                qty = RNG.randint(0, reorder - 1)
            else:
                qty = RNG.randint(reorder + 4, reorder + 80)
            inventory_rows.append((warehouse_id, product_id, qty, reorder))
    conn.executemany("INSERT INTO inventory VALUES (?, ?, ?, ?)", inventory_rows)

    order_start = date(2025, 1, 1)
    order_end = date(2026, 12, 31)
    span = daterange_days(order_start, order_end)
    orders = []
    items = []
    shipments = []
    item_id = 1
    shipment_id = 1

    for order_id in range(1, 2401):
        customer_id = RNG.randint(1, 360)
        order_date = order_start + timedelta(days=RNG.randint(0, span))
        # Slightly more volume in Q4.
        if order_date.month in (10, 11, 12) and RNG.random() < 0.18:
            order_date = date(order_date.year, RNG.choice([10, 11, 12]), RNG.randint(1, 28))
        channel = RNG.choices(CHANNELS, weights=[58, 30, 12])[0]
        roll = RNG.random()
        if roll < 0.06:
            status = "cancelled"
        elif roll < 0.10:
            status = "returned"
        elif order_date >= date(2026, 12, 20) and RNG.random() < 0.45:
            status = "shipped"
        else:
            status = "delivered"
        orders.append((order_id, customer_id, iso(order_date), status, channel))

        line_count = RNG.choices([1, 2, 3, 4], weights=[40, 35, 18, 7])[0]
        chosen = RNG.sample(range(1, len(PRODUCTS) + 1), line_count)
        for product_id in chosen:
            qty = RNG.choices([1, 2, 3, 4], weights=[62, 24, 10, 4])[0]
            price = PRODUCTS[product_id - 1][3]
            # Wholesale orders get a small discount.
            segment = customers[customer_id - 1][5]
            if segment == "wholesale":
                price = round(price * 0.9, 2)
            elif segment == "small_business":
                price = round(price * 0.95, 2)
            items.append((item_id, order_id, product_id, qty, price))
            item_id += 1

        if status == "cancelled":
            continue

        warehouse_id = RNG.choices([1, 2, 3, 4], weights=[34, 22, 24, 20])[0]
        carrier = RNG.choices(CARRIERS, weights=[38, 32, 22, 8])[0]
        ship_lag = RNG.randint(1, 3)
        shipped = order_date + timedelta(days=ship_lag)
        promised = shipped + timedelta(days=RNG.randint(3, 6))
        delivered = None
        ship_status = "in_transit"

        late_chance = 0.11
        if carrier == "OnTrac":
            late_chance = 0.22
        if warehouse_id == 4:
            late_chance += 0.04
        if order_date.month == 12:
            late_chance += 0.05

        if status == "shipped" or promised >= AS_OF:
            if promised < AS_OF and RNG.random() < 0.35:
                ship_status = "late"
            else:
                ship_status = "in_transit"
        else:
            if RNG.random() < late_chance:
                delivered = promised + timedelta(days=RNG.randint(1, 5))
                ship_status = "delivered"
            else:
                delivered = promised - timedelta(days=RNG.randint(0, 2))
                if delivered < shipped:
                    delivered = shipped
                ship_status = "delivered"
            if delivered and delivered >= AS_OF:
                delivered = None
                ship_status = "late" if promised < AS_OF else "in_transit"

        shipments.append(
            (
                shipment_id,
                order_id,
                warehouse_id,
                carrier,
                iso(shipped) if shipped < AS_OF else None,
                iso(promised),
                iso(delivered) if delivered else None,
                ship_status,
            )
        )
        shipment_id += 1

    conn.executemany("INSERT INTO orders VALUES (?, ?, ?, ?, ?)", orders)
    conn.executemany("INSERT INTO order_items VALUES (?, ?, ?, ?, ?)", items)
    conn.executemany("INSERT INTO shipments VALUES (?, ?, ?, ?, ?, ?, ?, ?)", shipments)
    conn.commit()

    counts = {
        table: conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        for table in [
            "warehouses",
            "products",
            "customers",
            "orders",
            "order_items",
            "inventory",
            "shipments",
        ]
    }
    conn.close()
    print(f"Wrote {DB_PATH}")
    for table, count in counts.items():
        print(f"  {table}: {count}")


if __name__ == "__main__":
    main()
