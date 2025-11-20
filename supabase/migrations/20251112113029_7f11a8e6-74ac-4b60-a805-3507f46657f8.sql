-- Drop existing materialized view and recreate with created_at_tm
DROP MATERIALIZED VIEW IF EXISTS repair_order_metrics CASCADE;

-- Create materialized view using created_at_tm instead of posted_date
CREATE MATERIALIZED VIEW repair_order_metrics AS
SELECT 
  ro.id AS repair_order_id,
  ro.shop_id,
  ro.repair_order_number,
  ro.created_at_tm,
  
  -- Derive month from created_at_tm instead of posted_date
  TO_CHAR(ro.created_at_tm, 'YYYY-MM') AS posted_month,
  
  -- Sales in cents
  COALESCE(ro.labor_sales, 0) AS labor_sales_cents,
  COALESCE(ro.parts_sales, 0) AS parts_sales_cents,
  COALESCE(ro.sublet_sales, 0) AS sublet_sales_cents,
  COALESCE(ro.discount_total, 0) AS discount_total_cents,
  COALESCE(ro.fee_total, 0) AS fee_total_cents,
  
  -- Sales in dollars
  COALESCE(ro.labor_sales, 0) / 100.0 AS labor_sales_dollars,
  COALESCE(ro.parts_sales, 0) / 100.0 AS parts_sales_dollars,
  COALESCE(ro.sublet_sales, 0) / 100.0 AS sublet_sales_dollars,
  COALESCE(ro.discount_total, 0) / 100.0 AS discount_total_dollars,
  COALESCE(ro.fee_total, 0) / 100.0 AS fee_total_dollars,
  
  -- Cost calculations in dollars
  COALESCE(SUM(l.rate * l.hours), 0) / 100.0 AS labor_cost_dollars,
  COALESCE(SUM(p.cost * p.quantity), 0) / 100.0 AS parts_cost_dollars,
  COALESCE(SUM(si.cost), 0) / 100.0 AS sublet_cost_dollars,
  
  -- Gross and profit calculations
  (
    COALESCE(ro.labor_sales, 0) + 
    COALESCE(ro.parts_sales, 0) + 
    COALESCE(ro.sublet_sales, 0) + 
    COALESCE(ro.fee_total, 0) - 
    COALESCE(ro.discount_total, 0)
  ) / 100.0 AS gross_dollars,
  
  (
    COALESCE(ro.labor_sales, 0) + 
    COALESCE(ro.parts_sales, 0) + 
    COALESCE(ro.sublet_sales, 0) + 
    COALESCE(ro.fee_total, 0) - 
    COALESCE(ro.discount_total, 0) -
    (
      COALESCE(SUM(l.rate * l.hours), 0) +
      COALESCE(SUM(p.cost * p.quantity), 0) +
      COALESCE(SUM(si.cost), 0)
    )
  ) / 100.0 AS profit_dollars
  
FROM tekmetric_repair_orders ro
LEFT JOIN tekmetric_jobs j ON j.repair_order_id = ro.id
LEFT JOIN tekmetric_labor l ON l.job_id = j.id
LEFT JOIN tekmetric_parts p ON p.job_id = j.id
LEFT JOIN tekmetric_sublets s ON s.repair_order_id = ro.id
LEFT JOIN tekmetric_sublet_items si ON si.sublet_id = s.id
WHERE ro.created_at_tm IS NOT NULL  -- Skip rows with NULL created_at_tm
GROUP BY 
  ro.id, 
  ro.shop_id, 
  ro.repair_order_number, 
  ro.created_at_tm,
  ro.labor_sales,
  ro.parts_sales,
  ro.sublet_sales,
  ro.discount_total,
  ro.fee_total;

-- Create indexes for performance
CREATE INDEX idx_repair_order_metrics_shop_id ON repair_order_metrics(shop_id);
CREATE INDEX idx_repair_order_metrics_posted_month ON repair_order_metrics(posted_month);
CREATE INDEX idx_repair_order_metrics_created_at_tm ON repair_order_metrics(created_at_tm);

-- Recreate the security wrapper view
DROP VIEW IF EXISTS repair_order_metrics_view;
CREATE VIEW repair_order_metrics_view 
WITH (security_invoker=true)
AS SELECT * FROM repair_order_metrics;

-- Grant access to the wrapper view
GRANT SELECT ON repair_order_metrics_view TO authenticated;
GRANT SELECT ON repair_order_metrics_view TO anon;