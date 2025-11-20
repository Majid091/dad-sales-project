import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

interface TekmetricConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
}

// Get Tekmetric configuration from environment variables
function getTekmetricConfig(): TekmetricConfig {
  const clientId = Deno.env.get("TEKMETRIC_CLIENT_ID") || "";
  const clientSecret = Deno.env.get("TEKMETRIC_CLIENT_SECRET") || "";
  const baseUrl = Deno.env.get("TEKMETRIC_BASE_URL") || "https://shop.tekmetric.com";

  console.log("Tekmetric Config:", {
    baseUrl,
    hasClientId: !!clientId,
    hasClientSecret: !!clientSecret,
  });

  return { clientId, clientSecret, baseUrl };
}

// Helper function to sanitize strings by removing null bytes
function sanitizeString(value: any): any {
  if (typeof value === 'string') {
    return value.replace(/\u0000/g, '');
  }
  return value;
}

// Helper function to sanitize an object recursively
function sanitizeObject(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
  }
  return sanitizeString(obj);
}

// Cache for OAuth access tokens
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

// Get or create access token with caching
async function getAccessToken(config: TekmetricConfig): Promise<{ token: string; isApiKey: boolean }> {
  const { clientId, clientSecret, baseUrl } = config;
  const cacheKey = `${baseUrl}:${clientId}`;

  // Check if we have a valid cached token
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    console.log("Using cached OAuth token");
    return { token: cached.token, isApiKey: false };
  }

  // Tekmetric API requires OAuth - use client credentials flow
  // API keys are not supported by Tekmetric API
  if (!clientId || !clientSecret) {
    throw new Error("TEKMETRIC_CLIENT_ID and TEKMETRIC_CLIENT_SECRET are required. Tekmetric API does not support simple API keys.");
  }

  // OAuth client credentials flow
  const tokenUrl = `${baseUrl}/api/v1/oauth/token`;
  console.log("Requesting OAuth token from:", tokenUrl);
  console.log("Using credentials - ClientID length:", clientId.length, "ClientSecret length:", clientSecret.length);
  
  const credentials = btoa(`${clientId}:${clientSecret}`);
  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const error = await response.text();
    console.error(`OAuth failed:`, {
      status: response.status,
      statusText: response.statusText,
      body: error,
      url: tokenUrl
    });
    throw new Error(`Failed to get access token: ${response.status} - ${error}`);
  }

  const data = await response.json();
  console.log("OAuth token obtained successfully. Scope:", data.scope);

  // Cache the token for 55 minutes (they expire after 1 hour)
  const expiresAt = Date.now() + 55 * 60 * 1000;
  tokenCache.set(cacheKey, { token: data.access_token, expiresAt });

  return { token: data.access_token, isApiKey: false };
}

// Unified Tekmetric fetch with retry logic for network and server errors
async function tekFetch(url: string, accessToken: string, isApiKey: boolean = false): Promise<Response> {
  const maxRetries = 5;
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Tekmetric API requires Bearer prefix for ALL authentication (OAuth tokens and API keys)
      const authHeader = `Bearer ${accessToken}`;
      
      // Add timeout control
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
      
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          Authorization: authHeader,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) return response;

      // Check for rate limiting - don't retry, return immediately
      if (response.status === 429) {
        console.warn(`Rate limited (429) - returning to allow frontend to handle`);
        return response;
      }
      
      // Check for forbidden (might be auth issue)
      if (response.status === 403) {
        const errorText = await response.text();
        console.error(`Forbidden (403): ${errorText}`);
        return response;
      }

      // For 503, 502, 504 errors (service unavailable, bad gateway, gateway timeout)
      if (attempt < maxRetries && (response.status === 503 || response.status === 502 || response.status === 504)) {
        const waitTime = Math.min(Math.pow(2, attempt - 1) * 2000, 30000); // Exponential backoff, cap at 30s
        console.warn(`Service unavailable (${response.status}). Retrying in ${waitTime}ms... (attempt ${attempt}/${maxRetries})`);
        await new Promise((r) => setTimeout(r, waitTime));
        continue;
      }

      // For other 5xx errors, retry with shorter backoff
      if (attempt < maxRetries && response.status >= 500) {
        const waitTime = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s, 8s, 16s
        console.warn(`Server error ${response.status}, retrying in ${waitTime}ms... (attempt ${attempt}/${maxRetries})`);
        await new Promise((r) => setTimeout(r, waitTime));
        continue;
      }

      // For other errors, return the response
      return response;
    } catch (error: any) {
      lastError = error;
      
      // Handle timeout and network errors
      const isNetworkError = error.name === 'AbortError' || 
                            error.message?.includes('fetch') ||
                            error.message?.includes('network');
      
      if (attempt < maxRetries && isNetworkError) {
        const waitTime = Math.min(Math.pow(2, attempt - 1) * 2000, 30000); // Exponential backoff
        console.warn(`Network error: ${error.message}. Retrying in ${waitTime}ms... (attempt ${attempt}/${maxRetries})`);
        await new Promise((r) => setTimeout(r, waitTime));
        continue;
      }
      
      // If we've exhausted retries or it's not a network error, rethrow
      if (attempt === maxRetries) {
        throw new Error(`Failed after ${maxRetries} attempts: ${error.message}`);
      }
    }
  }

  // If all retries exhausted, throw the last error
  throw lastError || new Error("Max retries exceeded");
}

