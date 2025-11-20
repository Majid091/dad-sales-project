-- Create or replace the inspection_summary_by_shop view to aggregate inspection metrics by shop
DROP VIEW IF EXISTS inspection_summary_by_shop;

CREATE VIEW inspection_summary_by_shop AS
SELECT 
  i.shop_id,
  COUNT(DISTINCT i.repair_order_id) as total_ros_with_inspection,
  COUNT(i.id) as total_inspections,
  COUNT(CASE WHEN i.completed_at IS NOT NULL THEN 1 END) as inspections_completed,
  AVG(i.progress_percent) as avg_completion_percent,
  COUNT(CASE WHEN i.sent_to_customer THEN 1 END) as inspections_sent,
  COUNT(CASE WHEN i.viewed_by_customer THEN 1 END) as inspections_viewed
FROM 
  inspections i
WHERE 
  i.shop_id IS NOT NULL
GROUP BY 
  i.shop_id;