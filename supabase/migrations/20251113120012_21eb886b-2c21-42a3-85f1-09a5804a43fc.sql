-- First, remove duplicates keeping only the most recent record for each ro_number
DELETE FROM browser_inspections
WHERE id IN (
  SELECT id
  FROM (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY ro_number ORDER BY scraped_at DESC, created_at DESC) as rn
    FROM browser_inspections
  ) t
  WHERE t.rn > 1
);

-- Drop existing foreign key constraints
ALTER TABLE inspection_items DROP CONSTRAINT IF EXISTS inspection_items_inspection_id_fkey;
ALTER TABLE inspection_items DROP CONSTRAINT IF EXISTS fk_inspection_items_browser_inspection;
ALTER TABLE inspection_shares DROP CONSTRAINT IF EXISTS inspection_shares_inspection_id_fkey;
ALTER TABLE inspection_shares DROP CONSTRAINT IF EXISTS fk_inspection_shares_browser_inspection;

-- Drop the existing primary key with CASCADE
ALTER TABLE browser_inspections DROP CONSTRAINT browser_inspections_pkey CASCADE;

-- Create a temporary column to store the new integer ID
ALTER TABLE browser_inspections ADD COLUMN new_id integer;
UPDATE browser_inspections SET new_id = REPLACE(ro_number, '#', '')::integer;

-- Update foreign key references in inspection_items
ALTER TABLE inspection_items ADD COLUMN new_inspection_id integer;
UPDATE inspection_items 
SET new_inspection_id = (
  SELECT REPLACE(ro_number, '#', '')::integer 
  FROM browser_inspections 
  WHERE browser_inspections.id = inspection_items.inspection_id
);

-- Update foreign key references in inspection_shares
ALTER TABLE inspection_shares ADD COLUMN new_inspection_id integer;
UPDATE inspection_shares 
SET new_inspection_id = (
  SELECT REPLACE(ro_number, '#', '')::integer 
  FROM browser_inspections 
  WHERE browser_inspections.id = inspection_shares.inspection_id
);

-- Drop old columns and rename new ones in browser_inspections
ALTER TABLE browser_inspections DROP COLUMN id;
ALTER TABLE browser_inspections RENAME COLUMN new_id TO id;
ALTER TABLE browser_inspections ALTER COLUMN id SET NOT NULL;
ALTER TABLE browser_inspections ADD PRIMARY KEY (id);

-- Drop old columns and rename new ones in inspection_items
ALTER TABLE inspection_items DROP COLUMN inspection_id;
ALTER TABLE inspection_items RENAME COLUMN new_inspection_id TO inspection_id;
ALTER TABLE inspection_items ALTER COLUMN inspection_id SET NOT NULL;

-- Drop old columns and rename new ones in inspection_shares
ALTER TABLE inspection_shares DROP COLUMN inspection_id;
ALTER TABLE inspection_shares RENAME COLUMN new_inspection_id TO inspection_id;
ALTER TABLE inspection_shares ALTER COLUMN inspection_id SET NOT NULL;

-- Re-add foreign key constraints
ALTER TABLE inspection_items 
  ADD CONSTRAINT inspection_items_inspection_id_fkey 
  FOREIGN KEY (inspection_id) 
  REFERENCES browser_inspections(id) 
  ON DELETE CASCADE;

ALTER TABLE inspection_shares 
  ADD CONSTRAINT inspection_shares_inspection_id_fkey 
  FOREIGN KEY (inspection_id) 
  REFERENCES browser_inspections(id) 
  ON DELETE CASCADE;