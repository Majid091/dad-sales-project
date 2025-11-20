import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardHeader from "@/components/DashboardHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, DollarSign, Target, TrendingUp, RefreshCw, Plus, BarChart3, Clock, FileWarning, Package, FileText, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HistoricalPerformanceTab } from "@/components/HistoricalPerformanceTab";
import AgingWIPTab from "@/components/AgingWIPTab";
import SalesSuccessTab from "@/components/SalesSuccessTab";
import { QuickActionItem } from "@/components/QuickActionItem";
import { AddActionDialog } from "@/components/AddActionDialog";
import { useQuickActions } from "@/hooks/useQuickActions";
import { getMockAtRiskData } from "@/data/mockAtRiskData";
import * as Icons from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const urgentIssues = [
  {
    id: 1,
    title: "High-Value Invoice Not Scanned",
    description: "Invoice #2547 for $4,850 has been pending for 14 days without scanning",
    severity: "critical",
    daysOpen: 14,
    amount: 4850,
    icon: FileWarning,
  },
  {
    id: 2,
    title: "High-Value Invoice Not Scanned",
    description: "Invoice #2545 for $8,850 has been pending for 16 days without scanning",
    severity: "critical",
    daysOpen: 16,
    amount: 8850,
    icon: FileWarning,
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [unseenAlertCount] = useState(urgentIssues.length);
  const [showUrgentDialog, setShowUrgentDialog] = useState(false);
  const [showAddActionDialog, setShowAddActionDialog] = useState(false);
  const [editingAction, setEditingAction] = useState<{ id: string; text: string; icon: string } | null>(null);
  const [atRiskData, setAtRiskData] = useState<any>(null);
  
  useEffect(() => {
    getMockAtRiskData().then(setAtRiskData);
  }, []);
  
  const totalAtRisk = atRiskData ? (atRiskData.partsIssues.total + atRiskData.uncreditedReturns.total) : 0;
  
  const {
    actions,
    loading: actionsLoading,
    addAction,
    updateAction,
    toggleAction,
    deleteAction,
    refreshActions,
  } = useQuickActions();

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader userName="ESC Auto Group" alertCount={unseenAlertCount} />

      <div className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 gap-3 bg-transparent p-0 h-auto">
            <TabsTrigger
              value="dashboard"
              className={`h-14 font-bold text-sm rounded-lg bg-gradient-to-r from-blue-600 to-blue-500 text-white hover:opacity-90 border-0 transition-all duration-300 ${activeTab === "dashboard"
                ? "scale-105 shadow-lg ring-2 ring-blue-400 ring-offset-2"
                : "scale-95 opacity-80"
                }`}
            >
              📊 Dashboard
            </TabsTrigger>
            <TabsTrigger
              value="historical"
              className={`h-14 font-bold text-sm rounded-lg bg-gradient-to-r from-purple-600 to-purple-500 text-white hover:opacity-90 border-0 transition-all duration-300 ${activeTab === "historical"
                ? "scale-105 shadow-lg ring-2 ring-purple-400 ring-offset-2"
                : "scale-95 opacity-80"
                }`}
            >
              📈 Historical Performance
            </TabsTrigger>
            <TabsTrigger
              value="aging-wip"
              className={`h-14 font-bold text-sm rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 text-white hover:opacity-90 border-0 transition-all duration-300 ${activeTab === "aging-wip"
                ? "scale-105 shadow-lg ring-2 ring-amber-400 ring-offset-2"
                : "scale-95 opacity-80"
                }`}
            >
              ⏰ Aging WIP
            </TabsTrigger>
            <TabsTrigger
              value="sales-success"
              className={`h-14 font-bold text-sm rounded-lg bg-gradient-to-r from-green-600 to-green-500 text-white hover:opacity-90 border-0 transition-all duration-300 ${activeTab === "sales-success"
                ? "scale-105 shadow-lg ring-2 ring-green-400 ring-offset-2"
                : "scale-95 opacity-80"
                }`}
            >
              🎯 Sales Success
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {/* Urgent Action Alert */}
            <Card 
              className="border-l-4 border-l-red-500 bg-red-50 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setShowUrgentDialog(true)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    <div>
                      <h3 className="font-semibold text-red-900">Urgent Action Required</h3>
                      <p className="text-sm text-red-700">{unseenAlertCount} critical issue{unseenAlertCount !== 1 ? 's' : ''} need{unseenAlertCount === 1 ? 's' : ''} immediate attention</p>
                    </div>
                  </div>
                  <Badge className="bg-red-600 text-white hover:bg-red-700">
                    {unseenAlertCount} Issue{unseenAlertCount !== 1 ? 's' : ''}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Urgent Issues Dialog */}
            <Dialog open={showUrgentDialog} onOpenChange={setShowUrgentDialog}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-red-600">
                    <AlertTriangle className="w-5 h-5" />
                    Urgent Issues Requiring Attention
                  </DialogTitle>
                  <DialogDescription>
                    {unseenAlertCount} critical issue{unseenAlertCount !== 1 ? 's' : ''} identified that need{unseenAlertCount === 1 ? 's' : ''} immediate action
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 mt-4">
                  {urgentIssues.map((issue) => {
                    const Icon = issue.icon;
                    return (
                      <Card key={issue.id} className="border-l-4 border-l-red-500">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <div className="p-2 bg-red-100 rounded-lg">
                              <Icon className="w-6 h-6 text-red-600" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-2">
                                <h4 className="font-semibold text-foreground">{issue.title}</h4>
                                <Badge variant="destructive">Critical</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground mb-3">
                                {issue.description}
                              </p>
                              <div className="flex items-center gap-4 text-sm">
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Clock className="w-4 h-4" />
                                  <span>{issue.daysOpen} days open</span>
                                </div>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <DollarSign className="w-4 h-4" />
                                  <span className="font-semibold">${issue.amount.toLocaleString()}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </DialogContent>
            </Dialog>

            {/* Financial Impact Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card 
                className="bg-gradient-to-br from-blue-600 via-blue-500 to-purple-600 text-white hover:shadow-xl transition-shadow border-0"
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5" />
                    <h3 className="font-semibold text-lg">At Risk Now</h3>
                  </div>
                  <p className="text-sm opacity-90 mb-2">Current unresolved issues</p>
                  <div className="text-4xl font-bold mb-3">${totalAtRisk.toLocaleString()}</div>
                  
                  {atRiskData && (
                    <div className="space-y-2 mb-3">
                      <div 
                        className="flex items-center justify-between text-sm bg-white/10 hover:bg-white/20 rounded px-2 py-1 cursor-pointer transition-colors"
                        onClick={() => navigate('/at-risk-management?tab=parts-issues')}
                      >
                        <div className="flex items-center gap-1">
                          <Package className="w-4 h-4" />
                          <span>Parts Issues</span>
                        </div>
                        <span className="font-semibold">${atRiskData.partsIssues.total.toLocaleString()}</span>
                      </div>
                      <div 
                        className="flex items-center justify-between text-sm bg-white/10 hover:bg-white/20 rounded px-2 py-1 cursor-pointer transition-colors"
                        onClick={() => navigate('/at-risk-management?tab=uncredited-returns')}
                      >
                        <div className="flex items-center gap-1">
                          <RotateCcw className="w-4 h-4" />
                          <span>Uncredited Returns ({atRiskData.uncreditedReturns.count})</span>
                        </div>
                        <span className="font-semibold">${atRiskData.uncreditedReturns.total.toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                  
                  <p className="text-xs opacity-75">📅 Issues from past 30 days • Click items for details</p>
                </CardContent>
              </Card>

              <Card 
                className="bg-gradient-to-br from-orange-500 via-orange-600 to-red-500 text-white cursor-pointer hover:shadow-xl transition-shadow border-0"
                onClick={() => navigate('/at-risk-management?tab=missing-invoices')}
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-5 h-5" />
                    <h3 className="font-semibold text-lg">Missing Invoices</h3>
                  </div>
                  <p className="text-sm opacity-90 mb-2">Invoices not scanned or recorded</p>
                  <div className="text-4xl font-bold mb-3">
                    {atRiskData ? `$${atRiskData.missingInvoices.total.toLocaleString()}` : '$0'}
                  </div>
                  <p className="text-sm opacity-90 mb-2">
                    {atRiskData ? `${atRiskData.missingInvoices.count} missing documents` : '0 documents'}
                  </p>
                  <p className="text-xs opacity-75">📄 Credit card & check spends • Click for breakdown by location</p>
                </CardContent>
              </Card>

              <Card 
                className="bg-gradient-to-br from-amber-500 via-yellow-500 to-orange-500 text-white cursor-pointer hover:shadow-xl transition-shadow border-0"
                onClick={() => navigate('/at-risk-management?tab=questionable-spends')}
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5" />
                    <h3 className="font-semibold text-lg">Questionable Spends</h3>
                  </div>
                  <p className="text-sm opacity-90 mb-2">Unusual expenses requiring review</p>
                  <div className="text-4xl font-bold mb-3">
                    {atRiskData ? `$${atRiskData.questionableSpends.total.toLocaleString()}` : '$0'}
                  </div>
                  <p className="text-sm opacity-90 mb-2">
                    {atRiskData ? `${atRiskData.questionableSpends.count} transactions` : '0 transactions'}
                  </p>
                  <p className="text-sm opacity-90 mb-2">Grocery stores, hardware stores, office supplies</p>
                  <p className="text-xs opacity-75">🔍 Review needed • Click for breakdown by location</p>
                </CardContent>
              </Card>

            </div>

            {/* Quick Action Items */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-foreground">Quick Action Items</h3>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={refreshActions} disabled={actionsLoading}>
                      <RefreshCw className={`w-4 h-4 mr-2 ${actionsLoading ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                    <Button size="sm" onClick={() => setShowAddActionDialog(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Action
                    </Button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="font-semibold text-foreground">Today's Priority Actions</span>
                  </div>

                  {actionsLoading ? (
                    <p className="text-muted-foreground text-center py-4">Loading actions...</p>
                  ) : actions.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No actions yet. Click "Add Action" to create your first priority item.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {actions.map((action) => {
                        const IconComponent = (Icons as any)[action.icon] || BarChart3;
                        return (
                          <QuickActionItem
                            key={action.id}
                            icon={IconComponent}
                            text={action.text}
                            completed={action.completed}
                            onToggle={() => toggleAction(action.id)}
                            onEdit={() => {
                              setEditingAction({ id: action.id, text: action.text, icon: action.icon });
                              setShowAddActionDialog(true);
                            }}
                            onDelete={() => deleteAction(action.id)}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <AddActionDialog
              open={showAddActionDialog}
              onOpenChange={(open) => {
                setShowAddActionDialog(open);
                if (!open) setEditingAction(null);
              }}
              onAdd={addAction}
              editAction={editingAction}
              onUpdate={updateAction}
            />
          </TabsContent>

          <TabsContent value="historical">
            <HistoricalPerformanceTab />
          </TabsContent>

          <TabsContent value="aging-wip">
            <AgingWIPTab />
          </TabsContent>

          <TabsContent value="sales-success">
            <SalesSuccessTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
