import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting migration...');

    // Drop existing views and materialized view
    await supabase.rpc('exec_sql', {
      query: 'DROP VIEW IF EXISTS repair_order_metrics_view'
    }).throwOnError();

    await supabase.rpc('exec_sql', {
      query: 'DROP MATERIALIZED VIEW IF EXISTS repair_order_metrics'
    }).throwOnError();

    console.log('Dropped old views');

    // Create the materialized view
    const createViewSQL = `
CREATE MATERIALIZED VIEW repair_order_metrics AS
WITH parts_costs AS (
  SELECT
    ro.id AS repair_order_id,
    COALESCE(SUM(p.cost * COALESCE(p.quantity, 1)), 0) AS total_parts_cost_cents
  FROM tekmetric_repair_orders ro
  LEFT JOIN tekmetric_jobs j ON j.repair_order_id = ro.id
  LEFT JOIN tekmetric_parts p ON p.job_id = j.id
  GROUP BY ro.id
),
sublet_costs AS (
  SELECT
    s.repair_order_id,
    COALESCE(SUM(s.cost), 0) AS total_sublet_cost_cents
  FROM tekmetric_sublets s
  GROUP BY s.repair_order_id
),
resolved_month AS (
  SELECT
    ro.id AS repair_order_id,
    ro.shop_id,
    ro.repair_order_number,
    ((ro.posted_date AT TIME ZONE 'UTC') 
      AT TIME ZONE COALESCE(shops.timezone, 'UTC')) AS month_anchor
  FROM tekmetric_repair_orders ro
  LEFT JOIN tekmetric_shops shops ON shops.id = ro.shop_id
  WHERE ro.posted_date IS NOT NULL
)
SELECT
  ro.id AS repair_order_id,
  ro.shop_id,
  ro.repair_order_number,
  rm.month_anchor,
  TO_CHAR(rm.month_anchor, 'YYYY-MM') AS anchor_month,
  COALESCE(ro.labor_sales, 0) AS labor_sales_cents,
  COALESCE(ro.parts_sales, 0) AS parts_sales_cents,
  COALESCE(ro.sublet_sales, 0) AS sublet_sales_cents,
  COALESCE(ro.discount_total, 0) AS discount_total_cents,
  COALESCE(ro.fee_total, 0) AS fee_total_cents,
  COALESCE(ro.total_sales, 0) AS total_sales_cents,
  COALESCE(ro.taxes, 0) AS taxes_cents,
  COALESCE(ro.amount_paid, 0) AS amount_paid_cents,
  ro.labor_sales / 100.0 AS labor_sales_dollars,
  ro.parts_sales / 100.0 AS parts_sales_dollars,
  ro.sublet_sales / 100.0 AS sublet_sales_dollars,
  ro.discount_total / 100.0 AS discount_total_dollars,
  ro.fee_total / 100.0 AS fee_total_dollars,
  ro.total_sales / 100.0 AS total_sales_dollars,
  ro.taxes / 100.0 AS taxes_dollars,
  ro.amount_paid / 100.0 AS amount_paid_dollars,
  ro.labor_sales / 100.0 AS labor_cost_dollars,
  pc.total_parts_cost_cents / 100.0 AS parts_cost_dollars,
  sc.total_sublet_cost_cents / 100.0 AS sublet_cost_dollars,
  (
    ro.labor_sales +
    ro.parts_sales +
    ro.sublet_sales +
    ro.fee_total -
    ro.discount_total
  ) / 100.0 AS gross_dollars,
  (
    (
      ro.labor_sales +
      ro.parts_sales +
      ro.sublet_sales +
      ro.fee_total -
      ro.discount_total
    )
    -
    (
      ro.labor_sales +
      pc.total_parts_cost_cents +
      sc.total_sublet_cost_cents
    )
  ) / 100.0 AS profit_dollars
FROM tekmetric_repair_orders ro
JOIN resolved_month rm ON rm.repair_order_id = ro.id
LEFT JOIN parts_costs pc ON pc.repair_order_id = ro.id
LEFT JOIN sublet_costs sc ON sc.repair_order_id = ro.id
`;

    await supabase.rpc('exec_sql', { query: createViewSQL }).throwOnError();
    console.log('Created materialized view');

    // Create indexes
    await supabase.rpc('exec_sql', {
      query: 'CREATE INDEX idx_repair_order_metrics_shop_id ON repair_order_metrics(shop_id)'
    }).throwOnError();

    await supabase.rpc('exec_sql', {
      query: 'CREATE INDEX idx_repair_order_metrics_month ON repair_order_metrics(anchor_month)'
    }).throwOnError();

    await supabase.rpc('exec_sql', {
      query: 'CREATE INDEX idx_repair_order_metrics_anchor_ts ON repair_order_metrics(month_anchor)'
    }).throwOnError();

    console.log('Created indexes');

    // Create wrapper view
    await supabase.rpc('exec_sql', {
      query: `CREATE VIEW repair_order_metrics_view
WITH (security_invoker = true)
AS SELECT * FROM repair_order_metrics`
    }).throwOnError();

    await supabase.rpc('exec_sql', {
      query: 'GRANT SELECT ON repair_order_metrics_view TO authenticated, anon'
    }).throwOnError();

    console.log('Created wrapper view');

    // Refresh the materialized view
    await supabase.rpc('exec_sql', {
      query: 'REFRESH MATERIALIZED VIEW repair_order_metrics'
    }).throwOnError();

    console.log('Refreshed materialized view');

    return new Response(
      JSON.stringify({ success: true, message: 'Migration completed successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Migration error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
