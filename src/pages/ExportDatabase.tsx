import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ExportDatabase() {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState<string>("");
  const [tableCounts, setTableCounts] = useState<any[]>([]);
  const [exportFormat, setExportFormat] = useState<"json" | "sql" | "csv">("csv");
  const [exportingTable, setExportingTable] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchTableCounts = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('export-database');
      
      if (error) throw error;
      
      setTableCounts(data.tables || []);
      toast({
        title: "Table counts loaded",
        description: `Found ${data.totalTables} tables`,
      });
    } catch (error: any) {
      toast({
        title: "Error loading tables",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const exportSingleTable = async (tableName: string, totalRecords: number, format: "json" | "sql" | "csv") => {
    setExportingTable(tableName);
    setIsExporting(true);
    setProgress(0);

    try {
      const batchSize = 1000;
      let allData: any[] = [];
      let sqlContent = "";
      let offset = 0;

      while (offset < totalRecords) {
        const { data, error } = await supabase.functions.invoke('export-database', {
          body: { 
            table: tableName,
            limit: batchSize,
            offset: offset,
            format: format
          }
        });

        if (error) throw error;

        if (format === 'sql' || format === 'csv') {
          sqlContent += data;
        } else {
          allData = allData.concat(data.data || []);
        }
        
        offset += batchSize;
        const tableProgress = Math.min(100, (offset / totalRecords) * 100);
        setProgress(tableProgress);
        setExportStatus(`Exporting ${tableName}: ${offset}/${totalRecords} records`);
      }

      // Download file
      let blob: Blob;
      let fileExtension: string;
      
      if (format === 'sql') {
        blob = new Blob([sqlContent], { type: 'text/plain' });
        fileExtension = 'sql';
      } else if (format === 'csv') {
        blob = new Blob([sqlContent], { type: 'text/csv' });
        fileExtension = 'csv';
      } else {
        blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
        fileExtension = 'json';
      }
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tableName}-export-${new Date().toISOString().split('T')[0]}.${fileExtension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Export complete",
        description: `${tableName} exported successfully as ${format.toUpperCase()}`,
      });

      setExportStatus(`${tableName} exported successfully!`);
    } catch (error: any) {
      console.error('Export error:', error);
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
      setExportStatus("Export failed: " + error.message);
    } finally {
      setIsExporting(false);
      setExportingTable(null);
    }
  };

  const exportTable = async (tableName: string, totalRecords: number) => {
    const batchSize = 1000;
    let allData: any[] = [];
    let offset = 0;

    while (offset < totalRecords) {
      const { data, error } = await supabase.functions.invoke('export-database', {
        body: { 
          table: tableName,
          limit: batchSize,
          offset: offset 
        }
      });

      if (error) throw error;

      allData = allData.concat(data.data || []);
      offset += batchSize;
      
      const tableProgress = Math.min(100, (offset / totalRecords) * 100);
      setExportStatus(`Exporting ${tableName}: ${offset}/${totalRecords} records`);
    }

    return allData;
  };

  const exportAllTables = async () => {
    setIsExporting(true);
    setProgress(0);
    
    try {
      // First get table counts
      const { data: tableInfo, error: tableError } = await supabase.functions.invoke('export-database');
      
      if (tableError) throw tableError;

      const tables = tableInfo.tables || [];
      const totalTables = tables.length;
      const exportData: any = exportFormat === 'sql' ? [] : {};

      for (let i = 0; i < tables.length; i++) {
        const table = tables[i];
        
        if (table.count === 0) {
          setProgress(((i + 1) / totalTables) * 100);
          continue;
        }
        
        setExportStatus(`Exporting ${table.table} (${table.count} records)...`);
        
        if (exportFormat === 'sql' || exportFormat === 'csv') {
          let sqlContent = "";
          let offset = 0;
          const batchSize = 1000;

          while (offset < table.count) {
            const { data, error } = await supabase.functions.invoke('export-database', {
              body: { 
                table: table.table,
                limit: batchSize,
                offset: offset,
                format: exportFormat
              }
            });

            if (error) throw error;
            sqlContent += data + '\n';
            offset += batchSize;
          }

          exportData.push({ table: table.table, sql: sqlContent });
        } else {
          const tableData = await exportTable(table.table, table.count);
          exportData[table.table] = tableData;
        }
        
        setProgress(((i + 1) / totalTables) * 100);
      }

      // Download file
      let blob: Blob;
      let fileExtension: string;
      
      if (exportFormat === 'sql' || exportFormat === 'csv') {
        blob = new Blob([exportData.map((t: any) => t.sql).join('\n')], { 
          type: exportFormat === 'csv' ? 'text/csv' : 'text/plain' 
        });
        fileExtension = exportFormat;
      } else {
        blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        fileExtension = 'json';
      }
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `database-export-${new Date().toISOString().split('T')[0]}.${fileExtension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Export complete",
        description: "Database exported successfully",
      });
      
      setExportStatus("Export completed successfully!");
    } catch (error: any) {
      console.error('Export error:', error);
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
      setExportStatus("Export failed: " + error.message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Export Database</h1>
          <p className="text-muted-foreground mt-2">
            Export all tables and data from your database
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Database Export</CardTitle>
          <CardDescription>
            Export all your database tables and data as JSON or SQL files
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4">
            <div className="flex gap-4 items-center">
              <Button onClick={fetchTableCounts} disabled={isExporting}>
                Load Table Counts
              </Button>
              <Select value={exportFormat} onValueChange={(value: "json" | "sql" | "csv") => setExportFormat(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Export format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV Format</SelectItem>
                  <SelectItem value="json">JSON Format</SelectItem>
                  <SelectItem value="sql">SQL Format</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                onClick={exportAllTables} 
                disabled={isExporting}
              >
                {isExporting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Export All Tables ({exportFormat.toUpperCase()})
                  </>
                )}
              </Button>
            </div>
          </div>

          {isExporting && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-muted-foreground">{exportStatus}</p>
            </div>
          )}

          {tableCounts.length > 0 && (
            <div className="border rounded-lg p-4 space-y-2">
              <h3 className="font-semibold">Table Summary - Export Individual Tables</h3>
              <div className="grid gap-2 text-sm">
                {tableCounts.map((table) => (
                  <div key={table.table} className="flex items-center justify-between border-b pb-2">
                    <div className="flex-1">
                      <span className="text-muted-foreground font-medium">{table.table}</span>
                      <span className="ml-2 text-xs">({table.count?.toLocaleString() || 0} records)</span>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => exportSingleTable(table.table, table.count, exportFormat)}
                      disabled={isExporting || table.count === 0}
                    >
                      {exportingTable === table.table ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3" />
                      )}
                      <span className="ml-1">Export {exportFormat.toUpperCase()}</span>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm">
            <p className="font-medium">Export Options:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li><strong>CSV Format:</strong> Download table data as CSV files for local database import</li>
              <li><strong>JSON Format:</strong> Download table data as JSON files for application use</li>
              <li><strong>SQL Format:</strong> Download INSERT statements for direct database import</li>
              <li><strong>Individual Tables:</strong> Export one table at a time using the buttons above</li>
              <li><strong>All Tables:</strong> Export all tables in a single file (may take time for large datasets)</li>
              <li>Large datasets are exported in batches of 1000 records automatically</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
