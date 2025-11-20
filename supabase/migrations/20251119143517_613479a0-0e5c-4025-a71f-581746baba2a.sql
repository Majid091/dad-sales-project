-- Drop existing authenticated-only insert policies if they exist and recreate as public
-- This ensures all users (authenticated and anonymous) can insert data

-- Browser Inspections: Ensure public insert policy is permissive
DROP POLICY IF EXISTS "Public can insert browser inspections" ON browser_inspections;
CREATE POLICY "Public can insert browser inspections" 
ON browser_inspections 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

-- Inspection Items: Ensure public insert policy is permissive
DROP POLICY IF EXISTS "Public can insert inspection items" ON inspection_items;
CREATE POLICY "Public can insert inspection items" 
ON inspection_items 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);