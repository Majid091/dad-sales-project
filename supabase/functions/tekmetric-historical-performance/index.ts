import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  shopId?: number;
  shopIds?: number[];
  postedMonth?: string; // YYYY-MM (derived from posted_date in view)
  startDate?: string; // YYYY-MM-DD (filters posted_date)
  endDate?: string; // YYYY-MM-DD (filters posted_date)
  monthsBack?: number; // default 36 (uses posted_date)
  refreshView?: boolean;
  clearOldData?: boolean; // Clear all existing historical data before regenerating
  dryRun?: boolean;
}

interface AggregatedMetrics {
  shop_id: number;
  month: string;
  gross: number;
  profit: number;
  labor_sales: number;
  parts_sales: number;
  sublet_sales: number;
  discount_total: number;
  fee_total: number;
  labor_cost: number;
  parts_cost: number;
  sublet_cost: number;
  parts_profit: number;
  labor_profit: number;
  sublet_profit: number;
  parts_profit_percent: number;
  labor_profit_percent: number;
  sublet_profit_percent: number;
  profit_percent: number;
  avg_ro: number;
  ro_count: number;
  total_sales: number;
  taxes: number;
  tm_ro_sales: number;
  tm_avg_ro: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const body: RequestBody = await req.json();
    console.log('📥 Request received:', JSON.stringify(body, null, 2));

