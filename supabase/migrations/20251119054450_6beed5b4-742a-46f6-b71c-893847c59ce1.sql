-- Add new columns to tekmetric_historical_performance table
ALTER TABLE tekmetric_historical_performance 
ADD COLUMN IF NOT EXISTS total_sales NUMERIC(12,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS tm_ro_sales NUMERIC(12,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS tm_avg_ro NUMERIC(12,2) DEFAULT 0;