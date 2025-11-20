-- Fix numeric precision for tekmetric_historical_performance table
-- The profit_percent field has NUMERIC(5,2) which overflows for values > 999.99%
-- Update to NUMERIC(8,2) to allow percentages up to 999,999.99%

ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN profit_percent TYPE NUMERIC(8,2);

-- Ensure profit fields have appropriate precision (they currently show NULL)
ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN parts_profit TYPE NUMERIC(12,2);

ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN labor_profit TYPE NUMERIC(12,2);

ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN sublet_profit TYPE NUMERIC(12,2);

ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN parts_profit_percent TYPE NUMERIC(8,2);

ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN labor_profit_percent TYPE NUMERIC(8,2);

ALTER TABLE tekmetric_historical_performance
  ALTER COLUMN sublet_profit_percent TYPE NUMERIC(8,2);