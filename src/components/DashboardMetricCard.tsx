import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface DashboardMetricCardProps {
  title: string;
  subtitle: string;
  amount: string;
  description: string;
  actionText: string;
  icon: LucideIcon;
  variant: "at-risk" | "trending-risk" | "recovery";
  onClick?: () => void;
}

export const DashboardMetricCard = ({
  title,
  subtitle,
  amount,
  description,
  actionText,
  icon: Icon,
  variant,
  onClick
}: DashboardMetricCardProps) => {
  const getVariantStyles = () => {
    switch (variant) {
      case "at-risk":
        return "border-blue-500 bg-gradient-to-br from-blue-50 to-purple-50";
      case "trending-risk":
        return "border-orange-500 bg-gradient-to-br from-orange-50 to-yellow-50";
      case "recovery":
        return "border-green-500 bg-gradient-to-br from-green-50 to-emerald-50";
    }
  };

  return (
    <Card className={`cursor-pointer hover:shadow-lg transition-shadow ${getVariantStyles()}`} onClick={onClick}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="w-5 h-5" />
          {title}
        </CardTitle>
        <CardDescription>{subtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-2">{amount}</div>
        <p className="text-sm text-muted-foreground mb-2">{description}</p>
        <p className="text-xs text-muted-foreground">{actionText}</p>
      </CardContent>
    </Card>
  );
};
