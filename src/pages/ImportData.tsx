import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Upload, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { importRepairOrdersFromCSV } from "@/scripts/importRepairOrders";

export default function ImportData() {
  const navigate = useNavigate();
  const [isImporting, setIsImporting] = useState(false);
  const [importStats, setImportStats] = useState({ inserted: 0, errors: 0 });

  const handleImportCSV = async () => {
    setIsImporting(true);
    try {
      // Fetch the CSV file from the project
      const response = await fetch('/src/data/edited_ro.csv');
      const csvContent = await response.text();
      
      const result = await importRepairOrdersFromCSV(csvContent);
      setImportStats(result);
      
      toast.success(`Import completed!`, {
        description: `Inserted: ${result.inserted}, Errors: ${result.errors}`,
        duration: 10000,
      });
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error(`Import failed: ${error.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="space-y-4">
          <Button
            onClick={() => navigate('/dashboard')}
            variant="ghost"
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-4xl font-bold mb-2">Import Repair Orders</h1>
            <p className="text-muted-foreground">
              Import repair orders data from CSV file
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>CSV Import</CardTitle>
            <CardDescription>
              Import repair orders from the edited_ro.csv file
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleImportCSV}
              disabled={isImporting}
              className="w-full"
              size="lg"
            >
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-5 w-5" />
                  Import Repair Orders
                </>
              )}
            </Button>

            {importStats.inserted > 0 && (
              <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <p className="text-green-800 dark:text-green-200 font-medium">
                  Import Results
                </p>
                <div className="mt-2 text-sm text-green-700 dark:text-green-300">
                  <p>Successfully inserted: {importStats.inserted}</p>
                  <p>Errors: {importStats.errors}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
