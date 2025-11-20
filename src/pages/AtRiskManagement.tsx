import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Package, FileText, RotateCcw, AlertCircle, MessageSquare, Calendar as CalendarIcon } from "lucide-react";
import { getMockAtRiskData } from "@/data/mockAtRiskData";
import { AtRiskSummary, PartsIssueItem, MissingInvoiceItem, UncreditedReturnItem, QuestionableSpendItem } from "@/types/atRiskTypes";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, parseISO, isWithinInterval } from "date-fns";
import { cn } from "@/lib/utils";

const AtRiskManagement = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'parts-issues';
  const [activeTab, setActiveTab] = useState(tabParam);
  const [atRiskData, setAtRiskData] = useState<AtRiskSummary | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [dateRange, setDateRange] = useState<string>("this-month");
  const [customFromDate, setCustomFromDate] = useState<Date | undefined>(undefined);
  const [customToDate, setCustomToDate] = useState<Date | undefined>(undefined);
  
  useEffect(() => {
    getMockAtRiskData().then(setAtRiskData);
  }, []);

  useEffect(() => {
    setActiveTab(tabParam);
  }, [tabParam]);

  useEffect(() => {
    // Reset selected items when tab changes
    setSelectedItems(new Set());
  }, [activeTab]);
  
  if (!atRiskData) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Get unique locations
  const locations = Array.from(new Set([
    ...atRiskData.partsIssues.items.map(item => item.location),
    ...atRiskData.missingInvoices.items.map(item => item.location),
    ...atRiskData.uncreditedReturns.items.map(item => item.location)
  ])).sort();

  // Get date range based on selection
  const getDateRangeFilter = (): { from: Date; to: Date } | null => {
    const now = new Date();
    
    switch (dateRange) {
      case "last-week":
        const lastWeekStart = startOfWeek(subDays(now, 7));
        const lastWeekEnd = endOfWeek(subDays(now, 7));
        return { from: lastWeekStart, to: lastWeekEnd };
      
      case "this-month":
        return { from: startOfMonth(now), to: endOfMonth(now) };
      
      case "last-month":
        const lastMonth = subMonths(now, 1);
        return { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
      
      case "custom":
        if (customFromDate && customToDate) {
          return { from: customFromDate, to: customToDate };
        }
        return null;
      
      default:
        return null;
    }
  };

  // Filter items by location
  const filterByLocation = <T extends { location: string }>(items: T[]): T[] => {
    if (selectedLocation === "all") return items;
    return items.filter(item => item.location === selectedLocation);
  };

  // Filter items by date - using daysOld to calculate the date
  const filterByDate = <T extends { daysOld: number }>(items: T[]): T[] => {
    const range = getDateRangeFilter();
    if (!range) return items;
    
    const now = new Date();
    return items.filter(item => {
      // Calculate the date when the issue occurred
      const issueDate = subDays(now, item.daysOld);
      return isWithinInterval(issueDate, { start: range.from, end: range.to });
    });
  };

  const filteredPartsIssues = filterByDate(filterByLocation(atRiskData.partsIssues.items));
  const filteredMissingInvoices = filterByDate(filterByLocation(atRiskData.missingInvoices.items));
  const filteredUncreditedReturns = filterByDate(filterByLocation(atRiskData.uncreditedReturns.items));
  const filteredQuestionableSpends = filterByDate(filterByLocation(atRiskData.questionableSpends.items));

  // Initialize selected items when opening dialog
  const handleOpenMessageDialog = () => {
    let items: Set<string>;
    if (activeTab === 'parts-issues') {
      items = new Set(filteredPartsIssues.map(item => item.id));
    } else if (activeTab === 'missing-invoices') {
      items = new Set(filteredMissingInvoices.map(item => item.id));
    } else if (activeTab === 'questionable-spends') {
      items = new Set(filteredQuestionableSpends.map(item => item.id));
    } else {
      items = new Set(filteredUncreditedReturns.map(item => item.id));
    }
    setSelectedItems(items);
    setShowMessageDialog(true);
  };

  const toggleItem = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  // Generate message text for a specific location
  const generateMessageForLocation = (location: string) => {
    let message = "";
    
    if (activeTab === 'parts-issues') {
      const items = atRiskData.partsIssues.items
        .filter(item => item.location === location && selectedItems.has(item.id));
      if (items.length === 0) return "";
      
      message = `Hi Team at ${location},\n\nPlease address the following parts issues:\n\n`;
      items.forEach((item, index) => {
        const action = item.type === 'core_not_returned' 
          ? 'Return core for' 
          : item.type === 'missing_invoice'
          ? 'Upload invoice for'
          : 'Verify PO for';
        message += `${index + 1}. ${action} RO #${item.roNumber} - ${item.partDescription} ($${item.amount.toLocaleString()}) - ${item.daysOld} days old\n`;
      });
      message += `\nTotal Value: $${items.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}\n\nThank you!`;
    } 
    else if (activeTab === 'missing-invoices') {
      const items = atRiskData.missingInvoices.items
        .filter(item => item.location === location && selectedItems.has(item.id));
      if (items.length === 0) return "";
      
      message = `Hi Team at ${location},\n\nPlease upload the following missing invoices:\n\n`;
      items.forEach((item, index) => {
        const type = item.type === 'credit_card' ? 'Credit Card' : 'Check';
        message += `${index + 1}. ${type} - Ref #${item.referenceNumber} - ${item.vendor} - $${item.amount.toLocaleString()} - ${item.date} (${item.daysOld} days old)\n`;
      });
      message += `\nTotal Value: $${items.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}\n\nThank you!`;
    }
    else if (activeTab === 'uncredited-returns') {
      const items = atRiskData.uncreditedReturns.items
        .filter(item => item.location === location && selectedItems.has(item.id));
      if (items.length === 0) return "";
      
      message = `Hi Team at ${location},\n\nPlease check on the following uncredited returns:\n\n`;
      items.forEach((item, index) => {
        message += `${index + 1}. RO #${item.roNumber} - Part #${item.partNumber} - ${item.partDescription} - ${item.vendor} - $${item.amount.toLocaleString()} - Returned ${item.returnDate} (${item.daysOld} days ago)\n`;
      });
      message += `\nTotal Value: $${items.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}\n\nThank you!`;
    }
    else if (activeTab === 'questionable-spends') {
      const items = atRiskData.questionableSpends.items
        .filter(item => item.location === location && selectedItems.has(item.id));
      if (items.length === 0) return "";
      
      message = `Hi Team at ${location},\n\nPlease review the following questionable spends:\n\n`;
      items.forEach((item, index) => {
        message += `${index + 1}. ${item.referenceNumber} - ${item.vendor} - ${item.description} - $${item.amount.toLocaleString()} - ${item.date} (${item.daysOld} days ago)\n`;
      });
      message += `\nTotal Value: $${items.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}\n\nPlease verify these expenses and provide documentation if needed.\n\nThank you!`;
    }

    return message;
  };

  // Generate messages - one per location if "all" selected, otherwise one for selected location
  const generateMessages = (): { location: string; message: string }[] => {
    if (selectedLocation === "all") {
      // Generate separate message for each location with issues
      return locations
        .map(location => ({
          location,
          message: generateMessageForLocation(location)
        }))
        .filter(item => item.message !== "");
    } else {
      // Single location
      const message = generateMessageForLocation(selectedLocation);
      return message ? [{ location: selectedLocation, message }] : [];
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'missing_invoice':
        return 'Missing Invoice';
      case 'invalid_po':
        return 'Invalid PO';
      case 'core_not_returned':
        return 'Core Not Returned';
      default:
        return type;
    }
  };

  const getTypeBadgeVariant = (type: string) => {
    switch (type) {
      case 'missing_invoice':
        return 'destructive';
      case 'invalid_po':
        return 'secondary';
      case 'core_not_returned':
        return 'default';
      default:
        return 'default';
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">At-Risk Management</h1>
            <p className="text-muted-foreground">
              {activeTab === 'parts-issues' && 'Parts issues across all locations'}
              {activeTab === 'missing-invoices' && 'Missing invoices and statements'}
              {activeTab === 'uncredited-returns' && 'Uncredited returns pending credit'}
              {activeTab === 'questionable-spends' && 'Unusual expenses requiring review'}
            </p>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Location:</label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-[200px] bg-background">
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location} value={location}>
                      {location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Date Range:</label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[180px] bg-background">
                  <SelectValue placeholder="Select range" />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  <SelectItem value="last-week">Last Week</SelectItem>
                  <SelectItem value="this-month">This Month</SelectItem>
                  <SelectItem value="last-month">Last Month</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateRange === "custom" && (
              <>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">From:</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-[160px] justify-start text-left font-normal bg-background",
                          !customFromDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customFromDate ? format(customFromDate, "PP") : "Pick date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-background z-50" align="start">
                      <Calendar
                        mode="single"
                        selected={customFromDate}
                        onSelect={setCustomFromDate}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">To:</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-[160px] justify-start text-left font-normal bg-background",
                          !customToDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customToDate ? format(customToDate, "PP") : "Pick date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-background z-50" align="start">
                      <Calendar
                        mode="single"
                        selected={customToDate}
                        onSelect={setCustomToDate}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}
            
            <Button 
              onClick={handleOpenMessageDialog}
              className="bg-blue-600 hover:bg-blue-700 ml-auto"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Message Now
            </Button>
          </div>
        </div>

        {/* Summary Card - Show only selected category */}
        {activeTab === 'parts-issues' && (
          <Card className="border-l-4 border-l-blue-500 bg-blue-50 dark:bg-blue-950">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <Package className="w-6 h-6 text-blue-600" />
                <h3 className="font-semibold text-lg">Parts Issues</h3>
              </div>
              <div className="text-3xl font-bold text-blue-600 mb-1">
                ${filteredPartsIssues.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">
                {filteredPartsIssues.length} items {selectedLocation !== "all" ? `at ${selectedLocation}` : 'across all locations'}
              </p>
            </CardContent>
          </Card>
        )}

        {activeTab === 'missing-invoices' && (
          <Card className="border-l-4 border-l-orange-500 bg-orange-50 dark:bg-orange-950">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <FileText className="w-6 h-6 text-orange-600" />
                <h3 className="font-semibold text-lg">Missing Invoices</h3>
              </div>
              <div className="text-3xl font-bold text-orange-600 mb-1">
                ${filteredMissingInvoices.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">
                {filteredMissingInvoices.length} missing documents {selectedLocation !== "all" ? `at ${selectedLocation}` : 'across all locations'}
              </p>
            </CardContent>
          </Card>
        )}

        {activeTab === 'uncredited-returns' && (
          <Card className="border-l-4 border-l-purple-500 bg-purple-50 dark:bg-purple-950">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <RotateCcw className="w-6 h-6 text-purple-600" />
                <h3 className="font-semibold text-lg">Uncredited Returns</h3>
              </div>
              <div className="text-3xl font-bold text-purple-600 mb-1">
                ${filteredUncreditedReturns.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">
                {filteredUncreditedReturns.length} pending credits {selectedLocation !== "all" ? `at ${selectedLocation}` : 'across all locations'}
              </p>
            </CardContent>
          </Card>
        )}

        {activeTab === 'questionable-spends' && (
          <Card className="border-l-4 border-l-amber-500 bg-amber-50 dark:bg-amber-950">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-2">
                <AlertCircle className="w-6 h-6 text-amber-600" />
                <h3 className="font-semibold text-lg">Questionable Spends</h3>
              </div>
              <div className="text-3xl font-bold text-amber-600 mb-1">
                ${filteredQuestionableSpends.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">
                {filteredQuestionableSpends.length} transactions {selectedLocation !== "all" ? `at ${selectedLocation}` : 'across all locations'}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Detailed Table - Show only selected category */}
        <Card>
          <CardHeader>
            <CardTitle>
              {activeTab === 'parts-issues' && 'Parts Issues Details'}
              {activeTab === 'missing-invoices' && 'Missing Invoices Details'}
              {activeTab === 'uncredited-returns' && 'Uncredited Returns Details'}
              {activeTab === 'questionable-spends' && 'Questionable Spends Details'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Parts Issues Table */}
            {activeTab === 'parts-issues' && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>RO Number</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Part Description</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Days Old</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPartsIssues.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                          No parts issues found for this location
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPartsIssues.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.id}</TableCell>
                          <TableCell>{item.location}</TableCell>
                          <TableCell>
                            <Badge variant={getTypeBadgeVariant(item.type) as any}>
                              {getTypeLabel(item.type)}
                            </Badge>
                          </TableCell>
                          <TableCell>{item.roNumber}</TableCell>
                          <TableCell>{item.customer}</TableCell>
                          <TableCell>{item.partDescription}</TableCell>
                          <TableCell className="font-semibold text-red-600">
                            ${item.amount.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={item.daysOld > 30 ? "destructive" : "secondary"}>
                              {item.daysOld} days
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {item.details}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Missing Invoices Table */}
            {activeTab === 'missing-invoices' && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Reference #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Days Old</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMissingInvoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                          No missing invoices found for this location
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMissingInvoices.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.id}</TableCell>
                          <TableCell>{item.location}</TableCell>
                          <TableCell>
                            <Badge variant={item.type === 'credit_card' ? 'default' : 'secondary'}>
                              {item.type === 'credit_card' ? 'Credit Card' : 'Check'}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {item.referenceNumber}
                          </TableCell>
                          <TableCell>{item.date}</TableCell>
                          <TableCell>{item.vendor}</TableCell>
                          <TableCell className="font-semibold text-orange-600">
                            ${item.amount.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={item.daysOld > 45 ? "destructive" : "secondary"}>
                              {item.daysOld} days
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Uncredited Returns Table */}
            {activeTab === 'uncredited-returns' && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>RO Number</TableHead>
                      <TableHead>Part Number</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Return Date</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Days Old</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUncreditedReturns.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                          No uncredited returns found for this location
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUncreditedReturns.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.id}</TableCell>
                          <TableCell>{item.location}</TableCell>
                          <TableCell>{item.roNumber}</TableCell>
                          <TableCell className="font-mono text-sm">
                            {item.partNumber}
                          </TableCell>
                          <TableCell>{item.partDescription}</TableCell>
                          <TableCell>{item.returnDate}</TableCell>
                          <TableCell>{item.vendor}</TableCell>
                          <TableCell className="font-semibold text-purple-600">
                            ${item.amount.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={item.daysOld > 60 ? "destructive" : "secondary"}>
                              {item.daysOld} days
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Questionable Spends Table */}
            {activeTab === 'questionable-spends' && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Days Old</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredQuestionableSpends.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                          No questionable spends found for this location
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredQuestionableSpends.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.id}</TableCell>
                          <TableCell>{item.location}</TableCell>
                          <TableCell>
                            <Badge variant={
                              item.type === 'grocery' ? 'default' : 
                              item.type === 'hardware' ? 'secondary' : 
                              item.type === 'office_supply' ? 'outline' : 
                              'default'
                            }>
                              {item.type === 'grocery' ? 'Grocery' : 
                               item.type === 'hardware' ? 'Hardware' : 
                               item.type === 'office_supply' ? 'Office Supply' : 
                               'Other'}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {item.referenceNumber}
                          </TableCell>
                          <TableCell>{item.vendor}</TableCell>
                          <TableCell>{item.date}</TableCell>
                          <TableCell className="font-semibold text-amber-600">
                            ${item.amount.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={item.daysOld > 30 ? "destructive" : "secondary"}>
                              {item.daysOld} days
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {item.description}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Message Dialog */}
        <Dialog open={showMessageDialog} onOpenChange={setShowMessageDialog}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Message Manager</DialogTitle>
              <DialogDescription>
                Select items to include in the message. Uncheck any items you want to temporarily exclude.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              <div className="border rounded-lg p-4 bg-muted/50">
                <h4 className="font-semibold mb-2">Items to Include:</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {activeTab === 'parts-issues' && filteredPartsIssues.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 hover:bg-muted rounded">
                      <Checkbox
                        checked={selectedItems.has(item.id)}
                        onCheckedChange={() => toggleItem(item.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium">RO #{item.roNumber} - {item.partDescription}</p>
                        <p className="text-muted-foreground">{item.location} • ${item.amount.toLocaleString()} • {item.daysOld} days old</p>
                      </div>
                    </div>
                  ))}
                  {activeTab === 'missing-invoices' && filteredMissingInvoices.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 hover:bg-muted rounded">
                      <Checkbox
                        checked={selectedItems.has(item.id)}
                        onCheckedChange={() => toggleItem(item.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium">{item.type === 'credit_card' ? 'Credit Card' : 'Check'} - Ref #{item.referenceNumber}</p>
                        <p className="text-muted-foreground">{item.location} • {item.vendor} • ${item.amount.toLocaleString()} • {item.date}</p>
                      </div>
                    </div>
                  ))}
                  {activeTab === 'uncredited-returns' && filteredUncreditedReturns.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 hover:bg-muted rounded">
                      <Checkbox
                        checked={selectedItems.has(item.id)}
                        onCheckedChange={() => toggleItem(item.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium">RO #{item.roNumber} - Part #{item.partNumber}</p>
                        <p className="text-muted-foreground">{item.location} • {item.vendor} • ${item.amount.toLocaleString()} • {item.returnDate}</p>
                      </div>
                    </div>
                  ))}
                  {activeTab === 'questionable-spends' && filteredQuestionableSpends.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 p-2 hover:bg-muted rounded">
                      <Checkbox
                        checked={selectedItems.has(item.id)}
                        onCheckedChange={() => toggleItem(item.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 text-sm">
                        <p className="font-medium">{item.referenceNumber} - {item.vendor}</p>
                        <p className="text-muted-foreground">{item.location} • {item.description} • ${item.amount.toLocaleString()} • {item.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <h4 className="font-semibold mb-2">
                  {selectedLocation === "all" ? "Messages by Location:" : "Message Preview:"}
                </h4>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {generateMessages().map((item, index) => (
                    <div key={item.location} className="space-y-2">
                      {selectedLocation === "all" && (
                        <div className="font-semibold text-sm text-primary border-b pb-1">
                          {item.location}
                        </div>
                      )}
                      <pre className="text-sm whitespace-pre-wrap bg-muted p-3 rounded">
                        {item.message}
                      </pre>
                      {selectedLocation === "all" && index < generateMessages().length - 1 && (
                        <div className="border-t my-2"></div>
                      )}
                    </div>
                  ))}
                  {generateMessages().length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No items selected to generate messages.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowMessageDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => {
                    // Copy all messages to clipboard
                    const allMessages = generateMessages()
                      .map(item => `${'='.repeat(50)}\n${item.location}\n${'='.repeat(50)}\n\n${item.message}`)
                      .join('\n\n\n');
                    navigator.clipboard.writeText(allMessages);
                    setShowMessageDialog(false);
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={generateMessages().length === 0}
                >
                  Copy {selectedLocation === "all" ? "All Messages" : "Message"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Info Alert */}
        <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                  About This Data
                </h4>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  This data represents mock information for demonstration purposes. In production, 
                  this would pull from your Wicked File API integration showing real-time parts issues, 
                  missing invoices, and uncredited returns across all your locations.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AtRiskManagement;
