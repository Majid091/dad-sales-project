-- Drop and recreate the materialized view to include posted_date column
DROP VIEW IF EXISTS repair_order_metrics_view CASCADE;
DROP MATERIALIZED VIEW IF EXISTS repair_order_metrics CASCADE;

-- Recreate the materialized view with posted_date column
CREATE MATERIALIZED VIEW repair_order_metrics AS
WITH parts_costs AS (
  SELECT 
    j.repair_order_id,
    COALESCE(SUM(p.cost * p.quantity), 0) AS total_parts_cost_cents
  FROM tekmetric_jobs j
  LEFT JOIN tekmetric_parts p ON p.job_id = j.id
  GROUP BY j.repair_order_id
),
sublet_costs AS (
  SELECT 
    s.repair_order_id,
    COALESCE(SUM(si.cost), 0) AS total_sublet_cost_cents
  FROM tekmetric_sublets s
  LEFT JOIN tekmetric_sublet_items si ON si.sublet_id = s.id
  GROUP BY s.repair_order_id
)
SELECT 
  ro.shop_id,
  ro.repair_order_number,
  ro.id AS repair_order_id,
  ro.created_at_tm,
  ro.posted_date,
  TO_CHAR(ro.posted_date, 'YYYY-MM') AS posted_month,
  
  -- Cents columns (raw values)
  ro.labor_sales AS labor_sales_cents,
  ro.parts_sales AS parts_sales_cents,
  ro.sublet_sales AS sublet_sales_cents,
  ro.discount_total AS discount_total_cents,
  ro.fee_total AS fee_total_cents,
  ro.total_sales AS total_sales_cents,
  ro.taxes AS taxes_cents,
  ro.amount_paid AS amount_paid_cents,
  
  -- Dollar conversions
  ro.labor_sales / 100.0 AS labor_sales_dollars,
  ro.parts_sales / 100.0 AS parts_sales_dollars,
  ro.sublet_sales / 100.0 AS sublet_sales_dollars,
  ro.discount_total / 100.0 AS discount_total_dollars,
  ro.fee_total / 100.0 AS fee_total_dollars,
  ro.total_sales / 100.0 AS total_sales_dollars,
  ro.taxes / 100.0 AS taxes_dollars,
  ro.amount_paid / 100.0 AS amount_paid_dollars,
  
  -- Cost calculations
  COALESCE(ro.labor_sales, 0) / 100.0 AS labor_cost_dollars,
  pc.total_parts_cost_cents / 100.0 AS parts_cost_dollars,
  sc.total_sublet_cost_cents / 100.0 AS sublet_cost_dollars,
  
  -- Derived metrics
  (ro.labor_sales + ro.parts_sales + ro.sublet_sales + ro.fee_total - ro.discount_total) / 100.0 AS gross_dollars,
  (
    (ro.labor_sales + ro.parts_sales + ro.sublet_sales + ro.fee_total - ro.discount_total) / 100.0
  ) - (
    COALESCE(ro.labor_sales, 0) / 100.0 + 
    pc.total_parts_cost_cents / 100.0 + 
    sc.total_sublet_cost_cents / 100.0
  ) AS profit_dollars
FROM tekmetric_repair_orders ro
LEFT JOIN parts_costs pc ON pc.repair_order_id = ro.id
LEFT JOIN sublet_costs sc ON sc.repair_order_id = ro.id
WHERE ro.posted_date IS NOT NULL;

-- Create unique index on repair_order_id (required for concurrent refresh)
CREATE UNIQUE INDEX idx_repair_order_metrics_repair_order_id ON repair_order_metrics(repair_order_id);

-- Create additional indexes for performance
CREATE INDEX idx_repair_order_metrics_shop_id ON repair_order_metrics(shop_id);
CREATE INDEX idx_repair_order_metrics_posted_date ON repair_order_metrics(posted_date);
CREATE INDEX idx_repair_order_metrics_posted_month ON repair_order_metrics(posted_month);
CREATE INDEX idx_repair_order_metrics_shop_month ON repair_order_metrics(shop_id, posted_month);

-- Create the wrapper view with security_invoker for RLS
CREATE VIEW repair_order_metrics_view 
WITH (security_invoker = true)
AS SELECT * FROM repair_order_metrics;

-- Grant access to authenticated and anon roles
GRANT SELECT ON repair_order_metrics_view TO authenticated, anon;