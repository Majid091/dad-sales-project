import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const EdgeRuntime: any;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  shopId?: number;
  startDate?: string;
  endDate?: string;
  clearOldData?: boolean;
  dryRun?: boolean;
}

interface AggregatedMetrics {
  shop_id: number;
  month: string;
  ro_count: number;
  labor_sales: number;
  parts_sales: number;
  sublet_sales: number;
  discount_total: number;
  fee_total: number;
  total_sales: number;
  gross: number;
  profit: number;
  profit_percent: number;
  labor_profit: number;
  labor_profit_percent: number;
  parts_profit: number;
  parts_profit_percent: number;
  sublet_profit: number;
  sublet_profit_percent: number;
  avg_ro: number;
  tm_ro_sales: number;
  tm_avg_ro: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const body: RequestBody = await req.json();
    const {
      shopId,
      startDate = '1989-01-01',
      endDate = '2025-12-31',
      clearOldData = false,
      dryRun = false
    } = body;

    console.log('🚀 Starting HP Timezone Aggregator');
    console.log('Parameters:', { shopId, startDate, endDate, clearOldData, dryRun });

    // Use background processing if available
    if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) {
      EdgeRuntime.waitUntil(
        performAggregation(supabase, { shopId, startDate, endDate, clearOldData, dryRun })
      );
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Aggregation started in background',
          parameters: { shopId, startDate, endDate, clearOldData, dryRun }
        }),
        { status: 202, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      const result = await performAggregation(supabase, { shopId, startDate, endDate, clearOldData, dryRun });
      return new Response(
        JSON.stringify(result),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  } catch (error) {
    console.error('❌ Error in hp-timezone-aggregator:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function performAggregation(
  supabase: any,
  params: Required<Omit<RequestBody, 'shopId'>> & { shopId?: number }
) {
  const startTime = Date.now();
  const { shopId, startDate, endDate, clearOldData, dryRun } = params;

  // Get target shops
  let targetShopIds: number[] = [];
  if (shopId) {
    targetShopIds = [shopId];
  } else {
    const { data: shops, error: shopsError } = await supabase
      .from('tekmetric_shops')
      .select('id');
    
    if (shopsError) throw new Error(`Failed to fetch shops: ${shopsError.message}`);
    targetShopIds = shops.map((s: any) => s.id);
  }

  console.log(`📊 Processing ${targetShopIds.length} shops`);

  // Clear old data if requested
  if (clearOldData && !dryRun) {
    console.log('🗑️ Clearing old data from hp_timezone_new...');
    const { error: deleteError } = await supabase
      .from('hp_timezone_new')
      .delete()
      .in('shop_id', targetShopIds);
    
    if (deleteError) {
      console.error('Error clearing data:', deleteError);
    } else {
      console.log('✅ Old data cleared');
    }
  }

  const aggregationMap = new Map<string, AggregatedMetrics>();
  let totalROsProcessed = 0;

  // Process each shop
  for (const currentShopId of targetShopIds) {
    console.log(`\n🏪 Processing shop ${currentShopId}...`);
    let shopROCount = 0;
    let offset = 0;
    const batchSize = 500;
    let hasMore = true;

    while (hasMore) {
      const batchStart = Date.now();

      // Fetch repair orders with basic data
      const { data: rosBatch, error: fetchError } = await supabase
        .from('tekmetric_repair_orders')
        .select(`
          id,
          shop_id,
          posted_date,
          labor_sales,
          parts_sales,
          sublet_sales,
          discount_total,
          fee_total,
          total_sales,
          taxes
        `)
        .eq('shop_id', currentShopId)
        .gte('posted_date', startDate)
        .lte('posted_date', endDate)
        .not('posted_date', 'is', null)
        .order('id')
        .range(offset, offset + batchSize - 1);

      if (fetchError) {
        console.error(`Error fetching batch at offset ${offset}:`, fetchError);
        break;
      }

      if (!rosBatch || rosBatch.length === 0) {
        hasMore = false;
        break;
      }

      // Get shop timezone
      const { data: shopData } = await supabase
        .from('tekmetric_shops')
        .select('timezone')
        .eq('id', currentShopId)
        .single();
      
      const shopTimezone = shopData?.timezone || 'UTC';

      // Fetch costs for this batch
      const roIds = rosBatch.map((ro: any) => ro.id);
      
      // Parts costs - fetch parts and jobs
      const { data: jobsData } = await supabase
        .from('tekmetric_jobs')
        .select('id, repair_order_id')
        .in('repair_order_id', roIds);
      
      const jobIds = jobsData?.map((j: any) => j.id) || [];
      const jobToRoMap = new Map<number, number>();
      jobsData?.forEach((j: any) => jobToRoMap.set(j.id, j.repair_order_id));
      
      const { data: partsData } = await supabase
        .from('tekmetric_parts')
        .select('job_id, cost, quantity')
        .in('job_id', jobIds);
      
      const partsCostMap = new Map<number, number>();
      partsData?.forEach((p: any) => {
        const roId = jobToRoMap.get(p.job_id);
        if (roId) {
          const cost = (p.cost || 0) * (p.quantity || 1);
          const currentCost = partsCostMap.get(roId) || 0;
          partsCostMap.set(roId, currentCost + cost);
        }
      });

      // Sublet costs
      const { data: subletCosts } = await supabase
        .from('tekmetric_sublets')
        .select('repair_order_id, cost')
        .in('repair_order_id', roIds);
      
      const subletCostMap = new Map<number, number>();
      if (subletCosts) {
        for (const sc of subletCosts) {
          const currentCost = subletCostMap.get(sc.repair_order_id) || 0;
          subletCostMap.set(sc.repair_order_id, currentCost + (sc.cost || 0));
        }
      }

      const batchTime = Date.now() - batchStart;
      console.log(`  📦 Batch: ${rosBatch.length} ROs (fetched in ${(batchTime / 1000).toFixed(2)}s)`);

      // Aggregate the batch with timezone conversion
      for (const ro of rosBatch) {
        // Convert posted_date to shop timezone and get YYYY-MM format
        const postedDate = new Date(ro.posted_date);
        const anchorMonth = convertToShopTimezone(postedDate, shopTimezone);
        
        const key = `${ro.shop_id}_${anchorMonth}`;
        
        if (!aggregationMap.has(key)) {
          aggregationMap.set(key, {
            shop_id: ro.shop_id,
            month: anchorMonth,
            ro_count: 0,
            labor_sales: 0,
            parts_sales: 0,
            sublet_sales: 0,
            discount_total: 0,
            fee_total: 0,
            total_sales: 0,
            gross: 0,
            profit: 0,
            profit_percent: 0,
            labor_profit: 0,
            labor_profit_percent: 0,
            parts_profit: 0,
            parts_profit_percent: 0,
            sublet_profit: 0,
            sublet_profit_percent: 0,
            avg_ro: 0,
            tm_ro_sales: 0,
            tm_avg_ro: 0,
          });
        }

        const metrics = aggregationMap.get(key)!;
        
        // Convert cents to dollars
        const laborSales = (ro.labor_sales || 0) / 100;
        const partsSales = (ro.parts_sales || 0) / 100;
        const subletSales = (ro.sublet_sales || 0) / 100;
        const discountTotal = (ro.discount_total || 0) / 100;
        const feeTotal = (ro.fee_total || 0) / 100;
        const totalSales = (ro.total_sales || 0) / 100;
        
        const partsCost = (partsCostMap.get(ro.id) || 0) / 100;
        const subletCost = (subletCostMap.get(ro.id) || 0) / 100;
        const laborCost = laborSales; // Labor cost = labor sales (100% cost)

        metrics.ro_count++;
        metrics.labor_sales += laborSales;
        metrics.parts_sales += partsSales;
        metrics.sublet_sales += subletSales;
        metrics.discount_total += discountTotal;
        metrics.fee_total += feeTotal;
        metrics.total_sales += totalSales;

        // Calculate profits
        metrics.labor_profit += (laborSales - laborCost);
        metrics.parts_profit += (partsSales - partsCost);
        metrics.sublet_profit += (subletSales - subletCost);
      }

      shopROCount += rosBatch.length;
      totalROsProcessed += rosBatch.length;
      offset += batchSize;

      // Progress logging every 5 batches
      if (offset % (batchSize * 5) === 0) {
        console.log(`  ⏱️ Progress: ${shopROCount} ROs processed for shop ${currentShopId}`);
      }
    }

    console.log(`  ✅ Shop ${currentShopId} complete: ${shopROCount} ROs`);
  }

  // Calculate derived metrics for each aggregated record
  console.log(`\n📊 Finalizing ${aggregationMap.size} month-shop combinations...`);
  
  const finalMetrics: AggregatedMetrics[] = [];
  for (const [, metrics] of aggregationMap) {
    // Gross = labor + parts + sublet + fees - discounts
    metrics.gross = metrics.labor_sales + metrics.parts_sales + metrics.sublet_sales + 
                    metrics.fee_total - metrics.discount_total;

    // Total profit
    metrics.profit = metrics.labor_profit + metrics.parts_profit + metrics.sublet_profit;

    // Profit percentages
    if (metrics.gross > 0) {
      metrics.profit_percent = (metrics.profit / metrics.gross) * 100;
    }
    if (metrics.labor_sales > 0) {
      metrics.labor_profit_percent = (metrics.labor_profit / metrics.labor_sales) * 100;
    }
    if (metrics.parts_sales > 0) {
      metrics.parts_profit_percent = (metrics.parts_profit / metrics.parts_sales) * 100;
    }
    if (metrics.sublet_sales > 0) {
      metrics.sublet_profit_percent = (metrics.sublet_profit / metrics.sublet_sales) * 100;
    }

    // Average RO
    if (metrics.ro_count > 0) {
      metrics.avg_ro = metrics.total_sales / metrics.ro_count;
      // TM metrics (total_sales includes taxes, tm_ro_sales excludes them)
      metrics.tm_ro_sales = metrics.total_sales; // In our case, total_sales already matches TM
      metrics.tm_avg_ro = metrics.tm_ro_sales / metrics.ro_count;
    }

    finalMetrics.push(metrics);
  }

  // Upsert to database
  if (!dryRun && finalMetrics.length > 0) {
    console.log(`\n💾 Upserting ${finalMetrics.length} records to hp_timezone_new...`);
    
    const upsertBatchSize = 50;
    for (let i = 0; i < finalMetrics.length; i += upsertBatchSize) {
      const batch = finalMetrics.slice(i, i + upsertBatchSize);
      
      const { error: upsertError } = await supabase
        .from('hp_timezone_new')
        .upsert(batch, {
          onConflict: 'shop_id,month',
          ignoreDuplicates: false
        });

      if (upsertError) {
        console.error(`Error upserting batch ${Math.floor(i / upsertBatchSize) + 1}:`, upsertError);
      } else {
        console.log(`   ✓ Upserted batch ${Math.floor(i / upsertBatchSize) + 1}/${Math.ceil(finalMetrics.length / upsertBatchSize)}`);
      }
    }

    console.log('✅ Upsert complete');

    // Log to sync log
    const { error: logError } = await supabase
      .from('tekmetric_sync_log')
      .insert({
        sync_type: 'hp-timezone-aggregator',
        shop_id: shopId || null,
        start_date: startDate,
        end_date: endDate,
        records_synced: finalMetrics.length,
        success: true
      });

    if (logError) {
      console.error('Error logging sync:', logError);
    }
  }

  const durationMs = Date.now() - startTime;
  const summary = {
    success: true,
    shopsProcessed: targetShopIds.length,
    monthsProcessed: finalMetrics.length,
    repairOrdersProcessed: totalROsProcessed,
    durationMs,
    dryRun,
    dateRange: { start: startDate, end: endDate },
    shopIds: targetShopIds
  };

  console.log('\n✅ Processing complete:');
  console.log(JSON.stringify(summary, null, 2));

  return summary;
}

// Helper function to convert UTC date to shop timezone and return YYYY-MM format
function convertToShopTimezone(utcDate: Date, timezone: string): string {
  try {
    // Convert to shop timezone using Intl.DateTimeFormat
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    
    const parts = formatter.formatToParts(utcDate);
    const year = parts.find(p => p.type === 'year')?.value || '';
    const month = parts.find(p => p.type === 'month')?.value || '';
    
    return `${year}-${month}`;
  } catch (error) {
    console.error('Error converting timezone:', error);
    // Fallback to UTC
    const year = utcDate.getUTCFullYear();
    const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }
}
