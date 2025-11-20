import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReactNode } from "react";

interface WinsCardProps {
  title: string;
  amount: string;
  subtitle: string;
  icon: ReactNode;
}

export const WinsCard = ({ title, amount, subtitle, icon }: WinsCardProps) => {
  return (
    <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-green-700 mb-1">{amount}</div>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  );
};
