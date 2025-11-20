-- Fix the update_updated_at_column function to set search_path
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Recreate triggers since function was dropped
CREATE TRIGGER update_tekmetric_shops_updated_at
  BEFORE UPDATE ON public.tekmetric_shops
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_historical_updated_at
  BEFORE UPDATE ON public.tekmetric_historical_performance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_wip_updated_at
  BEFORE UPDATE ON public.tekmetric_wip_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();