-- Create customers table
CREATE TABLE IF NOT EXISTS public.tekmetric_customers (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES public.tekmetric_shops(id),
  customer_type_id INTEGER NOT NULL DEFAULT 1,
  customer_type_code TEXT,
  customer_type_name TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT,
  email TEXT,
  contact_first_name TEXT,
  contact_last_name TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  full_address TEXT,
  notes TEXT,
  eligible_for_accounts_receivable BOOLEAN DEFAULT false,
  credit_limit NUMERIC DEFAULT 0,
  ok_for_marketing BOOLEAN DEFAULT false,
  birthday DATE,
  created_at_tm TIMESTAMP WITH TIME ZONE,
  updated_at_tm TIMESTAMP WITH TIME ZONE,
  deleted_at_tm TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create customer phones table (one-to-many relationship)
CREATE TABLE IF NOT EXISTS public.tekmetric_customer_phones (
  id BIGSERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES public.tekmetric_customers(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  phone_type TEXT,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create vehicles table
CREATE TABLE IF NOT EXISTS public.tekmetric_vehicles (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES public.tekmetric_customers(id),
  shop_id INTEGER NOT NULL REFERENCES public.tekmetric_shops(id),
  year INTEGER,
  make TEXT,
  model TEXT,
  sub_model TEXT,
  engine TEXT,
  color TEXT,
  license_plate TEXT,
  state TEXT,
  vin TEXT,
  drive_type TEXT,
  transmission TEXT,
  body_type TEXT,
  notes TEXT,
  unit_number TEXT,
  production_date DATE,
  created_at_tm TIMESTAMP WITH TIME ZONE,
  updated_at_tm TIMESTAMP WITH TIME ZONE,
  deleted_at_tm TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create repair orders table (comprehensive version)
CREATE TABLE IF NOT EXISTS public.tekmetric_repair_orders (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES public.tekmetric_shops(id),
  repair_order_number INTEGER NOT NULL,
  customer_id INTEGER REFERENCES public.tekmetric_customers(id),
  vehicle_id INTEGER REFERENCES public.tekmetric_vehicles(id),
  technician_id INTEGER,
  service_writer_id INTEGER,
  status_id INTEGER,
  status_code TEXT,
  status_name TEXT,
  label_id INTEGER,
  label_code TEXT,
  label_name TEXT,
  custom_label_name TEXT,
  color TEXT,
  appointment_start_time TIMESTAMP WITH TIME ZONE,
  miles_in INTEGER,
  miles_out INTEGER,
  keytag TEXT,
  completed_date TIMESTAMP WITH TIME ZONE,
  posted_date TIMESTAMP WITH TIME ZONE,
  labor_sales NUMERIC DEFAULT 0,
  parts_sales NUMERIC DEFAULT 0,
  sublet_sales NUMERIC DEFAULT 0,
  discount_total NUMERIC DEFAULT 0,
  fee_total NUMERIC DEFAULT 0,
  taxes NUMERIC DEFAULT 0,
  amount_paid NUMERIC DEFAULT 0,
  total_sales NUMERIC DEFAULT 0,
  created_at_tm TIMESTAMP WITH TIME ZONE,
  updated_at_tm TIMESTAMP WITH TIME ZONE,
  deleted_at_tm TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(shop_id, repair_order_number)
);

-- Create jobs table
CREATE TABLE IF NOT EXISTS public.tekmetric_jobs (
  id INTEGER PRIMARY KEY,
  repair_order_id INTEGER NOT NULL REFERENCES public.tekmetric_repair_orders(id) ON DELETE CASCADE,
  vehicle_id INTEGER REFERENCES public.tekmetric_vehicles(id),
  customer_id INTEGER REFERENCES public.tekmetric_customers(id),
  name TEXT NOT NULL,
  authorized BOOLEAN DEFAULT false,
  authorized_date TIMESTAMP WITH TIME ZONE,
  selected BOOLEAN DEFAULT false,
  technician_id INTEGER,
  note TEXT,
  parts_total NUMERIC DEFAULT 0,
  labor_total NUMERIC DEFAULT 0,
  discount_total NUMERIC DEFAULT 0,
  fee_total NUMERIC DEFAULT 0,
  subtotal NUMERIC DEFAULT 0,
  labor_hours NUMERIC DEFAULT 0,
  logged_hours NUMERIC DEFAULT 0,
  sort_order INTEGER,
  created_at_tm TIMESTAMP WITH TIME ZONE,
  updated_at_tm TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create labor table
CREATE TABLE IF NOT EXISTS public.tekmetric_labor (
  id INTEGER PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES public.tekmetric_jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rate NUMERIC NOT NULL,
  hours NUMERIC NOT NULL,
  technician_id INTEGER,
  complete BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create parts table
CREATE TABLE IF NOT EXISTS public.tekmetric_parts (
  id INTEGER PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES public.tekmetric_jobs(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  brand TEXT,
  name TEXT,
  part_number TEXT,
  description TEXT,
  cost NUMERIC DEFAULT 0,
  retail NUMERIC DEFAULT 0,
  model TEXT,
  width TEXT,
  ratio INTEGER,
  diameter INTEGER,
  construction_type TEXT,
  load_index TEXT,
  speed_rating TEXT,
  part_type_id INTEGER,
  part_type_code TEXT,
  part_type_name TEXT,
  part_status TEXT,
  dot_numbers TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create fees table
CREATE TABLE IF NOT EXISTS public.tekmetric_fees (
  id INTEGER PRIMARY KEY,
  repair_order_id INTEGER REFERENCES public.tekmetric_repair_orders(id) ON DELETE CASCADE,
  job_id INTEGER REFERENCES public.tekmetric_jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  total NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT fee_must_have_ro_or_job CHECK (repair_order_id IS NOT NULL OR job_id IS NOT NULL)
);

-- Create discounts table
CREATE TABLE IF NOT EXISTS public.tekmetric_discounts (
  id INTEGER PRIMARY KEY,
  repair_order_id INTEGER REFERENCES public.tekmetric_repair_orders(id) ON DELETE CASCADE,
  job_id INTEGER REFERENCES public.tekmetric_jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  total NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT discount_must_have_ro_or_job CHECK (repair_order_id IS NOT NULL OR job_id IS NOT NULL)
);

-- Create sublets table
CREATE TABLE IF NOT EXISTS public.tekmetric_sublets (
  id INTEGER PRIMARY KEY,
  repair_order_id INTEGER NOT NULL REFERENCES public.tekmetric_repair_orders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  vendor_id INTEGER,
  vendor_name TEXT,
  vendor_nickname TEXT,
  vendor_website TEXT,
  vendor_phone TEXT,
  authorized BOOLEAN,
  authorized_date TIMESTAMP WITH TIME ZONE,
  selected BOOLEAN DEFAULT false,
  note TEXT,
  price NUMERIC DEFAULT 0,
  cost NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create sublet items table
CREATE TABLE IF NOT EXISTS public.tekmetric_sublet_items (
  id INTEGER PRIMARY KEY,
  sublet_id INTEGER NOT NULL REFERENCES public.tekmetric_sublets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  cost NUMERIC DEFAULT 0,
  price NUMERIC DEFAULT 0,
  complete BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create customer concerns table
CREATE TABLE IF NOT EXISTS public.tekmetric_customer_concerns (
  id INTEGER PRIMARY KEY,
  repair_order_id INTEGER NOT NULL REFERENCES public.tekmetric_repair_orders(id) ON DELETE CASCADE,
  concern TEXT NOT NULL,
  tech_comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employees table
CREATE TABLE IF NOT EXISTS public.tekmetric_employees (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES public.tekmetric_shops(id),
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  employee_type_id INTEGER,
  employee_type_code TEXT,
  employee_type_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at_tm TIMESTAMP WITH TIME ZONE,
  updated_at_tm TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create appointments table
CREATE TABLE IF NOT EXISTS public.tekmetric_appointments (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES public.tekmetric_shops(id),
  customer_id INTEGER REFERENCES public.tekmetric_customers(id),
  vehicle_id INTEGER REFERENCES public.tekmetric_vehicles(id),
  service_writer_id INTEGER,
  technician_id INTEGER,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  notes TEXT,
  status TEXT,
  created_at_tm TIMESTAMP WITH TIME ZONE,
  updated_at_tm TIMESTAMP WITH TIME ZONE,
  deleted_at_tm TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create canned jobs table
CREATE TABLE IF NOT EXISTS public.tekmetric_canned_jobs (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES public.tekmetric_shops(id),
  name TEXT NOT NULL,
  note TEXT,
  total_cost NUMERIC DEFAULT 0,
  job_template_type TEXT,
  job_category_code TEXT,
  package_price BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create canned job labor table
CREATE TABLE IF NOT EXISTS public.tekmetric_canned_job_labor (
  id INTEGER PRIMARY KEY,
  canned_job_id INTEGER NOT NULL REFERENCES public.tekmetric_canned_jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rate NUMERIC NOT NULL,
  hours NUMERIC NOT NULL,
  complete BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create canned job parts table
CREATE TABLE IF NOT EXISTS public.tekmetric_canned_job_parts (
  id INTEGER PRIMARY KEY,
  canned_job_id INTEGER NOT NULL REFERENCES public.tekmetric_canned_jobs(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  brand TEXT,
  name TEXT,
  part_number TEXT,
  description TEXT,
  cost NUMERIC DEFAULT 0,
  retail NUMERIC DEFAULT 0,
  part_type_id INTEGER,
  part_type_code TEXT,
  part_type_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_customers_shop_id ON public.tekmetric_customers(shop_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.tekmetric_customers(email);
CREATE INDEX IF NOT EXISTS idx_customer_phones_customer_id ON public.tekmetric_customer_phones(customer_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_customer_id ON public.tekmetric_vehicles(customer_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_shop_id ON public.tekmetric_vehicles(shop_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_vin ON public.tekmetric_vehicles(vin);
CREATE INDEX IF NOT EXISTS idx_repair_orders_shop_id ON public.tekmetric_repair_orders(shop_id);
CREATE INDEX IF NOT EXISTS idx_repair_orders_customer_id ON public.tekmetric_repair_orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_repair_orders_vehicle_id ON public.tekmetric_repair_orders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_repair_orders_status_id ON public.tekmetric_repair_orders(status_id);
CREATE INDEX IF NOT EXISTS idx_jobs_repair_order_id ON public.tekmetric_jobs(repair_order_id);
CREATE INDEX IF NOT EXISTS idx_jobs_technician_id ON public.tekmetric_jobs(technician_id);
CREATE INDEX IF NOT EXISTS idx_labor_job_id ON public.tekmetric_labor(job_id);
CREATE INDEX IF NOT EXISTS idx_parts_job_id ON public.tekmetric_parts(job_id);
CREATE INDEX IF NOT EXISTS idx_employees_shop_id ON public.tekmetric_employees(shop_id);
CREATE INDEX IF NOT EXISTS idx_appointments_shop_id ON public.tekmetric_appointments(shop_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start_time ON public.tekmetric_appointments(start_time);

-- Add triggers for updated_at columns
CREATE TRIGGER update_tekmetric_customers_updated_at
  BEFORE UPDATE ON public.tekmetric_customers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_vehicles_updated_at
  BEFORE UPDATE ON public.tekmetric_vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_repair_orders_updated_at
  BEFORE UPDATE ON public.tekmetric_repair_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_jobs_updated_at
  BEFORE UPDATE ON public.tekmetric_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_labor_updated_at
  BEFORE UPDATE ON public.tekmetric_labor
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_parts_updated_at
  BEFORE UPDATE ON public.tekmetric_parts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_sublets_updated_at
  BEFORE UPDATE ON public.tekmetric_sublets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_employees_updated_at
  BEFORE UPDATE ON public.tekmetric_employees
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_appointments_updated_at
  BEFORE UPDATE ON public.tekmetric_appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tekmetric_canned_jobs_updated_at
  BEFORE UPDATE ON public.tekmetric_canned_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE public.tekmetric_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_customer_phones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_repair_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_labor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_sublets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_sublet_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_customer_concerns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_canned_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_canned_job_labor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tekmetric_canned_job_parts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (public access for now, similar to existing tables)
CREATE POLICY "Public can view customers" ON public.tekmetric_customers FOR SELECT USING (true);
CREATE POLICY "Service role can manage customers" ON public.tekmetric_customers FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);
CREATE POLICY "Authenticated users can insert customers" ON public.tekmetric_customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update customers" ON public.tekmetric_customers FOR UPDATE USING (true);

CREATE POLICY "Public can view customer phones" ON public.tekmetric_customer_phones FOR SELECT USING (true);
CREATE POLICY "Service role can manage customer phones" ON public.tekmetric_customer_phones FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view vehicles" ON public.tekmetric_vehicles FOR SELECT USING (true);
CREATE POLICY "Service role can manage vehicles" ON public.tekmetric_vehicles FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);
CREATE POLICY "Authenticated users can insert vehicles" ON public.tekmetric_vehicles FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update vehicles" ON public.tekmetric_vehicles FOR UPDATE USING (true);

CREATE POLICY "Public can view repair orders" ON public.tekmetric_repair_orders FOR SELECT USING (true);
CREATE POLICY "Service role can manage repair orders" ON public.tekmetric_repair_orders FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);
CREATE POLICY "Authenticated users can insert repair orders" ON public.tekmetric_repair_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update repair orders" ON public.tekmetric_repair_orders FOR UPDATE USING (true);

CREATE POLICY "Public can view jobs" ON public.tekmetric_jobs FOR SELECT USING (true);
CREATE POLICY "Service role can manage jobs" ON public.tekmetric_jobs FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);
CREATE POLICY "Authenticated users can insert jobs" ON public.tekmetric_jobs FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update jobs" ON public.tekmetric_jobs FOR UPDATE USING (true);

CREATE POLICY "Public can view labor" ON public.tekmetric_labor FOR SELECT USING (true);
CREATE POLICY "Service role can manage labor" ON public.tekmetric_labor FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view parts" ON public.tekmetric_parts FOR SELECT USING (true);
CREATE POLICY "Service role can manage parts" ON public.tekmetric_parts FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view fees" ON public.tekmetric_fees FOR SELECT USING (true);
CREATE POLICY "Service role can manage fees" ON public.tekmetric_fees FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view discounts" ON public.tekmetric_discounts FOR SELECT USING (true);
CREATE POLICY "Service role can manage discounts" ON public.tekmetric_discounts FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view sublets" ON public.tekmetric_sublets FOR SELECT USING (true);
CREATE POLICY "Service role can manage sublets" ON public.tekmetric_sublets FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view sublet items" ON public.tekmetric_sublet_items FOR SELECT USING (true);
CREATE POLICY "Service role can manage sublet items" ON public.tekmetric_sublet_items FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view customer concerns" ON public.tekmetric_customer_concerns FOR SELECT USING (true);
CREATE POLICY "Service role can manage customer concerns" ON public.tekmetric_customer_concerns FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view employees" ON public.tekmetric_employees FOR SELECT USING (true);
CREATE POLICY "Service role can manage employees" ON public.tekmetric_employees FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view appointments" ON public.tekmetric_appointments FOR SELECT USING (true);
CREATE POLICY "Service role can manage appointments" ON public.tekmetric_appointments FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);
CREATE POLICY "Authenticated users can insert appointments" ON public.tekmetric_appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update appointments" ON public.tekmetric_appointments FOR UPDATE USING (true);

CREATE POLICY "Public can view canned jobs" ON public.tekmetric_canned_jobs FOR SELECT USING (true);
CREATE POLICY "Service role can manage canned jobs" ON public.tekmetric_canned_jobs FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view canned job labor" ON public.tekmetric_canned_job_labor FOR SELECT USING (true);
CREATE POLICY "Service role can manage canned job labor" ON public.tekmetric_canned_job_labor FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);

CREATE POLICY "Public can view canned job parts" ON public.tekmetric_canned_job_parts FOR SELECT USING (true);
CREATE POLICY "Service role can manage canned job parts" ON public.tekmetric_canned_job_parts FOR ALL USING ((auth.jwt() ->> 'role'::text) = 'service_role'::text);