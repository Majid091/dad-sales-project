import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ReactNode } from "react";

interface FinancialCategory {
  name: string;
  amount: number;
  count: number;
  items: any[];
  description: string;
  icon: ReactNode;
  severity: "critical" | "warning" | "info";
}

interface FinancialBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "at-risk-now" | "monthly-risk" | "recovery-potential";
  breakdown: {
    categories: FinancialCategory[];
    total: number;
    explanation: string;
  };
  onCategoryClick: (categoryType: string) => void;
}

export const FinancialBreakdownModal = ({ 
  isOpen, 
  onClose, 
  type, 
  breakdown, 
  onCategoryClick 
}: FinancialBreakdownModalProps) => {
  const getTitle = () => {
    switch (type) {
      case "at-risk-now": return "At Risk Now - Breakdown";
      case "monthly-risk": return "Monthly Risk - Breakdown";
      case "recovery-potential": return "Recovery Potential - Breakdown";
      default: return "Financial Breakdown";
    }
  };

  const getSeverityVariant = (severity: string) => {
    switch (severity) {
      case "critical": return "destructive";
      case "warning": return "secondary";
      case "info": return "outline";
      default: return "outline";
    }
  };

  const getCategoryClickType = (categoryName: string) => {
    const name = categoryName.toLowerCase();
    if (name.includes("invoice")) return "invoices";
    if (name.includes("parts")) return "parts";
    if (name.includes("return")) return "returns";
    if (name.includes("core")) return "cores";
    if (name.includes("shipping")) return "shipping";
    if (name.includes("tax")) return "sales-tax";
    return "invoices";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{getTitle()}</DialogTitle>
          <p className="text-sm text-muted-foreground">{breakdown.explanation}</p>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-foreground">
              ${breakdown.total.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">Total Amount</p>
          </div>
          
          {breakdown.categories.map((category) => (
            <Card 
              key={category.name}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => onCategoryClick(getCategoryClickType(category.name))}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="text-brand-primary">{category.icon}</div>
                    <div>
                      <h4 className="font-medium text-foreground">{category.name}</h4>
                      <p className="text-sm text-muted-foreground">{category.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant={getSeverityVariant(category.severity)}>
                      {category.count} items
                    </Badge>
                    <span className="text-lg font-bold text-foreground">
                      ${category.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {breakdown.categories.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No categories found
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
