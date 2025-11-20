-- Drop the existing materialized view and wrapper view
DROP VIEW IF EXISTS public.repair_order_metrics_view CASCADE;
DROP MATERIALIZED VIEW IF EXISTS public.repair_order_metrics CASCADE;

-- Create the repair_order_metrics materialized view with correct aggregation
CREATE MATERIALIZED VIEW public.repair_order_metrics AS
WITH parts_costs AS (
  SELECT 
    j.repair_order_id,
    COALESCE(SUM(p.cost * p.quantity), 0) as total_parts_cost_cents
  FROM tekmetric_jobs j
  LEFT JOIN tekmetric_parts p ON j.id = p.job_id
  GROUP BY j.repair_order_id
),
sublet_costs AS (
  SELECT 
    s.repair_order_id,
    COALESCE(SUM(si.cost), 0) as total_sublet_cost_cents
  FROM tekmetric_sublets s
  LEFT JOIN tekmetric_sublet_items si ON s.id = si.sublet_id
  GROUP BY s.repair_order_id
)
SELECT 
  ro.shop_id,
  ro.repair_order_number,
  ro.id as repair_order_id,
  ro.created_at_tm,
  TO_CHAR(ro.created_at_tm, 'YYYY-MM') as posted_month,
  
  -- Sales in cents (raw values)
  ro.labor_sales as labor_sales_cents,
  ro.parts_sales as parts_sales_cents,
  ro.sublet_sales as sublet_sales_cents,
  ro.discount_total as discount_total_cents,
  ro.fee_total as fee_total_cents,
  ro.total_sales as total_sales_cents,
  ro.taxes as taxes_cents,
  ro.amount_paid as amount_paid_cents,
  
  -- Sales in dollars (converted)
  ro.labor_sales / 100.0 as labor_sales_dollars,
  ro.parts_sales / 100.0 as parts_sales_dollars,
  ro.sublet_sales / 100.0 as sublet_sales_dollars,
  ro.discount_total / 100.0 as discount_total_dollars,
  ro.fee_total / 100.0 as fee_total_dollars,
  ro.total_sales / 100.0 as total_sales_dollars,
  ro.taxes / 100.0 as taxes_dollars,
  ro.amount_paid / 100.0 as amount_paid_dollars,
  
  -- Costs in dollars (converted from cents)
  COALESCE(ro.labor_sales, 0) / 100.0 as labor_cost_dollars,
  pc.total_parts_cost_cents / 100.0 as parts_cost_dollars,
  sc.total_sublet_cost_cents / 100.0 as sublet_cost_dollars,
  
  -- Calculated metrics
  (ro.labor_sales + ro.parts_sales + ro.sublet_sales + ro.fee_total - ro.discount_total) / 100.0 as gross_dollars,
  ((ro.labor_sales + ro.parts_sales + ro.sublet_sales + ro.fee_total - ro.discount_total) / 100.0) - 
    ((COALESCE(ro.labor_sales, 0) + pc.total_parts_cost_cents + sc.total_sublet_cost_cents) / 100.0) as profit_dollars
  
FROM tekmetric_repair_orders ro
LEFT JOIN parts_costs pc ON ro.id = pc.repair_order_id
LEFT JOIN sublet_costs sc ON ro.id = sc.repair_order_id
WHERE ro.created_at_tm IS NOT NULL;

-- Create indexes for performance
CREATE INDEX idx_repair_order_metrics_shop_id ON public.repair_order_metrics(shop_id);
CREATE INDEX idx_repair_order_metrics_posted_month ON public.repair_order_metrics(posted_month);
CREATE INDEX idx_repair_order_metrics_created_at_tm ON public.repair_order_metrics(created_at_tm);
CREATE INDEX idx_repair_order_metrics_shop_month ON public.repair_order_metrics(shop_id, posted_month);

-- Create the wrapper view with security_invoker for RLS
CREATE VIEW public.repair_order_metrics_view 
WITH (security_invoker = true) AS
SELECT * FROM public.repair_order_metrics;

-- Grant access to authenticated and anon users on the wrapper view
GRANT SELECT ON public.repair_order_metrics_view TO authenticated;
GRANT SELECT ON public.repair_order_metrics_view TO anon;

-- Restrict direct access to the materialized view (only service_role can access it directly)
REVOKE ALL ON public.repair_order_metrics FROM authenticated, anon;
GRANT SELECT ON public.repair_order_metrics TO service_role;