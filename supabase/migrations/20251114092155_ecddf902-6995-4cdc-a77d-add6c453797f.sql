-- Create function to sync posted_date from inspection_items to browser_inspections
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on inspection_items to sync posted_date
DROP TRIGGER IF EXISTS trigger_sync_inspection_posted_date ON inspection_items;
CREATE TRIGGER trigger_sync_inspection_posted_date
  AFTER INSERT OR UPDATE OF posted_date
  ON inspection_items
  FOR EACH ROW
  WHEN (NEW.posted_date IS NOT NULL)
  EXECUTE FUNCTION sync_inspection_posted_date();