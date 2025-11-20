-- Create browser_inspections table for extension data
CREATE TABLE public.browser_inspections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ro_number TEXT NOT NULL,
  ro_href TEXT,
  customer_name TEXT,
  vehicle_info TEXT,
  inspection_type TEXT,
  inspection_href TEXT,
  completed_date TIMESTAMP WITH TIME ZONE,
  service_writer TEXT,
  technician TEXT,
  ratings_approved INTEGER DEFAULT 0,
  ratings_warning INTEGER DEFAULT 0,
  ratings_rejected INTEGER DEFAULT 0,
  ratings_removed INTEGER DEFAULT 0,
  attachments_video INTEGER DEFAULT 0,
  attachments_photo INTEGER DEFAULT 0,
  attachments_document INTEGER DEFAULT 0,
  sent_to_customer TEXT,
  scraped_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.browser_inspections ENABLE ROW LEVEL SECURITY;

-- Allow public insert (from browser extension)
CREATE POLICY "Public can insert browser inspections" 
ON public.browser_inspections 
FOR INSERT 
TO anon
WITH CHECK (true);

-- Allow authenticated users to view
CREATE POLICY "Authenticated users can view browser inspections" 
ON public.browser_inspections 
FOR SELECT 
TO authenticated
USING (true);

-- Allow public to view (optional, if you want unauthenticated access)
CREATE POLICY "Public can view browser inspections" 
ON public.browser_inspections 
FOR SELECT 
TO anon
USING (true);

-- Service role can manage all
CREATE POLICY "Service role can manage browser inspections" 
ON public.browser_inspections 
FOR ALL 
TO service_role
USING (true);