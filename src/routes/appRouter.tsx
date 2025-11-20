import { lazy } from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
const Auth = lazy(() => import('@/pages/Auth'));
const AtRiskManagement = lazy(() => import('@/pages/AtRiskManagement'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Index = lazy(() => import('@/pages/Index'));
const LocationPerformance = lazy(() => import('@/pages/LocationPerformance'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const SyncData = lazy(() => import('@/pages/SyncData'));
const UpdateRepairOrderFields = lazy(() => import('@/pages/UpdateRepairOrderFields'));
const ImportData = lazy(() => import('@/pages/ImportData'));
const ImportCompleteData = lazy(() => import('@/pages/ImportCompleteData'));
const ImportJobsData = lazy(() => import('@/pages/ImportJobsData'));
const ImportSubletsOnly = lazy(() => import('@/pages/ImportSubletsOnly'));
const ExportDatabase = lazy(() => import('@/pages/ExportDatabase'));
const WIPTest = lazy(() => import('@/pages/WIPTest'));
const RepairOrderMetrics = lazy(() => import('@/pages/RepairOrderMetrics'));
const YearlyPerformance = lazy(() => import('@/pages/YearlyPerformance'));

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const AppRouter = () => {
  return (
    <BrowserRouter future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}>
      <Routes>
        <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} />
        <Route path="/" element={<Index />} />
        <Route path="/landing" element={<Index />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/location/:locationName" element={<ProtectedRoute><LocationPerformance /></ProtectedRoute>} />
        <Route path="/at-risk" element={<ProtectedRoute><AtRiskManagement /></ProtectedRoute>} />
        <Route path="/at-risk/:state" element={<ProtectedRoute><AtRiskManagement /></ProtectedRoute>} />
        <Route path="/at-risk-management" element={<ProtectedRoute><AtRiskManagement /></ProtectedRoute>} />
        <Route path="/wip-test" element={<ProtectedRoute><WIPTest /></ProtectedRoute>} />
        <Route path="/sync" element={<ProtectedRoute><SyncData /></ProtectedRoute>} />
        <Route path="/update-repair-order-fields" element={<ProtectedRoute><UpdateRepairOrderFields /></ProtectedRoute>} />
        <Route path="/import" element={<ProtectedRoute><ImportData /></ProtectedRoute>} />
        <Route path="/import-complete" element={<ProtectedRoute><ImportCompleteData /></ProtectedRoute>} />
        <Route path="/import-jobs" element={<ProtectedRoute><ImportJobsData /></ProtectedRoute>} />
        <Route path="/import-sublets" element={<ProtectedRoute><ImportSubletsOnly /></ProtectedRoute>} />
        <Route path="/export-database" element={<ProtectedRoute><ExportDatabase /></ProtectedRoute>} />
        <Route path="/repair-order-metrics" element={<ProtectedRoute><RepairOrderMetrics /></ProtectedRoute>} />
        <Route path="/yearly-performance" element={<ProtectedRoute><YearlyPerformance /></ProtectedRoute>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter;