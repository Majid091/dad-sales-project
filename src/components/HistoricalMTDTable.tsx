import React, { useEffect, useMemo, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";

interface TekmetricShop {
  id: number;
  name: string;
}

interface PerfRow {
  month: string;
  shop_id: number;
  gross: number;
  profit: number;
  profit_percent: number;
  ro_count: number;
  avg_ro: number;
  labor_sales: number;
  parts_sales: number;
  sublet_sales: number;
  parts_profit: number;
  parts_profit_percent: number;
  labor_profit: number;
  labor_profit_percent: number;
  sublet_profit: number;
  sublet_profit_percent: number;
}

const pad2 = (n: number) => n.toString().padStart(2, "0");
const fmtCurrency = (n?: number) => (n !== undefined && n !== null ? `$${Number(n).toLocaleString()}` : "-");
const fmtPercent = (n?: number) => (n !== undefined && n !== null ? `${Number(n).toFixed(1)}%` : "-");
const fmtNumber = (n?: number) => (n !== undefined && n !== null ? Number(n).toLocaleString() : "-");

export const HistoricalMTDTable: React.FC<{ shops: TekmetricShop[] }> = ({ shops }) => {
  const [rows, setRows] = useState<PerfRow[]>([]);
  const [loading, setLoading] = useState(false);

  const now = new Date();
  const currentMonth = pad2(now.getMonth() + 1);
  const years = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2];
  const monthKeys = years.map((y) => `${y}-${currentMonth}`);

  useEffect(() => {
    const fetchData = async () => {
      if (!shops || shops.length === 0) return;
      setLoading(true);
      const { data, error } = await supabase
        .from("tekmetric_historical_performance")
        .select("*")
        .in("month", monthKeys)
        .order("shop_id", { ascending: true })
        .order("month", { ascending: false });

      if (!error && data) {
        const normalized = (data as any[]).map((r) => ({
          ...r,
          gross: Number(r.gross),
          profit: Number(r.profit),
          profit_percent: Number(r.profit_percent),
          ro_count: Number(r.ro_count),
          avg_ro: Number(r.avg_ro),
          labor_sales: Number(r.labor_sales),
          parts_sales: Number(r.parts_sales),
          sublet_sales: Number(r.sublet_sales),
          parts_profit: Number(r.parts_profit),
          parts_profit_percent: Number(r.parts_profit_percent),
          labor_profit: Number(r.labor_profit),
          labor_profit_percent: Number(r.labor_profit_percent),
          sublet_profit: Number(r.sublet_profit),
          sublet_profit_percent: Number(r.sublet_profit_percent),
        })) as PerfRow[];
        setRows(normalized);
      }
      setLoading(false);
    };
    fetchData();
  }, [shops]);

  const byShopYear = useMemo(() => {
    const map: Record<number, Record<number, PerfRow | undefined>> = {};
    for (const r of rows) {
      const year = parseInt(r.month.split("-")[0], 10);
      map[r.shop_id] = map[r.shop_id] || {};
      map[r.shop_id][year] = r;
    }
    return map;
  }, [rows]);

  if (!shops || shops.length === 0) {
    return <div className="text-muted-foreground text-sm">Detect shops to view Month‑to‑Date report.</div>;
  }
  if (loading) {
    return <div className="text-muted-foreground text-sm">Loading Month‑to‑Date report…</div>;
  }
  if (rows.length === 0) {
    return (
      <div className="text-muted-foreground text-sm">
        No Month‑to‑Date data available yet for {monthKeys.join(", ")}. Try syncing historical data and reload.
      </div>
    );
  }

  // Helper to calculate year-over-year change percentage
  const calculateYoYChange = (currentValue: number | undefined, previousValue: number | undefined): number | null => {
    if (!currentValue || !previousValue || previousValue === 0) return null;
    return ((currentValue - previousValue) / previousValue) * 100;
  };

  // Helper to get color class based on YoY change
  const getColorClass = (yoyChange: number | null): string => {
    if (yoyChange === null) return "";
    if (yoyChange >= 20) return "text-green-600";
    if (yoyChange >= 10) return "text-blue-600";
    if (yoyChange > 0) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="w-full relative border rounded-lg [&>div]:max-h-[600px]">
      <Table>
        <TableHeader className="bg-background">
          <TableRow className="border-b h-12">
            <TableHead className="min-w-[220px] sticky top-0 left-0 z-50 bg-background border-r">Location</TableHead>
            {years.map((y) => (
              <TableHead key={y} colSpan={5} className="text-center sticky top-0 z-30 bg-background border-r last:border-r-0">
                {y}
              </TableHead>
            ))}
          </TableRow>
          <TableRow className="border-b h-12">
            <TableHead className="sticky top-12 left-0 z-40 bg-background border-r" />
            {years.flatMap((y) => [
              <TableHead key={`${y}-gross`} className="text-right sticky top-12 z-30 bg-background">Gross</TableHead>,
              <TableHead key={`${y}-profit`} className="text-right sticky top-12 z-30 bg-background">Profit</TableHead>,
              <TableHead key={`${y}-pct`} className="text-right sticky top-12 z-30 bg-background">%</TableHead>,
              <TableHead key={`${y}-ros`} className="text-right sticky top-12 z-30 bg-background">#ROs</TableHead>,
              <TableHead key={`${y}-avg`} className="text-right sticky top-12 z-30 bg-background border-r">Avg RO</TableHead>,
            ])}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shops.map((shop) => {
            const yearMap = byShopYear[shop.id] || {};
            return (
              <React.Fragment key={shop.id}>
                <TableRow className="bg-muted/40">
                  <TableCell className="font-medium text-blue-600 sticky left-0 z-10 bg-muted/40">{shop.name}</TableCell>
                  {years.map((y) => (
                    <React.Fragment key={`${shop.id}-${y}`}>
                      <TableCell className="text-right" />
                      <TableCell className="text-right" />
                      <TableCell className="text-right" />
                      <TableCell className="text-right" />
                      <TableCell className="text-right" />
                    </React.Fragment>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground pl-8 sticky left-0 z-10 bg-background">Parts Sales</TableCell>
                  {years.map((y, idx) => {
                    const r = yearMap[y];
                    const prevYear = idx < years.length - 1 ? years[idx + 1] : null;
                    const prevR = prevYear ? yearMap[prevYear] : undefined;
                    
                    const grossYoY = calculateYoYChange(r?.parts_sales, prevR?.parts_sales);
                    const profitYoY = calculateYoYChange(r?.parts_profit, prevR?.parts_profit);
                    const pctYoY = calculateYoYChange(r?.parts_profit_percent, prevR?.parts_profit_percent);
                    
                    return (
                      <React.Fragment key={`${shop.id}-${y}-parts`}>
                        <TableCell className={`text-right ${getColorClass(grossYoY)}`}>{fmtCurrency(r?.parts_sales)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(profitYoY)}`}>{fmtCurrency(r?.parts_profit)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(pctYoY)}`}>{fmtPercent(r?.parts_profit_percent)}</TableCell>
                        <TableCell className="text-right">-</TableCell>
                        <TableCell className="text-right">-</TableCell>
                      </React.Fragment>
                    );
                  })}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground pl-8 sticky left-0 z-10 bg-background">Labor Sales</TableCell>
                  {years.map((y, idx) => {
                    const r = yearMap[y];
                    const prevYear = idx < years.length - 1 ? years[idx + 1] : null;
                    const prevR = prevYear ? yearMap[prevYear] : undefined;
                    
                    const grossYoY = calculateYoYChange(r?.labor_sales, prevR?.labor_sales);
                    const profitYoY = calculateYoYChange(r?.labor_profit, prevR?.labor_profit);
                    const pctYoY = calculateYoYChange(r?.labor_profit_percent, prevR?.labor_profit_percent);
                    
                    return (
                      <React.Fragment key={`${shop.id}-${y}-labor`}>
                        <TableCell className={`text-right ${getColorClass(grossYoY)}`}>{fmtCurrency(r?.labor_sales)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(profitYoY)}`}>{fmtCurrency(r?.labor_profit)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(pctYoY)}`}>{fmtPercent(r?.labor_profit_percent)}</TableCell>
                        <TableCell className="text-right">-</TableCell>
                        <TableCell className="text-right">-</TableCell>
                      </React.Fragment>
                    );
                  })}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground pl-8 sticky left-0 z-10 bg-background">Sublet</TableCell>
                  {years.map((y, idx) => {
                    const r = yearMap[y];
                    const prevYear = idx < years.length - 1 ? years[idx + 1] : null;
                    const prevR = prevYear ? yearMap[prevYear] : undefined;
                    
                    const grossYoY = calculateYoYChange(r?.sublet_sales, prevR?.sublet_sales);
                    const profitYoY = calculateYoYChange(r?.sublet_profit, prevR?.sublet_profit);
                    const pctYoY = calculateYoYChange(r?.sublet_profit_percent, prevR?.sublet_profit_percent);
                    
                    return (
                      <React.Fragment key={`${shop.id}-${y}-sublet`}>
                        <TableCell className={`text-right ${getColorClass(grossYoY)}`}>{fmtCurrency(r?.sublet_sales)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(profitYoY)}`}>{fmtCurrency(r?.sublet_profit)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(pctYoY)}`}>{fmtPercent(r?.sublet_profit_percent)}</TableCell>
                        <TableCell className="text-right">-</TableCell>
                        <TableCell className="text-right">-</TableCell>
                      </React.Fragment>
                    );
                  })}
                </TableRow>
                <TableRow className="font-medium">
                  <TableCell className="pl-8 sticky left-0 z-10 bg-background">Total</TableCell>
                  {years.map((y, idx) => {
                    const r = yearMap[y];
                    const prevYear = idx < years.length - 1 ? years[idx + 1] : null;
                    const prevR = prevYear ? yearMap[prevYear] : undefined;
                    
                    const grossYoY = calculateYoYChange(r?.gross, prevR?.gross);
                    const profitYoY = calculateYoYChange(r?.profit, prevR?.profit);
                    const pctYoY = calculateYoYChange(r?.profit_percent, prevR?.profit_percent);
                    const roCountYoY = calculateYoYChange(r?.ro_count, prevR?.ro_count);
                    const avgRoYoY = calculateYoYChange(r?.avg_ro, prevR?.avg_ro);
                    
                    return (
                      <React.Fragment key={`${shop.id}-${y}-total`}>
                        <TableCell className={`text-right ${getColorClass(grossYoY)}`}>{fmtCurrency(r?.gross)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(profitYoY)}`}>{fmtCurrency(r?.profit)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(pctYoY)}`}>{fmtPercent(r?.profit_percent)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(roCountYoY)}`}>{fmtNumber(r?.ro_count)}</TableCell>
                        <TableCell className={`text-right ${getColorClass(avgRoYoY)}`}>{fmtNumber(r?.avg_ro)}</TableCell>
                      </React.Fragment>
                    );
                  })}
                </TableRow>
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

export default HistoricalMTDTable;
