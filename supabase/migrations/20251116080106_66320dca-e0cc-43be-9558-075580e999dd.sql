-- Create function to get repair order field statistics
CREATE OR REPLACE FUNCTION public.get_repair_order_field_stats(p_shop_id integer DEFAULT NULL)
RETURNS TABLE (
  field_name text,
  total_records bigint,
  populated_records bigint,
  null_records bigint,
  percent_populated numeric
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  WITH base_count AS (
    SELECT COUNT(*) as total
    FROM tekmetric_repair_orders
    WHERE (p_shop_id IS NULL OR shop_id = p_shop_id)
  )
  SELECT 
    'technician_id'::text as field_name,
    bc.total as total_records,
    COUNT(ro.technician_id) as populated_records,
    bc.total - COUNT(ro.technician_id) as null_records,
    ROUND((COUNT(ro.technician_id)::numeric / NULLIF(bc.total, 0)) * 100, 2) as percent_populated
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'service_writer_id'::text,
    bc.total,
    COUNT(ro.service_writer_id),
    bc.total - COUNT(ro.service_writer_id),
    ROUND((COUNT(ro.service_writer_id)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'status_id'::text,
    bc.total,
    COUNT(ro.status_id),
    bc.total - COUNT(ro.status_id),
    ROUND((COUNT(ro.status_id)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'status_code'::text,
    bc.total,
    COUNT(ro.status_code),
    bc.total - COUNT(ro.status_code),
    ROUND((COUNT(ro.status_code)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'status_name'::text,
    bc.total,
    COUNT(ro.status_name),
    bc.total - COUNT(ro.status_name),
    ROUND((COUNT(ro.status_name)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'label_id'::text,
    bc.total,
    COUNT(ro.label_id),
    bc.total - COUNT(ro.label_id),
    ROUND((COUNT(ro.label_id)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'label_code'::text,
    bc.total,
    COUNT(ro.label_code),
    bc.total - COUNT(ro.label_code),
    ROUND((COUNT(ro.label_code)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'label_name'::text,
    bc.total,
    COUNT(ro.label_name),
    bc.total - COUNT(ro.label_name),
    ROUND((COUNT(ro.label_name)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'custom_label_name'::text,
    bc.total,
    COUNT(ro.custom_label_name),
    bc.total - COUNT(ro.custom_label_name),
    ROUND((COUNT(ro.custom_label_name)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'color'::text,
    bc.total,
    COUNT(ro.color),
    bc.total - COUNT(ro.color),
    ROUND((COUNT(ro.color)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total
  
  UNION ALL
  
  SELECT 
    'appointment_start_time'::text,
    bc.total,
    COUNT(ro.appointment_start_time),
    bc.total - COUNT(ro.appointment_start_time),
    ROUND((COUNT(ro.appointment_start_time)::numeric / NULLIF(bc.total, 0)) * 100, 2)
  FROM tekmetric_repair_orders ro, base_count bc
  WHERE (p_shop_id IS NULL OR ro.shop_id = p_shop_id)
  GROUP BY bc.total;
END;
$$;