-- Enable required extensions for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Schedule hourly sync job for all Tekmetric shops
-- Runs at the top of every hour (0 * * * *)
SELECT cron.schedule(
  'tekmetric-hourly-sync',
  '0 * * * *',
  $$
  SELECT
    net.http_post(
        url:='https://nbwzempoubtfbrjgcfrw.supabase.co/functions/v1/tekmetric-sync',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5id3plbXBvdWJ0ZmJyamdjZnJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA1NzU2MzYsImV4cCI6MjA3NjE1MTYzNn0.twIcIbb0IOz4BOSo3wPe3NU1ogquv2ZEtDUmrH0ZBuM"}'::jsonb,
        body:='{"action": "syncAll"}'::jsonb
    ) as request_id;
  $$
);