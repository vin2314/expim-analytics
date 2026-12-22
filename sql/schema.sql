-- EXPIM — ядро товарного учёта и управленческой аналитики
-- Совместимо с SQLite 3 и PostgreSQL 14+.
-- Денежные поля — целые рубли (в прототипе нет копеек).
-- Даты — ISO TEXT (YYYY-MM-DD).

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS fifo_allocations;
DROP TABLE IF EXISTS sale_expenses;
DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS inventory_lots;
DROP TABLE IF EXISTS marketplace_listings;
DROP TABLE IF EXISTS recalculation_watermarks;
DROP TABLE IF EXISTS raw_marketplace_events;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS marketplaces;

-- Справочник площадок. Новая витрина = новая строка, без переработки ядра.
CREATE TABLE marketplaces (
  code TEXT PRIMARY KEY,           -- ozon | wb | yandex_market | ...
  name TEXT NOT NULL
);

-- Внутренний SKU компании. Единый идентификатор для склада, закупок и P&L.
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT '2026-12-01'
);

-- Связка «наш товар ↔ артикул маркетплейса».
-- Один product_id может иметь разные offer_id / nm_id / sku на разных площадках.
CREATE TABLE marketplace_listings (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  marketplace_code TEXT NOT NULL REFERENCES marketplaces(code),
  external_sku TEXT NOT NULL,
  account_id TEXT,                 -- кабинет / seller_id
  is_active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (marketplace_code, external_sku, account_id)
);

-- Неизменяемые партии поступлений. Себестоимость партии фиксируется в момент прихода.
-- Корректировки — отдельными сторно-партиями, а не UPDATE qty/cost.
CREATE TABLE inventory_lots (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  received_on TEXT NOT NULL,       -- YYYY-MM-DD
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_cost INTEGER NOT NULL CHECK (unit_cost >= 0),
  source TEXT NOT NULL DEFAULT 'purchase', -- purchase | return_to_stock | adjustment
  created_at TEXT NOT NULL DEFAULT '2026-12-01'
);

CREATE INDEX idx_lots_product_date ON inventory_lots (product_id, received_on, id);

-- Продажи. В прототипе одна строка = один SKU (как в тестовом наборе).
-- В промышленной модели это был бы sales_order + sale_lines.
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  marketplace_code TEXT NOT NULL REFERENCES marketplaces(code),
  sold_on TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  external_posting_id TEXT,        -- posting / srid маркетплейса
  created_at TEXT NOT NULL DEFAULT '2026-12-01'
);

CREATE INDEX idx_sales_date ON sales (sold_on, id);
CREATE INDEX idx_sales_product ON sales (product_id, sold_on);

-- Расходы, привязанные к продаже (комиссия, логистика, реклама).
-- Расширяется новыми category без смены схемы продаж.
CREATE TABLE sale_expenses (
  sale_id TEXT PRIMARY KEY REFERENCES sales(id),
  commission INTEGER NOT NULL DEFAULT 0 CHECK (commission >= 0),
  logistics INTEGER NOT NULL DEFAULT 0 CHECK (logistics >= 0),
  ads INTEGER NOT NULL DEFAULT 0 CHECK (ads >= 0)
);

