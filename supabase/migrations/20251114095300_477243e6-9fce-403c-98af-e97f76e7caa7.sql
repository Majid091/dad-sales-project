-- Drop existing materialized view and recreate with created_at_tm
DROP MATERIALIZED VIEW IF EXISTS repair_order_metrics CASCADE;

CREATE MATERIALIZED VIEW repair_order_metrics AS
WITH parts_costs AS (
  SELECT 
    ro.id AS repair_order_id,
    COALESCE(SUM(p.cost * COALESCE(p.quantity, 1)), 0) AS total_parts_cost_cents
  FROM tekmetric_repair_orders ro
  LEFT JOIN tekmetric_jobs j ON j.repair_order_id = ro.id
  LEFT JOIN tekmetric_parts p ON p.job_id = j.id
  WHERE ro.created_at_tm IS NOT NULL
  GROUP BY ro.id
),
sublet_costs AS (
  SELECT 
    ro.id AS repair_order_id,
    COALESCE(SUM(s.cost), 0) AS total_sublet_cost_cents
  FROM tekmetric_repair_orders ro
  LEFT JOIN tekmetric_sublets s ON s.repair_order_id = ro.id
  WHERE ro.created_at_tm IS NOT NULL
  GROUP BY ro.id
)
SELECT 
  ro.id AS repair_order_id,
  ro.shop_id,
  ro.repair_order_number,
  ro.created_at_tm,
  TO_CHAR(ro.created_at_tm, 'YYYY-MM') AS posted_month,
  COALESCE(ro.labor_sales, 0) AS labor_sales_cents,
  COALESCE(ro.parts_sales, 0) AS parts_sales_cents,
  COALESCE(ro.sublet_sales, 0) AS sublet_sales_cents,
  COALESCE(ro.discount_total, 0) AS discount_total_cents,
  COALESCE(ro.fee_total, 0) AS fee_total_cents,
  COALESCE(ro.total_sales, 0) AS total_sales_cents,
  COALESCE(ro.taxes, 0) AS taxes_cents,
  COALESCE(ro.amount_paid, 0) AS amount_paid_cents,
  COALESCE(ro.labor_sales, 0) / 100.0 AS labor_sales_dollars,
  COALESCE(ro.parts_sales, 0) / 100.0 AS parts_sales_dollars,
  COALESCE(ro.sublet_sales, 0) / 100.0 AS sublet_sales_dollars,
  COALESCE(ro.discount_total, 0) / 100.0 AS discount_total_dollars,
  COALESCE(ro.fee_total, 0) / 100.0 AS fee_total_dollars,
  COALESCE(ro.total_sales, 0) / 100.0 AS total_sales_dollars,
  COALESCE(ro.taxes, 0) / 100.0 AS taxes_dollars,
  COALESCE(ro.amount_paid, 0) / 100.0 AS amount_paid_dollars,
  COALESCE(ro.labor_sales, 0) / 100.0 AS labor_cost_dollars,
  COALESCE(pc.total_parts_cost_cents, 0) / 100.0 AS parts_cost_dollars,
  COALESCE(sc.total_sublet_cost_cents, 0) / 100.0 AS sublet_cost_dollars,
  (
    COALESCE(ro.labor_sales, 0) + 
    COALESCE(ro.parts_sales, 0) + 
    COALESCE(ro.sublet_sales, 0) + 
    COALESCE(ro.fee_total, 0) - 
    COALESCE(ro.discount_total, 0)
  ) / 100.0 AS gross_dollars,
  (
    (
      COALESCE(ro.labor_sales, 0) + 
      COALESCE(ro.parts_sales, 0) + 
      COALESCE(ro.sublet_sales, 0) + 
      COALESCE(ro.fee_total, 0) - 
      COALESCE(ro.discount_total, 0)
    ) -
    (
      COALESCE(ro.labor_sales, 0) + 
      COALESCE(pc.total_parts_cost_cents, 0) + 
      COALESCE(sc.total_sublet_cost_cents, 0)
    )
  ) / 100.0 AS profit_dollars
FROM tekmetric_repair_orders ro
LEFT JOIN parts_costs pc ON pc.repair_order_id = ro.id
LEFT JOIN sublet_costs sc ON sc.repair_order_id = ro.id
WHERE ro.created_at_tm IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_repair_order_metrics_shop_id ON repair_order_metrics(shop_id);
CREATE INDEX IF NOT EXISTS idx_repair_order_metrics_posted_month ON repair_order_metrics(posted_month);
CREATE INDEX IF NOT EXISTS idx_repair_order_metrics_created_at_tm ON repair_order_metrics(created_at_tm);

DROP VIEW IF EXISTS repair_order_metrics_view;
CREATE VIEW repair_order_metrics_view 
WITH (security_invoker=true)
AS SELECT * FROM repair_order_metrics;

GRANT SELECT ON repair_order_metrics_view TO authenticated;
GRANT SELECT ON repair_order_metrics_view TO anon;