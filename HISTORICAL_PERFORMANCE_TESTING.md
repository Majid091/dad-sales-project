# Historical Performance Pipeline - Testing Guide

## Summary of Changes

The Historical Performance tab has been updated to use the new aggregation pipeline:

### What Changed:
1. **Data Source**: Now loads directly from `tekmetric_historical_performance` table
2. **No Auto-Sync**: Removed automatic Tekmetric API calls when data is missing
3. **Manual Refresh**: Added "Refresh Historical Data" button to trigger aggregation
4. **Warning System**: Shows alert when no data exists for selected shop
5. **Better UX**: Clear progress indicators and success/error messages

### What Stayed the Same:
- All chart visualizations and filters (MTD, YTD, Timeline)
- Summary cards showing latest month metrics
- Chart line toggles (Gross, Profit, Profit %, RO Count)
- Historical MTD table at the bottom
- No changes to other routes or components

## Testing Instructions

### Local Testing (Development Environment)

#### 1. Test Initial Load
```
Steps:
1. Navigate to Dashboard → Historical Performance tab
2. Select a shop from the dropdown
3. Observe behavior:
   - If data exists: Chart should load automatically
   - If no data: Warning alert should appear

Expected Result:
- Data loads from tekmetric_historical_performance table
- No automatic API calls to Tekmetric
```

#### 2. Test Refresh Button (No Data Scenario)
```
Steps:
1. Select a shop with no historical data
2. Click "Refresh Historical Data" button
3. Wait for processing (should take 30-60 seconds)

Expected Toast Sequence:
1. "Refreshing Historical Data" - Processing message
2. "Refresh Complete" - Shows processed ROs, months, duration
3. "Data Loaded" - Shows number of months loaded

Expected Result:
- New records in tekmetric_historical_performance table
- Chart displays with aggregated data
- Warning alert disappears
```

#### 3. Test Refresh Button (Existing Data Scenario)
```
Steps:
1. Select a shop that already has historical data
2. Click "Refresh Historical Data" button
3. Wait for processing

Expected Result:
- Data is re-aggregated from repair_order_metrics view
- Chart refreshes with updated values
- Existing records are upserted (updated, not duplicated)
```

#### 4. Test Error Handling
```
Steps:
1. Don't select a shop
2. Click "Refresh Historical Data"

Expected Result:
- Error toast: "No Shop Selected"
- No edge function call

Steps:
1. Temporarily disable edge function (via Cloud settings)
2. Try to refresh
3. Re-enable edge function

Expected Result:
- Error toast with failure message
- Button returns to enabled state
```

#### 5. Test Chart Filters
```
Steps:
1. Load data for a shop with 12+ months
2. Toggle between Timeline/MTD/YTD buttons
3. Change Timeline dropdown (12/24/36 months)
4. Toggle chart lines on/off

Expected Result:
- All existing filter functionality works
- Data filters correctly without re-fetching
- Chart updates immediately
```

### Production Testing

#### Verify Nightly Cron Job
```sql
-- Check cron job is active
SELECT * FROM cron.job 
WHERE jobname = 'nightly-historical-performance-aggregation';

-- Check execution history (after it runs)
SELECT * FROM cron.job_run_details 
WHERE jobid = 2 
ORDER BY start_time DESC 
LIMIT 5;

-- Check sync log
SELECT * FROM tekmetric_sync_log 
WHERE sync_type = 'historical_performance' 
ORDER BY synced_at DESC 
LIMIT 5;
```

Expected Results:
- Cron job shows `active: true`
- Runs daily at 2:00 AM
- Execution logs show successful completions
- Sync log shows records_synced > 0

#### Verify Data Aggregation
```sql
-- Check what shops have historical data
SELECT 
  shop_id,
  COUNT(*) as month_count,
  MIN(month) as earliest_month,
  MAX(month) as latest_month
FROM tekmetric_historical_performance
GROUP BY shop_id
ORDER BY shop_id;

-- Verify recent data quality
SELECT 
  shop_id,
  month,
  gross,
  profit,
  profit_percent,
  ro_count,
  avg_ro
FROM tekmetric_historical_performance
WHERE month >= TO_CHAR(NOW() - INTERVAL '3 months', 'YYYY-MM')
ORDER BY shop_id, month DESC
LIMIT 20;
```

Expected Results:
- Each shop should have 3+ months of data (if repair orders exist)
- Profit percentages should be reasonable (0-50%)
- RO counts should match source data
- No NULL values in key columns

## Verification Checklist

