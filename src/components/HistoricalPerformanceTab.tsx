import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RefreshCw, TrendingUp, AlertTriangle, LineChart as LineChartIcon } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import HistoricalMTDTable from "@/components/HistoricalMTDTable";
import { format } from "date-fns";

interface TekmetricShop {
  id: number;
  name: string;
  phone?: string;
  address?: string;
}

interface MonthlyData {
  month: string;
  gross: number;
  profit: number;
  laborSales: number;
  partsSales: number;
  subletSales: number;
  roCount: number;
  profitPercent: number;
  avgRo: number;
}

export const HistoricalPerformanceTab = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chartData, setChartData] = useState<MonthlyData[]>([]);
  const [shops, setShops] = useState<TekmetricShop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>("");
  const [selectedTimeline, setSelectedTimeline] = useState("36");
  const [dateRange, setDateRange] = useState<"mtd" | "ytd" | "timeline">("timeline");
  const [showNoDataWarning, setShowNoDataWarning] = useState(false);
  
  // Track visibility of chart lines
  const [visibleLines, setVisibleLines] = useState({
    gross: true,
    profit: true,
    profitPercent: true,
    roCount: true,
  });

  const toggleLine = (line: keyof typeof visibleLines) => {
    setVisibleLines(prev => ({ ...prev, [line]: !prev[line] }));
  };

  // Load shops from database on mount
  useEffect(() => {
    const loadShops = async () => {
      const { data, error } = await supabase
        .from('tekmetric_shops')
        .select('*')
        .order('name');
      if (!error && data) {
        setShops(data as TekmetricShop[]);
        setSelectedShopId(prev => prev || (data[0]?.id?.toString() || ""));
      }
    };
    loadShops();
  }, []);

  const refreshHistoricalData = async () => {
    // Simply reload the data from the database (cron job handles aggregation)
    if (!selectedShopId) {
      toast({
        title: "No Shop Selected",
        description: "Please select a shop first",
        variant: "destructive",
      });
      return;
    }

    setIsRefreshing(true);
    try {
      toast({
        title: "Refreshing Data",
        description: "Loading latest historical data...",
      });

      await loadHistoricalData(selectedShopId);

      toast({
        title: "Success",
        description: "Historical data refreshed successfully",
      });
    } catch (error: any) {
      console.error('Error refreshing historical data:', error);
      toast({
        title: "Refresh Failed",
        description: error.message || "Failed to refresh historical data",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const loadHistoricalData = async (shopIdParam?: string) => {
    const shopId = shopIdParam || selectedShopId;
    
    if (!shopId) {
      toast({
        title: "No Shop Selected",
        description: "Please select a shop first",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setShowNoDataWarning(false);
    
    try {
      const { data, error } = await supabase
        .from('tekmetric_historical_performance')
        .select('*')
        .eq('shop_id', Number(shopId))
        .order('month', { ascending: true });
      
      if (error) throw error;
      
      const rows = (data ?? []) as any[];
      
      if (rows.length === 0) {
        setShowNoDataWarning(true);
        setChartData([]);
        toast({
          title: "No Data Available",
          description: "Click 'Refresh Historical Data' to aggregate repair orders for this shop",
          variant: "destructive",
        });
      } else {
        setShowNoDataWarning(false);
        const chartData = rows.map(row => ({
          month: row.month,
          gross: Number(row.gross),
          profit: Number(row.profit),
          laborSales: Number(row.labor_sales),
          partsSales: Number(row.parts_sales),
          subletSales: Number(row.sublet_sales),
          roCount: row.ro_count,
          profitPercent: Number(row.profit_percent),
          avgRo: Number(row.avg_ro),
        }));

        setChartData(chartData);
        toast({
          title: "Data Loaded",
          description: `Showing ${rows.length} months of historical performance`,
        });
      }
    } catch (error) {
      console.error('Historical data load error:', error);
      toast({
        title: "Load Failed",
        description: error instanceof Error ? error.message : "Failed to load historical data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };


  const formatCurrency = (value: number) => {
    return `$${(value / 1000).toFixed(0)}K`;
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  };

  // Filter chart data based on selected timeline and date range
  const filteredChartData = React.useMemo(() => {
    if (chartData.length === 0) return [];
    
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentMonthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    
    let filtered = chartData;
    
    // Apply date range filter
    if (dateRange === "mtd") {
      // Show only current month
      filtered = chartData.filter(d => d.month === currentMonthStr);
    } else if (dateRange === "ytd") {
      // Show only current year
      filtered = chartData.filter(d => d.month.startsWith(String(currentYear)));
    } else {
      // Default: use timeline filter (12, 24, or 36 months)
      const monthsToShow = parseInt(selectedTimeline);
      filtered = chartData.slice(-monthsToShow);
    }
    
    return filtered;
  }, [chartData, selectedTimeline, dateRange]);

  // Auto-load when a shop is selected or changed
  useEffect(() => {
    if (selectedShopId) {
      loadHistoricalData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShopId]);

  const latestData = filteredChartData.length > 0 ? filteredChartData[filteredChartData.length - 1] : null;

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Historical Performance
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Button 
                variant={dateRange === "timeline" ? "default" : "outline"} 
                size="sm"
                onClick={() => setDateRange("timeline")}
              >
                Timeline
              </Button>
              <Button 
                variant={dateRange === "mtd" ? "default" : "outline"} 
                size="sm"
                onClick={() => setDateRange("mtd")}
              >
                Month to Date
              </Button>
              <Button 
                variant={dateRange === "ytd" ? "default" : "outline"} 
                size="sm"
                onClick={() => setDateRange("ytd")}
              >
                Year to Date
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* No Data Warning */}
      {showNoDataWarning && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No historical performance data found for this shop. Click "Refresh Historical Data" to aggregate repair orders from the database.
          </AlertDescription>
        </Alert>
      )}

      {/* Chart Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <CardTitle>Monthly Performance Trends ({selectedTimeline} months)</CardTitle>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Shop:</span>
                <Select value={selectedShopId} onValueChange={setSelectedShopId}>
                  <SelectTrigger className="w-[250px]">
                    <SelectValue placeholder="Select a shop..." />
                  </SelectTrigger>
                  <SelectContent>
                    {shops.length === 0 ? (
                      <SelectItem value="none" disabled>No shops available</SelectItem>
                    ) : (
                      shops.map(shop => (
                        <SelectItem key={shop.id} value={shop.id.toString()}>
                          {shop.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Timeline:</span>
                <Select value={selectedTimeline} onValueChange={setSelectedTimeline}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Select timeline" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12 Months</SelectItem>
                    <SelectItem value="24">24 Months</SelectItem>
                    <SelectItem value="36">36 Months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={refreshHistoricalData}
                disabled={isRefreshing || !selectedShopId}
                variant="outline"
                size="sm"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? "Refreshing..." : "Refresh Data"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredChartData.length > 0 ? (
            <>
               <ResponsiveContainer width="100%" height={450}>
                <LineChart data={filteredChartData} margin={{ top: 5, right: 80, left: 20, bottom: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="month" 
                    tickFormatter={formatMonth}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    stroke="#6b7280"
                  />
                  {/* Left Y-axis for dollar amounts (Gross and Profit) */}
                  <YAxis 
                    yAxisId="left"
                    orientation="left"
                    tickFormatter={formatCurrency}
                    stroke="#10b981"
                    domain={['auto', 'auto']}
                  />
                  {/* Right Y-axis for percentages and RO count */}
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    stroke="#f97316"
                    domain={['auto', 'auto']}
                  />
                  <Tooltip 
                    formatter={(value: any, name: string) => {
                      if (name === "Monthly # ROs") return [value.toLocaleString(), name];
                      if (name === "Monthly Profit %") return [`${value.toFixed(1)}%`, name];
                      return [`$${value.toLocaleString()}`, name];
                    }}
                    labelFormatter={formatMonth}
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', border: '1px solid #e5e7eb' }}
                  />
                  <Legend content={() => null} />
                  {visibleLines.gross && (
                    <Line 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="gross" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      name="Monthly Gross"
                      dot={{ r: 4, fill: '#10b981' }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                  {visibleLines.profit && (
                    <Line 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="profit" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      name="Monthly Profit"
                      dot={{ r: 4, fill: '#3b82f6' }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                  {visibleLines.profitPercent && (
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="profitPercent" 
                      stroke="#f97316" 
                      strokeWidth={2}
                      name="Monthly Profit %"
                      dot={{ r: 4, fill: '#f97316' }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                  {visibleLines.roCount && (
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="roCount" 
                      stroke="#a855f7" 
                      strokeWidth={2}
                      name="Monthly # ROs"
                      dot={{ r: 4, fill: '#a855f7' }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
              <div className="mt-4 flex items-center justify-center gap-6 text-sm flex-wrap">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.gross}
                    onChange={() => toggleLine('gross')}
                    className="w-4 h-4 rounded border-gray-300 text-green-500 focus:ring-green-500"
                  />
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span>Monthly Gross</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.profit}
                    onChange={() => toggleLine('profit')}
                    className="w-4 h-4 rounded border-gray-300 text-blue-500 focus:ring-blue-500"
                  />
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span>Monthly Profit</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.profitPercent}
                    onChange={() => toggleLine('profitPercent')}
                    className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                  <span>Monthly Profit %</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleLines.roCount}
                    onChange={() => toggleLine('roCount')}
                    className="w-4 h-4 rounded border-gray-300 text-purple-500 focus:ring-purple-500"
                  />
                  <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                  <span>Monthly # ROs</span>
                </label>
              </div>
            </>
          ) : (
            <div className="relative">
              <ResponsiveContainer width="100%" height={450}>
                <LineChart margin={{ top: 5, right: 80, left: 20, bottom: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    stroke="#6b7280"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  {/* Left Y-axis for dollar amounts */}
                  <YAxis 
                    yAxisId="left"
                    orientation="left"
                    tickFormatter={formatCurrency}
                    stroke="#10b981"
                    domain={[0, 100000]}
                  />
                  {/* Right Y-axis for percentages and count */}
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    stroke="#f97316"
                    domain={[0, 100]}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    height={40}
                    wrapperStyle={{ paddingTop: '20px' }}
                    payload={[
                      { value: 'Monthly Gross', type: 'line', color: '#10b981' },
                      { value: 'Monthly Profit', type: 'line', color: '#3b82f6' },
                      { value: 'Monthly Profit %', type: 'line', color: '#f97316' },
                      { value: 'Monthly # ROs', type: 'line', color: '#a855f7' },
                    ]}
                  />
                </LineChart>
              </ResponsiveContainer>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center z-10">
                <LineChartIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground text-lg mb-4">
                  {shops.length === 0 
                    ? 'No shops available. Please ensure shops are synced in the database.'
                    : showNoDataWarning
                      ? 'No historical data available. Click "Refresh Historical Data" to aggregate repair orders.'
                      : 'Select a shop to view historical performance data.'
                  }
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-green-50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-green-600">
              {latestData ? formatCurrency(latestData.gross) : "$0K"}
            </div>
            <p className="text-sm text-muted-foreground">Latest Month Gross</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">
              {latestData ? formatCurrency(latestData.profit) : "$0K"}
            </div>
            <p className="text-sm text-muted-foreground">Latest Month Profit</p>
          </CardContent>
        </Card>
        <Card className="bg-orange-50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-orange-600">
              {latestData ? `${latestData.profitPercent.toFixed(1)}%` : "0.0%"}
            </div>
            <p className="text-sm text-muted-foreground">Latest Month Margin</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-purple-600">
              {latestData ? latestData.roCount : 0}
            </div>
            <p className="text-sm text-muted-foreground">Latest Month ROs</p>
          </CardContent>
        </Card>
      </div>

      {/* Location Performance Table - Hidden until real data is available */}
      <Card>
        <CardHeader>
          <CardTitle>
            Month to Date ({format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "MMMM d")} - {format(new Date(), "d")})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <HistoricalMTDTable shops={shops} />
        </CardContent>
      </Card>
    </div>
  );
};
