-- Add shop_id and posted_date columns to browser_inspections table
ALTER TABLE public.browser_inspections
ADD COLUMN shop_id integer,
ADD COLUMN posted_date timestamp with time zone;