### Frontend (Historical Performance Tab)
- [ ] Shop dropdown loads shops from tekmetric_shops table
- [ ] Selecting shop loads data from tekmetric_historical_performance
- [ ] Warning appears when no data exists for selected shop
- [ ] "Refresh Historical Data" button is visible and enabled when shop selected
- [ ] Button shows spinner animation during processing
- [ ] Toast notifications appear for progress/success/error
- [ ] Chart loads after successful refresh
- [ ] Summary cards update with latest month data
- [ ] Timeline filters (12/24/36 months) work correctly
- [ ] MTD/YTD buttons filter data correctly
- [ ] Chart line toggles work

### Backend (Edge Function)
- [ ] Edge function exists: tekmetric-historical-performance
- [ ] Function is configured in supabase/config.toml
- [ ] Function accepts correct payload parameters
- [ ] Function aggregates data from repair_order_metrics_view
- [ ] Function upserts into tekmetric_historical_performance
- [ ] Function logs to tekmetric_sync_log
- [ ] Function returns proper success/error responses

### Database (Scheduled Job)
- [ ] Cron job 'nightly-historical-performance-aggregation' exists
- [ ] Job runs at 2:00 AM daily
- [ ] Job calls tekmetric-historical-performance function
- [ ] Job passes correct parameters (monthsBack: 3)
- [ ] Execution logs show successful runs
- [ ] Data updates appear in tekmetric_historical_performance table

### Security
- [ ] Materialized view has proper RLS policies
- [ ] Edge function uses service role for database access
- [ ] Cron job uses service role token
- [ ] No sensitive data exposed in logs

## Troubleshooting

### Problem: "No Data Available" after refresh
**Diagnosis:**
```sql
-- Check if repair orders exist for the shop
SELECT COUNT(*) FROM tekmetric_repair_orders 
WHERE shop_id = YOUR_SHOP_ID 
AND posted_date IS NOT NULL;

-- Check repair_order_metrics view
SELECT COUNT(*) FROM repair_order_metrics_view 
WHERE shop_id = YOUR_SHOP_ID;
```

**Solution:**
- If no repair orders: Need to sync repair orders first
- If repair orders exist but not in view: Refresh materialized view
- If view has data but table doesn't: Check edge function logs

### Problem: Refresh button times out
**Diagnosis:**
```sql
-- Check edge function logs in Cloud dashboard
-- Look for timeout or memory errors
```

**Solution:**
- Increase timeout in edge function call (currently 300s)
- Reduce monthsBack parameter (process fewer months)
- Check for large repair order counts causing slowdown

### Problem: Chart shows incorrect data
**Diagnosis:**
```sql
-- Compare source data with aggregated data
SELECT 
  shop_id,
  TO_CHAR(posted_date, 'YYYY-MM') as month,
  SUM(total_sales) as expected_gross,
  COUNT(*) as expected_ro_count
FROM tekmetric_repair_orders
WHERE shop_id = YOUR_SHOP_ID
  AND posted_date >= NOW() - INTERVAL '3 months'
GROUP BY shop_id, TO_CHAR(posted_date, 'YYYY-MM')
ORDER BY month;

-- Compare with historical_performance table
SELECT * FROM tekmetric_historical_performance
WHERE shop_id = YOUR_SHOP_ID
  AND month >= TO_CHAR(NOW() - INTERVAL '3 months', 'YYYY-MM');
```

**Solution:**
- If mismatch: Re-run refresh to re-aggregate
- If persistent: Check repair_order_metrics view calculations

## Performance Benchmarks

Expected processing times (varies by data volume):

| Shop Size | RO Count | Processing Time |
|-----------|----------|----------------|
| Small     | <5,000   | 10-30s        |
| Medium    | 5k-15k   | 30-90s        |
| Large     | 15k-50k  | 90-180s       |
| Very Large| >50k     | 180-300s      |

If processing exceeds these times, consider:
- Optimizing repair_order_metrics view
- Adding indexes on posted_date and shop_id
- Reducing monthsBack parameter

## Success Criteria

✅ All tests pass
✅ No errors in console logs
✅ Charts display correct data
✅ Refresh button works end-to-end
✅ Cron job runs successfully
✅ No other routes affected

## Files Modified

- `src/components/HistoricalPerformanceTab.tsx` - Updated to use new pipeline
- `supabase/functions/tekmetric-historical-performance/index.ts` - New edge function
- `supabase/config.toml` - Added function configuration
- Database: Added cron job and materialized view (previous prompts)

## Files NOT Modified

- Other routes/pages
- Other edge functions (tekmetric-sync, etc.)
- Other UI components
- Database tables (except new ones added)
