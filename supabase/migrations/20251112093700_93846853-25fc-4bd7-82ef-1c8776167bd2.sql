-- Create materialized view for repair order metrics
CREATE MATERIALIZED VIEW IF NOT EXISTS repair_order_metrics AS
WITH parts_costs AS (
  SELECT 
    ro.id AS repair_order_id,
    COALESCE(SUM(p.cost * p.quantity), 0) AS total_parts_cost_cents
  FROM tekmetric_repair_orders ro
  LEFT JOIN tekmetric_jobs j ON j.repair_order_id = ro.id
  LEFT JOIN tekmetric_parts p ON p.job_id = j.id
  WHERE ro.posted_date IS NOT NULL
  GROUP BY ro.id
),
sublet_costs AS (
  SELECT 
    ro.id AS repair_order_id,
    COALESCE(SUM(si.cost), 0) AS total_sublet_cost_cents
  FROM tekmetric_repair_orders ro
  LEFT JOIN tekmetric_sublets s ON s.repair_order_id = ro.id
  LEFT JOIN tekmetric_sublet_items si ON si.sublet_id = s.id
  WHERE ro.posted_date IS NOT NULL
  GROUP BY ro.id
)
SELECT 
  ro.id AS repair_order_id,
  ro.shop_id,
  ro.repair_order_number,
  ro.posted_date,
  TO_CHAR(ro.posted_date, 'YYYY-MM') AS posted_month,
  
  -- Raw cents columns (existing numeric values)
  ro.labor_sales AS labor_sales_cents,
  ro.parts_sales AS parts_sales_cents,
  ro.sublet_sales AS sublet_sales_cents,
  ro.discount_total AS discount_total_cents,
  ro.fee_total AS fee_total_cents,
  
  -- Computed dollar columns
  (ro.labor_sales / 100.0) AS labor_sales_dollars,
  (ro.parts_sales / 100.0) AS parts_sales_dollars,
  (ro.sublet_sales / 100.0) AS sublet_sales_dollars,
  (ro.discount_total / 100.0) AS discount_total_dollars,
  (ro.fee_total / 100.0) AS fee_total_dollars,
  
  -- Cost columns
  (ro.labor_sales / 100.0) AS labor_cost_dollars,
  (pc.total_parts_cost_cents / 100.0) AS parts_cost_dollars,
  (sc.total_sublet_cost_cents / 100.0) AS sublet_cost_dollars,
  
  -- Gross dollars: labor + parts + sublet + fee - discount
  ((ro.labor_sales + ro.parts_sales + ro.sublet_sales + ro.fee_total - ro.discount_total) / 100.0) AS gross_dollars,
  
  -- Profit dollars: gross - (labor_cost + parts_cost + sublet_cost)
  (((ro.labor_sales + ro.parts_sales + ro.sublet_sales + ro.fee_total - ro.discount_total) 
    - (ro.labor_sales + pc.total_parts_cost_cents + sc.total_sublet_cost_cents)) / 100.0) AS profit_dollars
  
FROM tekmetric_repair_orders ro
LEFT JOIN parts_costs pc ON pc.repair_order_id = ro.id
LEFT JOIN sublet_costs sc ON sc.repair_order_id = ro.id
WHERE ro.posted_date IS NOT NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_repair_order_metrics_shop_id ON repair_order_metrics(shop_id);
CREATE INDEX IF NOT EXISTS idx_repair_order_metrics_posted_month ON repair_order_metrics(posted_month);
CREATE INDEX IF NOT EXISTS idx_repair_order_metrics_posted_date ON repair_order_metrics(posted_date);

-- Set up RLS policies for the materialized view
ALTER MATERIALIZED VIEW repair_order_metrics OWNER TO postgres;

-- Create a function to refresh the materialized view
CREATE OR REPLACE FUNCTION refresh_repair_order_metrics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  REFRESH MATERIALIZED VIEW repair_order_metrics;
END;
$$;