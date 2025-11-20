-- Create new table for timezone-corrected historical performance
CREATE TABLE IF NOT EXISTS public.hp_timezone_new (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id INTEGER REFERENCES tekmetric_shops(id),
  month TEXT NOT NULL,
  ro_count INTEGER DEFAULT 0,
  
  -- Sales metrics
  labor_sales NUMERIC(12,2) DEFAULT 0,
  parts_sales NUMERIC(12,2) DEFAULT 0,
  sublet_sales NUMERIC(12,2) DEFAULT 0,
  discount_total NUMERIC(12,2) DEFAULT 0,
  fee_total NUMERIC(12,2) DEFAULT 0,
  total_sales NUMERIC(12,2) DEFAULT 0,
  
  -- Profit metrics
  gross NUMERIC(12,2) DEFAULT 0,
  profit NUMERIC(12,2) DEFAULT 0,
  profit_percent NUMERIC(8,2) DEFAULT 0,
  
  -- Component profits
  labor_profit NUMERIC(12,2) DEFAULT 0,
  labor_profit_percent NUMERIC(8,2) DEFAULT 0,
  parts_profit NUMERIC(12,2) DEFAULT 0,
  parts_profit_percent NUMERIC(8,2) DEFAULT 0,
  sublet_profit NUMERIC(12,2) DEFAULT 0,
  sublet_profit_percent NUMERIC(8,2) DEFAULT 0,
  
  -- Averages
  avg_ro NUMERIC(12,2) DEFAULT 0,
  tm_avg_ro NUMERIC(12,2) DEFAULT 0,
  tm_ro_sales NUMERIC(12,2) DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  UNIQUE(shop_id, month)
);

CREATE INDEX IF NOT EXISTS idx_hp_timezone_new_shop_month ON hp_timezone_new(shop_id, month);
CREATE INDEX IF NOT EXISTS idx_hp_timezone_new_month ON hp_timezone_new(month);

-- Enable RLS
ALTER TABLE hp_timezone_new ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated and anonymous users
CREATE POLICY "Allow read access to all users" ON hp_timezone_new
  FOR SELECT TO authenticated, anon USING (true);

-- Allow insert/update for service role only
CREATE POLICY "Allow insert for service role" ON hp_timezone_new
  FOR INSERT TO service_role WITH CHECK (true);

CREATE POLICY "Allow update for service role" ON hp_timezone_new
  FOR UPDATE TO service_role USING (true);