-- Fix function to have immutable search_path
CREATE OR REPLACE FUNCTION sync_inspection_posted_date()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the parent browser_inspections record with the posted_date from inspection_items
  UPDATE browser_inspections
  SET posted_date = NEW.posted_date
  WHERE id = NEW.inspection_id
    AND (posted_date IS NULL OR posted_date != NEW.posted_date);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;