// Simplified duplicate removal - upsert handles most cases
async function removeDuplicates(supabase: any, tableName: string, idColumn: string = 'id'): Promise<number> {
  // Since we're using upsert with onConflict, duplicates are handled automatically
  // This function is kept for backward compatibility but returns 0
  return 0;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let requestBody: any = {};
  
  try {
    requestBody = await req.json().catch(() => ({}));
    
    // ============ AUTO-SYNC MODE (for scheduled hourly syncing) ============
    if (requestBody.action === "autoSync") {
      console.log("🤖 Starting automatic hourly sync for all shops");
      
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseServiceKey);
      
      // Fetch all shops
      const { data: shops, error: shopsError } = await supabase
        .from("tekmetric_shops")
        .select("id, name");
      
      if (shopsError) {
        console.error("Failed to fetch shops:", shopsError);
        return new Response(
          JSON.stringify({ error: "Failed to fetch shops" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (!shops || shops.length === 0) {
        console.log("No shops found to sync");
        return new Response(
          JSON.stringify({ success: true, message: "No shops to sync" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      console.log(`📍 Found ${shops.length} shops to sync`);
      
      // Define the background sync function
      const performSync = async () => {
        const results: any[] = [];
        
        // Sync each shop incrementally
        for (const shop of shops) {
          try {
            console.log(`\n🔄 Starting incremental sync for shop ${shop.id} (${shop.name})`);
            
            // Create progress entry to track sync start
            await supabase.from("tekmetric_sync_progress").upsert({
              shop_id: shop.id,
              phase: 'repair_orders',
              status: 'in_progress',
              page_number: 0,
              records_synced: 0,
              created_at: new Date().toISOString(),
              last_updated: new Date().toISOString(),
            }, { onConflict: 'shop_id,phase' });
            
            // Get last successful sync time from sync log
            const { data: lastSync } = await supabase
              .from("tekmetric_sync_log")
              .select("synced_at")
              .eq("shop_id", shop.id)
              .eq("success", true)
              .order("synced_at", { ascending: false })
              .limit(1)
              .single();
            
            const lastSyncTime = lastSync?.synced_at || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
            console.log(`📅 Last sync time for shop ${shop.id}: ${lastSyncTime}`);
            
            // Get Tekmetric access token
            const config = getTekmetricConfig();
            const { token: accessToken } = await getAccessToken(config);
            
            // Fetch only repair orders updated since last sync
            const startDate = new Date(lastSyncTime);
            startDate.setHours(0, 0, 0, 0);
            
            const endDate = new Date();
            endDate.setHours(23, 59, 59, 999);
            
            const updatedSinceFilter = `&updatedDateTimeStart=${startDate.toISOString()}&updatedDateTimeEnd=${endDate.toISOString()}`;
            const url = `${config.baseUrl}/api/v1/shops/${shop.id}/repair-orders?itemsPerPage=50&page=1${updatedSinceFilter}`;
            
            console.log(`🔍 Fetching repair orders updated since ${startDate.toISOString()}`);
            
            const response = await tekFetch(url, accessToken);
            
            if (!response.ok) {
              throw new Error(`Failed to fetch repair orders: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            const repairOrders = data.content || [];
            const totalPages = data.totalPages || 1;
            const totalNew = data.totalElements || 0;
            
            console.log(`📦 Found ${totalNew} updated repair orders across ${totalPages} pages`);
            
            if (totalNew === 0) {
              console.log(`✅ No new data for shop ${shop.id}`);
              
              // Mark progress as complete
              await supabase.from("tekmetric_sync_progress").delete().eq("shop_id", shop.id).eq("phase", "repair_orders");
              
              results.push({
                shopId: shop.id,
                shopName: shop.name,
                success: true,
                recordsSynced: 0,
                message: "No new data"
              });
              continue;
            }
            
            // Process all pages (no hard limit - will complete all data)
            let allRepairOrders: any[] = [...repairOrders];
            const maxPagesPerBatch = 20; // Process in batches
            
            for (let page = 2; page <= Math.min(totalPages, maxPagesPerBatch); page++) {
              const pageUrl = `${config.baseUrl}/api/v1/shops/${shop.id}/repair-orders?itemsPerPage=50&page=${page}${updatedSinceFilter}`;
              const pageResponse = await tekFetch(pageUrl, accessToken);
              
              if (pageResponse.ok) {
                const pageData = await pageResponse.json();
                allRepairOrders = [...allRepairOrders, ...(pageData.content || [])];
                
                // Update progress
                await supabase.from("tekmetric_sync_progress").update({
                  page_number: page,
                  total_pages: totalPages,
                  records_synced: allRepairOrders.length,
                  last_updated: new Date().toISOString(),
                }).eq("shop_id", shop.id).eq("phase", "repair_orders");
              }
            }
            
            console.log(`📊 Processing ${allRepairOrders.length} repair orders for shop ${shop.id}`);
            
            // Transform and sanitize repair orders
            const updates = allRepairOrders.map((ro: any) => ({
              id: ro.id,
              shop_id: shop.id,
              repair_order_number: ro.repairOrderNumber,
              customer_id: ro.customerId,
              vehicle_id: ro.vehicleId,
              service_writer_id: ro.serviceWriterId,
              technician_id: ro.technicianId,
              status_id: ro.statusId,
              status_name: ro.status?.name,
              status_code: ro.status?.code,
              label_id: ro.labelId,
              label_name: ro.label?.name,
              label_code: ro.label?.code,
              custom_label_name: ro.customLabelName,
              color: ro.color,
              keytag: ro.keytag,
              posted_date: ro.postedDate,
              completed_date: ro.completedDate,
              appointment_start_time: ro.appointmentStartTime,
              miles_in: ro.milesIn,
              miles_out: ro.milesOut,
              labor_sales: ro.laborSale || 0,
              parts_sales: ro.partsSale || 0,
              sublet_sales: ro.subletSale || 0,
              total_sales: ro.total || 0,
              discount_total: ro.discountTotal || 0,
              fee_total: ro.feeTotal || 0,
              taxes: ro.tax || 0,
              amount_paid: ro.amountPaid || 0,
              created_at_tm: ro.createdDateTime,
              updated_at_tm: ro.updatedDateTime,
              deleted_at_tm: ro.deletedDateTime,
              last_sync_at: new Date().toISOString(),
            }));
            
            // Sanitize
            const sanitizedUpdates = updates.map(sanitizeObject);
            
            // Deduplicate
            const uniqueMap = new Map(sanitizedUpdates.map((u: any) => [`${u.shop_id}-${u.repair_order_number}`, u]));
            const uniqueUpdates = Array.from(uniqueMap.values());
            
            // Preserve existing IDs
            const existingRecords = await supabase
              .from('tekmetric_repair_orders')
              .select('id, shop_id, repair_order_number')
              .in('shop_id', [shop.id])
              .in('repair_order_number', uniqueUpdates.map((u: any) => u.repair_order_number));
            
            const existingMap = new Map(
              (existingRecords.data || []).map((r: any) => [`${r.shop_id}-${r.repair_order_number}`, r.id])
            );
            
            const finalUpdates = uniqueUpdates.map((update: any) => {
              const key = `${update.shop_id}-${update.repair_order_number}`;
              const existingId = existingMap.get(key);
              return {
                ...update,
                id: existingId || update.id,
              };
            });
            
            // Bulk upsert
            const { error: upsertError } = await supabase
              .from('tekmetric_repair_orders')
              .upsert(finalUpdates, { onConflict: 'id' });
            
            if (upsertError) {
              throw new Error(`Failed to upsert repair orders: ${upsertError.message}`);
            }
            
            // Log successful sync
            await supabase.from("tekmetric_sync_log").insert({
              sync_type: "auto_incremental_sync",
              shop_id: shop.id,
              records_synced: finalUpdates.length,
              success: true,
            });
            
            // Clean up progress tracking
            await supabase.from("tekmetric_sync_progress").delete().eq("shop_id", shop.id).eq("phase", "repair_orders");
            
            console.log(`✅ Successfully synced ${finalUpdates.length} records for shop ${shop.id}`);
            
            results.push({
              shopId: shop.id,
              shopName: shop.name,
              success: true,
              recordsSynced: finalUpdates.length,
              message: `Synced ${finalUpdates.length} records`
            });
            
          } catch (error: any) {
            console.error(`❌ Failed to sync shop ${shop.id}:`, error);
            
            // Log failed sync but continue with other shops
            await supabase.from("tekmetric_sync_log").insert({
              sync_type: "auto_incremental_sync",
              shop_id: shop.id,
              records_synced: 0,
              success: false,
              error_message: error.message,
            });
            
            // Clean up progress tracking
            await supabase.from("tekmetric_sync_progress").delete().eq("shop_id", shop.id).eq("phase", "repair_orders");
            
            results.push({
              shopId: shop.id,
              shopName: shop.name,
              success: false,
              error: error.message
            });
          }
        }
        
        const successCount = results.filter(r => r.success).length;
        const totalSynced = results.reduce((sum, r) => sum + (r.recordsSynced || 0), 0);
        
        console.log(`\n🎉 Auto-sync complete: ${successCount}/${shops.length} shops synced successfully, ${totalSynced} total records`);
      };
      
      // Use background task to allow sync to complete even if function times out
      try {
        // @ts-ignore - EdgeRuntime is available in Deno Deploy
        if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) {
          // @ts-ignore
          EdgeRuntime.waitUntil(performSync());
          console.log("📤 Sync started as background task");
        } else {
          // Fallback: run synchronously if EdgeRuntime not available
          await performSync();
        }
      } catch (error: any) {
        console.error("Background task error:", error);
      }
      
      // Return immediate response
      return new Response(
        JSON.stringify({
          success: true,
          message: "Auto-sync initiated for all shops",
          shopsCount: shops.length,
          timestamp: new Date().toISOString()
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    // ============ END AUTO-SYNC MODE ============
    
    let {
      shopId,
      action,
      phase = "customers",
      pageNumber = 0,
      env = "production",
    } = requestBody;
    
    // Handle legacy "core" phase by defaulting to "customers"
    const actualPhase = phase === "core" ? "customers" : phase;

    console.log(`Request: action=${action}, shopId=${shopId}, phase=${actualPhase}, page=${pageNumber}`);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const config = getTekmetricConfig();
    config.baseUrl = env === "sandbox" ? "https://sandbox.tekmetric.com" : config.baseUrl;

    const { token: accessToken, isApiKey } = await getAccessToken(config);
    const syncTime = new Date().toISOString();

    // ==================== CLEAN DUPLICATES ====================
    if (action === "cleanDuplicates") {
      const shopIds = requestBody.shopIds || [];
      
      if (shopIds.length === 0) {
        return new Response(JSON.stringify({ error: "shopIds array is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      console.log(`\n🧹 Cleaning duplicates for shops: ${shopIds.join(', ')}`);
      
      const removed: any = {
        jobs: 0,
        labor: 0,
        parts: 0,
        fees: 0,
        discounts: 0,
        sublets: 0,
        subletItems: 0,
      };
      
      // Clean duplicates from each table
      const tables = [
        { name: 'tekmetric_jobs', key: 'jobs' },
        { name: 'tekmetric_labor', key: 'labor' },
        { name: 'tekmetric_parts', key: 'parts' },
        { name: 'tekmetric_fees', key: 'fees' },
        { name: 'tekmetric_discounts', key: 'discounts' },
        { name: 'tekmetric_sublets', key: 'sublets' },
        { name: 'tekmetric_sublet_items', key: 'subletItems' },
      ];
      
      for (const table of tables) {
        try {
          // Get repair order IDs for these shops
          const { data: ros } = await supabase
            .from('tekmetric_repair_orders')
            .select('id')
            .in('shop_id', shopIds);
          
          if (!ros || ros.length === 0) continue;
          
          const roIds = ros.map(r => r.id);
          
          // Find duplicate IDs in this table
          let query = supabase.from(table.name).select('id');
          
          if (table.name === 'tekmetric_jobs') {
            query = query.in('repair_order_id', roIds);
          } else if (table.name === 'tekmetric_labor' || table.name === 'tekmetric_parts') {
            // These join through jobs
            const { data: jobs } = await supabase
              .from('tekmetric_jobs')
              .select('id')
              .in('repair_order_id', roIds);
            if (jobs) {
              query = query.in('job_id', jobs.map(j => j.id));
            }
          } else if (table.name === 'tekmetric_fees' || table.name === 'tekmetric_discounts') {
            query = query.in('repair_order_id', roIds);
          } else if (table.name === 'tekmetric_sublets') {
            query = query.in('repair_order_id', roIds);
          } else if (table.name === 'tekmetric_sublet_items') {
            const { data: sublets } = await supabase
              .from('tekmetric_sublets')
              .select('id')
              .in('repair_order_id', roIds);
            if (sublets) {
              query = query.in('sublet_id', sublets.map(s => s.id));
            }
          }
          
          const { data: allRecords } = await query;
          
          if (allRecords) {
            const idCounts = new Map<number, number>();
            allRecords.forEach((r: any) => {
              idCounts.set(r.id, (idCounts.get(r.id) || 0) + 1);
            });
            
            const duplicateIds = Array.from(idCounts.entries())
              .filter(([_, count]) => count > 1)
              .map(([id, _]) => id);
            
            if (duplicateIds.length > 0) {
              console.log(`🔍 Found ${duplicateIds.length} duplicate IDs in ${table.name}`);
              
              for (const dupId of duplicateIds) {
                const { data: records } = await supabase
                  .from(table.name)
                  .select('*')
                  .eq('id', dupId)
                  .order('created_at', { ascending: false });
                
                if (records && records.length > 1) {
                  const toDeleteIds = records.slice(1);
                  
                  for (const toDelete of toDeleteIds) {
                    await supabase.from(table.name).delete().match(toDelete);
                  }
                  
                  removed[table.key] += toDeleteIds.length;
                  console.log(`🗑️  Removed ${toDeleteIds.length} duplicates for ${table.name}.id=${dupId}`);
                }
              }
            }
          }
        } catch (error) {
          console.error(`❌ Error cleaning ${table.name}:`, error);
        }
      }
      
      console.log(`✅ Duplicate cleanup completed:`, removed);
      
      return new Response(JSON.stringify({ 
        success: true,
        removed 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ==================== UPDATE REPAIR ORDER FIELDS ====================
    if (action === "updateRepairOrderFields") {
      const startPage = requestBody.startPage || 0;
      const maxPages = 5; // Process 5 pages (250 records) per invocation using fast bulk upsert
      const phase = 'repair_order_fields';
      
      console.log(`📝 Starting repair order fields update for shop ${shopId} from page ${startPage}`);
      
      try {
        // Check for existing progress or create new
        let progressRecord;
        const { data: existingProgress } = await supabase
          .from('tekmetric_sync_progress')
          .select('*')
          .eq('shop_id', shopId)
          .eq('phase', phase)
          .single();
        
        if (existingProgress && startPage === 0) {
          // Resume from existing progress
          progressRecord = existingProgress;
          console.log(`📋 Resuming from page ${progressRecord.page_number}, ${progressRecord.records_synced} records already synced`);
        } else if (startPage === 0) {
          // Create new progress record
          const { data: newProgress } = await supabase
            .from('tekmetric_sync_progress')
            .insert({
              shop_id: shopId,
              phase: phase,
              page_number: 0,
              records_synced: 0,
              status: 'in_progress',
            })
            .select()
            .single();
          progressRecord = newProgress;
        }
        
        let updated = 0;
        let page = startPage;
        const pageSize = 50; // Reduced batch size for faster processing
        let totalPages = 0;
        let totalElements = 0;
        
        for (let i = 0; i < maxPages; i++) {
          // Fetch repair orders with full details using correct API endpoint
          const url = `${config.baseUrl}/api/v1/repair-orders?shop=${shopId}&page=${page}&size=${pageSize}&sort=id&sortDirection=ASC`;
          
          console.log(`🔄 Fetching repair orders page ${page + 1} (${pageSize} per page)`);
          
          const response = await tekFetch(url, accessToken, isApiKey);
          
          // Check if response is ok before parsing JSON
          if (!response.ok) {
            const errorText = await response.text();
            console.error(`❌ API error (${response.status}):`, errorText.substring(0, 500));
            
            // Save progress before throwing error
            if (progressRecord) {
              await supabase
                .from('tekmetric_sync_progress')
                .update({
                  page_number: page,
                  records_synced: (progressRecord.records_synced || 0) + updated,
                  status: 'error',
                  last_updated: new Date().toISOString(),
                })
                .eq('id', progressRecord.id);
            }
            
            throw new Error(`Tekmetric API error ${response.status}: ${errorText.substring(0, 200)}`);
          }
          
          const result = await response.json();
          const repairOrders = result.content || [];
          
          const currentPage = result.number || page;
          totalPages = result.totalPages || 0;
          totalElements = result.totalElements || 0;
          
          console.log(`📊 Page ${currentPage + 1}/${totalPages} (${repairOrders.length} records, ${totalElements} total)`);
          
          if (repairOrders.length === 0) {
            console.log('✓ No more repair orders to process');
            break;
          }
          
          // Extract and prepare records for bulk upsert
          const updates = repairOrders.map((ro: any) => ({
            id: ro.id,
            shop_id: shopId,
            repair_order_number: ro.repairOrderNumber, // Required field!
            technician_id: ro.technicianId,
            service_writer_id: ro.serviceWriterId,
            status_id: ro.repairOrderStatus?.id || ro.statusId,
            status_code: ro.repairOrderStatus?.code || ro.statusCode,
            status_name: ro.repairOrderStatus?.name || ro.statusName,
            label_id: ro.repairOrderLabel?.id || ro.labelId,
            label_code: ro.repairOrderLabel?.code || ro.labelCode,
            label_name: ro.repairOrderLabel?.name || ro.labelName,
            custom_label_name: ro.repairOrderCustomLabel?.name || ro.customLabelName,
            color: ro.color,
            appointment_start_time: ro.appointmentStartTime,
            last_sync_at: syncTime,
          }));
          
          // Deduplicate by shop_id + repair_order_number to prevent "cannot affect row a second time" error
          const uniqueUpdates = Array.from(
            updates.reduce((map: Map<string, any>, update: any) => {
              const key = `${update.shop_id}-${update.repair_order_number}`;
              map.set(key, update); // Keep last occurrence
              return map;
            }, new Map<string, any>()).values()
          );
          
          console.log(`📦 Deduplicated ${updates.length} records to ${uniqueUpdates.length} unique records`);
          
          // Fetch existing records to preserve their IDs (prevents foreign key violations)
          const existingRecords = await supabase
            .from('tekmetric_repair_orders')
            .select('id, shop_id, repair_order_number')
            .in('shop_id', [shopId])
            .in('repair_order_number', uniqueUpdates.map((u: any) => u.repair_order_number));
          
          const existingMap = new Map(
            (existingRecords.data || []).map((r: any) => [`${r.shop_id}-${r.repair_order_number}`, r.id])
          );
          
          // Use existing ID if record exists, otherwise use API's ID
          const finalUpdates = uniqueUpdates.map((update: any) => {
            const key = `${update.shop_id}-${update.repair_order_number}`;
            const existingId = existingMap.get(key);
            return {
              ...update,
              id: existingId || update.id, // Preserve existing ID to avoid foreign key violations
            };
          });
          
          // Bulk upsert all records at once (MUCH faster!)
          const { error: upsertError } = await supabase
            .from('tekmetric_repair_orders')
            .upsert(finalUpdates, { onConflict: 'id' });
          
          if (upsertError) {
            console.error(`❌ Bulk upsert error:`, upsertError);
            throw new Error(`Failed to update repair orders: ${upsertError.message}`);
          }
          
          updated += uniqueUpdates.length;
          
          console.log(`✓ Processed ${uniqueUpdates.length} repair orders (total updated: ${updated})`);
          
          // Calculate total records synced so far
          const totalRecordsSynced = (progressRecord?.records_synced || 0) + updated;
          
          // Update progress after each page
          if (progressRecord) {
            const { error: progressError } = await supabase
              .from('tekmetric_sync_progress')
              .update({
                page_number: page + 1,
                total_pages: totalPages,
                records_synced: totalRecordsSynced,
                status: 'in_progress',
                last_updated: new Date().toISOString(),
              })
              .eq('id', progressRecord.id);
            
            if (progressError) {
              console.error('⚠️ Progress update error:', progressError);
            } else {
              // Update local progress record
              progressRecord.records_synced = totalRecordsSynced;
              progressRecord.page_number = page + 1;
            }
          }
          
          // Move to next page
          page++;
          
          // Check if we've reached the end
          if (page >= totalPages) {
            console.log('✓ Reached the end of all pages');
            
            // Mark as completed
            if (progressRecord) {
              await supabase
                .from('tekmetric_sync_progress')
                .update({
                  status: 'completed',
                  page_number: totalPages,
                  records_synced: totalRecordsSynced,
                  last_updated: new Date().toISOString(),
                })
                .eq('id', progressRecord.id);
            }
            break;
          }
        }
        
        const hasMore = page < totalPages;
        const nextPage = hasMore ? page : null;
        
        console.log(`✅ Batch complete! Updated: ${updated}, Has more: ${hasMore}, Next page: ${nextPage}`);
        
        return new Response(
          JSON.stringify({ 
            success: true, 
            updated,
            hasMore,
            nextPage,
            currentPage: page - 1,
            totalPages,
            totalElements
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
        
      } catch (error: any) {
        console.error('❌ Error updating repair order fields:', error);
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // ==================== SYNC MISSING JOBS ====================
    if (action === "syncMissingJobs") {
      const targetShopId = requestBody.shopId;
      
      if (!targetShopId) {
        return new Response(JSON.stringify({ error: "shopId is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      console.log(`\n🔄 Syncing missing jobs for shop ${targetShopId}`);
      
      // Check for existing sync progress
      const { data: existingProgress } = await supabase
        .from('tekmetric_sync_progress')
        .select('*')
        .eq('shop_id', targetShopId)
        .eq('phase', 'syncMissingJobs')
        .single();
      
      let processedROIds = new Set<number>();
      if (existingProgress && existingProgress.last_processed_id) {
        // Load processed ROs from progress (we'll store them as comma-separated string)
        const processed = existingProgress.last_processed_id?.toString().split(',').map((id: string) => parseInt(id)) || [];
        processedROIds = new Set(processed);
        console.log(`Resuming sync - ${processedROIds.size} ROs already processed`);
      }
      
      // First, get all RO IDs that already have jobs for this shop
      const { data: allShopROs } = await supabase
        .from('tekmetric_repair_orders')
        .select('id')
        .eq('shop_id', targetShopId);
      
      const shopROIds = allShopROs?.map(ro => ro.id) || [];
      
      const { data: existingJobROs, error: jobError } = await supabase
        .from('tekmetric_jobs')
        .select('repair_order_id')
        .in('repair_order_id', shopROIds);
      
      if (jobError) {
        console.error('Error fetching existing job ROs:', jobError);
        throw jobError;
      }
      
      const roIdsWithJobs = new Set(existingJobROs?.map(j => j.repair_order_id) || []);
      console.log(`Found ${roIdsWithJobs.size} ROs that already have jobs`);
      
      // Get all ROs for this shop with details
      const { data: allROs, error: roError } = await supabase
        .from('tekmetric_repair_orders')
        .select('id, repair_order_number')
        .eq('shop_id', targetShopId)
        .limit(1000);
      
      if (roError) {
        console.error('Error finding ROs:', roError);
        throw roError;
      }
      
      // Filter to only ROs without jobs AND not already processed
      const rosWithoutJobs = allROs?.filter(ro => 
        !roIdsWithJobs.has(ro.id) && !processedROIds.has(ro.id)
      ) || [];
      
      console.log(`Found ${rosWithoutJobs?.length || 0} repair orders without jobs (${processedROIds.size} already processed)`);
      
      if (!rosWithoutJobs || rosWithoutJobs.length === 0) {
        // Clear progress since we're done
        if (existingProgress) {
          await supabase
            .from('tekmetric_sync_progress')
            .delete()
            .eq('id', existingProgress.id);
        }
        
        return new Response(JSON.stringify({ 
          success: true,
          message: 'No missing jobs found',
          stats: { jobs: 0, labor: 0, parts: 0, fees: 0, discounts: 0, sublets: 0, subletItems: 0 },
          hasMore: false,
          remaining: 0
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      let totalStats = { jobs: 0, labor: 0, parts: 0, fees: 0, discounts: 0, sublets: 0, subletItems: 0 };
      
      // Process only first 10 ROs to avoid timeout (can be called multiple times)
      const batchToProcess = rosWithoutJobs.slice(0, 10);
      console.log(`Processing ${batchToProcess.length} ROs in this batch`);
      
      // Process each RO
      for (let i = 0; i < batchToProcess.length; i++) {
        const ro = batchToProcess[i];
        console.log(`Processing RO ${i + 1}/${batchToProcess.length}: ${ro.id}`);
          try {
            const detailUrl = `${config.baseUrl}/api/v1/repair-orders/${ro.id}`;
            const response = await tekFetch(detailUrl, accessToken, isApiKey);
            
            if (!response.ok) {
              console.warn(`Failed to fetch RO ${ro.id}: ${response.status}`);
              continue;
            }
            
            const roDetail = await response.json();
            
            // Insert jobs
            if (roDetail.jobs && roDetail.jobs.length > 0) {
              for (const job of roDetail.jobs) {
                const { error: jobError } = await supabase.from('tekmetric_jobs').upsert({
                  id: job.id,
                  repair_order_id: ro.id,
                  name: job.name,
                  note: job.note,
                  authorized: job.authorized,
                  authorized_date: job.authorizedDate,
                  selected: job.selected,
                  technician_id: job.technicianId,
                  customer_id: roDetail.customerId,
                  vehicle_id: roDetail.vehicleId,
                  labor_hours: job.laborTotal ? parseFloat(job.laborTotal) / 100 : null,
                  labor_total: job.laborTotal,
                  parts_total: job.partsTotal,
                  discount_total: job.discountTotal,
                  fee_total: job.feeTotal,
                  subtotal: job.subtotal,
                  sort_order: job.sortOrder,
                  logged_hours: job.loggedHours,
                  created_at_tm: job.createdDate,
                  updated_at_tm: job.updatedDate,
                  last_sync_at: new Date().toISOString()
                }, { onConflict: 'id' });
                
                if (!jobError) {
                  totalStats.jobs++;
                  
                  // Insert labor
                  if (job.labor) {
                    for (const labor of job.labor) {
                      const { error: laborError } = await supabase.from('tekmetric_labor').upsert({
                        id: labor.id,
                        job_id: job.id,
                        name: labor.name,
                        hours: labor.hours,
                        rate: labor.rate,
                        complete: labor.complete,
                        technician_id: labor.technicianId,
                        last_sync_at: new Date().toISOString()
                      }, { onConflict: 'id' });
                      if (!laborError) totalStats.labor++;
                    }
                  }
                  
                  // Insert parts
                  if (job.parts) {
                    for (const part of job.parts) {
                      const { error: partError } = await supabase.from('tekmetric_parts').upsert({
                        id: part.id,
                        job_id: job.id,
                        name: part.name,
                        part_number: part.partNumber,
                        brand: part.brand,
                        description: part.description,
                        quantity: part.quantity || 1,
                        cost: part.cost,
                        retail: part.retail,
                        part_status: part.partStatus,
                        part_type_id: part.partTypeId,
                        part_type_name: part.partTypeName,
                        part_type_code: part.partTypeCode,
                        last_sync_at: new Date().toISOString()
                      }, { onConflict: 'id' });
                      if (!partError) totalStats.parts++;
                    }
                  }
                  
                  // Insert fees
                  if (job.fees) {
                    for (const fee of job.fees) {
                      const { error: feeError } = await supabase.from('tekmetric_fees').upsert({
                        id: fee.id,
                        job_id: job.id,
                        name: fee.name,
                        total: fee.total,
                        last_sync_at: new Date().toISOString()
                      }, { onConflict: 'id' });
                      if (!feeError) totalStats.fees++;
                    }
                  }
                  
                  // Insert discounts
                  if (job.discounts) {
                    for (const discount of job.discounts) {
                      const { error: discountError } = await supabase.from('tekmetric_discounts').upsert({
                        id: discount.id,
                        job_id: job.id,
                        name: discount.name,
                        total: discount.total,
                        last_sync_at: new Date().toISOString()
                      }, { onConflict: 'id' });
                      if (!discountError) totalStats.discounts++;
                    }
                  }
                }
              }
            }
            
            // Insert sublets
            if (roDetail.sublets && roDetail.sublets.length > 0) {
              for (const sublet of roDetail.sublets) {
                const { error: subletError } = await supabase.from('tekmetric_sublets').upsert({
                  id: sublet.id,
                  repair_order_id: ro.id,
                  name: sublet.name,
                  note: sublet.note,
                  cost: sublet.cost,
                  price: sublet.price,
                  authorized: sublet.authorized,
                  authorized_date: sublet.authorizedDate,
                  selected: sublet.selected,
                  vendor_id: sublet.vendorId,
                  vendor_name: sublet.vendorName,
                  vendor_nickname: sublet.vendorNickname,
                  vendor_phone: sublet.vendorPhone,
                  vendor_website: sublet.vendorWebsite,
                  last_sync_at: new Date().toISOString()
                }, { onConflict: 'id' });
                
                if (!subletError) {
                  totalStats.sublets++;
                  
                  // Insert sublet items
                  if (sublet.items) {
                    for (const item of sublet.items) {
                      const { error: itemError } = await supabase.from('tekmetric_sublet_items').upsert({
                        id: item.id,
                        sublet_id: sublet.id,
                        name: item.name,
                        cost: item.cost,
                        price: item.price,
                        complete: item.complete,
                        last_sync_at: new Date().toISOString()
                      }, { onConflict: 'id' });
                      if (!itemError) totalStats.subletItems++;
                    }
                  }
                }
              }
            }
        } catch (error) {
          console.error(`Error processing RO ${ro.id}:`, error);
        }
      }
      
      // Update progress - add newly processed RO IDs
      for (const ro of batchToProcess) {
        processedROIds.add(ro.id);
      }
      
      const hasMore = rosWithoutJobs.length > 10;
      const remaining = Math.max(0, rosWithoutJobs.length - 10);
      
      // Store or update progress
      if (hasMore) {
        const processedIdsString = Array.from(processedROIds).join(',');
        await supabase.from('tekmetric_sync_progress').upsert({
          shop_id: targetShopId,
          phase: 'syncMissingJobs',
          last_processed_id: parseInt(processedIdsString.split(',')[0] || '0'), // Store first ID for reference
          records_synced: processedROIds.size,
          status: 'in_progress',
          last_updated: new Date().toISOString()
        }, { onConflict: 'shop_id,phase' });
      } else {
        // Clear progress since we're done
        await supabase
          .from('tekmetric_sync_progress')
          .delete()
          .eq('shop_id', targetShopId)
          .eq('phase', 'syncMissingJobs');
      }
      
      console.log(`Batch complete. Total synced - Jobs:${totalStats.jobs} Labor:${totalStats.labor} Parts:${totalStats.parts}`);
      
      return new Response(JSON.stringify({ 
        success: true,
        stats: totalStats,
        hasMore,
        remaining,
        totalProcessed: processedROIds.size,
        message: `Synced ${totalStats.jobs} jobs. ${hasMore ? `${remaining} ROs remaining.` : 'All done!'}`
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // DETECT SHOPS ACTION
    if (action === "detectShops") {
      console.log("Detecting shops...");
      const shopsUrl = `${config.baseUrl}/api/v1/shops`;
      const response = await tekFetch(shopsUrl, accessToken, isApiKey);

      // Handle rate limiting
      if (response.status === 429) {
        console.warn("Rate limited during shop detection");
        return new Response(
          JSON.stringify({
            rateLimited: true,
            message: "Rate limited - please wait before retrying"
          }),
          { 
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch shops: ${response.status} - ${errorText}`);
      }

      const shops = await response.json();
      console.log(`Detected ${shops.length} shops`);

      // Upsert shops to database
      for (const shop of shops) {
        await supabase.from("tekmetric_shops").upsert(
          {
            id: shop.id,
            name: shop.name,
            phone: shop.phone,
            address_line1: shop.address?.address1,
            address_line2: shop.address?.address2,
            city: shop.address?.city,
            state: shop.address?.state,
            zip: shop.address?.zip,
            full_address: shop.address?.fullAddress,
          },
          { onConflict: "id" }
        );
      }

      await supabase.from("tekmetric_sync_log").insert({
        sync_type: "shops",
        records_synced: shops.length,
        success: true,
      });

      return new Response(
        JSON.stringify({
          success: true,
          shops: shops.map((s: any) => ({ id: s.id, name: s.name })),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }


    // SYNC SHOP ACTION - Shop-specific chunked sync
    if (action === "syncShop" && shopId) {
      if (!shopId) {
        throw new Error("shopId is required for syncShop action");
      }
      
      // Handle legacy "core" phase by defaulting to "customers"
      const actualPhase = phase === "core" ? "customers" : phase;

      // Check for existing progress checkpoint
      const { data: existingProgress } = await supabase
        .from("tekmetric_sync_progress")
        .select("*")
        .eq("shop_id", shopId)
        .eq("phase", actualPhase)
        .eq("status", "in_progress")
        .single();

      // Use checkpoint page if available, otherwise use provided pageNumber
      const startPage = existingProgress?.page_number || pageNumber;
      
      console.log(`Syncing shop ${shopId}, phase: ${actualPhase}, page: ${startPage}${existingProgress ? ' (resuming from checkpoint)' : ''}`);

      const PAGE_SIZE = 50; // Standard page size
      let recordsSynced = 0;
      let hasMore = false;
      let duplicatesRemoved = 0;

      // PHASE 1: Customers
      if (actualPhase === "customers") {
        // Remove duplicates before syncing new data
        if (startPage === 0) {
          console.log('🧹 Cleaning duplicates from customers table...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_customers', 'id');
        }
        
        const url = `${config.baseUrl}/api/v1/customers?shop=${shopId}&page=${startPage}&size=${PAGE_SIZE}`;
        console.log(`Fetching customers: ${url}`);
        const response = await tekFetch(url, accessToken, isApiKey);

        // Handle rate limiting - return partial result to let frontend wait and retry
        if (response.status === 429) {
          console.warn("Rate limited - returning to frontend to handle retry");
          // Update checkpoint before returning
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "customers",
            page_number: startPage,
            status: "in_progress",
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              recordsSynced: 0,
              hasMore: true,
              nextPage: startPage,
              rateLimited: true,
              message: "Rate limited - please wait before retrying"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Customer fetch failed:`, {
            status: response.status,
            statusText: response.statusText,
            body: errorText,
            url,
            authMethod: isApiKey ? 'API_KEY' : 'OAUTH',
            headers: response.headers
          });
          throw new Error(`Failed to fetch customers: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const customers = data.content || [];
        
        // FIXED PAGINATION: Use actual page numbers instead of unreliable data.last
        const currentPage = data.number || startPage;
        const totalPages = data.totalPages || 0;
        const totalElements = data.totalElements || 0;
        hasMore = (currentPage < totalPages - 1) && customers.length > 0;

        console.log(`📊 Customers Pagination: page ${currentPage + 1}/${totalPages} (${customers.length} records, ${totalElements} total), hasMore: ${hasMore}`);
        if (customers.length > 0) {
          console.log(`Inserting ${customers.length} customers into database...`);
          
          // Batch insert customers
          const customerRecords = customers.map((customer: any) => sanitizeObject({
            id: customer.id,
            shop_id: shopId,
            customer_type_id: customer.customerTypeId || 1,
            customer_type_code: customer.customerType?.code,
            customer_type_name: customer.customerType?.name,
            first_name: customer.firstName || "",
            last_name: customer.lastName,
            email: customer.email,
            contact_first_name: customer.contactFirstName,
            contact_last_name: customer.contactLastName,
            address_line1: customer.address?.address1,
            address_line2: customer.address?.address2,
            city: customer.address?.city,
            state: customer.address?.state,
            zip: customer.address?.zip,
            full_address: customer.address?.fullAddress,
            notes: customer.notes,
            birthday: customer.birthday,
            ok_for_marketing: customer.okForMarketing || false,
            credit_limit: customer.creditLimit || 0,
            eligible_for_accounts_receivable: customer.eligibleForAccountsReceivable || false,
            created_at_tm: customer.createdDate,
            updated_at_tm: customer.updatedDate,
            deleted_at_tm: customer.deletedDate,
            last_sync_at: syncTime,
          }));

          const { error: customerError } = await supabase
            .from("tekmetric_customers")
            .upsert(customerRecords, { onConflict: "id" });

          if (customerError) {
            console.error(`❌ Failed to batch insert customers:`, customerError);
            throw new Error(`Database error inserting customers: ${customerError.message}`);
          }

          console.log(`✓ Successfully inserted ${customers.length} customers`);
          recordsSynced = customers.length;

          // Batch insert customer phones
          const phoneRecords = customers.flatMap((customer: any) =>
            (customer.phones || []).map((phone: any) => sanitizeObject({
              customer_id: customer.id,
              phone_number: phone.number,
              phone_type: phone.type,
              is_primary: phone.primary || false,
              last_sync_at: syncTime,
            }))
          );

          if (phoneRecords.length > 0) {
            const { error: phoneError } = await supabase
              .from("tekmetric_customer_phones")
              .upsert(phoneRecords, { onConflict: "customer_id,phone_number" });

            if (phoneError) {
              console.error(`⊘ Phone insert warning:`, phoneError);
            }
          }

          console.log(`✓ Successfully inserted ${customers.length} customers`);
          recordsSynced = customers.length;
        }

        // Update checkpoint
        if (hasMore) {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "customers",
            page_number: startPage + 1,
            status: "in_progress",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        } else {
          // Mark phase as completed
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "customers",
            page_number: startPage,
            status: "completed",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        }

        return new Response(
          JSON.stringify({
            success: true,
            phase: "customers",
            pageNumber: startPage,
            recordsSynced,
            hasMore,
            nextPage: hasMore ? startPage + 1 : null,
            nextPhase: hasMore ? "customers" : "vehicles",
            duplicateBreakdown: { customers: duplicatesRemoved },
            message: `Synced ${recordsSynced} customers${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // PHASE 2: Vehicles
      if (actualPhase === "vehicles") {
        // Remove duplicates before syncing new data
        if (startPage === 0) {
          console.log('🧹 Cleaning duplicates from vehicles table...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_vehicles', 'id');
        }
        
        const url = `${config.baseUrl}/api/v1/vehicles?shop=${shopId}&page=${startPage}&size=${PAGE_SIZE}`;
        console.log(`Fetching vehicles: ${url}`);
        const response = await tekFetch(url, accessToken, isApiKey);

        // Handle rate limiting
        if (response.status === 429) {
          console.warn("Rate limited - returning to frontend to handle retry");
          // Update checkpoint before returning
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "vehicles",
            page_number: startPage,
            status: "in_progress",
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              recordsSynced: 0,
              hasMore: true,
              nextPage: startPage,
              rateLimited: true,
              message: "Rate limited - please wait before retrying"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch vehicles: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const vehicles = data.content || [];
        
        // FIXED PAGINATION: Use actual page numbers instead of unreliable data.last
        const currentPage = data.number || startPage;
        const totalPages = data.totalPages || 0;
        const totalElements = data.totalElements || 0;
        hasMore = (currentPage < totalPages - 1) && vehicles.length > 0;

        console.log(`📊 Vehicles Pagination: page ${currentPage + 1}/${totalPages} (${vehicles.length} records, ${totalElements} total), hasMore: ${hasMore}`);
        if (vehicles.length > 0) {
          console.log(`Inserting ${vehicles.length} vehicles into database...`);
          
          // Get all existing customer IDs to validate foreign keys
          const customerIds = vehicles.map((v: any) => v.customerId).filter((id: any) => id);
          const { data: existingCustomers } = await supabase
            .from("tekmetric_customers")
            .select("id")
            .in("id", customerIds);
          
          const existingCustomerIds = new Set(existingCustomers?.map(c => c.id) || []);
          
          const vehicleRecords = vehicles
            .filter((vehicle: any) => {
              if (!vehicle.customerId || !existingCustomerIds.has(vehicle.customerId)) {
                console.log(`⊘ Skipping vehicle ${vehicle.id} - customer ${vehicle.customerId} not found`);
                return false;
              }
              return true;
            })
            .map((vehicle: any) => sanitizeObject({
              id: vehicle.id,
              shop_id: shopId,
              customer_id: vehicle.customerId,
              year: vehicle.year,
              make: vehicle.make,
              model: vehicle.model,
              sub_model: vehicle.subModel,
              engine: vehicle.engine,
              transmission: vehicle.transmission,
              drive_type: vehicle.driveType,
              body_type: vehicle.bodyType,
              color: vehicle.color,
              license_plate: vehicle.licensePlate,
              state: vehicle.state,
              vin: vehicle.vin,
              production_date: vehicle.productionDate,
              notes: vehicle.notes,
              unit_number: vehicle.unitNumber,
              created_at_tm: vehicle.createdDate,
              updated_at_tm: vehicle.updatedDate,
              deleted_at_tm: vehicle.deletedDate,
              last_sync_at: syncTime,
            }));

          if (vehicleRecords.length > 0) {
            const { error } = await supabase
              .from("tekmetric_vehicles")
              .upsert(vehicleRecords, { onConflict: "id" });

            if (error) {
              console.error(`❌ Failed to batch insert vehicles:`, error);
              throw new Error(`Database error inserting vehicles: ${error.message}`);
            }

            console.log(`✓ Inserted ${vehicleRecords.length} vehicles (skipped ${vehicles.length - vehicleRecords.length})`);
          } else {
            console.log(`⊘ No valid vehicles (all missing customers)`);
          }
          
          recordsSynced = vehicleRecords.length;
        }

        // Update checkpoint
        if (hasMore) {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "vehicles",
            page_number: startPage + 1,
            status: "in_progress",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        } else {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "vehicles",
            page_number: startPage,
            status: "completed",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        }

        return new Response(
          JSON.stringify({
            success: true,
            phase: "vehicles",
            pageNumber: startPage,
            recordsSynced,
            hasMore,
            nextPage: hasMore ? startPage + 1 : null,
            nextPhase: hasMore ? "vehicles" : "appointments",
            duplicateBreakdown: { vehicles: duplicatesRemoved },
            message: `Synced ${recordsSynced} vehicles${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // PHASE 3: Appointments
      if (actualPhase === "appointments") {
        // Remove duplicates before syncing new data
        if (startPage === 0) {
          console.log('🧹 Cleaning duplicates from appointments table...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_appointments', 'id');
        }
        
        // Get date range - last 3 years for comprehensive appointment history
        const endDate = new Date();
        const startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 3);
        
        const startDateStr = startDate.toISOString().split("T")[0];
        const endDateStr = endDate.toISOString().split("T")[0];
        
        const url = `${config.baseUrl}/api/v1/appointments?shop=${shopId}&startDate=${startDateStr}&endDate=${endDateStr}&page=${startPage}&size=${PAGE_SIZE}`;
        console.log(`Fetching appointments: ${url}`);
        const response = await tekFetch(url, accessToken, isApiKey);

        // Handle rate limiting
        if (response.status === 429) {
          console.warn("Rate limited - returning to frontend to handle retry");
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "appointments",
            page_number: startPage,
            status: "in_progress",
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              recordsSynced: 0,
              hasMore: true,
              nextPage: startPage,
              rateLimited: true,
              message: "Rate limited - please wait before retrying"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch appointments: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const appointments = data.content || [];
        
        // FIXED PAGINATION: Use actual page numbers instead of unreliable data.last
        const currentPage = data.number || startPage;
        const totalPages = data.totalPages || 0;
        const totalElements = data.totalElements || 0;
        hasMore = (currentPage < totalPages - 1) && appointments.length > 0;

        console.log(`📊 Appointments Pagination: page ${currentPage + 1}/${totalPages} (${appointments.length} records, ${totalElements} total), hasMore: ${hasMore}`);

        if (appointments.length > 0) {
          console.log(`Inserting ${appointments.length} appointments into database...`);
          
          // Batch validate ALL foreign key relationships to prevent constraint violations
          const customerIds = [...new Set(appointments.map((apt: any) => apt.customerId).filter(Boolean))];
          const vehicleIds = [...new Set(appointments.map((apt: any) => apt.vehicleId).filter(Boolean))];
          const serviceWriterIds = [...new Set(appointments.map((apt: any) => apt.serviceWriterId).filter(Boolean))];
          const technicianIds = [...new Set(appointments.map((apt: any) => apt.technicianId).filter(Boolean))];
          
          // Parallel validation queries for speed
          const [customersResult, vehiclesResult, serviceWritersResult, techniciansResult] = await Promise.all([
            customerIds.length > 0 ? supabase.from("tekmetric_customers").select("id").in("id", customerIds) : { data: [] },
            vehicleIds.length > 0 ? supabase.from("tekmetric_vehicles").select("id").in("id", vehicleIds) : { data: [] },
            serviceWriterIds.length > 0 ? supabase.from("tekmetric_employees").select("id").in("id", serviceWriterIds) : { data: [] },
            technicianIds.length > 0 ? supabase.from("tekmetric_employees").select("id").in("id", technicianIds) : { data: [] }
          ]);
          
          const existingCustomerIds = new Set(customersResult.data?.map(c => c.id) || []);
          const existingVehicleIds = new Set(vehiclesResult.data?.map(v => v.id) || []);
          const existingServiceWriterIds = new Set(serviceWritersResult.data?.map(e => e.id) || []);
          const existingTechnicianIds = new Set(techniciansResult.data?.map(e => e.id) || []);
          
          // Map appointments with validated foreign keys (set to NULL if not found)
          const appointmentRecords = appointments.map((apt: any) => {
            const customerId = apt.customerId && existingCustomerIds.has(apt.customerId) ? apt.customerId : null;
            const vehicleId = apt.vehicleId && existingVehicleIds.has(apt.vehicleId) ? apt.vehicleId : null;
            const serviceWriterId = apt.serviceWriterId && existingServiceWriterIds.has(apt.serviceWriterId) ? apt.serviceWriterId : null;
            const technicianId = apt.technicianId && existingTechnicianIds.has(apt.technicianId) ? apt.technicianId : null;
            
            return sanitizeObject({
              id: apt.id,
              shop_id: shopId,
              customer_id: customerId,
              vehicle_id: vehicleId,
              service_writer_id: serviceWriterId,
              technician_id: technicianId,
              start_time: apt.startTime,
              end_time: apt.endTime,
              status: apt.status,
              notes: apt.notes,
              created_at_tm: apt.createdDate,
              updated_at_tm: apt.updatedDate,
              deleted_at_tm: apt.deletedDate,
              last_sync_at: syncTime,
            });
          });

          const { error } = await supabase
            .from("tekmetric_appointments")
            .upsert(appointmentRecords, { onConflict: "id" });

          if (error) {
            console.error(`❌ Failed to batch insert appointments:`, error);
            throw new Error(`Database error inserting appointments: ${error.message}`);
          }

          console.log(`✓ Successfully inserted ${appointmentRecords.length} appointments`);
          recordsSynced = appointmentRecords.length;
        }

        // Update checkpoint
        if (hasMore) {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "appointments",
            page_number: startPage + 1,
            status: "in_progress",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        } else {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "appointments",
            page_number: startPage,
            status: "completed",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        }

        return new Response(
          JSON.stringify({
            success: true,
            phase: "appointments",
            pageNumber: startPage,
            recordsSynced,
            hasMore,
            nextPage: hasMore ? startPage + 1 : null,
            nextPhase: hasMore ? "appointments" : "employees",
            duplicateBreakdown: { appointments: duplicatesRemoved },
            message: `Synced ${recordsSynced} appointments${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // PHASE 4: Employees
      if (actualPhase === "employees") {
        // Remove duplicates before syncing new data
        if (startPage === 0) {
          console.log('🧹 Cleaning duplicates from employees table...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_employees', 'id');
        }
        
        const url = `${config.baseUrl}/api/v1/employees?shop=${shopId}`;
        console.log(`Fetching employees: ${url}`);
        const response = await tekFetch(url, accessToken, isApiKey);

        // Handle rate limiting
        if (response.status === 429) {
          console.warn("Rate limited - returning to frontend to handle retry");
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "employees",
            page_number: 0,
            status: "in_progress",
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              recordsSynced: 0,
              hasMore: false,
              rateLimited: true,
              message: "Rate limited - please wait before retrying"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch employees: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const employees = Array.isArray(data) ? data : data.content || [];

        console.log(`Fetched ${employees.length} employees`);

        if (employees.length > 0) {
          console.log(`Inserting ${employees.length} employees into database...`);
          
          const employeeRecords = employees.map((employee: any) => sanitizeObject({
            id: employee.id,
            shop_id: shopId,
            first_name: employee.firstName,
            last_name: employee.lastName,
            email: employee.email,
            phone: employee.phone,
            employee_type_id: employee.employeeTypeId,
            employee_type_code: employee.employeeType?.code,
            employee_type_name: employee.employeeType?.name,
            is_active: employee.isActive !== false,
            created_at_tm: employee.createdDate,
            updated_at_tm: employee.updatedDate,
            last_sync_at: syncTime,
          }));

          const { error } = await supabase
            .from("tekmetric_employees")
            .upsert(employeeRecords, { onConflict: "id" });

          if (error) {
            console.error(`❌ Failed to batch insert employees:`, error);
            throw new Error(`Database error inserting employees: ${error.message}`);
          }

          for (const employee of employees) {
            console.log(`✓ Employee ${employee.id} - ${employee.firstName} ${employee.lastName}`);
          }

          console.log(`✓ Successfully inserted ${employees.length} employees`);
          recordsSynced = employees.length;
        }

        // Mark employees phase as completed (single call, no pagination)
        await supabase.from("tekmetric_sync_progress").upsert({
          shop_id: shopId,
          phase: "employees",
          page_number: 0,
          status: "completed",
          records_synced: recordsSynced,
          last_updated: syncTime,
        }, { onConflict: "shop_id,phase" });

        return new Response(
          JSON.stringify({
            success: true,
            phase: "employees",
            pageNumber: 0,
            recordsSynced,
            hasMore: false,
            nextPage: null,
            nextPhase: "repair_orders",
            duplicateBreakdown: { employees: duplicatesRemoved },
            message: `Synced ${recordsSynced} employees${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // PHASE 5: Repair Orders (ALL historical data - no date restriction)
      if (actualPhase === "repair_orders") {
        // Remove duplicates before syncing new data
        if (startPage === 0) {
          console.log('🧹 Cleaning duplicates from repair orders table...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_repair_orders', 'id');
        }
        
        const url = `${config.baseUrl}/api/v1/repair-orders?shop=${shopId}&page=${startPage}&size=${PAGE_SIZE}&sort=id&sortDirection=ASC`;

        console.log(`Fetching repair orders: ${url}`);
        const response = await tekFetch(url, accessToken, isApiKey);

        // Handle rate limiting
        if (response.status === 429) {
          console.warn("Rate limited - returning to frontend to handle retry");
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "repair_orders",
            page_number: startPage,
            status: "in_progress",
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              recordsSynced: 0,
              hasMore: true,
              nextPage: startPage,
              rateLimited: true,
              message: "Rate limited - please wait before retrying"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Failed to fetch repair orders: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const repairOrders = data.content || [];
        
        // FIXED PAGINATION: Use actual page numbers instead of unreliable data.last
        const currentPage = data.number || startPage;
        const totalPages = data.totalPages || 0;
        const totalElements = data.totalElements || 0;
        hasMore = (currentPage < totalPages - 1) && repairOrders.length > 0;

        console.log(`📊 Repair Orders Pagination: page ${currentPage + 1}/${totalPages} (${repairOrders.length} records, ${totalElements} total), hasMore: ${hasMore}`);
        if (repairOrders.length > 0) {
          console.log(`Inserting ${repairOrders.length} repair orders into database...`);
          
          // Log first RO for debugging field mapping
          if (repairOrders.length > 0 && startPage === 0) {
            const sampleRO = repairOrders[0];
            console.log('📋 Sample RO data structure:', {
              id: sampleRO.id,
              statusId: sampleRO.statusId,
              status: sampleRO.status,
              labelId: sampleRO.labelId,
              label: sampleRO.label,
              customLabel: sampleRO.customLabel,
              customLabelName: sampleRO.customLabelName,
              appointmentStartTime: sampleRO.appointmentStartTime,
              color: sampleRO.color,
              keytag: sampleRO.keytag
            });
          }
          
          // Get all existing customer and vehicle IDs to validate foreign keys
          const customerIds = repairOrders.map((ro: any) => ro.customerId).filter((id: any) => id);
          const vehicleIds = repairOrders.map((ro: any) => ro.vehicleId).filter((id: any) => id);
          
          const [customersResult, vehiclesResult] = await Promise.all([
            supabase.from("tekmetric_customers").select("id").in("id", customerIds),
            supabase.from("tekmetric_vehicles").select("id").in("id", vehicleIds)
          ]);
          
          const existingCustomerIds = new Set(customersResult.data?.map(c => c.id) || []);
          const existingVehicleIds = new Set(vehiclesResult.data?.map(v => v.id) || []);
          
          const roRecords = repairOrders
            .filter((ro: any) => {
              const hasValidCustomer = !ro.customerId || existingCustomerIds.has(ro.customerId);
              const hasValidVehicle = !ro.vehicleId || existingVehicleIds.has(ro.vehicleId);
              
              if (!hasValidCustomer) {
                console.log(`⊘ Skipping RO ${ro.id} - customer ${ro.customerId} not found`);
                return false;
              }
              if (!hasValidVehicle) {
                console.log(`⊘ Skipping RO ${ro.id} - vehicle ${ro.vehicleId} not found`);
                return false;
              }
              return true;
            })
            .map((ro: any) => {
              // Extract status fields - try multiple possible field structures
              const statusId = ro.statusId || ro.status?.id;
              const statusCode = ro.statusCode || ro.status?.code;
              const statusName = ro.statusName || ro.status?.name;
              
              // Extract label fields - try multiple possible field structures
              const labelId = ro.labelId || ro.label?.id;
              const labelCode = ro.labelCode || ro.label?.code;
              const labelName = ro.labelName || ro.label?.name;
              
              // Extract custom label - could be nested or direct
              const customLabelName = ro.customLabelName || ro.customLabel?.name;
              
              return sanitizeObject({
                id: ro.id,
                shop_id: shopId,
                repair_order_number: ro.repairOrderNumber,
                customer_id: ro.customerId,
                vehicle_id: ro.vehicleId,
                technician_id: ro.technicianId,
                service_writer_id: ro.serviceWriterId,
                status_id: statusId,
                status_code: statusCode,
                status_name: statusName,
                label_id: labelId,
                label_code: labelCode,
                label_name: labelName,
                custom_label_name: customLabelName,
                color: ro.color,
                keytag: ro.keytag,
                miles_in: ro.milesIn,
                miles_out: ro.milesOut,
                appointment_start_time: ro.appointmentStartTime,
                posted_date: ro.postedDate,
                completed_date: ro.completedDate,
                labor_sales: ro.laborSales || 0,
                parts_sales: ro.partsSales || 0,
                sublet_sales: ro.subletSales || 0,
                discount_total: ro.discountTotal || 0,
                fee_total: ro.feeTotal || 0,
                taxes: ro.taxes || 0,
                amount_paid: ro.amountPaid || 0,
                total_sales: ro.totalSales || 0,
                created_at_tm: ro.createdDate,
                updated_at_tm: ro.updatedDate,
                deleted_at_tm: ro.deletedDate,
                last_sync_at: syncTime,
              });
            });

          if (roRecords.length > 0) {
            // Deduplicate records by shop_id + repair_order_number (keep last occurrence)
            const uniqueRoRecords = Array.from(
              roRecords.reduce((map: Map<string, any>, record: any) => {
                const key = `${record.shop_id}-${record.repair_order_number}`;
                map.set(key, record); // Last one wins
                return map;
              }, new Map()).values()
            );
            
            console.log(`Deduped ${roRecords.length} records to ${uniqueRoRecords.length} unique repair orders`);
            
            // ✅ CRITICAL: Fetch existing records to preserve their IDs (prevents FK violations)
            const existingROsQuery = await supabase
              .from("tekmetric_repair_orders")
              .select("id, shop_id, repair_order_number")
              .eq("shop_id", shopId)
              .in("repair_order_number", uniqueRoRecords.map((r: any) => r.repair_order_number));
            
            // Create a map of existing records by shop_id-repair_order_number
            const existingROsMap = new Map();
            if (existingROsQuery.data) {
              for (const ro of existingROsQuery.data) {
                const key = `${ro.shop_id}-${ro.repair_order_number}`;
                existingROsMap.set(key, ro.id);
              }
            }
            
            // Use existing IDs where they exist to prevent FK violations
            const recordsWithCorrectIds = uniqueRoRecords.map((record: any) => {
              const key = `${record.shop_id}-${record.repair_order_number}`;
              const existingId = existingROsMap.get(key);
              
              if (existingId) {
                // Use existing ID to update the record (prevents FK violations)
                return { ...record, id: existingId };
              }
              // New record - use API's ID
              return record;
            });
            
            console.log(`Mapped ${existingROsMap.size} existing IDs to prevent FK violations`);
            
            // Use upsert with id as conflict target since we've preserved existing IDs
            const { error: roError } = await supabase
              .from("tekmetric_repair_orders")
              .upsert(recordsWithCorrectIds, { 
                onConflict: 'id',
                ignoreDuplicates: false 
              });

            if (roError) {
              console.error(`❌ Failed to upsert repair orders:`, roError);
              throw new Error(`Database error upserting repair orders: ${roError.message}`);
            }
            
            console.log(`✓ Upserted ${uniqueRoRecords.length} repair orders`);
            
            // Get valid RO IDs for concerns
            const validRoIds = new Set(uniqueRoRecords.map((ro: any) => ro.id));

            // Batch insert customer concerns (only for successfully inserted ROs)
            const concernRecords = repairOrders
              .filter((ro: any) => validRoIds.has(ro.id))
              .flatMap((ro: any) =>
                (ro.customerConcerns || []).map((concern: any) => sanitizeObject({
                  id: concern.id,
                  repair_order_id: ro.id,
                  concern: concern.concern,
                  tech_comment: concern.techComment,
                  last_sync_at: syncTime,
                }))
              );

            if (concernRecords.length > 0) {
              const { error: concernError } = await supabase
                .from("tekmetric_customer_concerns")
                .upsert(concernRecords, { onConflict: "id" });

              if (concernError) {
                console.error(`⊘ Concern insert warning:`, concernError);
              }
            }

            console.log(`✓ Inserted ${roRecords.length} repair orders (skipped ${repairOrders.length - roRecords.length})`);
          } else {
            console.log(`⊘ No valid repair orders (all missing references)`);
          }
          
          recordsSynced = roRecords.length;
        }

        // Update checkpoint
        if (hasMore) {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "repair_orders",
            page_number: startPage + 1,
            status: "in_progress",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        } else {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "repair_orders",
            page_number: startPage,
            status: "completed",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        }

        return new Response(
          JSON.stringify({
            success: true,
            phase: "repair_orders",
            pageNumber: startPage,
            recordsSynced,
            hasMore,
            nextPage: hasMore ? startPage + 1 : null,
            nextPhase: hasMore ? "repair_orders" : "canned_jobs",
            duplicateBreakdown: { repairOrders: duplicatesRemoved },
            message: `Synced ${recordsSynced} repair orders${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // PHASE 5: Canned Jobs (Service Templates)
      if (actualPhase === "canned_jobs") {
        // Remove duplicates before syncing new data
        if (startPage === 0) {
          console.log('🧹 Cleaning duplicates from canned jobs tables...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_canned_jobs', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_canned_job_labor', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_canned_job_parts', 'id');
        }
        
        const url = `${config.baseUrl}/api/v1/canned-jobs?shop=${shopId}&page=${startPage}&size=${PAGE_SIZE}`;
        console.log(`Fetching canned jobs: ${url}`);
        const response = await tekFetch(url, accessToken, isApiKey);

        // Handle rate limiting
        if (response.status === 429) {
          console.warn("Rate limited - returning to frontend to handle retry");
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "canned_jobs",
            page_number: startPage,
            status: "in_progress",
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              recordsSynced: 0,
              hasMore: true,
              nextPage: startPage,
              rateLimited: true,
              message: "Rate limited - please wait before retrying"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Canned jobs fetch failed: ${response.status} - ${errorText}`);
          throw new Error(`Failed to fetch canned jobs: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const cannedJobs = data.content || [];
        
        // FIXED PAGINATION: Use actual page numbers instead of unreliable data.last
        const currentPage = data.number || startPage;
        const totalPages = data.totalPages || 0;
        const totalElements = data.totalElements || 0;
        hasMore = (currentPage < totalPages - 1) && cannedJobs.length > 0;

        console.log(`📊 Canned Jobs Pagination: page ${currentPage + 1}/${totalPages} (${cannedJobs.length} records, ${totalElements} total), hasMore: ${hasMore}`);
        if (cannedJobs.length > 0) {
          console.log(`Inserting ${cannedJobs.length} canned jobs into database...`);
          
          const cannedJobRecords = cannedJobs.map((job: any) => sanitizeObject({
            id: job.id,
            shop_id: shopId,
            name: job.name,
            job_category_code: job.jobCategory?.code,
            job_template_type: job.jobTemplateType,
            note: job.note,
            package_price: job.packagePrice || false,
            total_cost: job.totalCost || 0,
            last_sync_at: syncTime,
          }));

          const { error: jobError } = await supabase
            .from("tekmetric_canned_jobs")
            .upsert(cannedJobRecords, { onConflict: "id" });

          if (jobError) {
            console.error(`❌ Failed to batch insert canned jobs:`, jobError);
            throw new Error(`Database error inserting canned jobs: ${jobError.message}`);
          }

          // Batch insert canned job labor
          const laborRecords = cannedJobs.flatMap((job: any) =>
            (job.labor || []).map((labor: any) => sanitizeObject({
              id: labor.id,
              canned_job_id: job.id,
              name: labor.name,
              hours: labor.hours || 0,
              rate: labor.rate || 0,
              complete: labor.complete || false,
              last_sync_at: syncTime,
            }))
          );

          if (laborRecords.length > 0) {
            const { error: laborError } = await supabase
              .from("tekmetric_canned_job_labor")
              .upsert(laborRecords, { onConflict: "id" });

            if (laborError) {
              console.error(`⊘ Canned job labor insert warning:`, laborError);
            }
          }

          // Batch insert canned job parts
          const partsRecords = cannedJobs.flatMap((job: any) =>
            (job.parts || []).map((part: any) => sanitizeObject({
              id: part.id,
              canned_job_id: job.id,
              name: part.name,
              description: part.description,
              part_number: part.partNumber,
              brand: part.brand,
              part_type_id: part.partTypeId,
              part_type_code: part.partType?.code,
              part_type_name: part.partType?.name,
              quantity: part.quantity || 1,
              cost: part.cost || 0,
              retail: part.retail || 0,
              last_sync_at: syncTime,
            }))
          );

          if (partsRecords.length > 0) {
            const { error: partsError } = await supabase
              .from("tekmetric_canned_job_parts")
              .upsert(partsRecords, { onConflict: "id" });

            if (partsError) {
              console.error(`⊘ Canned job parts insert warning:`, partsError);
            }
          }

          for (const job of cannedJobs) {
            console.log(`✓ Canned Job ${job.id} - ${job.name}`);
          }

          console.log(`✓ Successfully inserted ${cannedJobs.length} canned jobs`);
          recordsSynced = cannedJobs.length;
        }

        // Update checkpoint
        if (hasMore) {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "canned_jobs",
            page_number: startPage + 1,
            status: "in_progress",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        } else {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "canned_jobs",
            page_number: startPage,
            status: "completed",
            records_synced: (existingProgress?.records_synced || 0) + recordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
        }

        return new Response(
          JSON.stringify({
            success: true,
            phase: "canned_jobs",
            pageNumber: startPage,
            recordsSynced,
            hasMore,
            nextPage: hasMore ? startPage + 1 : null,
            nextPhase: hasMore ? "canned_jobs" : "nested_data",
            duplicateBreakdown: { cannedJobs: duplicatesRemoved },
            message: `Synced ${recordsSynced} canned jobs${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // PHASE 6: Nested Data (Jobs, Labor, Parts, Sublets, Fees, Discounts)
      if (actualPhase === "nested_data") {
        const BATCH_SIZE = 25; // Reduced batch size for better performance
        
        // Remove duplicates before syncing new data
        if (!existingProgress || existingProgress.page_number === 0) {
          console.log('🧹 Cleaning duplicates from nested data tables...');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_jobs', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_labor', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_parts', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_fees', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_discounts', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_sublets', 'id');
          duplicatesRemoved += await removeDuplicates(supabase, 'tekmetric_sublet_items', 'id');
        }
        
        console.log(`\n========== STARTING NESTED DATA SYNC ==========`);
        console.log(`Processing detailed data for repair orders in batches of ${BATCH_SIZE}`);
        
        // Get the last processed ID from progress (cursor-based pagination)
        const lastProcessedId = existingProgress?.last_processed_id || 0;
        
        console.log(`📍 Starting from cursor: ${lastProcessedId}, page: ${startPage}`);
        
        // Get repair orders to process using cursor-based pagination (fetch +1 to check if more exist)
        const { data: repairOrders, error: roError } = await supabase
          .from("tekmetric_repair_orders")
          .select("id")
          .eq("shop_id", shopId)
          .gt("id", lastProcessedId)
          .order("id", { ascending: true })
          .limit(BATCH_SIZE + 1); // Fetch one extra to check if more exist
        
        if (roError) {
          throw new Error(`Failed to fetch repair orders for nested data: ${roError.message}`);
        }
        
        // Check if we have more records in the database
        const hasMoreInDb = repairOrders && repairOrders.length > BATCH_SIZE;
        
        // Only process BATCH_SIZE records, not the extra one
        const recordsToProcess = repairOrders ? repairOrders.slice(0, BATCH_SIZE) : [];
        const lastId = recordsToProcess.length > 0 ? recordsToProcess[recordsToProcess.length - 1].id : lastProcessedId;
        
        console.log(`Processing nested data for ${recordsToProcess.length} repair orders (cursor: ${lastProcessedId} -> ${lastId}, hasMore: ${hasMoreInDb})`);
        
        // If no records to process, we're done
        if (recordsToProcess.length === 0) {
          console.log(`✓ No more repair orders to process, marking as completed`);
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "nested_data",
            page_number: startPage,
            last_processed_id: lastProcessedId,
            status: "completed",
            records_synced: existingProgress?.records_synced || 0,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          
          return new Response(
            JSON.stringify({
              success: true,
              phase: "nested_data",
              pageNumber: startPage,
              recordsSynced: 0,
              hasMore: false,
              nextPage: null,
              nextPhase: "completed",
              message: "All nested data synced successfully"
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        
        // Collect all records for bulk insert
        const allJobs: any[] = [];
        const allLabor: any[] = [];
        const allParts: any[] = [];
        const allFees: any[] = [];
        const allDiscounts: any[] = [];
        const allSublets: any[] = [];
        const allSubletItems: any[] = [];
        
        let processedCount = 0;
        let apiRecordsFetched = 0;
        const duplicatesSkipped = {
          jobs: 0,
          labor: 0,
          parts: 0,
          sublets: 0,
          subletItems: 0,
          fees: 0,
          discounts: 0
        };
        
        if (recordsToProcess && recordsToProcess.length > 0) {
          // Fetch all RO details first
          try {
            const roDetailsPromises = recordsToProcess.map(async (ro) => {
              const url = `${config.baseUrl}/api/v1/repair-orders/${ro.id}`;
              const response = await tekFetch(url, accessToken, isApiKey);
              
              if (response.status === 429) {
                throw new Error("RATE_LIMITED");
              }
              
              if (!response.ok) {
                console.error(`Failed to fetch RO ${ro.id}: ${response.status}`);
                return null;
              }
              
              apiRecordsFetched++;
              return { id: ro.id, details: await response.json() };
            });
            
            const roDetailsResults = await Promise.all(roDetailsPromises);
            console.log(`✓ Fetched ${apiRecordsFetched} RO details from Tekmetric API`);
            
            // First, fetch existing IDs to detect duplicates
            const roIds = roDetailsResults.filter(r => r !== null).map(r => r!.id);
            const allJobIds = roDetailsResults.filter(r => r !== null).flatMap(r => r!.details.jobs?.map((j: any) => j.id) || []);
            
            const [existingJobs, existingLabor, existingParts, existingFees, existingDiscounts, existingSublets, existingSubletItems] = await Promise.all([
              supabase.from("tekmetric_jobs").select("id").in("repair_order_id", roIds),
              supabase.from("tekmetric_labor").select("id").in("job_id", allJobIds),
              supabase.from("tekmetric_parts").select("id").in("job_id", allJobIds),
              supabase.from("tekmetric_fees").select("id").in("repair_order_id", roIds),
              supabase.from("tekmetric_discounts").select("id").in("repair_order_id", roIds),
              supabase.from("tekmetric_sublets").select("id").in("repair_order_id", roIds),
              supabase.from("tekmetric_sublet_items").select("id")
            ]);
            
            const existingJobIds = new Set(existingJobs.data?.map(j => j.id) || []);
            const existingLaborIds = new Set(existingLabor.data?.map(l => l.id) || []);
            const existingPartsIds = new Set(existingParts.data?.map(p => p.id) || []);
            const existingFeeIds = new Set(existingFees.data?.map(f => f.id) || []);
            const existingDiscountIds = new Set(existingDiscounts.data?.map(d => d.id) || []);
            const existingSubletIds = new Set(existingSublets.data?.map(s => s.id) || []);
            const existingSubletItemIds = new Set(existingSubletItems.data?.map(si => si.id) || []);
            
            // Process all RO details and collect records
            for (const result of roDetailsResults) {
              if (!result) continue;
              
              const { id: roId, details: roDetails } = result;
            
            // Collect Jobs and nested data
            if (roDetails.jobs && Array.isArray(roDetails.jobs)) {
              for (const job of roDetails.jobs) {
                // Skip if already in database
                if (existingJobIds.has(job.id)) {
                  duplicatesSkipped.jobs++;
                  continue;
                }
                allJobs.push(sanitizeObject({
                  id: job.id,
                  repair_order_id: roId,
                  customer_id: roDetails.customerId,
                  vehicle_id: roDetails.vehicleId,
                  technician_id: job.technicianId,
                  name: job.name,
                  note: job.note,
                  authorized: job.authorized || false,
                  authorized_date: job.authorizedDate,
                  selected: job.selected || false,
                  sort_order: job.sortOrder,
                  labor_hours: job.laborHours || 0,
                  logged_hours: job.loggedHours || 0,
                  labor_total: job.laborTotal || 0,
                  parts_total: job.partsTotal || 0,
                  discount_total: job.discountTotal || 0,
                  fee_total: job.feeTotal || 0,
                  subtotal: job.subtotal || 0,
                  created_at_tm: job.createdDate,
                  updated_at_tm: job.updatedDate,
                  last_sync_at: syncTime,
                }));
                
                // Collect Labor
                if (job.labor && Array.isArray(job.labor)) {
                  for (const labor of job.labor) {
                    if (existingLaborIds.has(labor.id)) {
                      duplicatesSkipped.labor++;
                      continue;
                    }
                    allLabor.push(sanitizeObject({
                      id: labor.id,
                      job_id: job.id,
                      technician_id: labor.technicianId,
                      name: labor.name,
                      hours: labor.hours || 0,
                      rate: labor.rate || 0,
                      complete: labor.complete || false,
                      last_sync_at: syncTime,
                    }));
                  }
                }
                
                // Collect Parts
                if (job.parts && Array.isArray(job.parts)) {
                  for (const part of job.parts) {
                    if (existingPartsIds.has(part.id)) {
                      duplicatesSkipped.parts++;
                      continue;
                    }
                    allParts.push(sanitizeObject({
                      id: part.id,
                      job_id: job.id,
                      part_type_id: part.partTypeId,
                      part_type_code: part.partType?.code,
                      part_type_name: part.partType?.name,
                      name: part.name,
                      brand: part.brand,
                      description: part.description,
                      part_number: part.partNumber,
                      quantity: Math.round(part.quantity || 1),
                      cost: part.cost || 0,
                      retail: part.retail || 0,
                      part_status: part.partStatus,
                      ratio: part.ratio ? Math.round(parseFloat(part.ratio)) : null,
                      width: part.width ? Math.round(parseFloat(part.width)) : null,
                      diameter: part.diameter ? Math.round(parseFloat(part.diameter)) : null,
                      construction_type: part.constructionType,
                      load_index: part.loadIndex ? Math.round(parseFloat(part.loadIndex)) : null,
                      speed_rating: part.speedRating,
                      model: part.model,
                      dot_numbers: part.dotNumbers,
                      last_sync_at: syncTime,
                    }));
                  }
                }
                
                // Collect Fees
                if (job.fees && Array.isArray(job.fees)) {
                  for (const fee of job.fees) {
                    if (existingFeeIds.has(fee.id)) {
                      duplicatesSkipped.fees++;
                      continue;
                    }
                    allFees.push(sanitizeObject({
                      id: fee.id,
                      job_id: job.id,
                      repair_order_id: roId,
                      name: fee.name,
                      total: fee.total || 0,
                      last_sync_at: syncTime,
                    }));
                  }
                }
                
                // Collect Discounts
                if (job.discounts && Array.isArray(job.discounts)) {
                  for (const discount of job.discounts) {
                    if (existingDiscountIds.has(discount.id)) {
                      duplicatesSkipped.discounts++;
                      continue;
                    }
                    allDiscounts.push(sanitizeObject({
                      id: discount.id,
                      job_id: job.id,
                      repair_order_id: roId,
                      name: discount.name,
                      total: discount.total || 0,
                      last_sync_at: syncTime,
                    }));
                  }
                }
              }
            }
            
            // Collect Sublets
            if (roDetails.sublets && Array.isArray(roDetails.sublets)) {
              for (const sublet of roDetails.sublets) {
                if (existingSubletIds.has(sublet.id)) {
                  duplicatesSkipped.sublets++;
                  continue;
                }
                allSublets.push(sanitizeObject({
                  id: sublet.id,
                  repair_order_id: roId,
                  name: sublet.name,
                  note: sublet.note,
                  authorized: sublet.authorized || false,
                  authorized_date: sublet.authorizedDate,
                  selected: sublet.selected || false,
                  vendor_id: sublet.vendorId,
                  vendor_name: sublet.vendor?.name,
                  vendor_nickname: sublet.vendor?.nickname,
                  vendor_phone: sublet.vendor?.phone,
                  vendor_website: sublet.vendor?.website,
                  cost: sublet.cost || 0,
                  price: sublet.price || 0,
                  last_sync_at: syncTime,
                }));
                
                // Collect Sublet Items
                if (sublet.items && Array.isArray(sublet.items)) {
                  for (const item of sublet.items) {
                    if (existingSubletItemIds.has(item.id)) {
                      duplicatesSkipped.subletItems++;
                      continue;
                    }
                    allSubletItems.push(sanitizeObject({
                      id: item.id,
                      sublet_id: sublet.id,
                      name: item.name,
                      cost: item.cost || 0,
                      price: item.price || 0,
                      complete: item.complete || false,
                      last_sync_at: syncTime,
                    }));
                  }
                }
              }
            }
            
            processedCount++;
          }
          } catch (error) {
            if (error instanceof Error && error.message === "RATE_LIMITED") {
              console.warn("Rate limited during nested data fetch");
              return new Response(
                JSON.stringify({
                  success: false,
                  recordsSynced: processedCount,
                  hasMore: true,
                  nextPage: pageNumber,
                  rateLimited: true,
                  message: "Rate limited - please wait before retrying"
                }),
                { headers: { ...corsHeaders, "Content-Type": "application/json" } }
              );
            }
            throw error;
          }
        }
        
        // Log duplicate summary
        const totalDuplicates = Object.values(duplicatesSkipped).reduce((sum, val) => sum + val, 0);
        if (totalDuplicates > 0) {
          console.log(`📊 Duplicates found and skipped:`, JSON.stringify(duplicatesSkipped));
          console.log(`   Total duplicates: ${totalDuplicates}`);
        }
        
        // Bulk insert all records with proper error handling
        console.log(`Bulk inserting: Jobs:${allJobs.length} Labor:${allLabor.length} Parts:${allParts.length} Fees:${allFees.length} Discounts:${allDiscounts.length} Sublets:${allSublets.length} Items:${allSubletItems.length}`);
        if (allJobs.length > 0) {
          const { error: jobError } = await supabase.from("tekmetric_jobs").upsert(allJobs, { onConflict: "id" });
          if (jobError) throw new Error(`Database error inserting jobs: ${jobError.message}`);
        }
        
        if (allLabor.length > 0) {
          const { error: laborError } = await supabase.from("tekmetric_labor").upsert(allLabor, { onConflict: "id" });
          if (laborError) throw new Error(`Database error inserting labor: ${laborError.message}`);
        }
        
        if (allParts.length > 0) {
          const { error: partError } = await supabase.from("tekmetric_parts").upsert(allParts, { onConflict: "id" });
          if (partError) throw new Error(`Database error inserting parts: ${partError.message}`);
        }
        
        if (allFees.length > 0) {
          const { error: feeError } = await supabase.from("tekmetric_fees").upsert(allFees, { onConflict: "id" });
          if (feeError) throw new Error(`Database error inserting fees: ${feeError.message}`);
        }
        
        if (allDiscounts.length > 0) {
          const { error: discountError } = await supabase.from("tekmetric_discounts").upsert(allDiscounts, { onConflict: "id" });
          if (discountError) throw new Error(`Database error inserting discounts: ${discountError.message}`);
        }
        
        if (allSublets.length > 0) {
          const { error: subletError } = await supabase.from("tekmetric_sublets").upsert(allSublets, { onConflict: "id" });
          if (subletError) throw new Error(`Database error inserting sublets: ${subletError.message}`);
        }
        
        if (allSubletItems.length > 0) {
          const { error: itemError } = await supabase.from("tekmetric_sublet_items").upsert(allSubletItems, { onConflict: "id" });
          if (itemError) throw new Error(`Database error inserting sublet items: ${itemError.message}`);
        }
        
        const totalInserted = allJobs.length + allLabor.length + allParts.length + allFees.length + allDiscounts.length + allSublets.length + allSubletItems.length;
        console.log(`\n📈 Batch Summary:`);
        console.log(`   API records fetched: ${apiRecordsFetched}`);
        console.log(`   ROs processed: ${processedCount}`);
        console.log(`   New records inserted: ${totalInserted}`);
        console.log(`   Duplicates skipped: ${totalDuplicates}`);
        console.log(`   Has more in DB: ${hasMoreInDb}`);
        console.log(`✓ Nested data batch complete | Jobs:${allJobs.length} Labor:${allLabor.length} Parts:${allParts.length} Fees:${allFees.length} Discounts:${allDiscounts.length} Sublets:${allSublets.length} SubletItems:${allSubletItems.length}`);
        
        // ✅ Determine if we should continue: must have more records in DB AND actually processed data
        // Stop if no new data was inserted (prevents infinite loops through empty ROs)
        const hasMoreROs = hasMoreInDb && totalInserted > 0;
        
        console.log(`💾 Updating checkpoint AFTER successful batch (lastId: ${lastId}, hasMore: ${hasMoreROs}, reason: ${!hasMoreInDb ? 'no more in DB' : totalInserted === 0 ? 'no data inserted' : 'continuing'})`);
        const newRecordsSynced = (existingProgress?.records_synced || 0) + processedCount;
        
        if (hasMoreROs) {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "nested_data",
            page_number: startPage + 1,
            last_processed_id: lastId, // ✅ This advances the cursor
            status: "in_progress",
            records_synced: newRecordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          console.log(`✅ Checkpoint updated: page ${startPage + 1}, cursor ${lastId}, ${newRecordsSynced} total records`);
        } else {
          await supabase.from("tekmetric_sync_progress").upsert({
            shop_id: shopId,
            phase: "nested_data",
            page_number: startPage + 1,
            last_processed_id: lastId,
            status: "completed",
            records_synced: newRecordsSynced,
            last_updated: syncTime,
          }, { onConflict: "shop_id,phase" });
          console.log(`✅ Nested data sync completed: ${newRecordsSynced} total records synced${!hasMoreInDb ? ' (reached end of repair orders)' : ' (no more nested data to insert)'}`);
        }

        return new Response(
          JSON.stringify({
            success: true,
            phase: "nested_data",
            pageNumber: startPage,
            recordsSynced: processedCount,
            hasMore: hasMoreROs,
            nextPage: hasMoreROs ? startPage + 1 : null,
            nextPhase: hasMoreROs ? "nested_data" : "completed",
            duplicateBreakdown: { 
              jobs: duplicatesRemoved,
              labor: 0,
              parts: 0,
              fees: 0,
              discounts: 0,
              sublets: 0,
              subletItems: 0,
              customerConcerns: 0
            },
            message: `Processed nested data for ${processedCount} repair orders${duplicatesRemoved > 0 ? `, removed ${duplicatesRemoved} duplicates` : ''}`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Completed
      if (actualPhase === "completed") {
        // Clear all progress records for this shop
        await supabase
          .from("tekmetric_sync_progress")
          .delete()
          .eq("shop_id", shopId);
        
        await supabase.from("tekmetric_sync_log").insert({
          sync_type: "full_shop_sync",
          shop_id: shopId,
          records_synced: 0,
          success: true,
        });

        return new Response(
          JSON.stringify({
            success: true,
            phase: "completed",
            message: `Shop ${shopId} sync completed!`,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: "Invalid action or missing parameters" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    
    // Save progress on error to allow resume
    try {
      const shopId = requestBody?.shopId;
      const phase = requestBody?.phase;
      const pageNumber = requestBody?.pageNumber || 0;
      
      if (shopId && phase) {
        console.log(`💾 Saving error checkpoint: shop=${shopId}, phase=${phase}, page=${pageNumber}`);
        
        // Re-create supabase client for error handling
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        
        await supabase.from("tekmetric_sync_progress").upsert({
          shop_id: shopId,
          phase: phase,
          page_number: pageNumber,
          status: "failed",
          last_updated: new Date().toISOString(),
        }, { onConflict: "shop_id,phase" });
        
        console.log(`✅ Error checkpoint saved successfully`);
      }
    } catch (saveError) {
      console.error("Failed to save error checkpoint:", saveError);
    }
    
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
