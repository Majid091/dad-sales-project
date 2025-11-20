-- Create enum for job status
CREATE TYPE public.job_status AS ENUM ('IN_PROGRESS', 'AGING', 'URGENT', 'COMPLETED');

-- Shops table
CREATE TABLE public.tekmetric_shops (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  full_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Historical performance data (monthly aggregated repair orders)
CREATE TABLE public.tekmetric_historical_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id INTEGER REFERENCES public.tekmetric_shops(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- Format: YYYY-MM
  gross DECIMAL(12,2) NOT NULL DEFAULT 0,
  profit DECIMAL(12,2) NOT NULL DEFAULT 0,
  labor_sales DECIMAL(12,2) NOT NULL DEFAULT 0,
  parts_sales DECIMAL(12,2) NOT NULL DEFAULT 0,
  sublet_sales DECIMAL(12,2) NOT NULL DEFAULT 0,
  ro_count INTEGER NOT NULL DEFAULT 0,
  discount_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  fee_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  profit_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  avg_ro DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(shop_id, month)
);

-- Work in progress jobs
CREATE TABLE public.tekmetric_wip_jobs (
  id TEXT PRIMARY KEY, -- Tekmetric job ID
  shop_id INTEGER REFERENCES public.tekmetric_shops(id) ON DELETE CASCADE,
  ro_number TEXT NOT NULL,
  ro_date TIMESTAMP WITH TIME ZONE,
  customer_first_name TEXT,
  customer_last_name TEXT,
  vehicle_year INTEGER,
  vehicle_make TEXT,
  vehicle_model TEXT,
  deposits_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  balance_due DECIMAL(12,2),
  status job_status NOT NULL DEFAULT 'IN_PROGRESS',
  is_completed BOOLEAN NOT NULL DEFAULT false,
  days_in_shop INTEGER NOT NULL DEFAULT 0,
  raw_data JSONB, -- Store complete Tekmetric response for reference
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Sync log to track sync history
CREATE TABLE public.tekmetric_sync_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sync_type TEXT NOT NULL, -- 'shops', 'historical', 'wip'
  shop_id INTEGER REFERENCES public.tekmetric_shops(id) ON DELETE CASCADE,
  start_date DATE,
  end_date DATE,
  records_synced INTEGER NOT NULL DEFAULT 0,
  success BOOLEAN NOT NULL DEFAULT true,
  error_message TEXT,
  synced_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_historical_shop_month ON public.tekmetric_historical_performance(shop_id, month);
CREATE INDEX idx_wip_shop_status ON public.tekmetric_wip_jobs(shop_id, status);
CREATE INDEX idx_wip_days_in_shop ON public.tekmetric_wip_jobs(days_in_shop);
CREATE INDEX idx_sync_log_type_date ON public.tekmetric_sync_log(sync_type, synced_at DESC);

-- Enable Row Level Security
ALTER TABLE public.tekmetric_shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_historical_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_wip_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_sync_log ENABLE ROW LEVEL SECURITY;

-- Create policies (public read access for dashboard)
CREATE POLICY "Public can view shops" ON public.tekmetric_shops FOR SELECT USING (true);
CREATE POLICY "Public can view historical performance" ON public.tekmetric_historical_performance FOR SELECT USING (true);
CREATE POLICY "Public can view WIP jobs" ON public.tekmetric_wip_jobs FOR SELECT USING (true);
CREATE POLICY "Public can view sync log" ON public.tekmetric_sync_log FOR SELECT USING (true);

-- Service role can manage all data (edge functions use service role)
CREATE POLICY "Service role can manage shops" ON public.tekmetric_shops FOR ALL USING (auth.jwt()->>'role' = 'service_role');
CREATE POLICY "Service role can manage historical" ON public.tekmetric_historical_performance FOR ALL USING (auth.jwt()->>'role' = 'service_role');
CREATE POLICY "Service role can manage WIP" ON public.tekmetric_wip_jobs FOR ALL USING (auth.jwt()->>'role' = 'service_role');
CREATE POLICY "Service role can manage sync log" ON public.tekmetric_sync_log FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_tekmetric_shops_updated_at
  BEFORE UPDATE ON public.tekmetric_shops
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_historical_updated_at
  BEFORE UPDATE ON public.tekmetric_historical_performance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_wip_updated_at
  BEFORE UPDATE ON public.tekmetric_wip_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable pg_cron extension for scheduled syncs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Enable pg_net extension for HTTP requests from cron
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;