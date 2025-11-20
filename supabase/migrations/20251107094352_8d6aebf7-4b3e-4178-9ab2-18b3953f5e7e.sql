-- Enable realtime for Tekmetric sync tables
-- This allows the frontend to watch for INSERT events in real-time

-- Set REPLICA IDENTITY to FULL for complete row data during updates
ALTER TABLE public.tekmetric_customers REPLICA IDENTITY FULL;
ALTER TABLE public.tekmetric_vehicles REPLICA IDENTITY FULL;
ALTER TABLE public.tekmetric_employees REPLICA IDENTITY FULL;
ALTER TABLE public.tekmetric_repair_orders REPLICA IDENTITY FULL;

-- Add tables to supabase_realtime publication to activate real-time functionality
ALTER PUBLICATION supabase_realtime ADD TABLE public.tekmetric_customers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tekmetric_vehicles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tekmetric_employees;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tekmetric_repair_orders;