-- Migration to fix browser_inspections and inspection_items schema
-- Step 1: Add inspection_created_at column to inspection_items
ALTER TABLE inspection_items 
ADD COLUMN IF NOT EXISTS inspection_created_at timestamp with time zone;

-- Step 2: Populate inspection_created_at from browser_inspections for existing records
UPDATE inspection_items ii
SET inspection_created_at = bi.created_at
FROM browser_inspections bi
WHERE ii.inspection_id = bi.id
AND ii.inspection_created_at IS NULL;

-- Step 3: Delete duplicate records, keeping only the one with the latest last_sync_at
-- This handles duplicates based on (inspection_id, inspection_created_at, name)
DELETE FROM inspection_items
WHERE id IN (
  SELECT id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY inspection_id, inspection_created_at, COALESCE(name, '') 
        ORDER BY last_sync_at DESC NULLS LAST, updated_at_tm DESC NULLS LAST, id DESC
      ) as rn
    FROM inspection_items
  ) t
  WHERE rn > 1
);

-- Step 4: Make inspection_created_at NOT NULL
ALTER TABLE inspection_items 
ALTER COLUMN inspection_created_at SET NOT NULL;