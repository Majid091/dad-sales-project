-- Enable realtime for tekmetric_sync_progress table
ALTER TABLE public.tekmetric_sync_progress REPLICA IDENTITY FULL;

-- Add table to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.tekmetric_sync_progress;
