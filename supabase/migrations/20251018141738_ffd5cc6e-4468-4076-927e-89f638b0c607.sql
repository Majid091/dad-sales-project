-- Add individual profit columns for parts, labor, and sublet to tekmetric_historical_performance
ALTER TABLE public.tekmetric_historical_performance
ADD COLUMN parts_profit numeric NOT NULL DEFAULT 0,
ADD COLUMN parts_profit_percent numeric NOT NULL DEFAULT 0,
ADD COLUMN labor_profit numeric NOT NULL DEFAULT 0,
ADD COLUMN labor_profit_percent numeric NOT NULL DEFAULT 0,
ADD COLUMN sublet_profit numeric NOT NULL DEFAULT 0,
ADD COLUMN sublet_profit_percent numeric NOT NULL DEFAULT 0;