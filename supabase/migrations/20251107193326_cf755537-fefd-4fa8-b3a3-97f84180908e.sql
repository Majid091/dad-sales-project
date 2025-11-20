-- Add public INSERT policy for tekmetric_sublets
CREATE POLICY "Public can insert sublets"
ON tekmetric_sublets
FOR INSERT
TO public
WITH CHECK (true);

-- Add public UPDATE policy for tekmetric_sublets
CREATE POLICY "Public can update sublets"
ON tekmetric_sublets
FOR UPDATE
TO public
USING (true);

-- Add public DELETE policy for tekmetric_sublets
CREATE POLICY "Public can delete sublets"
ON tekmetric_sublets
FOR DELETE
TO public
USING (true);

-- Add public INSERT policy for tekmetric_sublet_items
CREATE POLICY "Public can insert sublet items"
ON tekmetric_sublet_items
FOR INSERT
TO public
WITH CHECK (true);

-- Add public UPDATE policy for tekmetric_sublet_items
CREATE POLICY "Public can update sublet items"
ON tekmetric_sublet_items
FOR UPDATE
TO public
USING (true);

-- Add public DELETE policy for tekmetric_sublet_items
CREATE POLICY "Public can delete sublet items"
ON tekmetric_sublet_items
FOR DELETE
TO public
USING (true);