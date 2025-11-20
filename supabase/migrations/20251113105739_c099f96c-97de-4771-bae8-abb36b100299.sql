-- Drop existing foreign key constraints if they exist
ALTER TABLE public.inspection_items 
  DROP CONSTRAINT IF EXISTS fk_inspection_items_browser_inspection CASCADE;

ALTER TABLE public.inspection_shares 
  DROP CONSTRAINT IF EXISTS fk_inspection_shares_browser_inspection CASCADE;

-- Drop the inspections table (CASCADE will drop any dependent constraints)
DROP TABLE IF EXISTS public.inspections CASCADE;

-- Alter inspection_items.inspection_id to uuid type to match browser_inspections.id
ALTER TABLE public.inspection_items 
  ALTER COLUMN inspection_id TYPE uuid USING inspection_id::uuid;

-- Add foreign key constraint from inspection_items.inspection_id to browser_inspections.id
ALTER TABLE public.inspection_items
  ADD CONSTRAINT fk_inspection_items_browser_inspection
  FOREIGN KEY (inspection_id) REFERENCES public.browser_inspections(id)
  ON DELETE CASCADE;

-- Alter inspection_shares.inspection_id to uuid type to match browser_inspections.id
ALTER TABLE public.inspection_shares 
  ALTER COLUMN inspection_id TYPE uuid USING inspection_id::uuid;

-- Add foreign key constraint from inspection_shares.inspection_id to browser_inspections.id
ALTER TABLE public.inspection_shares
  ADD CONSTRAINT fk_inspection_shares_browser_inspection
  FOREIGN KEY (inspection_id) REFERENCES public.browser_inspections(id)
  ON DELETE CASCADE;