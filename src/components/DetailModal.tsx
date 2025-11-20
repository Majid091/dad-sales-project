import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  items: Array<{
    id: string;
    title: string;
    amount: number;
    date: string;
    status: "critical" | "warning" | "info";
    description: string;
    locationId: string;
  }>;
  locations: Array<{
    id: string;
    name: string;
  }>;
  type: "invoices" | "parts" | "returns" | "cores" | "shipping";
}

export const DetailModal = ({ 
  isOpen, 
  onClose, 
  title, 
  items, 
  locations, 
  type 
}: DetailModalProps) => {
  const getStatusVariant = (status: string) => {
    switch (status) {
      case "critical": return "destructive";
      case "warning": return "secondary";
      case "info": return "outline";
      default: return "outline";
    }
  };

  const getLocationName = (locationId: string) => {
    const location = locations.find(loc => loc.id === locationId);
    return location?.name || "Unknown Location";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground">{item.title}</h4>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant={getStatusVariant(item.status)}>
                      {item.status}
                    </Badge>
                    <span className="text-lg font-bold text-foreground">
                      ${item.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
                
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                  <span>{getLocationName(item.locationId)}</span>
                  <span>{item.date}</span>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {items.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No items found
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
