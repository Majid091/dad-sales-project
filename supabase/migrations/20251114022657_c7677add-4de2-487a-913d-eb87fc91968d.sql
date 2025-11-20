-- Add last_processed_id column to track cursor position
ALTER TABLE tekmetric_sync_progress 
ADD COLUMN IF NOT EXISTS last_processed_id BIGINT DEFAULT 0;

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_sync_progress_last_processed 
ON tekmetric_sync_progress(shop_id, phase, last_processed_id);

-- Add comment explaining the column
COMMENT ON COLUMN tekmetric_sync_progress.last_processed_id IS 'Tracks the last repair order ID processed for cursor-based pagination in nested_data phase';