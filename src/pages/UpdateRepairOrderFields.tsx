import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { RefreshCw, Check, AlertCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DashboardHeader from '@/components/DashboardHeader';

interface FieldStats {
  field_name: string;
  total_records: number;
  populated_records: number;
  null_records: number;
  percent_populated: number;
}

export default function UpdateRepairOrderFields() {
  const [shops, setShops] = useState<any[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateStatus, setUpdateStatus] = useState('');
  const [fieldStats, setFieldStats] = useState<FieldStats[]>([]);
  const [progress, setProgress] = useState(0);
  const [existingProgress, setExistingProgress] = useState<any>(null);
  const [totalShopRecords, setTotalShopRecords] = useState<number>(0);
  const [syncedRecords, setSyncedRecords] = useState<number>(0);
  const { toast } = useToast();

  useEffect(() => {
    fetchShops();
    fetchFieldStats();
  }, []);

  useEffect(() => {
    if (!selectedShopId) return;
    
    checkExistingProgress();
    fetchShopRecordCounts();

    // Subscribe to real-time updates for sync progress only
    // (removed repair order subscription to reduce database load)

    const progressChannel = supabase
      .channel('sync_progress_updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tekmetric_sync_progress',
          filter: `shop_id=eq.${selectedShopId}`,
        },
        (payload) => {
          console.log('Progress update:', payload);
          const data = payload.new as any;
          if (data && data.phase === 'repair_order_fields') {
            const recordsSynced = data.records_synced || 0;
            const currentPage = data.page_number || 0;
            const totalPages = data.total_pages || 1;
            
            setSyncedRecords(recordsSynced);
            const progressPercent = totalPages > 0 
              ? Math.min(100, (currentPage / totalPages) * 100)
              : 0;
            setProgress(progressPercent);
            setUpdateStatus(`Syncing: ${recordsSynced.toLocaleString()} records, page ${currentPage}/${totalPages}`);
            
            // Refresh field stats every 50 pages to avoid database overload
            if (currentPage % 50 === 0) {
              fetchFieldStats();
            }
          }
        }
      )
      .subscribe();

    return () => {
      progressChannel.unsubscribe();
    };
  }, [selectedShopId]);

  const fetchShops = async () => {
    const { data, error } = await supabase
      .from('tekmetric_shops')
      .select('id, name')
      .order('name');

    if (error) {
      console.error('Error fetching shops:', error);
      return;
    }

    setShops(data || []);
  };

  const checkExistingProgress = async () => {
    if (!selectedShopId) return;
    
    const { data, error } = await supabase
      .from('tekmetric_sync_progress')
      .select('*')
      .eq('shop_id', parseInt(selectedShopId))
      .eq('phase', 'repair_order_fields')
      .eq('status', 'in_progress')
      .single();
    
    if (!error && data) {
      setExistingProgress(data);
      setSyncedRecords(data.records_synced || 0);
      const progressPercent = data.total_pages > 0 
        ? (data.page_number / data.total_pages) * 100 
        : 0;
      setProgress(progressPercent);
      setUpdateStatus(`Previous sync in progress: ${data.records_synced || 0} records synced, page ${data.page_number}/${data.total_pages || '?'}`);
    } else {
      setExistingProgress(null);
      setSyncedRecords(0);
      setProgress(0);
      setUpdateStatus('');
    }
  };

  const fetchShopRecordCounts = async () => {
    if (!selectedShopId) return;

    const { count, error } = await supabase
      .from('tekmetric_repair_orders')
      .select('*', { count: 'exact', head: true })
      .eq('shop_id', parseInt(selectedShopId));

    if (error) {
      console.error('Error fetching shop record count:', error);
    } else {
      setTotalShopRecords(count || 0);
    }
  };

  const fetchFieldStats = async (retryCount = 0) => {
    try {
      const { data, error } = await supabase.rpc('get_repair_order_field_stats');

      if (error) {
        console.error('Error fetching field stats:', error);
        
        // Retry up to 3 times with exponential backoff
        if (retryCount < 3) {
          console.log(`Retrying... (attempt ${retryCount + 1})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
          return fetchFieldStats(retryCount + 1);
        }
        
        // Fallback to manual query after retries
        const fields = [
          'technician_id',
          'service_writer_id',
          'status_id',
          'status_code',
          'status_name',
          'label_id',
          'label_code',
          'label_name',
          'custom_label_name',
          'color',
          'appointment_start_time'
        ];

        const stats: FieldStats[] = await Promise.all(
          fields.map(async (field) => {
            const { count: totalCount } = await supabase
              .from('tekmetric_repair_orders')
              .select('*', { count: 'exact', head: true });

            const { count: populatedCount } = await supabase
              .from('tekmetric_repair_orders')
              .select('*', { count: 'exact', head: true })
              .not(field, 'is', null);

            const total = totalCount || 0;
            const populated = populatedCount || 0;
            const nullRecords = total - populated;
            const percentage = total > 0 ? (populated / total) * 100 : 0;

            return {
              field_name: field,
              total_records: total,
              populated_records: populated,
              null_records: nullRecords,
              percent_populated: percentage,
            };
          })
        );

        setFieldStats(stats);
      } else {
        setFieldStats(data || []);
      }
    } catch (err) {
      console.error('Unexpected error fetching stats:', err);
      toast({
        title: 'Error Fetching Stats',
        description: 'Please refresh the page and try again',
        variant: 'destructive',
      });
    }
  };

  const handleUpdate = async (resume = false) => {
    if (!selectedShopId) {
      toast({
        title: 'No shop selected',
        description: 'Please select a shop first',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdating(true);
    setProgress(resume && existingProgress ? (existingProgress.page_number / existingProgress.total_pages) * 100 : 10);

    try {
      let totalUpdated = resume && existingProgress ? existingProgress.records_synced : 0;
      let hasMore = true;
      let nextPage = resume && existingProgress ? existingProgress.page_number : 0;
      let batchCount = 0;

      if (resume) {
        toast({
          title: 'Resuming Sync',
          description: `Continuing from page ${nextPage}`,
        });
      }

      while (hasMore) {
        batchCount++;
        setUpdateStatus(`Processing batch ${batchCount}... (${totalUpdated} records updated so far)`);

        const { data, error } = await supabase.functions.invoke('tekmetric-sync', {
          body: {
            action: 'updateRepairOrderFields',
            shopId: parseInt(selectedShopId),
            startPage: nextPage,
          },
        });

        if (error) throw error;

        totalUpdated += data.updated;
        hasMore = data.hasMore;
        nextPage = data.nextPage;

        // Update progress based on pages processed
        if (data.totalPages > 0) {
          const progressPercent = Math.min(95, ((data.currentPage + 1) / data.totalPages) * 100);
          setProgress(progressPercent);
        }

        console.log(`Batch ${batchCount} complete:`, {
          updated: data.updated,
          totalUpdated,
          hasMore,
          nextPage,
          currentPage: data.currentPage,
          totalPages: data.totalPages,
        });

        // No delay between batches for speed
      }

      setUpdateStatus(`Update completed! Updated ${totalUpdated} records`);
      setProgress(100);
      setExistingProgress(null);
      setSyncedRecords(totalUpdated);
      
      toast({
        title: 'Update Complete',
        description: `Successfully updated ${totalUpdated} repair order records`,
      });

      // Refresh stats
      await fetchFieldStats();
    } catch (error: any) {
      console.error('Update error:', error);
      setUpdateStatus(`Error: ${error.message} - Progress saved, you can resume later`);
      toast({
        title: 'Update Failed',
        description: error.message + ' - Progress saved',
        variant: 'destructive',
      });
      
      // Check for progress again
      await checkExistingProgress();
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader userName="User" alertCount={0} />
      
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Update Repair Order Fields</h1>
            <p className="text-muted-foreground mt-2">
              Fetch and populate missing repair order fields from Tekmetric API
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Shop Selection</CardTitle>
            <CardDescription>
              Select a shop to update its repair order fields
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Select value={selectedShopId} onValueChange={setSelectedShopId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Select a shop" />
                </SelectTrigger>
                <SelectContent>
                  {shops.map((shop) => (
                    <SelectItem key={shop.id} value={shop.id.toString()}>
                      {shop.name} (ID: {shop.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {existingProgress ? (
                <Button
                  onClick={() => handleUpdate(true)}
                  disabled={!selectedShopId || isUpdating}
                  className="min-w-[200px]"
                  variant="default"
                >
                  {isUpdating ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Resuming...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Resume Update
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={() => handleUpdate(false)}
                  disabled={!selectedShopId || isUpdating}
                  className="min-w-[200px]"
                >
                  {isUpdating ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Start Update
                    </>
                  )}
                </Button>
              )}
            </div>

            {existingProgress && !isUpdating && (
              <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <p className="text-sm">
                  Previous sync in progress: {existingProgress.records_synced || 0} records synced
                  (Page {existingProgress.page_number}/{existingProgress.total_pages || '?'})
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleUpdate(false)}
                  className="ml-auto"
                >
                  Start Fresh
                </Button>
              </div>
            )}

            {updateStatus && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{updateStatus}</p>
                {isUpdating && <Progress value={progress} className="w-full" />}
              </div>
            )}
          </CardContent>
        </Card>

        {selectedShopId && (
          <Card>
            <CardHeader>
              <CardTitle>Shop Records Overview</CardTitle>
              <CardDescription>
                Progress for selected shop
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Total Records</p>
                  <p className="text-2xl font-bold">{totalShopRecords.toLocaleString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Records Synced</p>
                  <p className="text-2xl font-bold text-green-600">{syncedRecords.toLocaleString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Remaining</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {(totalShopRecords - syncedRecords).toLocaleString()}
                  </p>
                </div>
              </div>
              {totalShopRecords > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span>Overall Progress</span>
                    <span>{((syncedRecords / totalShopRecords) * 100).toFixed(1)}%</span>
                  </div>
                  <Progress value={(syncedRecords / totalShopRecords) * 100} className="h-2" />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Field Statistics</CardTitle>
            <CardDescription>
              Real-time view of populated vs null values for each field
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {fieldStats.map((stat) => (
                <div key={stat.field_name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{stat.field_name}</span>
                      {stat.percent_populated === 100 ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : stat.percent_populated === 0 ? (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      ) : null}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {stat.populated_records.toLocaleString()} / {stat.total_records.toLocaleString()} ({stat.percent_populated.toFixed(1)}%)
                    </div>
                  </div>
                  <Progress value={stat.percent_populated} className="h-2" />
                  <div className="text-xs text-muted-foreground">
                    Null records: {stat.null_records.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
