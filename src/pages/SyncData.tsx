import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Database, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import SyncStatusNotification from "@/components/SyncStatusNotification";

function SyncData() {
  const navigate = useNavigate();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStatus, setSyncStatus] = useState<string>("");
  const [shops, setShops] = useState<any[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<number | null>(2536);
  const [env, setEnv] = useState<'production' | 'sandbox'>('production');
  const [syncStats, setSyncStats] = useState({
    customers: 0,
    vehicles: 0,
    appointments: 0,
    employees: 0,
    repairOrders: 0,
    jobs: 0,
    labor: 0,
    parts: 0,
    fees: 0,
    discounts: 0,
    sublets: 0,
    subletItems: 0,
    customerConcerns: 0,
    cannedJobs: 0,
    cannedJobLabor: 0,
    cannedJobParts: 0,
    duplicatesRemoved: {
      customers: 0,
      vehicles: 0,
      appointments: 0,
      employees: 0,
      repairOrders: 0,
      jobs: 0,
      labor: 0,
      parts: 0,
      fees: 0,
      discounts: 0,
      sublets: 0,
      subletItems: 0,
      customerConcerns: 0,
      cannedJobs: 0,
      cannedJobLabor: 0,
      cannedJobParts: 0,
    },
  });
  const [existingProgress, setExistingProgress] = useState<any>(null);
  const [allShopsWithProgress, setAllShopsWithProgress] = useState<any[]>([]);

  // Fetch shops and check for all shops with progress on mount
  useEffect(() => {
    fetchShops();
    checkAllShopsProgress();
  }, []);

  // Check for existing progress when shop changes or component mounts
  useEffect(() => {
    if (selectedShopId) {
      console.log('🔄 Shop changed or component mounted, checking progress...');
      checkExistingProgress();
    }
  }, [selectedShopId]);

  // Force re-check of progress when isSyncing changes to false
  useEffect(() => {
    if (!isSyncing && selectedShopId) {
      console.log('🔄 Sync stopped, re-checking progress...');
      // Small delay to ensure database has updated
      setTimeout(() => {
        checkExistingProgress();
        checkAllShopsProgress();
      }, 500);
    }
  }, [isSyncing, selectedShopId]);

  const checkAllShopsProgress = async () => {
    try {
      const { data, error } = await supabase
        .from('tekmetric_sync_progress')
        .select('*')
        .in('status', ['in_progress', 'failed'])
        .order('last_updated', { ascending: false });
      
      if (!error && data && data.length > 0) {
        setAllShopsWithProgress(data);
        console.log('📊 Found', data.length, 'shops with pending syncs:', data);
      }
    } catch (error) {
      console.error('❌ Error checking all shops progress:', error);
    }
  };

  const checkExistingProgress = async () => {
    if (!selectedShopId) return;
    
    try {
      console.log('🔍 Checking existing progress for shop:', selectedShopId);
      
      const { data, error } = await supabase
        .from('tekmetric_sync_progress')
        .select('*')
        .eq('shop_id', selectedShopId)
        .in('status', ['in_progress', 'failed']);
      
      if (error) {
        console.error('❌ Error fetching sync progress:', error);
        throw error;
      }
      
      console.log('📊 Found sync progress records:', data);
      
      if (data && data.length > 0) {
        setExistingProgress(data);
        console.log('✅ Set existing progress:', data.length, 'records');
      } else {
        setExistingProgress(null);
        console.log('ℹ️ No existing progress found');
      }
    } catch (error: any) {
      console.error('Failed to check existing progress:', error);
      setExistingProgress(null);
    }
  };

  const fetchShops = async () => {
    try {
      const { data, error } = await supabase
        .from('tekmetric_shops')
        .select('id, name')
        .order('id', { ascending: true });
      
      if (error) throw error;
      setShops(data || []);
    } catch (error: any) {
      console.error('Failed to fetch shops:', error);
    }
  };

  const handleDetectShops = async () => {
    try {
      setSyncStatus("Detecting shops from Tekmetric...");
      const { data, error } = await supabase.functions.invoke('tekmetric-sync', {
        body: { action: 'detectShops', env }
      });
      
      if (error) throw error;
      
      // Handle rate limiting
      if (data?.rateLimited) {
        toast.error('Rate limited by API. Please wait 10 seconds and try again.');
        setSyncStatus("");
        return;
      }
      
      setShops(data.shops || []);
      toast.success(`Detected ${data.shops?.length || 0} shops`);
      setSyncStatus("");
      
      // Reload from database
      fetchShops();
    } catch (error: any) {
      console.error('Shop detection error:', error);
      toast.error(`Failed to detect shops: ${error.message}`);
      setSyncStatus("");
    }
  };

  const handleSyncShop = async (clearProgress = false) => {
    if (!selectedShopId) {
      toast.error("Please select a shop to sync");
      return;
    }

    // If there's existing progress and user didn't choose to clear it, ask
    if (existingProgress && existingProgress.length > 0 && !clearProgress) {
      const progressSummary = existingProgress.map((p: any) => 
        `${p.phase}: page ${p.page_number}`
      ).join(', ');
      
      toast.info(`Found existing sync progress: ${progressSummary}`, {
        description: 'The sync will resume from where it stopped.',
        duration: 5000,
      });
    }

    // If user wants to start fresh, clear all progress
    if (clearProgress && selectedShopId) {
      await supabase
        .from('tekmetric_sync_progress')
        .delete()
        .eq('shop_id', selectedShopId);
      setExistingProgress(null);
    }

    setIsSyncing(true);
    setSyncProgress(0);
    setSyncStatus('Starting shop sync...');
    setSyncStats({ 
      customers: 0, 
      vehicles: 0,
      appointments: 0,
      employees: 0, 
      repairOrders: 0, 
      jobs: 0, 
      labor: 0, 
      parts: 0, 
      fees: 0,
      discounts: 0,
      sublets: 0,
      subletItems: 0,
      customerConcerns: 0,
      cannedJobs: 0,
      cannedJobLabor: 0,
      cannedJobParts: 0,
      duplicatesRemoved: {
        customers: 0,
        vehicles: 0,
        appointments: 0,
        employees: 0,
        repairOrders: 0,
        jobs: 0,
        labor: 0,
        parts: 0,
        fees: 0,
        discounts: 0,
        sublets: 0,
        subletItems: 0,
        customerConcerns: 0,
        cannedJobs: 0,
        cannedJobLabor: 0,
        cannedJobParts: 0,
      },
    });

    // Real-time listeners for all tables
    const customersChannel = supabase
      .channel('customers-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_customers',
          filter: `shop_id=eq.${selectedShopId}`
        },
        () => {
          setSyncStats(prev => ({ ...prev, customers: prev.customers + 1 }));
        }
      )
      .subscribe();

    const vehiclesChannel = supabase
      .channel('vehicles-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_vehicles',
          filter: `shop_id=eq.${selectedShopId}`
        },
        () => {
          setSyncStats(prev => ({ ...prev, vehicles: prev.vehicles + 1 }));
        }
      )
      .subscribe();

    const appointmentsChannel = supabase
      .channel('appointments-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_appointments',
          filter: `shop_id=eq.${selectedShopId}`
        },
        () => {
          setSyncStats(prev => ({ ...prev, appointments: prev.appointments + 1 }));
        }
      )
      .subscribe();

    const employeesChannel = supabase
      .channel('employees-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_employees',
          filter: `shop_id=eq.${selectedShopId}`
        },
        () => {
          setSyncStats(prev => ({ ...prev, employees: prev.employees + 1 }));
        }
      )
      .subscribe();

    const repairOrdersChannel = supabase
      .channel('repair-orders-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_repair_orders',
          filter: `shop_id=eq.${selectedShopId}`
        },
        () => {
          setSyncStats(prev => ({ ...prev, repairOrders: prev.repairOrders + 1 }));
        }
      )
      .subscribe();

    const jobsChannel = supabase
      .channel('jobs-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_jobs'
        },
        () => {
          setSyncStats(prev => ({ ...prev, jobs: prev.jobs + 1 }));
        }
      )
      .subscribe();

    const laborChannel = supabase
      .channel('labor-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_labor'
        },
        () => {
          setSyncStats(prev => ({ ...prev, labor: prev.labor + 1 }));
        }
      )
      .subscribe();

    const partsChannel = supabase
      .channel('parts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_parts'
        },
        () => {
          setSyncStats(prev => ({ ...prev, parts: prev.parts + 1 }));
        }
      )
      .subscribe();

    const subletsChannel = supabase
      .channel('sublets-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_sublets'
        },
        () => {
          setSyncStats(prev => ({ ...prev, sublets: prev.sublets + 1 }));
        }
      )
      .subscribe();

    const subletItemsChannel = supabase
      .channel('sublet-items-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_sublet_items'
        },
        () => {
          setSyncStats(prev => ({ ...prev, subletItems: prev.subletItems + 1 }));
        }
      )
      .subscribe();

    const feesChannel = supabase
      .channel('fees-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_fees'
        },
        () => {
          setSyncStats(prev => ({ ...prev, fees: prev.fees + 1 }));
        }
      )
      .subscribe();

    const discountsChannel = supabase
      .channel('discounts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_discounts'
        },
        () => {
          setSyncStats(prev => ({ ...prev, discounts: prev.discounts + 1 }));
        }
      )
      .subscribe();

    const customerConcernsChannel = supabase
      .channel('customer-concerns-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_customer_concerns'
        },
        () => {
          setSyncStats(prev => ({ ...prev, customerConcerns: prev.customerConcerns + 1 }));
        }
      )
      .subscribe();

    // Listen for sync progress updates to show real-time page numbers
    const progressChannel = supabase
      .channel('sync-progress-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tekmetric_sync_progress',
          filter: `shop_id=eq.${selectedShopId}`
        },
        (payload) => {
          if (payload.new) {
            const { phase, page_number } = payload.new as any;
            console.info(`✓ ${phase} page ${page_number}: synced`);
            setSyncStatus(`Syncing ${phase}... (page ${page_number + 1})`);
          }
        }
      )
      .subscribe();

    const cannedJobsChannel = supabase
      .channel('canned-jobs-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_canned_jobs',
          filter: `shop_id=eq.${selectedShopId}`
        },
        () => {
          setSyncStats(prev => ({ ...prev, cannedJobs: prev.cannedJobs + 1 }));
        }
      )
      .subscribe();

    const cannedJobLaborChannel = supabase
      .channel('canned-job-labor-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_canned_job_labor'
        },
        () => {
          setSyncStats(prev => ({ ...prev, cannedJobLabor: prev.cannedJobLabor + 1 }));
        }
      )
      .subscribe();

    const cannedJobPartsChannel = supabase
      .channel('canned-job-parts-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_canned_job_parts'
        },
        () => {
          setSyncStats(prev => ({ ...prev, cannedJobParts: prev.cannedJobParts + 1 }));
        }
      )
      .subscribe();

    try {
      // Run nested_data phase only (jobs, labor, parts, sublets, fees, discounts)
      const phases = ['nested_data'];
      
      // Determine starting phase and page from existing progress
      let startPhaseIndex = 0;
      let startPageNumber = 0;
      
      console.log('🔍 Checking for existing progress...', existingProgress);
      
      if (existingProgress && Array.isArray(existingProgress) && existingProgress.length > 0) {
        console.log(`📋 Found ${existingProgress.length} progress record(s):`, existingProgress);
        
        // Find the most advanced phase that's still in progress
        for (const prog of existingProgress) {
          const phaseIdx = phases.indexOf(prog.phase);
          console.log(`  Checking phase ${prog.phase} (index ${phaseIdx}), page ${prog.page_number}`);
          
          if (phaseIdx >= 0) {  // Valid phase found
            if (phaseIdx > startPhaseIndex) {
              startPhaseIndex = phaseIdx;
              startPageNumber = prog.page_number || 0;
              console.log(`    ✓ More advanced phase found: ${prog.phase}, page ${startPageNumber}`);
            } else if (phaseIdx === startPhaseIndex) {
              const newPageNumber = Math.max(startPageNumber, prog.page_number || 0);
              if (newPageNumber > startPageNumber) {
                startPageNumber = newPageNumber;
                console.log(`    ✓ Updated page number to ${startPageNumber}`);
              }
            }
          }
        }
        console.log(`📍 RESUMING FROM: ${phases[startPhaseIndex]} at page ${startPageNumber}`);
        setSyncStatus(`📍 Resuming from ${phases[startPhaseIndex]} page ${startPageNumber + 1}...`);
        toast.success(`Resuming from ${phases[startPhaseIndex]} page ${startPageNumber + 1}`, {
          duration: 3000
        });
      } else {
        console.log('🆕 No existing progress found, starting from scratch');
        setSyncStatus('Starting fresh sync from nested_data (jobs)...');
      }
      
      for (let phaseIndex = startPhaseIndex; phaseIndex < phases.length; phaseIndex++) {
        const phase = phases[phaseIndex];
        let pageNumber = (phaseIndex === startPhaseIndex) ? startPageNumber : 0;
        let hasMore = true;
        let retryCount = 0;
        const MAX_RETRIES = 3;
        
        console.log(`\n🚀 Starting phase ${phaseIndex}/${phases.length - 1}: ${phase} from page ${pageNumber}`);

        while (hasMore) {
          setSyncStatus(`Syncing ${phase}... (page ${pageNumber + 1})`);
          
          try {
            const { data, error } = await supabase.functions.invoke('tekmetric-sync', {
              body: {
                action: 'syncShop',
                shopId: selectedShopId,
                phase,
                pageNumber,
                env
              }
            });

            // Handle function invocation errors (like timeouts)
            if (error) {
              console.error(`❌ Error in ${phase}:`, error);
              console.error(`❌ Invoke error in ${phase}:`, error);
              
              // ALWAYS save progress on ANY error to enable resume
              try {
                console.log(`💾 Saving progress checkpoint due to error: phase=${phase}, page=${pageNumber}`);
                await supabase.from('tekmetric_sync_progress').upsert({
                  shop_id: selectedShopId,
                  phase: phase,
                  page_number: pageNumber,
                  status: 'failed',
                  last_updated: new Date().toISOString(),
                }, { onConflict: 'shop_id,phase' });
                console.log(`✅ Progress checkpoint saved successfully`);
              } catch (saveError) {
                console.error(`❌ Failed to save progress checkpoint:`, saveError);
              }
              
              // Check if it's a timeout or network error for retry logic
              if (error.message?.includes('Failed to send a request') || 
                  error.message?.includes('FunctionsFetchError') ||
                  error.message?.includes('timeout')) {
                retryCount++;
                if (retryCount <= MAX_RETRIES) {
                  const retryDelay = Math.min(retryCount * 15000, 45000); // Cap at 45s
                  console.log(`⏳ Edge function timeout, retry ${retryCount}/${MAX_RETRIES}...`);
                  setSyncStatus(`Network issue - retrying ${phase} page ${pageNumber + 1} (${retryCount}/${MAX_RETRIES}) in ${retryDelay/1000}s...`);
                  await new Promise(resolve => setTimeout(resolve, retryDelay));
                  continue; // Retry the same page
                } else {
                  toast.error(`Edge function timeout after ${MAX_RETRIES} retries. Progress saved at ${phase} page ${pageNumber + 1}. Click Resume Sync to continue.`, {
                    duration: 8000
                  });
                  throw error; // Exit to show resume button
                }
              }
              
              // For non-timeout errors, show message and exit
              toast.error(`Error in ${phase}: ${error.message}. Progress saved at page ${pageNumber + 1}. Click Resume Sync to continue.`, {
                duration: 8000
              });
              throw error;
            }

            const result = data as any;
            
            // Handle rate limiting
            if (result.rateLimited) {
              console.log('⏳ Rate limited by API, waiting 10 seconds before retry...');
              setSyncStatus(`Rate limited - waiting 10 seconds before retry...`);
              await new Promise(resolve => setTimeout(resolve, 10000));
              continue;
            }
            
            // Reset retry count on successful request
            retryCount = 0;
            
            const currentPageForLog = pageNumber + 1; // For display purposes
            hasMore = result.hasMore || false;
            pageNumber = result.nextPage !== null ? result.nextPage : pageNumber + 1;

            // Track duplicates removed per entity type
            if (result.duplicateBreakdown) {
              setSyncStats(prev => {
                const updatedDuplicates = { ...prev.duplicatesRemoved };
                Object.entries(result.duplicateBreakdown).forEach(([key, value]) => {
                  if (updatedDuplicates.hasOwnProperty(key)) {
                    updatedDuplicates[key as keyof typeof updatedDuplicates] += (value as number);
                  }
                });
                return {
                  ...prev,
                  duplicatesRemoved: updatedDuplicates
                };
              });
            }

            // Update progress
            const phaseProgress = (phaseIndex + (hasMore ? 0.5 : 1)) / phases.length;
            setSyncProgress(Math.min(95, Math.round(phaseProgress * 100)));

            console.log(`✓ ${phase} page ${currentPageForLog}: ${result.recordsSynced} records (hasMore: ${hasMore})${result.duplicatesRemoved ? ` [${result.duplicatesRemoved} duplicates removed]` : ''}`);
            
            
            // Small delay between requests to avoid overwhelming the API
            if (hasMore) {
              await new Promise(resolve => setTimeout(resolve, 2000));
            }
          } catch (invokeError: any) {
            console.error(`❌ Invoke error in ${phase}:`, invokeError);
            retryCount++;
            if (retryCount <= MAX_RETRIES) {
              setSyncStatus(`Error - retrying ${phase} page ${pageNumber + 1} (${retryCount}/${MAX_RETRIES})...`);
              await new Promise(resolve => setTimeout(resolve, 5000));
              continue;
            }
            throw invokeError;
          }
        }

        toast.success(`✅ Completed ${phase}!`);
      }

      setSyncProgress(100);
      setSyncStatus('✅ Sync completed successfully!');
      toast.success(`Shop ${selectedShopId} synced successfully!`, {
        description: `Customers: ${syncStats.customers}, Vehicles: ${syncStats.vehicles}, Appointments: ${syncStats.appointments}, Employees: ${syncStats.employees}, ROs: ${syncStats.repairOrders}, Jobs: ${syncStats.jobs}, Labor: ${syncStats.labor}, Parts: ${syncStats.parts}, Fees: ${syncStats.fees}, Discounts: ${syncStats.discounts}, Sublets: ${syncStats.sublets}, Sublet Items: ${syncStats.subletItems}, Concerns: ${syncStats.customerConcerns}, Canned Jobs: ${syncStats.cannedJobs}`,
        duration: 10000,
      });
      
    } catch (error: any) {
      console.error('Sync error:', error);
      setSyncStatus(`❌ Sync stopped - progress saved. Click "Resume Sync" to continue.`);
      // Don't show duplicate toast - already shown in error handling above
    } finally {
      // Clean up real-time listeners
      supabase.removeChannel(customersChannel);
      supabase.removeChannel(vehiclesChannel);
      supabase.removeChannel(appointmentsChannel);
      supabase.removeChannel(employeesChannel);
      supabase.removeChannel(repairOrdersChannel);
      supabase.removeChannel(jobsChannel);
      supabase.removeChannel(laborChannel);
      supabase.removeChannel(partsChannel);
      supabase.removeChannel(subletsChannel);
      supabase.removeChannel(subletItemsChannel);
      supabase.removeChannel(feesChannel);
      supabase.removeChannel(discountsChannel);
      supabase.removeChannel(customerConcernsChannel);
      supabase.removeChannel(progressChannel);
      supabase.removeChannel(cannedJobsChannel);
      supabase.removeChannel(cannedJobLaborChannel);
      supabase.removeChannel(cannedJobPartsChannel);
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <SyncStatusNotification />
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="space-y-4">
          <Button
            onClick={() => navigate('/dashboard')}
            variant="ghost"
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-4xl font-bold mb-2">Tekmetric Data Sync</h1>
            <p className="text-muted-foreground">
              Sync shop data from Tekmetric API in real-time chunks
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Shop Sync (Chunked)</CardTitle>
            <CardDescription>
              Select a shop to sync all its data in continuous chunks. You can monitor progress in real-time.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Environment</label>
                <Select value={env} onValueChange={(v) => setEnv(v as 'production' | 'sandbox')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="production">Production</SelectItem>
                    <SelectItem value="sandbox">Sandbox</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Shop</label>
                <Select 
                  value={selectedShopId?.toString() || ""} 
                  onValueChange={(v) => setSelectedShopId(parseInt(v))}
                  disabled={shops.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a shop..." />
                  </SelectTrigger>
                  <SelectContent>
                    {shops.map((shop) => (
                      <SelectItem key={shop.id} value={shop.id.toString()}>
                        {shop.name} (ID: {shop.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {shops.length === 0 && (
              <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                <p className="text-amber-800 dark:text-amber-200 text-sm">
                  No shops found. Click "Detect Shops" to fetch shop information from Tekmetric.
                </p>
              </div>
            )}

            {allShopsWithProgress.length > 0 && !isSyncing && (
              <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-2">
                  ⚠️ Found {allShopsWithProgress.length} shop(s) with pending syncs:
                </p>
                <div className="space-y-2">
                    {allShopsWithProgress.map((prog: any) => {
                      const shopName = shops.find(s => s.id === prog.shop_id)?.name || `Shop ${prog.shop_id}`;
                      return (
                        <div key={prog.id} className="flex items-center justify-between bg-white dark:bg-amber-900 p-2 rounded">
                          <div className="flex-1">
                            <p className="text-sm font-medium">
                              {shopName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Phase: {prog.phase} • Page: {prog.page_number} • Status: {prog.status}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedShopId(prog.shop_id);
                              setTimeout(() => handleSyncShop(false), 300);
                            }}
                          >
                            Resume
                          </Button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {existingProgress && existingProgress.length > 0 && !isSyncing && (
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-blue-800 dark:text-blue-200 text-sm font-medium mb-2">
                  📋 Previous sync in progress detected:
                </p>
                <ul className="text-blue-700 dark:text-blue-300 text-xs space-y-1 mb-3">
                  {existingProgress.map((p: any) => (
                    <li key={p.phase}>
                      • {p.phase}: page {p.page_number} ({p.records_synced} records)
                    </li>
                  ))}
                </ul>
                <p className="text-blue-600 dark:text-blue-400 text-xs">
                  Click "Resume Sync" to continue from where it stopped, or "Start Fresh" to begin from scratch.
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={handleDetectShops}
                variant="outline"
                disabled={isSyncing}
                className="flex-1"
              >
                <Database className="mr-2 h-4 w-4" />
                Detect Shops
              </Button>

              {existingProgress && existingProgress.length > 0 ? (
                <>
                  <Button
                    onClick={() => handleSyncShop(false)}
                    disabled={isSyncing || !selectedShopId}
                    className="flex-1"
                  >
                    {isSyncing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <Database className="mr-2 h-4 w-4" />
                        Resume Sync
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={() => handleSyncShop(true)}
                    disabled={isSyncing || !selectedShopId}
                    variant="outline"
                    className="flex-1"
                  >
                    Start Fresh
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => handleSyncShop(false)}
                  disabled={isSyncing || !selectedShopId}
                  className="flex-1"
                >
                  {isSyncing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Syncing...
                    </>
                  ) : (
                    <>
                      <Database className="mr-2 h-4 w-4" />
                      Sync Shop
                    </>
                  )}
                </Button>
              )}
            </div>

            {isSyncing && (
              <div className="space-y-3">
                <Progress value={syncProgress} className="h-2" />
                <p className="text-sm font-medium text-center">{syncStatus}</p>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-2">
                    <Card className="bg-blue-50 dark:bg-blue-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Customers</p>
                        </div>
                        <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                          {syncStats.customers}
                        </p>
                        <p className="text-[10px] text-blue-500 dark:text-blue-500">
                          Added • {syncStats.duplicatesRemoved.customers > 0 && `${syncStats.duplicatesRemoved.customers} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-green-50 dark:bg-green-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-green-600 dark:text-green-400 font-medium">Vehicles</p>
                        </div>
                        <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                          {syncStats.vehicles}
                        </p>
                        <p className="text-[10px] text-green-500 dark:text-green-500">
                          Added • {syncStats.duplicatesRemoved.vehicles > 0 && `${syncStats.duplicatesRemoved.vehicles} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-purple-50 dark:bg-purple-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-purple-600 dark:text-purple-400 font-medium">Appointments</p>
                        </div>
                        <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                          {syncStats.appointments}
                        </p>
                        <p className="text-[10px] text-purple-500 dark:text-purple-500">
                          Added • {syncStats.duplicatesRemoved.appointments > 0 && `${syncStats.duplicatesRemoved.appointments} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-amber-50 dark:bg-amber-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Employees</p>
                        </div>
                        <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                          {syncStats.employees}
                        </p>
                        <p className="text-[10px] text-amber-500 dark:text-amber-500">
                          Added • {syncStats.duplicatesRemoved.employees > 0 && `${syncStats.duplicatesRemoved.employees} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <Card className="bg-rose-50 dark:bg-rose-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">Repair Orders</p>
                        </div>
                        <p className="text-2xl font-bold text-rose-700 dark:text-rose-300">
                          {syncStats.repairOrders}
                        </p>
                        <p className="text-[10px] text-rose-500 dark:text-rose-500">
                          Added • {syncStats.duplicatesRemoved.repairOrders > 0 && `${syncStats.duplicatesRemoved.repairOrders} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-cyan-50 dark:bg-cyan-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-cyan-600 dark:text-cyan-400 font-medium">Jobs</p>
                        </div>
                        <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-300">
                          {syncStats.jobs}
                        </p>
                        <p className="text-[10px] text-cyan-500 dark:text-cyan-500">
                          Added • {syncStats.duplicatesRemoved.jobs > 0 && `${syncStats.duplicatesRemoved.jobs} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-indigo-50 dark:bg-indigo-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Labor</p>
                        </div>
                        <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                          {syncStats.labor}
                        </p>
                        <p className="text-[10px] text-indigo-500 dark:text-indigo-500">
                          Added • {syncStats.duplicatesRemoved.labor > 0 && `${syncStats.duplicatesRemoved.labor} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-pink-50 dark:bg-pink-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-pink-600 dark:text-pink-400 font-medium">Parts</p>
                        </div>
                        <p className="text-2xl font-bold text-pink-700 dark:text-pink-300">
                          {syncStats.parts}
                        </p>
                        <p className="text-[10px] text-pink-500 dark:text-pink-500">
                          Added • {syncStats.duplicatesRemoved.parts > 0 && `${syncStats.duplicatesRemoved.parts} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    <Card className="bg-emerald-50 dark:bg-emerald-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Concerns</p>
                        </div>
                        <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                          {syncStats.customerConcerns}
                        </p>
                        <p className="text-[10px] text-emerald-500 dark:text-emerald-500">
                          Added • {syncStats.duplicatesRemoved.customerConcerns > 0 && `${syncStats.duplicatesRemoved.customerConcerns} dupes`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-red-50 dark:bg-red-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-red-600 dark:text-red-400 font-medium">Fees</p>
                        </div>
                        <p className="text-2xl font-bold text-red-700 dark:text-red-300">
                          {syncStats.fees}
                        </p>
                        <p className="text-[10px] text-red-500 dark:text-red-500">
                          Added • {syncStats.duplicatesRemoved.fees > 0 && `${syncStats.duplicatesRemoved.fees} dupes`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-yellow-50 dark:bg-yellow-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">Discounts</p>
                        </div>
                        <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">
                          {syncStats.discounts}
                        </p>
                        <p className="text-[10px] text-yellow-500 dark:text-yellow-500">
                          Added • {syncStats.duplicatesRemoved.discounts > 0 && `${syncStats.duplicatesRemoved.discounts} dupes`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-teal-50 dark:bg-teal-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">Sublets</p>
                        </div>
                        <p className="text-2xl font-bold text-teal-700 dark:text-teal-300">
                          {syncStats.sublets}
                        </p>
                        <p className="text-[10px] text-teal-500 dark:text-teal-500">
                          Added • {syncStats.duplicatesRemoved.sublets > 0 && `${syncStats.duplicatesRemoved.sublets} dupes`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-lime-50 dark:bg-lime-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-lime-600 dark:text-lime-400 font-medium">Sublet Items</p>
                        </div>
                        <p className="text-2xl font-bold text-lime-700 dark:text-lime-300">
                          {syncStats.subletItems}
                        </p>
                        <p className="text-[10px] text-lime-500 dark:text-lime-500">
                          Added • {syncStats.duplicatesRemoved.subletItems > 0 && `${syncStats.duplicatesRemoved.subletItems} dupes`}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Card className="bg-violet-50 dark:bg-violet-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">Canned Jobs</p>
                        </div>
                        <p className="text-2xl font-bold text-violet-700 dark:text-violet-300">
                          {syncStats.cannedJobs}
                        </p>
                        <p className="text-[10px] text-violet-500 dark:text-violet-500">
                          Added • {syncStats.duplicatesRemoved.cannedJobs > 0 && `${syncStats.duplicatesRemoved.cannedJobs} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-fuchsia-50 dark:bg-fuchsia-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-fuchsia-600 dark:text-fuchsia-400 font-medium">Canned Labor</p>
                        </div>
                        <p className="text-2xl font-bold text-fuchsia-700 dark:text-fuchsia-300">
                          {syncStats.cannedJobLabor}
                        </p>
                        <p className="text-[10px] text-fuchsia-500 dark:text-fuchsia-500">
                          Added • {syncStats.duplicatesRemoved.cannedJobLabor > 0 && `${syncStats.duplicatesRemoved.cannedJobLabor} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-sky-50 dark:bg-sky-950">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-sky-600 dark:text-sky-400 font-medium">Canned Parts</p>
                        </div>
                        <p className="text-2xl font-bold text-sky-700 dark:text-sky-300">
                          {syncStats.cannedJobParts}
                        </p>
                        <p className="text-[10px] text-sky-500 dark:text-sky-500">
                          Added • {syncStats.duplicatesRemoved.cannedJobParts > 0 && `${syncStats.duplicatesRemoved.cannedJobParts} dupes removed`}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {syncProgress === 100 && !isSyncing && (
              <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <p className="text-green-800 dark:text-green-200 font-medium">
                    Sync completed successfully!
                  </p>
                </div>
                <div className="mt-2 text-sm text-green-700 dark:text-green-300 grid grid-cols-3 gap-2">
                  <p>Customers: {syncStats.customers}</p>
                  <p>Vehicles: {syncStats.vehicles}</p>
                  <p>Employees: {syncStats.employees}</p>
                  <p>Repair Orders: {syncStats.repairOrders}</p>
                  <p>Jobs: {syncStats.jobs}</p>
                  <p>Labor: {syncStats.labor}</p>
                  <p>Parts: {syncStats.parts}</p>
                  <p>Concerns: {syncStats.customerConcerns}</p>
                  <p>Fees: {syncStats.fees}</p>
                  <p>Discounts: {syncStats.discounts}</p>
                  <p>Sublets: {syncStats.sublets}</p>
                  <p>Sublet Items: {syncStats.subletItems}</p>
                  <p>Canned Jobs: {syncStats.cannedJobs}</p>
                  <p>Canned Labor: {syncStats.cannedJobLabor}</p>
                  <p>Canned Parts: {syncStats.cannedJobParts}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sync Process</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>1. Detect Shops:</strong> Fetches all shops from Tekmetric and saves to database
            </p>
            <p>
              <strong>2. Select Shop:</strong> Choose shop 2536 or any other shop to sync
            </p>
            <p>
              <strong>3. Sync Shop:</strong> Syncs data in phases with continuous updates:
            </p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li><strong>Customers</strong> - Customer info with phone numbers (100 per page)</li>
              <li><strong>Vehicles</strong> - Vehicle details linked to customers (100 per page)</li>
              <li><strong>Employees</strong> - Technicians and service writers (100 per page)</li>
              <li><strong>Repair Orders</strong> - All ROs from last 2 years with concerns (100 per page)</li>
              <li><strong>Nested Data</strong> - Jobs, labor, parts, sublets, fees, discounts for each RO (50 ROs per batch)</li>
            </ul>
            <p className="text-muted-foreground mt-4">
              <strong>Note:</strong> Data is inserted continuously as it's fetched. You can see real-time updates in the counters above. All data is unique - duplicates are automatically skipped.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default SyncData;
