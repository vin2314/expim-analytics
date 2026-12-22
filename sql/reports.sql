-- EXPIM — отчётные запросы управленческой аналитики
-- Предполагает, что sql/schema.sql уже загружен (включая тестовый набор).
-- Все суммы в рублях.

-- 1. P&L по каждой продаже с разложением FIFO
SELECT
  s.sold_on AS date,
  s.marketplace_code AS marketplace,
  p.name AS product,
  s.qty,
  s.qty * s.unit_price AS revenue,
  COALESCE((
    SELECT SUM(a.qty * a.unit_cost) FROM fifo_allocations a WHERE a.sale_id = s.id
  ), 0) AS fifo_cogs,
  e.commission,
  e.logistics,
  e.ads,
  e.commission + e.logistics + e.ads AS expenses,
  (s.qty * s.unit_price)
    - COALESCE((SELECT SUM(a.qty * a.unit_cost) FROM fifo_allocations a WHERE a.sale_id = s.id), 0)
    - (e.commission + e.logistics + e.ads) AS net_profit,
  ROUND(
    100.0 * (
      (s.qty * s.unit_price)
      - COALESCE((SELECT SUM(a.qty * a.unit_cost) FROM fifo_allocations a WHERE a.sale_id = s.id), 0)
      - (e.commission + e.logistics + e.ads)
    ) / (s.qty * s.unit_price),
    2
  ) AS margin_pct,
  (
    SELECT GROUP_CONCAT(a.qty || ' шт × ' || a.unit_cost || ' ₽ (лот ' || a.lot_id || ')', ' + ')
    FROM fifo_allocations a
    WHERE a.sale_id = s.id
  ) AS fifo_formula
FROM sales s
JOIN products p ON p.id = s.product_id
JOIN sale_expenses e ON e.sale_id = s.id
ORDER BY s.sold_on, s.id;

-- 2. P&L по товарам (аллокации сначала сворачиваем по продаже, чтобы не удвоить выручку)
SELECT
  p.name AS product,
  SUM(s.qty) AS qty_sold,
  SUM(s.qty * s.unit_price) AS revenue,
  SUM(c.cogs) AS fifo_cogs,
  SUM(e.commission + e.logistics + e.ads) AS expenses,
  SUM(s.qty * s.unit_price)
    - SUM(c.cogs)
    - SUM(e.commission + e.logistics + e.ads) AS net_profit,
  ROUND(
    100.0 * (
      SUM(s.qty * s.unit_price)
      - SUM(c.cogs)
      - SUM(e.commission + e.logistics + e.ads)
    ) / SUM(s.qty * s.unit_price),
    2
  ) AS margin_pct
FROM sales s
JOIN products p ON p.id = s.product_id
JOIN sale_expenses e ON e.sale_id = s.id
JOIN (
  SELECT sale_id, SUM(qty * unit_cost) AS cogs
  FROM fifo_allocations
  GROUP BY sale_id
) c ON c.sale_id = s.id
GROUP BY p.id, p.name
ORDER BY p.name;

-- 3. P&L по маркетплейсам
SELECT
  m.name AS marketplace,
  SUM(s.qty) AS qty_sold,
  SUM(s.qty * s.unit_price) AS revenue,
  SUM(c.cogs) AS fifo_cogs,
  SUM(e.commission) AS commission,
  SUM(e.logistics) AS logistics,
  SUM(e.ads) AS ads,
  SUM(e.commission + e.logistics + e.ads) AS expenses,
  SUM(s.qty * s.unit_price)
    - SUM(c.cogs)
    - SUM(e.commission + e.logistics + e.ads) AS net_profit,
  ROUND(
    100.0 * (
      SUM(s.qty * s.unit_price)
      - SUM(c.cogs)
      - SUM(e.commission + e.logistics + e.ads)
    ) / SUM(s.qty * s.unit_price),
    2
  ) AS margin_pct
