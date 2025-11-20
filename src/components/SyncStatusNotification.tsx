import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { RefreshCw, Check, AlertCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SyncStatus {
  id: string;
  shop_id: number;
  shop_name: string;
  sync_type: string;
  success: boolean;
  records_synced: number;
  synced_at: string;
  error_message?: string;
}

export default function SyncStatusNotification() {
  const [activeSyncs, setActiveSyncs] = useState<Map<number, SyncStatus>>(new Map());
  const [lastCompletedSync, setLastCompletedSync] = useState<SyncStatus | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Subscribe to sync log updates
    const syncChannel = supabase
      .channel('sync_status_updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_sync_log',
        },
        async (payload) => {
          const syncLog = payload.new as any;
          
          // Fetch shop name
          const { data: shopData } = await supabase
            .from('tekmetric_shops')
            .select('name')
            .eq('id', syncLog.shop_id)
            .single();

          const status: SyncStatus = {
            id: syncLog.id,
            shop_id: syncLog.shop_id,
            shop_name: shopData?.name || `Shop ${syncLog.shop_id}`,
            sync_type: syncLog.sync_type,
            success: syncLog.success,
            records_synced: syncLog.records_synced || 0,
            synced_at: syncLog.synced_at,
            error_message: syncLog.error_message,
          };

          if (syncLog.sync_type === 'auto_incremental_sync') {
            if (syncLog.success) {
              // Show success notification
              toast({
                title: "✅ Auto-Sync Completed",
                description: `${status.shop_name}: ${status.records_synced.toLocaleString()} records synced`,
                duration: 5000,
              });
              
              setLastCompletedSync(status);
              
              // Remove from active syncs
              setActiveSyncs(prev => {
                const newMap = new Map(prev);
                newMap.delete(syncLog.shop_id);
                return newMap;
              });
            } else if (syncLog.error_message) {
              // Show error notification only for actual errors (not "no new data" cases)
              if (!syncLog.error_message.includes('404') && !syncLog.error_message.includes('No new')) {
                toast({
                  title: "⚠️ Sync Issue",
                  description: `${status.shop_name}: ${syncLog.error_message.substring(0, 100)}`,
                  variant: "destructive",
                  duration: 8000,
                });
              }
              
              // Remove from active syncs
              setActiveSyncs(prev => {
                const newMap = new Map(prev);
                newMap.delete(syncLog.shop_id);
                return newMap;
              });
            }
          }
        }
      )
      .subscribe();

    // Subscribe to sync progress to detect when sync starts
    const progressChannel = supabase
      .channel('sync_progress_status')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tekmetric_sync_progress',
        },
        async (payload) => {
          const progress = payload.new as any;
          
          if (progress.phase === 'repair_orders' && progress.status === 'in_progress') {
            // Fetch shop name
            const { data: shopData } = await supabase
              .from('tekmetric_shops')
              .select('name')
              .eq('id', progress.shop_id)
              .single();

            const status: SyncStatus = {
              id: progress.id,
              shop_id: progress.shop_id,
              shop_name: shopData?.name || `Shop ${progress.shop_id}`,
              sync_type: 'auto_incremental_sync',
              success: false,
              records_synced: 0,
              synced_at: progress.created_at,
            };

            // Add to active syncs
            setActiveSyncs(prev => new Map(prev).set(progress.shop_id, status));

            // Show starting notification
            toast({
              title: "🔄 Auto-Sync Started",
              description: `Syncing new data for ${status.shop_name}`,
              duration: 4000,
            });
          }
        }
      )
      .subscribe();

    return () => {
      syncChannel.unsubscribe();
      progressChannel.unsubscribe();
    };
  }, [toast]);

  const hasActiveSyncs = activeSyncs.size > 0;

  if (!hasActiveSyncs && !lastCompletedSync) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-md">
      {/* Active Syncs */}
      {hasActiveSyncs && (
        <Card className="p-4 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 shadow-lg backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <div className="mt-0.5">
              <RefreshCw className="h-5 w-5 text-primary animate-spin" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">
                  Syncing in Progress
                </h4>
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                  <Clock className="h-3 w-3 mr-1" />
                  Auto-Sync
                </Badge>
              </div>
              <div className="space-y-1">
                {Array.from(activeSyncs.values()).map((sync) => (
                  <div key={sync.shop_id} className="text-xs text-muted-foreground">
                    • {sync.shop_name}
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Fetching latest data from Tekmetric API...
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Last Completed Sync (shows briefly) */}
      {!hasActiveSyncs && lastCompletedSync && (
        <Card className="p-4 bg-gradient-to-br from-status-success/10 to-status-success/5 border-status-success/20 shadow-lg backdrop-blur-sm animate-in slide-in-from-bottom-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5">
              <Check className="h-5 w-5 text-status-success" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-semibold text-foreground">
                  Sync Completed
                </h4>
                <Badge variant="outline" className="bg-status-success/10 text-status-success border-status-success/30">
                  Success
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {lastCompletedSync.shop_name}: {lastCompletedSync.records_synced.toLocaleString()} records updated
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Next sync in ~1 hour
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
