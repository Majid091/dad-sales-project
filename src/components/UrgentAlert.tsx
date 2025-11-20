import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

interface UrgentAlertProps {
  issueCount: number;
}

export const UrgentAlert = ({ issueCount }: UrgentAlertProps) => {
  return (
    <Alert variant="destructive">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Urgent Action Required</AlertTitle>
      <AlertDescription>
        You have {issueCount} critical issues that need immediate attention
      </AlertDescription>
    </Alert>
  );
};
