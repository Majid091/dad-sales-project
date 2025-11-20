export interface PartsIssueItem {
  id: string;
  location: string;
  type: 'missing_invoice' | 'invalid_po' | 'core_not_returned';
  roNumber: string;
  customer: string;
  partDescription: string;
  amount: number;
  daysOld: number;
  details: string;
}

export interface MissingInvoiceItem {
  id: string;
  location: string;
  type: 'credit_card' | 'check';
  referenceNumber: string;
  date: string;
  vendor: string;
  amount: number;
  daysOld: number;
}

export interface UncreditedReturnItem {
  id: string;
  location: string;
  roNumber: string;
  partNumber: string;
  partDescription: string;
  returnDate: string;
  amount: number;
  daysOld: number;
  vendor: string;
}

export interface QuestionableSpendItem {
  id: string;
  location: string;
  type: 'grocery' | 'hardware' | 'office_supply' | 'other';
  vendor: string;
  date: string;
  amount: number;
  daysOld: number;
  referenceNumber: string;
  description: string;
}

export interface AtRiskSummary {
  partsIssues: {
    total: number;
    count: number;
    items: PartsIssueItem[];
  };
  missingInvoices: {
    total: number;
    count: number;
    items: MissingInvoiceItem[];
  };
  uncreditedReturns: {
    total: number;
    count: number;
    items: UncreditedReturnItem[];
  };
  questionableSpends: {
    total: number;
    count: number;
    items: QuestionableSpendItem[];
  };
}