FROM sales s
JOIN marketplaces m ON m.code = s.marketplace_code
JOIN sale_expenses e ON e.sale_id = s.id
JOIN (
  SELECT sale_id, SUM(qty * unit_cost) AS cogs
  FROM fifo_allocations
  GROUP BY sale_id
) c ON c.sale_id = s.id
GROUP BY m.code, m.name
ORDER BY m.name;

-- 4. Оценка товарных остатков по FIFO-партиям
SELECT
  p.name AS product,
  l.id AS lot_id,
  l.received_on AS received_on,
  l.qty AS original_qty,
  l.qty - COALESCE(SUM(a.qty), 0) AS remaining_qty,
  l.unit_cost AS unit_cost,
  (l.qty - COALESCE(SUM(a.qty), 0)) * l.unit_cost AS remaining_value
FROM inventory_lots l
JOIN products p ON p.id = l.product_id
LEFT JOIN fifo_allocations a ON a.lot_id = l.id
GROUP BY l.id, p.name, l.received_on, l.qty, l.unit_cost
ORDER BY p.name, l.received_on, l.id;

-- 5. Итог периода + проверка эталона EXPIM
-- Ожидание: revenue 6900, cogs 4000, expenses 1290, profit 1610, stock 4 шт / 2800 ₽
SELECT
  (SELECT SUM(qty * unit_price) FROM sales) AS revenue,
  (SELECT SUM(qty * unit_cost) FROM fifo_allocations) AS fifo_cogs,
  (SELECT SUM(commission + logistics + ads) FROM sale_expenses) AS expenses,
  (SELECT SUM(commission) FROM sale_expenses) AS commission,
  (SELECT SUM(logistics) FROM sale_expenses) AS logistics,
  (SELECT SUM(ads) FROM sale_expenses) AS ads,
  (SELECT SUM(qty * unit_price) FROM sales)
    - (SELECT SUM(qty * unit_cost) FROM fifo_allocations)
    - (SELECT SUM(commission + logistics + ads) FROM sale_expenses) AS net_profit,
  ROUND(
    100.0 * (
      (SELECT SUM(qty * unit_price) FROM sales)
      - (SELECT SUM(qty * unit_cost) FROM fifo_allocations)
      - (SELECT SUM(commission + logistics + ads) FROM sale_expenses)
    ) / (SELECT SUM(qty * unit_price) FROM sales),
    2
  ) AS margin_pct,
  (
    SELECT SUM(l.qty - COALESCE(x.used, 0))
    FROM inventory_lots l
    LEFT JOIN (SELECT lot_id, SUM(qty) AS used FROM fifo_allocations GROUP BY lot_id) x
      ON x.lot_id = l.id
  ) AS stock_qty,
  (
    SELECT SUM((l.qty - COALESCE(x.used, 0)) * l.unit_cost)
    FROM inventory_lots l
    LEFT JOIN (SELECT lot_id, SUM(qty) AS used FROM fifo_allocations GROUP BY lot_id) x
      ON x.lot_id = l.id
  ) AS stock_value,
  CASE
    WHEN (SELECT SUM(qty * unit_price) FROM sales) = 6900
     AND (SELECT SUM(qty * unit_cost) FROM fifo_allocations) = 4000
     AND (SELECT SUM(commission + logistics + ads) FROM sale_expenses) = 1290
     AND (
       (SELECT SUM(qty * unit_price) FROM sales)
       - (SELECT SUM(qty * unit_cost) FROM fifo_allocations)
       - (SELECT SUM(commission + logistics + ads) FROM sale_expenses)
     ) = 1610
     AND (
       SELECT SUM((l.qty - COALESCE(x.used, 0)) * l.unit_cost)
       FROM inventory_lots l
       LEFT JOIN (SELECT lot_id, SUM(qty) AS used FROM fifo_allocations GROUP BY lot_id) x
         ON x.lot_id = l.id
     ) = 2800
    THEN 'PASS'
    ELSE 'FAIL'
  END AS expim_check;
