-- Update RLS policies to allow authenticated users to insert/update/delete data

-- tekmetric_historical_performance policies
DROP POLICY IF EXISTS "Authenticated users can insert historical performance" ON tekmetric_historical_performance;
DROP POLICY IF EXISTS "Authenticated users can update historical performance" ON tekmetric_historical_performance;
DROP POLICY IF EXISTS "Authenticated users can delete historical performance" ON tekmetric_historical_performance;

CREATE POLICY "Authenticated users can insert historical performance"
ON tekmetric_historical_performance FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update historical performance"
ON tekmetric_historical_performance FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete historical performance"
ON tekmetric_historical_performance FOR DELETE
TO authenticated
USING (true);

-- tekmetric_shops policies
DROP POLICY IF EXISTS "Authenticated users can insert shops" ON tekmetric_shops;
DROP POLICY IF EXISTS "Authenticated users can update shops" ON tekmetric_shops;
DROP POLICY IF EXISTS "Authenticated users can delete shops" ON tekmetric_shops;

CREATE POLICY "Authenticated users can insert shops"
ON tekmetric_shops FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update shops"
ON tekmetric_shops FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete shops"
ON tekmetric_shops FOR DELETE
TO authenticated
USING (true);

-- tekmetric_wip_jobs policies
DROP POLICY IF EXISTS "Authenticated users can insert WIP jobs" ON tekmetric_wip_jobs;
DROP POLICY IF EXISTS "Authenticated users can update WIP jobs" ON tekmetric_wip_jobs;
DROP POLICY IF EXISTS "Authenticated users can delete WIP jobs" ON tekmetric_wip_jobs;

CREATE POLICY "Authenticated users can insert WIP jobs"
ON tekmetric_wip_jobs FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update WIP jobs"
ON tekmetric_wip_jobs FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete WIP jobs"
ON tekmetric_wip_jobs FOR DELETE
TO authenticated
USING (true);

-- inspections policies
DROP POLICY IF EXISTS "Authenticated users can insert inspections" ON inspections;
DROP POLICY IF EXISTS "Authenticated users can update inspections" ON inspections;
DROP POLICY IF EXISTS "Authenticated users can delete inspections" ON inspections;

CREATE POLICY "Authenticated users can insert inspections"
ON inspections FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update inspections"
ON inspections FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete inspections"
ON inspections FOR DELETE
TO authenticated
USING (true);

-- inspection_items policies
DROP POLICY IF EXISTS "Authenticated users can insert inspection items" ON inspection_items;
DROP POLICY IF EXISTS "Authenticated users can update inspection items" ON inspection_items;
DROP POLICY IF EXISTS "Authenticated users can delete inspection items" ON inspection_items;

CREATE POLICY "Authenticated users can insert inspection items"
ON inspection_items FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update inspection items"
ON inspection_items FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete inspection items"
ON inspection_items FOR DELETE
TO authenticated
USING (true);

-- inspection_shares policies
DROP POLICY IF EXISTS "Authenticated users can insert inspection shares" ON inspection_shares;
DROP POLICY IF EXISTS "Authenticated users can update inspection shares" ON inspection_shares;
DROP POLICY IF EXISTS "Authenticated users can delete inspection shares" ON inspection_shares;

CREATE POLICY "Authenticated users can insert inspection shares"
ON inspection_shares FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update inspection shares"
ON inspection_shares FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete inspection shares"
ON inspection_shares FOR DELETE
TO authenticated
USING (true);

-- tekmetric_sync_log policies
DROP POLICY IF EXISTS "Authenticated users can insert sync log" ON tekmetric_sync_log;
DROP POLICY IF EXISTS "Authenticated users can update sync log" ON tekmetric_sync_log;
DROP POLICY IF EXISTS "Authenticated users can delete sync log" ON tekmetric_sync_log;

CREATE POLICY "Authenticated users can insert sync log"
ON tekmetric_sync_log FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update sync log"
ON tekmetric_sync_log FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete sync log"
ON tekmetric_sync_log FOR DELETE
TO authenticated
USING (true);