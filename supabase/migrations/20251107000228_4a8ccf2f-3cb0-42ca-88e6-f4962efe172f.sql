-- Add last_sync_at timestamp to all Tekmetric tables for incremental sync tracking

-- Core entity tables
ALTER TABLE tekmetric_customers ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_customer_phones ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_vehicles ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_employees ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_appointments ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Repair order related tables
ALTER TABLE tekmetric_repair_orders ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_customer_concerns ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Job related tables
ALTER TABLE tekmetric_jobs ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_labor ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_parts ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_sublets ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_sublet_items ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_discounts ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_fees ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Canned job tables
ALTER TABLE tekmetric_canned_jobs ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_canned_job_labor ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE tekmetric_canned_job_parts ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Inspection tables
ALTER TABLE inspections ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE inspection_items ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();
ALTER TABLE inspection_shares ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Create indexes on last_sync_at for efficient incremental sync queries
CREATE INDEX IF NOT EXISTS idx_customers_last_sync ON tekmetric_customers(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_vehicles_last_sync ON tekmetric_vehicles(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_employees_last_sync ON tekmetric_employees(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_appointments_last_sync ON tekmetric_appointments(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_repair_orders_last_sync ON tekmetric_repair_orders(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_jobs_last_sync ON tekmetric_jobs(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_canned_jobs_last_sync ON tekmetric_canned_jobs(last_sync_at);
CREATE INDEX IF NOT EXISTS idx_inspections_last_sync ON inspections(last_sync_at);