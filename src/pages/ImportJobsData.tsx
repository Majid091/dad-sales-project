import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { importJobsNestedData } from "@/scripts/importJobsNestedData";

export default function ImportJobsData() {
  const [isImporting, setIsImporting] = useState(false);
  const [importStats, setImportStats] = useState<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleImportCSV = async () => {
    setIsImporting(true);
    try {
      const response = await fetch('/src/data/shop_2536_jobs.csv');
      const csvContent = await response.text();
      
      const stats = await importJobsNestedData(csvContent);
      setImportStats(stats);
      
      toast({
        title: "Import Completed",
        description: `Imported ${stats.laborInserted} labor, ${stats.partsInserted} parts, ${stats.feesInserted} fees, ${stats.discountsInserted} discounts`,
      });
    } catch (error: any) {
      console.error('Import error:', error);
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <Button
        variant="ghost"
        onClick={() => navigate('/dashboard')}
        className="mb-6"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Button>

      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Import Jobs Nested Data</CardTitle>
          <CardDescription>
            Import labor, parts, fees, and discounts from shop_2536_jobs.csv
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={handleImportCSV}
            disabled={isImporting}
            className="w-full"
          >
            <Upload className="mr-2 h-4 w-4" />
            {isImporting ? "Importing..." : "Import Jobs Data"}
          </Button>

          {importStats && (
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h3 className="font-semibold mb-2">Import Results</h3>
              <div className="space-y-1 text-sm">
                <p>Labor Items: {importStats.laborInserted}</p>
                <p>Parts: {importStats.partsInserted}</p>
                <p>Fees: {importStats.feesInserted}</p>
                <p>Discounts: {importStats.discountsInserted}</p>
                {importStats.errors?.length > 0 && (
                  <p className="text-destructive">Errors: {importStats.errors.length}</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
