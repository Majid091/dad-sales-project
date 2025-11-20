-- Create inspections table to store inspection data from Tekmetric
CREATE TABLE IF NOT EXISTS public.inspections (
  id TEXT PRIMARY KEY,
  shop_id INTEGER NOT NULL,
  repair_order_id TEXT NOT NULL,
  vehicle_id TEXT,
  status TEXT,
  progress_percent NUMERIC,
  is_internal BOOLEAN DEFAULT false,
  sent_to_customer BOOLEAN DEFAULT false,
  sent_at TIMESTAMPTZ,
  viewed_by_customer BOOLEAN DEFAULT false,
  viewed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at_tm TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create inspection items table for checkpoints/line items
CREATE TABLE IF NOT EXISTS public.inspection_items (
  id TEXT PRIMARY KEY,
  inspection_id TEXT NOT NULL REFERENCES public.inspections(id) ON DELETE CASCADE,
  name TEXT,
  status TEXT,
  severity TEXT,
  notes TEXT,
  media_count INTEGER,
  updated_at_tm TIMESTAMPTZ
);

-- Create inspection shares table for customer send/view tracking
CREATE TABLE IF NOT EXISTS public.inspection_shares (
  id TEXT PRIMARY KEY,
  inspection_id TEXT NOT NULL REFERENCES public.inspections(id) ON DELETE CASCADE,
  channel TEXT,
  sent_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  viewed BOOLEAN
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_inspections_shop_ro ON public.inspections(shop_id, repair_order_id);
CREATE INDEX IF NOT EXISTS idx_inspections_updated ON public.inspections(updated_at_tm);
CREATE INDEX IF NOT EXISTS idx_items_inspection ON public.inspection_items(inspection_id);
CREATE INDEX IF NOT EXISTS idx_shares_inspection ON public.inspection_shares(inspection_id);

-- Create a view for aggregated inspection metrics by shop
CREATE OR REPLACE VIEW public.inspection_summary_by_shop AS
SELECT
  shop_id,
  COUNT(DISTINCT repair_order_id) AS total_ros_with_inspection,
  COUNT(*) FILTER (WHERE COALESCE(progress_percent, 0) >= 100) AS inspections_completed,
  AVG(COALESCE(progress_percent, 0)) AS avg_completion_percent,
  COUNT(*) FILTER (WHERE sent_to_customer = true) AS inspections_sent,
  COUNT(*) FILTER (WHERE viewed_by_customer = true OR viewed_at IS NOT NULL) AS inspections_viewed,
  COUNT(*) AS total_inspections
FROM public.inspections
GROUP BY shop_id;

-- Enable RLS on new tables
ALTER TABLE public.inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspection_shares ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for public read access
CREATE POLICY "Public can view inspections"
  ON public.inspections
  FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage inspections"
  ON public.inspections
  FOR ALL
  USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view inspection items"
  ON public.inspection_items
  FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage inspection items"
  ON public.inspection_items
  FOR ALL
  USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view inspection shares"
  ON public.inspection_shares
  FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage inspection shares"
  ON public.inspection_shares
  FOR ALL
  USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);