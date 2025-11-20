import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense } from "react";
import AppRouter from "@/routes/appRouter";
import Spinners from "@/services/spinner/spinner";
import { AuthProvider } from "@/contexts/AuthContext";
import SyncStatusNotification from "@/components/SyncStatusNotification";


const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <SyncStatusNotification />
        <Suspense fallback={<Spinners />}>
          <AppRouter />
        </Suspense>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