-- Журнал FIFO: какая продажа потребила какую партию.
-- Пересчёт при backdated-событиях идёт от watermark, а не «с нуля всегда».
CREATE TABLE fifo_allocations (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  lot_id TEXT NOT NULL REFERENCES inventory_lots(id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_cost INTEGER NOT NULL,
  UNIQUE (sale_id, lot_id)
);

CREATE INDEX idx_alloc_sale ON fifo_allocations (sale_id);
CREATE INDEX idx_alloc_lot ON fifo_allocations (lot_id);

-- Версионированный сырой поток событий маркетплейса (staging).
-- Идемпотентность: UNIQUE (marketplace, event_uid, payload_hash).
-- Backdated update = новая версия (version+1), а не UPDATE старой строки.
CREATE TABLE raw_marketplace_events (
  id TEXT PRIMARY KEY,
  marketplace_code TEXT NOT NULL REFERENCES marketplaces(code),
  event_uid TEXT NOT NULL,         -- стабильный ключ операции на стороне МП
  event_type TEXT NOT NULL,        -- sale | return | expense | stock
  occurred_on TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  payload_hash TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  received_at TEXT NOT NULL,
  UNIQUE (marketplace_code, event_uid, version)
);

-- Водяной знак пересчёта FIFO/витрин: «пересчитать всё с этой даты».
CREATE TABLE recalculation_watermarks (
  stream TEXT PRIMARY KEY,         -- fifo | pnl_mart | stock_mart
  watermark_on TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- Тестовый набор EXPIM (декабрь 2026)
-- ---------------------------------------------------------------------------

INSERT INTO marketplaces (code, name) VALUES
  ('ozon', 'Ozon'),
  ('wb', 'Wildberries');

INSERT INTO products (id, name) VALUES
  ('p-a', 'Товар А'),
  ('p-b', 'Товар Б');

INSERT INTO marketplace_listings (id, product_id, marketplace_code, external_sku, account_id) VALUES
  ('l-ozon-a', 'p-a', 'ozon', 'OZ-SKU-A', 'ozon-main'),
  ('l-wb-a',   'p-a', 'wb',   'WB-NM-A',  'wb-main'),
  ('l-ozon-b', 'p-b', 'ozon', 'OZ-SKU-B', 'ozon-main');

INSERT INTO inventory_lots (id, product_id, received_on, qty, unit_cost, source, created_at) VALUES
  ('r-1', 'p-a', '2026-12-01', 1,  800,  'purchase', '2026-12-01'),
  ('r-2', 'p-a', '2026-12-03', 3, 1000,  'purchase', '2026-12-03'),
  ('r-3', 'p-b', '2026-12-04', 5,  600,  'purchase', '2026-12-04');

INSERT INTO sales (id, product_id, marketplace_code, sold_on, qty, unit_price, external_posting_id, created_at) VALUES
  ('s-1', 'p-a', 'ozon', '2026-12-05', 2, 1500, 'OZ-POST-1', '2026-12-05'),
  ('s-2', 'p-a', 'wb',   '2026-12-06', 1, 1500, 'WB-SRID-2', '2026-12-06'),
  ('s-3', 'p-b', 'ozon', '2026-12-07', 2, 1200, 'OZ-POST-3', '2026-12-07');

INSERT INTO sale_expenses (sale_id, commission, logistics, ads) VALUES
  ('s-1', 300, 100, 150),
  ('s-2', 150,  50, 100),
  ('s-3', 240, 120,  80);

INSERT INTO fifo_allocations (id, sale_id, lot_id, qty, unit_cost) VALUES
  ('a-1-1', 's-1', 'r-1', 1,  800),
  ('a-1-2', 's-1', 'r-2', 1, 1000),
  ('a-2-1', 's-2', 'r-2', 1, 1000),
  ('a-3-1', 's-3', 'r-3', 2,  600);

INSERT INTO raw_marketplace_events (
  id, marketplace_code, event_uid, event_type, occurred_on, version, payload_hash, payload_json, received_at
) VALUES
  ('e-1', 'ozon', 'OZ-POST-1', 'sale', '2026-12-05', 1, 'h1', '{"qty":2,"price":1500}', '2026-12-05T18:00:00Z'),
  ('e-2', 'wb',   'WB-SRID-2', 'sale', '2026-12-06', 1, 'h2', '{"qty":1,"price":1500}', '2026-12-06T18:00:00Z'),
  ('e-3', 'ozon', 'OZ-POST-3', 'sale', '2026-12-07', 1, 'h3', '{"qty":2,"price":1200}', '2026-12-07T18:00:00Z');

INSERT INTO recalculation_watermarks (stream, watermark_on, updated_at) VALUES
  ('fifo',       '2026-12-01', '2026-12-07T20:00:00Z'),
  ('pnl_mart',   '2026-12-01', '2026-12-07T20:00:00Z'),
  ('stock_mart', '2026-12-01', '2026-12-07T20:00:00Z');
