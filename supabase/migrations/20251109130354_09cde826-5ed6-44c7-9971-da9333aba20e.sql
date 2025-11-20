-- Enable realtime for all Tekmetric tables
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_jobs;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_labor;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_parts;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_fees;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_discounts;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_sublets;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_sublet_items;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_customer_concerns;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_canned_jobs;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_canned_job_labor;
ALTER PUBLICATION supabase_realtime ADD TABLE tekmetric_canned_job_parts;