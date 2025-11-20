import { AtRiskSummary, PartsIssueItem, MissingInvoiceItem, UncreditedReturnItem, QuestionableSpendItem } from '@/types/atRiskTypes';
import { supabase } from '@/integrations/supabase/client';

// Will be populated from database shops
let cachedLocations: string[] = [];

const partDescriptions = [
  'Oil Filter',
  'Air Filter',
  'Brake Pads (Front)',
  'Brake Pads (Rear)',
  'Spark Plugs',
  'Wiper Blades',
  'Battery',
  'Alternator',
  'Starter Motor',
  'Fuel Pump',
  'Timing Belt',
  'Water Pump',
  'Thermostat',
  'Radiator Hose',
  'Serpentine Belt',
  'Cabin Air Filter',
  'Oxygen Sensor',
  'Catalytic Converter Core',
  'Brake Rotor Core',
  'Alternator Core'
];

const vendors = [
  'AutoZone',
  'O\'Reilly Auto Parts',
  'NAPA Auto Parts',
  'Advance Auto Parts',
  'CarQuest',
  'RockAuto',
  'PartsGeek',
  'WorldPac'
];

const customerNames = [
  'John Smith',
  'Sarah Johnson',
  'Michael Brown',
  'Emily Davis',
  'David Wilson',
  'Jennifer Martinez',
  'Robert Taylor',
  'Lisa Anderson',
  'William Thomas',
  'Jessica Garcia'
];

// Generate Parts Issues (missing invoice, invalid PO, core not returned)
const generatePartsIssues = (locations: string[]): PartsIssueItem[] => {
  const items: PartsIssueItem[] = [];
  let totalAmount = 0;
  const targetAmount = 9475;
  
  let id = 1;
  for (const location of locations) {
    // Each location gets 2-4 issues
    const issueCount = Math.floor(Math.random() * 3) + 2;
    
    for (let i = 0; i < issueCount; i++) {
      const types: ('missing_invoice' | 'invalid_po' | 'core_not_returned')[] = [
        'missing_invoice',
        'invalid_po', 
        'core_not_returned'
      ];
      const type = types[Math.floor(Math.random() * types.length)];
      
      const remainingAmount = targetAmount - totalAmount;
      const maxAmount = remainingAmount / (locations.length - locations.indexOf(location) + 1);
      const amount = Math.floor(Math.random() * Math.min(maxAmount, 800)) + 50;
      totalAmount += amount;
      
      items.push({
        id: `PI-${id++}`,
        location,
        type,
        roNumber: `RO-${10000 + Math.floor(Math.random() * 90000)}`,
        customer: customerNames[Math.floor(Math.random() * customerNames.length)],
        partDescription: partDescriptions[Math.floor(Math.random() * partDescriptions.length)],
        amount,
        daysOld: Math.floor(Math.random() * 45) + 5,
        details: type === 'missing_invoice' 
          ? 'Part installed but not added to customer invoice'
          : type === 'invalid_po'
          ? 'Purchase order number missing or incorrect'
          : 'Core not returned to vendor within 30 days'
      });
    }
  }
  
  return items;
};

// Generate Missing Invoices/Statements
const generateMissingInvoices = (locations: string[]): MissingInvoiceItem[] => {
  const items: MissingInvoiceItem[] = [];
  let totalAmount = 0;
  const targetAmount = 3752;
  const targetCount = 41;
  
  let id = 1;
  const itemsPerLocation = Math.floor(targetCount / locations.length);
  
  for (const location of locations) {
    const count = itemsPerLocation + (Math.random() > 0.5 ? 1 : 0);
    
    for (let i = 0; i < count && items.length < targetCount; i++) {
      const type: 'credit_card' | 'check' = Math.random() > 0.5 ? 'credit_card' : 'check';
      
      const remainingAmount = targetAmount - totalAmount;
      const maxAmount = remainingAmount / (targetCount - items.length);
      const amount = Math.floor(Math.random() * Math.min(maxAmount, 300)) + 20;
      totalAmount += amount;
      
      const daysAgo = Math.floor(Math.random() * 60) + 1;
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      
      items.push({
        id: `MI-${id++}`,
        location,
        type,
        referenceNumber: type === 'credit_card' 
          ? `CC-${Math.floor(Math.random() * 900000) + 100000}`
          : `CHK-${Math.floor(Math.random() * 9000) + 1000}`,
        date: date.toLocaleDateString(),
        vendor: vendors[Math.floor(Math.random() * vendors.length)],
        amount,
        daysOld: daysAgo
      });
    }
  }
  
  return items.slice(0, targetCount);
};

// Generate Uncredited Returns
const generateUncreditedReturns = (locations: string[]): UncreditedReturnItem[] => {
  const items: UncreditedReturnItem[] = [];
  let totalAmount = 0;
  const targetAmount = 1175;
  const targetCount = 12;
  
  let id = 1;
  const itemsPerLocation = Math.floor(targetCount / locations.length);
  
  for (const location of locations) {
    if (items.length >= targetCount) break;
    
    const count = Math.min(itemsPerLocation + (Math.random() > 0.5 ? 1 : 0), targetCount - items.length);
    
    for (let i = 0; i < count; i++) {
      const remainingAmount = targetAmount - totalAmount;
      const maxAmount = remainingAmount / (targetCount - items.length);
      const amount = Math.floor(Math.random() * Math.min(maxAmount, 200)) + 30;
      totalAmount += amount;
      
      const daysAgo = Math.floor(Math.random() * 90) + 10;
      const returnDate = new Date();
      returnDate.setDate(returnDate.getDate() - daysAgo);
      
      items.push({
        id: `UR-${id++}`,
        location,
        roNumber: `RO-${10000 + Math.floor(Math.random() * 90000)}`,
        partNumber: `PN-${Math.floor(Math.random() * 90000) + 10000}`,
        partDescription: partDescriptions[Math.floor(Math.random() * partDescriptions.length)],
        returnDate: returnDate.toLocaleDateString(),
        amount,
        daysOld: daysAgo,
        vendor: vendors[Math.floor(Math.random() * vendors.length)]
      });
    }
  }
  
  return items.slice(0, targetCount);
};

