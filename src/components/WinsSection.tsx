import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, FileText, Package, RotateCcw, Truck, Receipt } from "lucide-react";
import { ReactNode } from "react";

interface WinCategory {
  name: string;
  count: number;
  value: number;
  icon: string;
}

interface WinsData {
  thisWeekWins: {
    totalValue: number;
    count: number;
    categories: WinCategory[];
  };
  thisMonthWins: {
    totalValue: number;
    count: number;
    categories: WinCategory[];
  };
}

interface WinsSectionProps {
  winsData: WinsData;
}

const getIcon = (iconName: string): ReactNode => {
  const iconProps = { className: "w-4 h-4" };
  switch (iconName) {
    case "FileText": return <FileText {...iconProps} />;
    case "Package": return <Package {...iconProps} />;
    case "RotateCcw": return <RotateCcw {...iconProps} />;
    case "Truck": return <Truck {...iconProps} />;
    case "Receipt": return <Receipt {...iconProps} />;
    default: return <FileText {...iconProps} />;
  }
};

export const WinsSection = ({ winsData }: WinsSectionProps) => {
  // Add safety check to prevent crashes
  if (!winsData || !winsData.thisWeekWins || !winsData.thisMonthWins) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-status-success" />
          <h3 className="text-lg font-semibold text-foreground">Recent Wins & Recovery</h3>
        </div>
        <p className="text-muted-foreground">Loading wins data...</p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Trophy className="w-5 h-5 text-status-success" />
        <h3 className="text-lg font-semibold text-foreground">Recent Wins & Recovery</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-r from-green-50 to-white border-l-4 border-l-status-success">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-status-success">
              <Trophy className="w-4 h-4" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="text-2xl font-bold text-status-success">
                ${winsData.thisWeekWins.totalValue.toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">
                Recovered from {winsData.thisWeekWins.count} actions
              </p>
            </div>
            
            <div className="space-y-3">
              {winsData.thisWeekWins.categories.map((category, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="text-status-success">{getIcon(category.icon)}</div>
                    <span className="text-sm text-foreground">{category.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {category.count}x
                    </Badge>
                    <span className="text-sm font-medium text-status-success">
                      ${category.value.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-blue-50 to-white border-l-4 border-l-status-info">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-status-info">
              <TrendingUp className="w-4 h-4" />
              This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="text-2xl font-bold text-status-info">
                ${winsData.thisMonthWins.totalValue.toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">
                Recovered from {winsData.thisMonthWins.count} actions
              </p>
            </div>
            
            <div className="space-y-3">
              {winsData.thisMonthWins.categories.map((category, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="text-status-info">{getIcon(category.icon)}</div>
                    <span className="text-sm text-foreground">{category.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {category.count}x
                    </Badge>
                    <span className="text-sm font-medium text-status-info">
                      ${category.value.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
