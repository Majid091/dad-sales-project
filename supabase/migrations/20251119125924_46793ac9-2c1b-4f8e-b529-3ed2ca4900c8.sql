-- Make inspection_completed_date nullable in inspection_items to allow null completed_date values
ALTER TABLE inspection_items 
ALTER COLUMN inspection_completed_date DROP NOT NULL;