// Generate Questionable Spends
const generateQuestionableSpends = (locations: string[]): QuestionableSpendItem[] => {
  const items: QuestionableSpendItem[] = [];
  let totalAmount = 0;
  const targetAmount = 3128;
  const targetCount = 18;
  
  const groceryStores = ['Walmart', 'Kroger', 'Safeway', 'Publix', 'Target'];
  const hardwareStores = ['Home Depot', 'Lowe\'s', 'Ace Hardware', 'Menards'];
  const officeSupplyStores = ['Staples', 'Office Depot', 'Amazon Business'];
  const otherStores = ['Gas Station', 'Restaurant Supply', 'Dollar General'];
  
  const creditCardTypes = ['Amex', 'Visa', 'Mastercard', 'Discover'];
  
  const spendTypes: Array<{ type: 'grocery' | 'hardware' | 'office_supply' | 'other'; stores: string[]; descriptions: string[] }> = [
    { 
      type: 'grocery', 
      stores: groceryStores,
      descriptions: ['Food items purchased', 'Beverages and snacks', 'Household supplies', 'Cleaning products']
    },
    { 
      type: 'hardware', 
      stores: hardwareStores,
      descriptions: ['Tools purchased', 'Building materials', 'Paint supplies', 'Hardware items']
    },
    { 
      type: 'office_supply', 
      stores: officeSupplyStores,
      descriptions: ['Office supplies', 'Paper products', 'Desk accessories', 'Printer supplies']
    },
    { 
      type: 'other', 
      stores: otherStores,
      descriptions: ['Miscellaneous purchase', 'Fuel purchase', 'Supplies', 'General merchandise']
    }
  ];
  
  let id = 1;
  const itemsPerLocation = Math.floor(targetCount / locations.length);
  
  for (const location of locations) {
    if (items.length >= targetCount) break;
    
    const count = Math.min(itemsPerLocation + (Math.random() > 0.5 ? 1 : 0), targetCount - items.length);
    
    for (let i = 0; i < count; i++) {
      const spendType = spendTypes[Math.floor(Math.random() * spendTypes.length)];
      const vendor = spendType.stores[Math.floor(Math.random() * spendType.stores.length)];
      const description = spendType.descriptions[Math.floor(Math.random() * spendType.descriptions.length)];
      const isCheck = Math.random() > 0.6; // 40% chance of being a check
      
      const remainingAmount = targetAmount - totalAmount;
      const maxAmount = remainingAmount / (targetCount - items.length);
      const amount = Math.floor(Math.random() * Math.min(maxAmount, 400)) + 25;
      totalAmount += amount;
      
      const daysAgo = Math.floor(Math.random() * 45) + 1;
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      
      items.push({
        id: `QS-${id++}`,
        location,
        type: spendType.type,
        vendor,
        date: date.toLocaleDateString(),
        amount,
        daysOld: daysAgo,
        referenceNumber: isCheck 
          ? `Check #${Math.floor(Math.random() * 9000) + 1000}`
          : `${creditCardTypes[Math.floor(Math.random() * creditCardTypes.length)]} *${Math.floor(Math.random() * 9000) + 1000}`,
        description
      });
    }
  }
  
  return items.slice(0, targetCount);
};

// Fetch shop names from database
const fetchLocations = async (): Promise<string[]> => {
  if (cachedLocations.length > 0) {
    return cachedLocations;
  }
  
  try {
    const { data: shops } = await supabase
      .from('tekmetric_shops')
      .select('name')
      .order('id');
    
    if (shops && shops.length > 0) {
      cachedLocations = shops.map(shop => shop.name);
      return cachedLocations;
    }
  } catch (error) {
    console.error('Error fetching shop names:', error);
  }
  
  // Fallback to generic names if database fetch fails
  return [
    'ESC Auto Group - Location 1',
    'ESC Auto Group - Location 2',
    'ESC Auto Group - Location 3',
    'ESC Auto Group - Location 4',
    'ESC Auto Group - Location 5',
    'ESC Auto Group - Location 6',
    'ESC Auto Group - Location 7',
    'ESC Auto Group - Location 8',
    'ESC Auto Group - Location 9'
  ];
};

export const getMockAtRiskData = async (): Promise<AtRiskSummary> => {
  const locations = await fetchLocations();
  
  const partsIssuesItems = generatePartsIssues(locations);
  const missingInvoicesItems = generateMissingInvoices(locations);
  const uncreditedReturnsItems = generateUncreditedReturns(locations);
  const questionableSpendsItems = generateQuestionableSpends(locations);
  
  return {
    partsIssues: {
      total: partsIssuesItems.reduce((sum, item) => sum + item.amount, 0),
      count: partsIssuesItems.length,
      items: partsIssuesItems
    },
    missingInvoices: {
      total: missingInvoicesItems.reduce((sum, item) => sum + item.amount, 0),
      count: missingInvoicesItems.length,
      items: missingInvoicesItems
    },
    uncreditedReturns: {
      total: uncreditedReturnsItems.reduce((sum, item) => sum + item.amount, 0),
      count: uncreditedReturnsItems.length,
      items: uncreditedReturnsItems
    },
    questionableSpends: {
      total: questionableSpendsItems.reduce((sum, item) => sum + item.amount, 0),
      count: questionableSpendsItems.length,
      items: questionableSpendsItems
    }
  };
};
