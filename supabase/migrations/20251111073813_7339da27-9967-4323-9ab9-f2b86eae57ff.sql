-- Add posted_date column to inspection_items table
ALTER TABLE public.inspection_items
ADD COLUMN posted_date timestamp with time zone;

-- Note: PostgreSQL does not support reordering columns directly without recreating the table.
-- The physical column order in browser_inspections remains as-is, but this doesn't affect functionality.
-- Queries can still specify columns in any order desired.