import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Upload, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { importCompleteRepairOrdersFromCSV } from "@/scripts/importCompleteRepairOrders";

export default function ImportCompleteData() {
  const [isImporting, setIsImporting] = useState(false);
  const [importStats, setImportStats] = useState<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleImportCSV = async () => {
    try {
      setIsImporting(true);
      setImportStats(null);

      // Fetch the CSV file
      const response = await fetch('/src/data/shop_2536_repair-orders.csv');
      const csvContent = await response.text();

      const stats = await importCompleteRepairOrdersFromCSV(csvContent);
      setImportStats(stats);

      toast({
        title: "Import Complete",
        description: `Successfully imported ${stats.repairOrders} repair orders with all related data.`,
      });
    } catch (error) {
      console.error("Import error:", error);
      toast({
        title: "Import Failed",
        description: error instanceof Error ? error.message : "An error occurred during import",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Button
          variant="ghost"
          onClick={() => navigate('/dashboard')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Import Complete Repair Order Data</CardTitle>
            <CardDescription>
              Import repair orders with all related data including jobs, labor, parts, sublets, fees, discounts, and customer concerns
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleImportCSV}
              disabled={isImporting}
              size="lg"
              className="w-full"
            >
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Importing Complete Data...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-5 w-5" />
                  Import Complete CSV Data
                </>
              )}
            </Button>

            {importStats && (
              <div className="mt-6 p-4 border rounded-lg bg-muted/50">
                <h3 className="font-semibold mb-3">Import Results</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Repair Orders:</span>
                    <span className="ml-2 font-medium">{importStats.repairOrders}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Jobs:</span>
                    <span className="ml-2 font-medium">{importStats.jobs}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Labor Items:</span>
                    <span className="ml-2 font-medium">{importStats.labor}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Parts:</span>
                    <span className="ml-2 font-medium">{importStats.parts}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sublets:</span>
                    <span className="ml-2 font-medium">{importStats.sublets}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Fees:</span>
                    <span className="ml-2 font-medium">{importStats.fees}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Discounts:</span>
                    <span className="ml-2 font-medium">{importStats.discounts}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Customer Concerns:</span>
                    <span className="ml-2 font-medium">{importStats.customerConcerns}</span>
                  </div>
                  {importStats.errors > 0 && (
                    <div className="col-span-2">
                      <span className="text-destructive">Errors:</span>
                      <span className="ml-2 font-medium">{importStats.errors}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}