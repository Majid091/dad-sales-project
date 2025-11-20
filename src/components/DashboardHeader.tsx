import { Bell, Mail, User, RefreshCw, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface DashboardHeaderProps {
  userName: string;
  alertCount: number;
}

const DashboardHeader = ({ userName, alertCount }: DashboardHeaderProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [hasNewData, setHasNewData] = useState(false);

  // Check if new data is available
  useEffect(() => {
    // Initialize localStorage to production if not set
    if (!localStorage.getItem("tekmetric_base_url")) {
      localStorage.setItem("tekmetric_base_url", "https://shop.tekmetric.com");
    }

    const checkForNewData = async () => {
      try {
        const { data: lastSync } = await supabase
          .from("tekmetric_sync_log")
          .select("synced_at")
          .order("synced_at", { ascending: false })
          .limit(1)
          .single();

        if (!lastSync) {
          setHasNewData(true);
          return;
        }

        const lastSyncDate = new Date(lastSync.synced_at);
        const hoursSinceLastSync = (Date.now() - lastSyncDate.getTime()) / (1000 * 60 * 60);

        // Show indicator if it's been more than 24 hours since last sync
        setHasNewData(hoursSinceLastSync > 24);
      } catch (error) {
        console.error("Error checking for new data:", error);
      }
    };

    checkForNewData();
    const interval = setInterval(checkForNewData, 5 * 60 * 1000); // Check every 5 minutes

    return () => clearInterval(interval);
  }, []);

  const handleSyncClick = () => {
    navigate('/sync');
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
      navigate("/auth");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="bg-gradient-to-r from-[hsl(var(--brand-primary))] to-[hsl(var(--brand-secondary))] text-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">WickedFile</h1>
          <p className="text-sm opacity-90">Executive Dashboard</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Button
              onClick={handleSyncClick}
              variant="outline"
              size="sm"
              className="bg-white/20 text-white border-white/30 hover:bg-white/30"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Sync Data
            </Button>
            {hasNewData && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            )}
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <div className="relative cursor-pointer">
                <Bell className="w-6 h-6" />
                {alertCount > 0 && (
                  <Badge className="absolute -top-2 -right-2 bg-red-500 text-white px-1.5 py-0.5 text-xs min-w-[20px] h-5 flex items-center justify-center">
                    {alertCount}
                  </Badge>
                )}
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-80 bg-card" align="end">
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Notifications</h4>
                <div className="space-y-2">
                  {alertCount > 0 ? (
                    <div className="text-sm text-muted-foreground p-2 rounded bg-muted/50">
                      <p className="font-medium">You have {alertCount} urgent alerts</p>
                      <p className="text-xs mt-1">Check the dashboard for details</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No new notifications</p>
                  )}
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <div className="cursor-pointer">
                <Mail className="w-6 h-6" />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-80 bg-card" align="end">
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Messages</h4>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">No new messages</p>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="flex items-center gap-2 bg-white/20 rounded-full px-3 py-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="text-xs sm:text-sm bg-none">
                  <User className="w-5 h-5" />
                  <span className="text-sm font-medium">{userName}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="start">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuGroup>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => handleLogout()}>
                    Log out
                    <DropdownMenuShortcut>
                      <LogOut size={16} />
                    </DropdownMenuShortcut>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
