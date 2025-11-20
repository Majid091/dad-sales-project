-- Step 1: Drop existing foreign key from inspection_items
ALTER TABLE inspection_items 
DROP CONSTRAINT IF EXISTS inspection_items_inspection_fkey;

-- Step 2: Drop the existing primary key on browser_inspections
ALTER TABLE browser_inspections 
DROP CONSTRAINT IF EXISTS browser_inspections_pkey;

-- Step 3: Make completed_date nullable
ALTER TABLE browser_inspections 
ALTER COLUMN completed_date DROP NOT NULL;

-- Step 4: Add id back as primary key for database integrity
ALTER TABLE browser_inspections 
ADD PRIMARY KEY (id);

-- Step 5: Add unique constraint on (id, completed_date) to allow the composite relationship
CREATE UNIQUE INDEX IF NOT EXISTS browser_inspections_id_completed_date_key 
ON browser_inspections (id, completed_date);

-- Step 6: Recreate the foreign key using the composite columns
ALTER TABLE inspection_items
ADD CONSTRAINT inspection_items_inspection_fkey 
FOREIGN KEY (inspection_id, inspection_completed_date) 
REFERENCES browser_inspections (id, completed_date)
ON DELETE CASCADE
ON UPDATE CASCADE
DEFERRABLE INITIALLY DEFERRED;