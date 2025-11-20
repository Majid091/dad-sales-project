-- Step 1: Populate NULL completed_date with created_at as fallback
UPDATE browser_inspections
SET completed_date = created_at
WHERE completed_date IS NULL;

-- Step 2: Make completed_date NOT NULL
ALTER TABLE browser_inspections 
ALTER COLUMN completed_date SET NOT NULL;

-- Step 3: Drop the foreign key constraint from inspection_items
ALTER TABLE inspection_items DROP CONSTRAINT IF EXISTS inspection_items_inspection_fkey;

-- Step 4: Drop the composite PK on browser_inspections
ALTER TABLE browser_inspections DROP CONSTRAINT IF EXISTS browser_inspections_pkey;

-- Step 5: Rename column in inspection_items
ALTER TABLE inspection_items 
RENAME COLUMN inspection_created_at TO inspection_completed_date;

-- Step 6: Update inspection_completed_date values from browser_inspections.completed_date
UPDATE inspection_items ii
SET inspection_completed_date = bi.completed_date
FROM browser_inspections bi
WHERE ii.inspection_id = bi.id;

-- Step 7: Make inspection_completed_date NOT NULL
ALTER TABLE inspection_items 
ALTER COLUMN inspection_completed_date SET NOT NULL;

-- Step 8: Create new composite PK on browser_inspections using completed_date
ALTER TABLE browser_inspections 
ADD CONSTRAINT browser_inspections_pkey PRIMARY KEY (id, completed_date);

-- Step 9: Drop and recreate the unique index on inspection_items
DROP INDEX IF EXISTS inspection_items_unique_idx;
CREATE UNIQUE INDEX inspection_items_unique_idx 
ON inspection_items (inspection_id, inspection_completed_date, COALESCE(name, ''));

-- Step 10: Recreate foreign key constraint with new composite key
ALTER TABLE inspection_items
ADD CONSTRAINT inspection_items_inspection_fkey 
FOREIGN KEY (inspection_id, inspection_completed_date) 
REFERENCES browser_inspections(id, completed_date) 
ON DELETE CASCADE;

-- Step 11: Update the trigger function to use completed_date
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
    AND completed_date = NEW.inspection_completed_date
    AND (posted_date IS NULL OR posted_date != NEW.posted_date);
  
  RETURN NEW;
END;
$function$;