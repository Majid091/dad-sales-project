-- Schema changes with proper constraint handling

-- Step 1: Drop foreign key constraints first
ALTER TABLE inspection_items DROP CONSTRAINT IF EXISTS inspection_items_inspection_id_fkey;
ALTER TABLE inspection_shares DROP CONSTRAINT IF EXISTS inspection_shares_inspection_id_fkey;

-- Step 2: Drop existing primary keys
ALTER TABLE browser_inspections DROP CONSTRAINT IF EXISTS browser_inspections_pkey CASCADE;
ALTER TABLE inspection_items DROP CONSTRAINT IF EXISTS inspection_items_pkey CASCADE;

-- Step 3: Create composite primary key on browser_inspections
ALTER TABLE browser_inspections 
ADD CONSTRAINT browser_inspections_pkey PRIMARY KEY (id, created_at);

-- Step 4: Create unique constraint on inspection_items to prevent duplicates
CREATE UNIQUE INDEX inspection_items_unique_idx 
ON inspection_items (inspection_id, inspection_created_at, COALESCE(name, ''));

-- Step 5: Add id as primary key for inspection_items
ALTER TABLE inspection_items 
ADD CONSTRAINT inspection_items_pkey PRIMARY KEY (id);

-- Step 6: Create composite foreign key from inspection_items to browser_inspections
ALTER TABLE inspection_items
ADD CONSTRAINT inspection_items_inspection_fkey 
FOREIGN KEY (inspection_id, inspection_created_at) 
REFERENCES browser_inspections(id, created_at) 
ON DELETE CASCADE;

-- Step 7: Keep inspection_shares with simple reference (not composite)
-- Just add an index for performance
CREATE INDEX IF NOT EXISTS inspection_shares_inspection_id_idx 
ON inspection_shares(inspection_id);

-- Step 8: Update the trigger function
CREATE OR REPLACE FUNCTION public.sync_inspection_posted_date()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE browser_inspections
  SET posted_date = NEW.posted_date
  WHERE id = NEW.inspection_id
    AND created_at = NEW.inspection_created_at
    AND (posted_date IS NULL OR posted_date != NEW.posted_date);
  
  RETURN NEW;
END;
$function$;

-- Step 9: Create trigger
DROP TRIGGER IF EXISTS sync_inspection_posted_date_trigger ON inspection_items;
CREATE TRIGGER sync_inspection_posted_date_trigger
AFTER INSERT OR UPDATE OF posted_date ON inspection_items
FOR EACH ROW
EXECUTE FUNCTION sync_inspection_posted_date();