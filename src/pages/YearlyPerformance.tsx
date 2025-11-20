import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Shop {
  id: number;
  name: string;
}

interface YearlyMetrics {
  shop_id: number;
  shop_name: string;
  year: string;
  parts_sales: number;
  labor_sales: number;
  sublet_sales: number;
  discount_total: number;
  fee_total: number;
  gross: number;
  profit: number;
  parts_profit: number;
  labor_profit: number;
  sublet_profit: number;
  ro_count: number;
  avg_ro: number;
  profit_percent: number;
}

const formatCurrency = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
};

const formatPercent = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return "0.00%";
  return `${value.toFixed(2)}%`;
};

export default function YearlyPerformance() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [yearlyMetrics, setYearlyMetrics] = useState<YearlyMetrics[]>([]);
  const [filteredMetrics, setFilteredMetrics] = useState<YearlyMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShop, setSelectedShop] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [availableYears, setAvailableYears] = useState<string[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [selectedShop, selectedYear, yearlyMetrics]);

  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch shops
      const { data: shopsData, error: shopsError } = await supabase
        .from("tekmetric_shops")
        .select("id, name")
        .order("name");

      if (shopsError) throw shopsError;
      setShops(shopsData || []);

      // Fetch historical performance data
      const { data: perfData, error: perfError } = await supabase
        .from("tekmetric_historical_performance")
        .select("*")
        .order("shop_id")
        .order("month", { ascending: false });

      if (perfError) throw perfError;

      // Group by shop and year
      const yearlyMap = new Map<string, YearlyMetrics>();
      const yearsSet = new Set<string>();

      perfData?.forEach((row) => {
        const year = row.month.substring(0, 4); // Extract year from 'YYYY-MM'
        yearsSet.add(year);
        
        const key = `${row.shop_id}-${year}`;
        const shop = shopsData?.find((s) => s.id === row.shop_id);
        
        if (!yearlyMap.has(key)) {
          yearlyMap.set(key, {
            shop_id: row.shop_id,
            shop_name: shop?.name || `Shop ${row.shop_id}`,
            year,
            parts_sales: 0,
            labor_sales: 0,
            sublet_sales: 0,
            discount_total: 0,
            fee_total: 0,
            gross: 0,
            profit: 0,
            parts_profit: 0,
            labor_profit: 0,
            sublet_profit: 0,
            ro_count: 0,
            avg_ro: 0,
            profit_percent: 0,
          });
        }

        const existing = yearlyMap.get(key)!;
        existing.parts_sales += row.parts_sales || 0;
        existing.labor_sales += row.labor_sales || 0;
        existing.sublet_sales += row.sublet_sales || 0;
        existing.discount_total += row.discount_total || 0;
        existing.fee_total += row.fee_total || 0;
        existing.gross += row.gross || 0;
        existing.profit += row.profit || 0;
        existing.parts_profit += row.parts_profit || 0;
        existing.labor_profit += row.labor_profit || 0;
        existing.sublet_profit += row.sublet_profit || 0;
        existing.ro_count += row.ro_count || 0;
      });

      // Calculate averages and percentages
      const metricsArray = Array.from(yearlyMap.values()).map((m) => ({
        ...m,
        avg_ro: m.ro_count > 0 ? m.gross / m.ro_count : 0,
        profit_percent: m.gross > 0 ? (m.profit / m.gross) * 100 : 0,
      }));

      // Sort by shop name and year descending
      metricsArray.sort((a, b) => {
        if (a.shop_name !== b.shop_name) {
          return a.shop_name.localeCompare(b.shop_name);
        }
        return b.year.localeCompare(a.year);
      });

      setYearlyMetrics(metricsArray);
      setAvailableYears(Array.from(yearsSet).sort().reverse());
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...yearlyMetrics];

    if (selectedShop !== "all") {
      filtered = filtered.filter((m) => m.shop_id === parseInt(selectedShop));
    }

    if (selectedYear !== "all") {
      filtered = filtered.filter((m) => m.year === selectedYear);
    }

    setFilteredMetrics(filtered);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">Loading...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Yearly Performance by Shop</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Shop</label>
              <Select value={selectedShop} onValueChange={setSelectedShop}>
                <SelectTrigger>
                  <SelectValue placeholder="All Shops" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Shops</SelectItem>
                  {shops.map((shop) => (
                    <SelectItem key={shop.id} value={shop.id.toString()}>
                      {shop.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Year</label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger>
                  <SelectValue placeholder="All Years" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Years</SelectItem>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-background z-10">Shop</TableHead>
                  <TableHead className="sticky left-0 bg-background z-10 ml-4">Year</TableHead>
                  <TableHead className="text-right">ROs</TableHead>
                  <TableHead className="text-right">Parts Sales</TableHead>
                  <TableHead className="text-right">Labor Sales</TableHead>
                  <TableHead className="text-right">Sublet Sales</TableHead>
                  <TableHead className="text-right">Fees</TableHead>
                  <TableHead className="text-right">Discounts</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">Parts Profit</TableHead>
                  <TableHead className="text-right">Labor Profit</TableHead>
                  <TableHead className="text-right">Sublet Profit</TableHead>
                  <TableHead className="text-right">Total Profit</TableHead>
                  <TableHead className="text-right">Profit %</TableHead>
                  <TableHead className="text-right">Avg RO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMetrics.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center">
                      No data available
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMetrics.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="sticky left-0 bg-background font-medium">
                        {row.shop_name}
                      </TableCell>
                      <TableCell className="sticky left-0 bg-background ml-4">{row.year}</TableCell>
                      <TableCell className="text-right">{row.ro_count}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.parts_sales)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.labor_sales)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.sublet_sales)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.fee_total)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.discount_total)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(row.gross)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.parts_profit)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.labor_profit)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.sublet_profit)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(row.profit)}</TableCell>
                      <TableCell className="text-right">{formatPercent(row.profit_percent)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.avg_ro)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