    // Start background task for long-running aggregation
    const aggregationTask = async () => {
      try {
        await performAggregation(body, supabase, startTime);
      } catch (error) {
        console.error('❌ Background aggregation failed:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        
        // Log error to database
        try {
          await supabase.from('tekmetric_sync_log').insert({
            sync_type: 'historical_performance',
            shop_id: null,
            start_date: null,
            end_date: null,
            records_synced: 0,
            success: false,
            error_message: errorMessage
          });
        } catch (logError) {
          console.warn('⚠️ Failed to log error:', logError);
        }
      }
    };

    // Use EdgeRuntime.waitUntil for background processing
    // @ts-ignore - EdgeRuntime is available in Deno Deploy
    if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) {
      // @ts-ignore
      EdgeRuntime.waitUntil(aggregationTask());
      console.log('📤 Aggregation started as background task');
      
      return new Response(JSON.stringify({
        success: true,
        message: 'Historical performance aggregation started in background',
        status: 'processing'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 202
      });
    } else {
      // Fallback: run synchronously if EdgeRuntime not available
      await aggregationTask();
      return new Response(JSON.stringify({
        success: true,
        message: 'Historical performance aggregation completed'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    }
  } catch (error) {
    console.error('❌ Error in tekmetric-historical-performance:', error);

    const durationMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorResponse = {
      success: false,
      error: errorMessage,
      durationMs
    };

    return new Response(JSON.stringify(errorResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500
    });
  }
});

async function performAggregation(body: RequestBody, supabase: any, startTime: number) {
    console.log('📥 Request received:', JSON.stringify(body, null, 2));

  const {
    shopId,
    shopIds,
    postedMonth,
    startDate,
    endDate,
    monthsBack, // No default - when undefined, process ALL data
    refreshView = false, // Default to false to avoid timeouts
    clearOldData = true, // Default to true - full regeneration
    dryRun = false
  } = body;

    // Determine shop IDs to process
    let targetShopIds: number[] = [];
    if (shopId) {
      targetShopIds = [shopId];
    } else if (shopIds && shopIds.length > 0) {
      targetShopIds = shopIds;
    } else {
      // Get all shops if none specified
      const { data: shops, error: shopsError } = await supabase
        .from('tekmetric_shops')
        .select('id');
      
      if (shopsError) throw new Error(`Failed to fetch shops: ${shopsError.message}`);
      targetShopIds = shops?.map((s: any) => s.id) || [];
    }

    console.log(`🎯 Processing ${targetShopIds.length} shop(s): ${targetShopIds.join(', ')}`);

    // Clear old data if requested (for specific shops or all)
    if (clearOldData && !dryRun) {
      console.log('🗑️ Clearing old historical data...');
      let deleteQuery = supabase.from('tekmetric_historical_performance').delete();
      
      // If specific shops, only delete their data
      if (targetShopIds.length > 0 && targetShopIds.length < 10) {
        deleteQuery = deleteQuery.in('shop_id', targetShopIds);
        console.log(`   Clearing data for shops: ${targetShopIds.join(', ')}`);
      } else {
        deleteQuery = deleteQuery.neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        console.log('   Clearing all shop data');
      }
      
      const { error: deleteError } = await deleteQuery;
      
      if (deleteError) {
        console.error('❌ Failed to clear old data:', deleteError);
        throw new Error(`Failed to clear old data: ${deleteError.message}`);
      }
      console.log('✅ Old historical data cleared');
    }

    // Refresh materialized view if requested (requires service role key)
    if (refreshView) {
      console.log('🔄 Refreshing repair_order_metrics materialized view...');
      try {
        const { error: refreshError } = await supabase.rpc('refresh_repair_order_metrics');
        
        if (refreshError) {
          console.error('❌ Failed to refresh view:', refreshError);
          throw new Error(`Failed to refresh materialized view: ${refreshError.message}`);
        }
        
        console.log('✅ Materialized view refreshed successfully');
      } catch (error) {
        console.error('❌ Error refreshing view:', error);
        throw error;
      }
    }

  // Determine date range
  let dateFilter = '';
  let computedStartDate = '';
  let computedEndDate = '';

  if (postedMonth) {
    // Single month (anchor_month is derived from posted_date in shop timezone)
    dateFilter = `anchor_month.eq.${postedMonth}`;
    computedStartDate = `${postedMonth}-01`;
    computedEndDate = `${postedMonth}-31`;
    console.log(`📅 Filtering by specific month: ${postedMonth}`);
  } else if (startDate && endDate) {
    // Date range using anchor_month
    dateFilter = `anchor_month.gte.${startDate.substring(0, 7)},anchor_month.lte.${endDate.substring(0, 7)}`;
    computedStartDate = startDate;
    computedEndDate = endDate;
    console.log(`📅 Filtering by date range: ${startDate.substring(0, 7)} to ${endDate.substring(0, 7)}`);
  } else if (monthsBack !== undefined && monthsBack !== null && monthsBack > 0) {
    // Use monthsBack with anchor_month (only if explicitly provided)
    const endDateObj = new Date();
    const startDateObj = new Date();
    startDateObj.setMonth(startDateObj.getMonth() - monthsBack);
    
    computedStartDate = startDateObj.toISOString().split('T')[0];
    computedEndDate = endDateObj.toISOString().split('T')[0];
    const startMonth = computedStartDate.substring(0, 7);
    const endMonth = computedEndDate.substring(0, 7);
    dateFilter = `anchor_month.gte.${startMonth},anchor_month.lte.${endMonth}`;
    console.log(`📅 Processing last ${monthsBack} months: ${startMonth} to ${endMonth}`);
  } else {
    // No filter - process ALL data from first to last repair order
    dateFilter = ''; // Empty filter means no date restriction
    computedStartDate = 'ALL';
    computedEndDate = 'ALL';
    console.log('📅 Processing ALL repair orders from first to last (no date filter)');
  }

    // Process each shop with improved batching
    const aggregationMap = new Map<string, AggregatedMetrics>();
    let totalRepairOrders = 0;
    const batchSize = 500; // Reduced batch size for better timeout handling

    for (const currentShopId of targetShopIds) {
      console.log(`\n🏪 Processing shop ${currentShopId}...`);
      const shopStartTime = Date.now();
      let page = 0;
      let hasMore = true;
      let shopRoCount = 0;

      while (hasMore) {
        const batchStartTime = Date.now();
        
        // Build query - ordering by anchor_month
        let query = supabase
          .from('repair_order_metrics_view')
          .select('*')
          .eq('shop_id', currentShopId)
          .order('anchor_month', { ascending: true })
          .range(page * batchSize, (page + 1) * batchSize - 1);

      // Apply date filter based on the filter string (only if filter exists)
      if (dateFilter) {
        const filters = dateFilter.split(',');
        for (const filter of filters) {
          const [column, operation, value] = filter.split('.');
          if (operation === 'eq') {
            query = query.eq(column, value);
          } else if (operation === 'gte') {
            query = query.gte(column, value);
          } else if (operation === 'lte') {
            query = query.lte(column, value);
          }
        }
      }
      // If dateFilter is empty, no date restrictions are applied - process ALL data

        const { data: batch, error: batchError } = await query;

        if (batchError) {
          console.error(`❌ Error fetching batch for shop ${currentShopId}:`, batchError);
          throw new Error(`Failed to fetch data: ${batchError.message}`);
        }

        if (!batch || batch.length === 0) {
          hasMore = false;
          break;
        }

        const batchDuration = ((Date.now() - batchStartTime) / 1000).toFixed(2);
        console.log(`  📦 Batch ${page + 1}: ${batch.length} repair orders (fetched in ${batchDuration}s)`);
        totalRepairOrders += batch.length;
        shopRoCount += batch.length;

        // Aggregate each row by anchor_month (derived from job activity dates)
        for (const row of batch) {
          // Validate required fields
          if (!row.anchor_month) {
            console.warn(`  ⚠️ Skipping RO ${row.repair_order_id}: missing anchor_month`);
            totalRepairOrders--; // Don't count skipped rows
            shopRoCount--;
            continue;
          }

          // Create unique key: shop_id + anchor_month (ensures no duplicates)
          const key = `${row.shop_id}-${row.anchor_month}`;
          
          if (!aggregationMap.has(key)) {
            aggregationMap.set(key, {
              shop_id: row.shop_id,
              month: row.anchor_month,
              gross: 0,
              profit: 0,
              labor_sales: 0,
              parts_sales: 0,
              sublet_sales: 0,
              discount_total: 0,
              fee_total: 0,
              labor_cost: 0,
              parts_cost: 0,
              sublet_cost: 0,
              parts_profit: 0,
              labor_profit: 0,
              sublet_profit: 0,
              parts_profit_percent: 0,
              labor_profit_percent: 0,
              sublet_profit_percent: 0,
              profit_percent: 0,
              avg_ro: 0,
              ro_count: 0,
              total_sales: 0,
              taxes: 0,
              tm_ro_sales: 0,
              tm_avg_ro: 0
            });
          }

          const metrics = aggregationMap.get(key)!;
          
          // Accumulate dollar values (already computed in view)
          metrics.gross += Number(row.gross_dollars) || 0;
          metrics.profit += Number(row.profit_dollars) || 0;
          metrics.labor_sales += Number(row.labor_sales_dollars) || 0;
          metrics.parts_sales += Number(row.parts_sales_dollars) || 0;
          metrics.sublet_sales += Number(row.sublet_sales_dollars) || 0;
          metrics.discount_total += Number(row.discount_total_dollars) || 0;
          metrics.fee_total += Number(row.fee_total_dollars) || 0;
          metrics.labor_cost += Number(row.labor_cost_dollars) || 0;
          metrics.parts_cost += Number(row.parts_cost_dollars) || 0;
          metrics.sublet_cost += Number(row.sublet_cost_dollars) || 0;
          metrics.total_sales += Number(row.total_sales_dollars) || 0;
          metrics.taxes += Number(row.taxes_dollars) || 0;
          metrics.ro_count += 1;
        }

        page++;
        if (batch.length < batchSize) {
          hasMore = false;
        }
        
        // Log progress every 5 batches to monitor for timeouts
        if (page % 5 === 0) {
          const elapsed = ((Date.now() - shopStartTime) / 1000).toFixed(1);
          console.log(`  ⏱️ Progress: ${shopRoCount} ROs processed in ${elapsed}s`);
        }
      }

      const shopDuration = ((Date.now() - shopStartTime) / 1000).toFixed(1);
      console.log(`  ✅ Shop ${currentShopId} complete: ${shopRoCount} ROs in ${shopDuration}s`);
    }

    // Compute derived metrics for each aggregated month
    const finalMetrics: AggregatedMetrics[] = [];
    
    for (const metrics of aggregationMap.values()) {
      // Calculate profit components
      metrics.parts_profit = metrics.parts_sales - metrics.parts_cost;
      metrics.labor_profit = metrics.labor_sales - metrics.labor_cost;
      metrics.sublet_profit = metrics.sublet_sales - metrics.sublet_cost;
      
      // Calculate profit percentages
      metrics.parts_profit_percent = metrics.parts_sales > 0 
        ? (metrics.parts_profit / metrics.parts_sales) * 100 
        : 0;
      metrics.labor_profit_percent = metrics.labor_sales > 0 
        ? (metrics.labor_profit / metrics.labor_sales) * 100 
        : 0;
      metrics.sublet_profit_percent = metrics.sublet_sales > 0 
        ? (metrics.sublet_profit / metrics.sublet_sales) * 100 
        : 0;
      metrics.profit_percent = metrics.gross > 0 
        ? (metrics.profit / metrics.gross) * 100 
        : 0;
      
      // Calculate average RO
      metrics.avg_ro = metrics.ro_count > 0 
        ? metrics.gross / metrics.ro_count 
        : 0;
      
      // Calculate new TM metrics
      metrics.tm_ro_sales = metrics.total_sales - metrics.taxes;
      metrics.tm_avg_ro = metrics.ro_count > 0 
        ? metrics.tm_ro_sales / metrics.ro_count 
        : 0;
      
      finalMetrics.push(metrics);
    }

    console.log(`\n📊 Aggregation complete: ${finalMetrics.length} month-shop combinations`);

    // Upsert into historical performance table in smaller batches (unless dryRun)
    let upsertedCount = 0;
    if (!dryRun && finalMetrics.length > 0) {
      console.log(`💾 Upserting ${finalMetrics.length} records into tekmetric_historical_performance...`);
      
      const upsertData = finalMetrics.map(m => ({
        shop_id: m.shop_id,
        month: m.month, // Anchor month from job activity dates
        gross: m.gross,
        profit: m.profit,
        labor_sales: m.labor_sales,
        parts_sales: m.parts_sales,
        sublet_sales: m.sublet_sales,
        discount_total: m.discount_total,
        fee_total: m.fee_total,
        parts_profit: m.parts_profit,
        labor_profit: m.labor_profit,
        sublet_profit: m.sublet_profit,
        parts_profit_percent: m.parts_profit_percent,
        labor_profit_percent: m.labor_profit_percent,
        sublet_profit_percent: m.sublet_profit_percent,
        profit_percent: m.profit_percent,
        avg_ro: m.avg_ro,
        ro_count: m.ro_count,
        total_sales: m.total_sales,
        tm_ro_sales: m.tm_ro_sales,
        tm_avg_ro: m.tm_avg_ro
      }));

      // Upsert in smaller batches to avoid timeouts
      const upsertBatchSize = 50;
      for (let i = 0; i < upsertData.length; i += upsertBatchSize) {
        const batch = upsertData.slice(i, i + upsertBatchSize);
        
        const { error: upsertError } = await supabase
          .from('tekmetric_historical_performance')
          .upsert(batch, {
            onConflict: 'shop_id,month' // Prevents duplicates based on unique constraint
          });

        if (upsertError) {
          console.error(`❌ Upsert error on batch ${Math.floor(i / upsertBatchSize) + 1}:`, upsertError);
          throw new Error(`Failed to upsert historical performance: ${upsertError.message}`);
        }
        
        upsertedCount += batch.length;
        console.log(`   ✓ Upserted batch ${Math.floor(i / upsertBatchSize) + 1}/${Math.ceil(upsertData.length / upsertBatchSize)}`);
      }

      console.log(`✅ Successfully upserted ${upsertedCount} records (no duplicates due to shop_id+month constraint)`);
    } else if (dryRun) {
      console.log('🔍 DRY RUN: Skipping database upsert');
    }

    // Log the sync operation (unless dryRun)
    if (!dryRun) {
      const logEntry = {
        sync_type: 'historical_performance',
        shop_id: targetShopIds.length === 1 ? targetShopIds[0] : null,
        start_date: computedStartDate || null,
        end_date: computedEndDate || null,
        records_synced: upsertedCount,
        success: true,
        error_message: null
      };

      const { error: logError } = await supabase
        .from('tekmetric_sync_log')
        .insert(logEntry);

      if (logError) {
        console.warn('⚠️ Failed to log sync:', logError.message);
      }
    }

    const durationMs = Date.now() - startTime;

    const summary = {
      success: true,
      shopsProcessed: targetShopIds.length,
      monthsProcessed: finalMetrics.length,
      repairOrdersProcessed: totalRepairOrders,
      durationMs,
      dryRun,
      dateRange: {
        start: computedStartDate,
        end: computedEndDate
      },
      shopIds: targetShopIds
    };

    console.log('\n✅ Processing complete:');
    console.log(JSON.stringify(summary, null, 2));
}
