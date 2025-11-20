-- Drop dependent view and materialized view with CASCADE
DROP MATERIALIZED VIEW IF EXISTS repair_order_metrics CASCADE;

-- Recreate the repair_order_metrics materialized view to use posted_date
-- WITH NO DATA to avoid timeout on initial creation
CREATE MATERIALIZED VIEW repair_order_metrics AS
SELECT 
  ro.id AS repair_order_id,
  ro.shop_id,
  ro.repair_order_number,
  ro.posted_date AS created_at_tm,
  
  -- Sales in cents
  COALESCE(ro.labor_sales, 0::numeric) AS labor_sales_cents,
  COALESCE(ro.parts_sales, 0::numeric) AS parts_sales_cents,
  COALESCE(ro.sublet_sales, 0::numeric) AS sublet_sales_cents,
  COALESCE(ro.discount_total, 0::numeric) AS discount_total_cents,
  COALESCE(ro.fee_total, 0::numeric) AS fee_total_cents,
  COALESCE(ro.total_sales, 0::numeric) AS total_sales_cents,
  COALESCE(ro.taxes, 0::numeric) AS taxes_cents,
  COALESCE(ro.amount_paid, 0::numeric) AS amount_paid_cents,
  
  -- Sales in dollars
  COALESCE(ro.labor_sales, 0::numeric) / 100.0 AS labor_sales_dollars,
  COALESCE(ro.parts_sales, 0::numeric) / 100.0 AS parts_sales_dollars,
  COALESCE(ro.sublet_sales, 0::numeric) / 100.0 AS sublet_sales_dollars,
  COALESCE(ro.discount_total, 0::numeric) / 100.0 AS discount_total_dollars,
  COALESCE(ro.fee_total, 0::numeric) / 100.0 AS fee_total_dollars,
  COALESCE(ro.total_sales, 0::numeric) / 100.0 AS total_sales_dollars,
  COALESCE(ro.taxes, 0::numeric) / 100.0 AS taxes_dollars,
  COALESCE(ro.amount_paid, 0::numeric) / 100.0 AS amount_paid_dollars,
  
  -- Cost calculations with 30% labor cost
  (COALESCE(ro.labor_sales, 0::numeric) * 0.30) / 100.0 AS labor_cost_dollars,
  
  COALESCE(
    (SELECT SUM(p.cost * p.quantity) 
     FROM tekmetric_parts p 
     JOIN tekmetric_jobs j ON p.job_id = j.id 
     WHERE j.repair_order_id = ro.id), 
    0::numeric
  ) / 100.0 AS parts_cost_dollars,
  
  COALESCE(
    (SELECT SUM(s.cost) 
     FROM tekmetric_sublets s 
     WHERE s.repair_order_id = ro.id), 
    0::numeric
  ) / 100.0 AS sublet_cost_dollars,
  
  -- Gross = Total Sales
  COALESCE(ro.total_sales, 0::numeric) / 100.0 AS gross_dollars,
  
  -- Profit = Sales - Costs
  (
    (COALESCE(ro.labor_sales, 0::numeric) / 100.0) - 
    ((COALESCE(ro.labor_sales, 0::numeric) * 0.30) / 100.0)
  ) + 
  (
    (COALESCE(ro.parts_sales, 0::numeric) / 100.0) - 
    (COALESCE(
      (SELECT SUM(p.cost * p.quantity) 
       FROM tekmetric_parts p 
       JOIN tekmetric_jobs j ON p.job_id = j.id 
       WHERE j.repair_order_id = ro.id), 
      0::numeric
    ) / 100.0)
  ) + 
  (
    (COALESCE(ro.sublet_sales, 0::numeric) / 100.0) - 
    (COALESCE(
      (SELECT SUM(s.cost) 
       FROM tekmetric_sublets s 
       WHERE s.repair_order_id = ro.id), 
      0::numeric
    ) / 100.0)
  ) AS profit_dollars,
  
  -- Posted month based on posted_date
  to_char(ro.posted_date, 'YYYY-MM') AS posted_month
  
FROM tekmetric_repair_orders ro
WHERE ro.posted_date IS NOT NULL
WITH NO DATA;

-- Recreate the dependent view
CREATE OR REPLACE VIEW repair_order_metrics_view AS
SELECT * FROM repair_order_metrics;