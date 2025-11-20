import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface MetricsRow {
  shop_id: number;
  shop_name: string;
  month: string;
  ro_count: number;
  parts_sales: number;
  sublet_sales: number;
  labor_sales: number;
  fee_total: number;
  discount_total: number;
  taxes: number;
  gross: number;
  profit: number;
  labor_profit: number;
  sublet_profit: number;
  parts_profit: number;
}

interface Shop {
  id: number;
  name: string;
}

const RepairOrderMetrics = () => {
  const [metrics, setMetrics] = useState<MetricsRow[]>([]);
  const [filteredMetrics, setFilteredMetrics] = useState<MetricsRow[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateField, setDateField] = useState<"posted_month" | "created_at_tm">("posted_month");
  const [selectedShop, setSelectedShop] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  useEffect(() => {
    fetchMetrics();
  }, [dateField]);

  useEffect(() => {
    applyFilters();
  }, [metrics, selectedShop, selectedMonth]);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      // First, fetch shops
      const { data: shopsData, error: shopsError } = await supabase
        .from("tekmetric_shops")
        .select("id, name")
        .order("name");

      if (shopsError) throw shopsError;

      const fetchedShops = shopsData || [];
      setShops(fetchedShops);
      const shopMap = new Map(fetchedShops.map(s => [s.id, s.name]));

      // Calculate date range for last 24 months
      const now = new Date();
      const last24MonthsDate = new Date(now.getFullYear(), now.getMonth() - 24, 1);
      const last24MonthsString = last24MonthsDate.toISOString().substring(0, 7); // YYYY-MM
      const last24MonthsISO = last24MonthsDate.toISOString(); // Full ISO for created_at_tm

      // Fetch repair order metrics across all shops with pagination to avoid row limits
      const columns =
        "shop_id,posted_month,created_at_tm,parts_sales_dollars,sublet_sales_dollars,labor_sales_dollars,fee_total_dollars,discount_total_dollars,taxes_dollars,labor_cost_dollars,parts_cost_dollars,sublet_cost_dollars";
      const allRows: any[] = [];
      const pageSize = 1000;

      for (const s of fetchedShops) {
        let from = 0;
        while (true) {
          let q = supabase
            .from("repair_order_metrics_view")
            .select(columns)
            .eq("shop_id", s.id);

          if (dateField === "posted_month") {
            q = q.gte("posted_month", last24MonthsString).order("posted_month", { ascending: false });
          } else {
            q = q.gte("created_at_tm", last24MonthsISO).order("created_at_tm", { ascending: false });
          }

          q = q.range(from, from + pageSize - 1);

          const { data, error } = await q;
          if (error) throw error;
          if (!data || data.length === 0) break;

          allRows.push(...data);

          if (data.length < pageSize) break;
          from += pageSize;
        }
      }

      const metricsData = allRows;

      // Aggregate by shop and month
      const aggregated = new Map<string, MetricsRow>();

      (metricsData || []).forEach((row: any) => {
        const month = dateField === "posted_month" 
          ? row.posted_month 
          : row.created_at_tm?.substring(0, 7); // Extract YYYY-MM from timestamp

        if (!month || !row.shop_id) return;

        const key = `${row.shop_id}-${month}`;
        const existing = aggregated.get(key);

        if (existing) {
          existing.ro_count += 1;
          existing.parts_sales += row.parts_sales_dollars || 0;
          existing.sublet_sales += row.sublet_sales_dollars || 0;
          existing.labor_sales += row.labor_sales_dollars || 0;
          existing.fee_total += row.fee_total_dollars || 0;
          existing.discount_total += row.discount_total_dollars || 0;
          existing.taxes += row.taxes_dollars || 0;
          existing.gross += row.gross_dollars || 0;
          existing.profit += row.profit_dollars || 0;
          existing.labor_profit += (row.labor_sales_dollars || 0) - (row.labor_cost_dollars || 0);
          existing.sublet_profit += (row.sublet_sales_dollars || 0) - (row.sublet_cost_dollars || 0);
          existing.parts_profit += (row.parts_sales_dollars || 0) - (row.parts_cost_dollars || 0);
        } else {
          aggregated.set(key, {
            shop_id: row.shop_id,
            shop_name: shopMap.get(row.shop_id) || `Shop ${row.shop_id}`,
            month,
            ro_count: 1,
            parts_sales: row.parts_sales_dollars || 0,
            sublet_sales: row.sublet_sales_dollars || 0,
            labor_sales: row.labor_sales_dollars || 0,
            fee_total: row.fee_total_dollars || 0,
            discount_total: row.discount_total_dollars || 0,
            taxes: row.taxes_dollars || 0,
            gross: row.gross_dollars || 0,
            profit: row.profit_dollars || 0,
            labor_profit: (row.labor_sales_dollars || 0) - (row.labor_cost_dollars || 0),
            sublet_profit: (row.sublet_sales_dollars || 0) - (row.sublet_cost_dollars || 0),
            parts_profit: (row.parts_sales_dollars || 0) - (row.parts_cost_dollars || 0),
          });
        }
      });

      const sortedMetrics = Array.from(aggregated.values()).sort((a, b) => {
        if (a.shop_id !== b.shop_id) return a.shop_id - b.shop_id;
        return b.month.localeCompare(a.month);
      });

      setMetrics(sortedMetrics);
    } catch (error) {
      console.error("Error fetching metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...metrics];

    if (selectedShop !== "all") {
      filtered = filtered.filter(m => m.shop_id === parseInt(selectedShop));
    }

    if (selectedMonth !== "all") {
      filtered = filtered.filter(m => m.month === selectedMonth);
    }

    setFilteredMetrics(filtered);
  };

  const uniqueMonths = Array.from(new Set(metrics.map(m => m.month))).sort().reverse();

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <CardTitle>Repair Order Metrics by Shop & Month (Last 24 Months)</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant={dateField === "posted_month" ? "default" : "outline"}
                  onClick={() => setDateField("posted_month")}
                  size="sm"
                >
                  Posted Month
                </Button>
                <Button
                  variant={dateField === "created_at_tm" ? "default" : "outline"}
                  onClick={() => setDateField("created_at_tm")}
                  size="sm"
                >
                  Created Date
                </Button>
              </div>
            </div>
            <div className="flex gap-4">
              <Select value={selectedShop} onValueChange={setSelectedShop}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Shops" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Shops</SelectItem>
                  {shops.map(shop => (
                    <SelectItem key={shop.id} value={shop.id.toString()}>
                      {shop.name} ({shop.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Months" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {uniqueMonths.map(month => (
                    <SelectItem key={month} value={month}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading metrics...</div>
          ) : filteredMetrics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No metrics data available</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-background z-10">Shop</TableHead>
                    <TableHead className="sticky left-0 bg-background z-10 pl-32">Month</TableHead>
                    <TableHead className="text-right">ROs</TableHead>
                    <TableHead className="text-right">Parts Sales</TableHead>
                    <TableHead className="text-right">Sublet Sales</TableHead>
                    <TableHead className="text-right">Labor Sales</TableHead>
                    <TableHead className="text-right">Total Fee</TableHead>
                    <TableHead className="text-right">Total Discount</TableHead>
                    <TableHead className="text-right">Total Taxes</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                    <TableHead className="text-right">Labor Profit</TableHead>
                    <TableHead className="text-right">Sublet Profit</TableHead>
                    <TableHead className="text-right">Parts Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMetrics.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium sticky left-0 bg-background">
                        {row.shop_name} ({row.shop_id})
                      </TableCell>
                      <TableCell className="sticky left-0 bg-background pl-32">{row.month}</TableCell>
                      <TableCell className="text-right">{row.ro_count}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.parts_sales)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.sublet_sales)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.labor_sales)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.fee_total)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.discount_total)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.taxes)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatCurrency(row.gross)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatCurrency(row.profit)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.labor_profit)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.sublet_profit)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.parts_profit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RepairOrderMetrics;
