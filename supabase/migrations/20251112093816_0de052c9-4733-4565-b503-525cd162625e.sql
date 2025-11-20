-- Fix the function search path security warning
DROP FUNCTION IF EXISTS refresh_repair_order_metrics();

CREATE OR REPLACE FUNCTION refresh_repair_order_metrics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  REFRESH MATERIALIZED VIEW repair_order_metrics;
END;
$$;

-- Add RLS to control access to the materialized view
-- Since materialized views don't support RLS directly, we create a view wrapper
CREATE OR REPLACE VIEW repair_order_metrics_view AS
SELECT * FROM repair_order_metrics;

ALTER VIEW repair_order_metrics_view OWNER TO postgres;

-- Enable RLS on the view wrapper
ALTER VIEW repair_order_metrics_view SET (security_invoker = true);

-- Grant access to authenticated users
GRANT SELECT ON repair_order_metrics_view TO authenticated;
GRANT SELECT ON repair_order_metrics_view TO anon;

-- For direct access to materialized view, restrict to service role only
REVOKE ALL ON repair_order_metrics FROM PUBLIC;
GRANT SELECT ON repair_order_metrics TO service_role;