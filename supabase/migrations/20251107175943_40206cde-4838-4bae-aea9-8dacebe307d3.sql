-- Add public INSERT, UPDATE, and DELETE policies for tekmetric_labor
CREATE POLICY "Public can insert labor"
ON public.tekmetric_labor
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Public can update labor"
ON public.tekmetric_labor
FOR UPDATE
TO public
USING (true);

CREATE POLICY "Public can delete labor"
ON public.tekmetric_labor
FOR DELETE
TO public
USING (true);

-- Add public INSERT, UPDATE, and DELETE policies for tekmetric_parts
CREATE POLICY "Public can insert parts"
ON public.tekmetric_parts
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Public can update parts"
ON public.tekmetric_parts
FOR UPDATE
TO public
USING (true);

CREATE POLICY "Public can delete parts"
ON public.tekmetric_parts
FOR DELETE
TO public
USING (true);

-- Add public INSERT, UPDATE, and DELETE policies for tekmetric_fees
CREATE POLICY "Public can insert fees"
ON public.tekmetric_fees
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Public can update fees"
ON public.tekmetric_fees
FOR UPDATE
TO public
USING (true);

CREATE POLICY "Public can delete fees"
ON public.tekmetric_fees
FOR DELETE
TO public
USING (true);

-- Add public INSERT, UPDATE, and DELETE policies for tekmetric_discounts
CREATE POLICY "Public can insert discounts"
ON public.tekmetric_discounts
FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Public can update discounts"
ON public.tekmetric_discounts
FOR UPDATE
TO public
USING (true);

CREATE POLICY "Public can delete discounts"
ON public.tekmetric_discounts
FOR DELETE
TO public
USING (true);