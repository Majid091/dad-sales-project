import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Upload, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { importSubletsOnlyFromCSV } from "@/scripts/importSubletsOnly";

export default function ImportSubletsOnly() {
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

      const stats = await importSubletsOnlyFromCSV(csvContent);
      setImportStats(stats);

      toast({
        title: "Import Complete",
        description: `Successfully imported ${stats.sublets} sublets and ${stats.subletItems} sublet items.`,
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
            <CardTitle>Import Sublets Data Only</CardTitle>
            <CardDescription>
              Import only sublets and sublet items data without affecting other tables (jobs, labor, parts, etc.)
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
                  Importing Sublets Data...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-5 w-5" />
                  Import Sublets Only
                </>
              )}
            </Button>

            {importStats && (
              <div className="mt-6 p-4 border rounded-lg bg-muted/50">
                <h3 className="font-semibold mb-3">Import Results</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Sublets:</span>
                    <span className="ml-2 font-medium">{importStats.sublets}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sublet Items:</span>
                    <span className="ml-2 font-medium">{importStats.subletItems}</span>
                  </div>
                  {importStats.errors && importStats.errors.length > 0 && (
                    <div className="col-span-2">
                      <span className="text-destructive">Errors:</span>
                      <span className="ml-2 font-medium">{importStats.errors.length}</span>
                      <div className="mt-2 text-xs max-h-40 overflow-y-auto">
                        {importStats.errors.map((error: string, idx: number) => (
                          <div key={idx} className="text-destructive">{error}</div>
                        ))}
                      </div>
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
