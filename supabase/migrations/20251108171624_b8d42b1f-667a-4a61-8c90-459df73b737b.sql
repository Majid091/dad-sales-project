-- Create sync progress tracking table
CREATE TABLE IF NOT EXISTS public.tekmetric_sync_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id INTEGER NOT NULL,
  phase TEXT NOT NULL,
  page_number INTEGER DEFAULT 1,
  total_pages INTEGER,
  status TEXT DEFAULT 'in_progress',
  records_synced INTEGER DEFAULT 0,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT unique_shop_phase UNIQUE (shop_id, phase)
);

-- Enable RLS
ALTER TABLE public.tekmetric_sync_progress ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Public can view sync progress"
  ON public.tekmetric_sync_progress
  FOR SELECT
  USING (true);

CREATE POLICY "Public can insert sync progress"
  ON public.tekmetric_sync_progress
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public can update sync progress"
  ON public.tekmetric_sync_progress
  FOR UPDATE
  USING (true);

CREATE POLICY "Public can delete sync progress"
  ON public.tekmetric_sync_progress
  FOR DELETE
  USING (true);

CREATE POLICY "Service role can manage sync progress"
  ON public.tekmetric_sync_progress
  FOR ALL
  USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);