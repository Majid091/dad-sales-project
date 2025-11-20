import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy } from "lucide-react";

export const LeaderboardCard = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          WickedFile Champions Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Leaderboard rankings will be displayed here</p>
      </CardContent>
    </Card>
  );
};
