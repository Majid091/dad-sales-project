import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Zap, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

// Empty initial data - will be populated from API
const initialLocationsData: Array<{
  id: string;
  name: string;
  vehicles: number;
  deposits: number;
  amountOwed: number;
  vehicleDetails: Array<{
    roDate: string;
    roNumber: string;
    year: number;
    makeModel: string;
    customer: string;
    deposit: number;
    amountOwed: number;
    daysOpen: number;
  }>;
}> = [];

const AgingWIPTab = () => {
  const { toast } = useToast();
  const [locationsData, setLocationsData] = useState(initialLocationsData);
  const [selectedLocation, setSelectedLocation] = useState<typeof initialLocationsData[0] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const totalVehicles = locationsData.reduce((sum, loc) => sum + loc.vehicles, 0);
  const totalDeposits = locationsData.reduce((sum, loc) => sum + loc.deposits, 0);
  const totalOwed = locationsData.reduce((sum, loc) => sum + loc.amountOwed, 0);
  const totalOpenROs = locationsData.reduce((sum, loc) => sum + loc.vehicleDetails.length, 0);

  const handleClearMockData = () => {
    setLocationsData([]);
    toast({
      title: "Mock Data Cleared",
      description: "All mock data has been removed. Use Sync WIP Data to load real data.",
    });
  };

  const loadWIPFromDatabase = async () => {
    setIsLoading(true);
    toast({
      title: "Loading WIP Data...",
      description: "Fetching work-in-progress data from database",
    });

    try {
      // Fetch shops and WIP data from database
      const { data: shops, error: shopsError } = await supabase
        .from('tekmetric_shops')
        .select('*');
      
      if (shopsError) throw shopsError;
      if (!shops || shops.length === 0) {
        toast({
          title: "No Data",
          description: "Please go to Sync Data page to sync from Tekmetric first",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const { data: wipJobs, error: wipError } = await supabase
        .from('tekmetric_wip_jobs')
        .select('*');
      
      if (wipError) throw wipError;

      const jobs = (wipJobs ?? []) as any[];
      
      if (jobs.length === 0) {
        toast({ 
          title: 'No WIP Data', 
          description: 'The database is updated hourly. Please wait for the next sync or use the Sync Data page.',
          variant: "default"
        });
        setLocationsData([]);
        setIsLoading(false);
        return;
      }

      // Group jobs by shop
      const results = shops.map(shop => {
        const shopJobs = jobs.filter(job => job.shop_id === shop.id);
        
        const vehicleDetails = shopJobs
          .filter(job => !job.is_completed)
          .map((job) => {
            const roDate = job.ro_date ? new Date(job.ro_date) : null;
            const daysInShop = job.days_in_shop || 0;

            const deposits = Number(job.deposits_total) || 0;
            const total = Number(job.total) || 0;
            const amountOwed = job.balance_due != null ? Number(job.balance_due) : Math.max(total - deposits, 0);

            return {
              roDate: roDate ? roDate.toLocaleDateString() : '—',
              roNumber: job.ro_number || '—',
              year: job.vehicle_year || 0,
              makeModel: [job.vehicle_make, job.vehicle_model].filter(Boolean).join(' ') || '—',
              customer: [job.customer_first_name, job.customer_last_name].filter(Boolean).join(' ') || '—',
              deposit: deposits,
              amountOwed,
              daysOpen: daysInShop,
            };
          });

        const vehicles = vehicleDetails.length;
        const depositsSum = vehicleDetails.reduce((s, v) => s + (v.deposit || 0), 0);
        const owedSum = vehicleDetails.reduce((s, v) => s + (v.amountOwed || 0), 0);

        return {
          id: String(shop.id),
          name: shop.name,
          vehicles,
          deposits: depositsSum,
          amountOwed: owedSum,
          vehicleDetails,
        };
      }).filter(loc => loc.vehicles > 0);

      setLocationsData(results);
      toast({
        title: 'Data Loaded',
        description: `Loaded ${results.reduce((s, r) => s + r.vehicles, 0)} open repair orders from ${results.length} location(s)`,
      });
    } catch (error) {
      console.error('WIP load error:', error);
      toast({
        title: 'Load Failed',
        description: error instanceof Error ? error.message : 'Failed to load WIP data',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    loadWIPFromDatabase();
  }, []);
  
  const handleTestAPI = async () => {
    toast({
      title: "Testing API Connection",
      description: "Detecting available shops with your credentials...",
    });

    try {
      const { data, error } = await supabase.functions.invoke('tekmetric-sync', {
        body: { action: 'detectShops' },
      });
      if (error) throw error;
      const shops = data?.shops || [];
      toast({
        title: "API Test Successful",
        description: shops.length
          ? `Detected ${shops.length} shop(s). Using authorized IDs automatically for sync.`
          : "Connected, but no shops detected for this account.",
      });
    } catch (error) {
      toast({
        title: "API Test Failed",
        description: error instanceof Error ? error.message : "Failed to connect to Tekmetric",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    if (status.includes("URGENT")) return "destructive";
    if (status.includes("WAITING")) return "secondary";
    return "default";
  };

  return (
    <div className="space-y-6">
      {/* Data status alert */}
      {locationsData.length === 0 && (
        <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-900">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-blue-700 dark:text-blue-300 font-medium">ℹ No Data Loaded</span>
                </div>
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  Click "Load WIP Data" to load current work-in-progress data from the database. Use the Sync Data page to refresh from Tekmetric.
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="border-blue-300"
                  onClick={loadWIPFromDatabase}
                  disabled={isLoading}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  {isLoading ? "Loading..." : "Load WIP Data"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Header section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Aging Work in Progress</h2>
          <p className="text-muted-foreground">All open repair orders across all locations</p>
        </div>
      </div>

      {/* Total summary card */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-900">
        <CardContent className="p-8">
          <h3 className="text-center text-xl text-muted-foreground mb-4">
            Total Work in Progress - All Locations
          </h3>
          <div className="grid grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-500">
                ${totalDeposits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Total Deposits</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600 dark:text-orange-500">
                ${totalOwed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Amount Owed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">
                {totalOpenROs}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Open Repair Orders</div>
            </div>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-6">
            {totalOpenROs} open repair orders across {locationsData.length} locations
          </p>
        </CardContent>
      </Card>

      {/* All WIP Jobs Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Open Repair Orders by Location</CardTitle>
        </CardHeader>
        <CardContent>
          {locationsData.map((location) => (
            <div key={location.id} className="mb-8 last:mb-0">
              <div className="mb-4 pb-2 border-b">
                <h3 className="text-xl font-semibold">{location.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {location.vehicles} open RO(s) • Deposits: ${location.deposits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • Owed: ${location.amountOwed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>RO Date</TableHead>
                    <TableHead>RO Number</TableHead>
                    <TableHead>Make/Model/Year</TableHead>
                    <TableHead>Customer Name</TableHead>
                    <TableHead>Deposits</TableHead>
                    <TableHead>Amount Owed</TableHead>
                    <TableHead>Days Open</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {location.vehicleDetails.map((vehicle, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{vehicle.roDate}</TableCell>
                      <TableCell className="font-medium">{vehicle.roNumber}</TableCell>
                      <TableCell>
                        {vehicle.year > 0 ? `${vehicle.year} ` : ''}{vehicle.makeModel}
                      </TableCell>
                      <TableCell>{vehicle.customer}</TableCell>
                      <TableCell className="text-green-600 dark:text-green-500 font-medium">
                        ${vehicle.deposit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-red-600 dark:text-red-500 font-medium">
                        ${vehicle.amountOwed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        <Badge variant={vehicle.daysOpen >= 14 ? "destructive" : vehicle.daysOpen >= 7 ? "secondary" : "default"}>
                          {vehicle.daysOpen} {vehicle.daysOpen === 1 ? 'day' : 'days'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default AgingWIPTab;
