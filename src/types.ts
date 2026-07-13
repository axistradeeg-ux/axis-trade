export interface Item {
  id: string;
  name: string;
  category: string;
  packaging: string;
  warehouse: string;
  retail: number;
  wholesale: number;
  stock: number;
  minStock: number;
  images?: string[];
}

export interface InvoiceItem {
  id: string;
  name: string;
  qty: number;
  price?: number;
  cost?: number;
  total: number;
  warehouse?: string;
}

export interface SaleInvoice {
  invoice: string;
  customer: string;
  date: string;
  paymentMethod: string;
  item: string; // compatibility with database format
  qty: number;
  price: number;
  total: number;
  warehouse: string;
  expenses: number;
  discount: number;
  netTotal: number;
  user: string;
  createdBy: string | null;
  timestamp?: string;
  archivedAt?: string;
}

export interface PurchaseOrder {
  po: string;
  supplier: string;
  date: string;
  paymentMethod: string;
  item: string;
  qty: number;
  cost: number;
  total: number;
  warehouse: string;
  expenses: number;
  netTotal: number;
  user: string;
  createdBy: string | null;
  timestamp?: string;
  archivedAt?: string;
}

export interface SalesReturn {
  returnInvoice: string;
  originalInvoice: string;
  customer: string;
  date: string;
  item: string;
  qty: number;
  price: number;
  total: number;
  createdBy: string | null;
}

export interface PurchaseReturn {
  returnInvoice: string;
  originalInvoice: string;
  supplier: string;
  date: string;
  item: string;
  qty: number;
  cost: number;
  total: number;
  createdBy: string | null;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  gps: string;
  assignedTo: string;
  creditLimit: number;
  createdBy: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  company: string;
  phone: string;
  address: string;
  gps: string;
  createdBy: string | null;
}

export interface Payment {
  id: string;
  type: "customer" | "supplier";
  name: string;
  invoice: string;
  po?: string;
  date: string;
  total: number;
  paid: number;
  remaining: number;
  status: "pending" | "paid";
  invoices?: string[];
  user: string | null;
}

export interface Expense {
  date: string;
  desc: string;
  amount: number;
  category: string;
  paymentMethod: string;
  createdBy: string | null;
}

export interface Warehouse {
  code: string;
  name: string;
  address: string;
}

export interface Ad {
  name: string;
  desc: string;
  price: number;
  image?: string;
  pdf?: string;
  createdBy: string | null;
}

export interface ChatMessage {
  id: string;
  sender: string;
  target: string;
  text: string;
  timestamp: string;
  read: boolean;
  image?: string | null;
  audio?: string | null;
  attachment?: string | null;
  attachmentName?: string | null;
}

export interface UserPermission {
  view_dashboard: boolean;
  view_sales: boolean;
  create_sales: boolean;
  edit_sales: boolean;
  delete_sales: boolean;
  view_purchases: boolean;
  create_purchases: boolean;
  edit_purchases: boolean;
  delete_purchases: boolean;
  view_inventory: boolean;
  edit_inventory: boolean;
  delete_inventory: boolean;
  view_customers: boolean;
  edit_customers: boolean;
  delete_customers: boolean;
  view_suppliers: boolean;
  edit_suppliers: boolean;
  delete_suppliers: boolean;
  view_expenses: boolean;
  create_expenses: boolean;
  edit_expenses: boolean;
  delete_expenses: boolean;
  view_treasury: boolean;
  edit_treasury: boolean;
  view_reports: boolean;
  manage_users: boolean;
  view_chat: boolean;
  send_chat: boolean;
  view_visits: boolean;
  view_warehouses: boolean;
  edit_warehouses: boolean;
  view_commissions: boolean;
  edit_commissions: boolean;
  view_ads: boolean;
  create_ads: boolean;
  delete_ads: boolean;
  view_archives: boolean;
  delete_archives: boolean;
  view_quotations: boolean;
  create_quotations: boolean;
  delete_quotations: boolean;
  view_transfers: boolean;
  create_transfers: boolean;
  view_stock_count: boolean;
  create_stock_count: boolean;
  view_payments: boolean;
  create_payments: boolean;
  delete_payments: boolean;
  view_sales_return: boolean;
  create_sales_return: boolean;
  view_purchase_return: boolean;
  create_purchase_return: boolean;
  view_treasury_transfer: boolean;
  create_treasury_transfer: boolean;
  view_user_performance: boolean;
  view_invoices: boolean;

  // View filtering permissions
  view_all_sales: boolean;
  view_own_sales_only: boolean;
  view_all_customers: boolean;
  view_own_customers_only: boolean;
  view_all_payments: boolean;
  view_own_payments_only: boolean;
  view_all_reports: boolean;
  view_own_reports_only: boolean;
  view_all_visits: boolean;
  view_own_visits_only: boolean;
  view_all_transfers: boolean;
  view_own_transfers_only: boolean;
  view_all_stock_counts: boolean;
  view_own_stock_counts_only: boolean;
  delete_records: boolean;
}

export interface User {
  uid: string;
  name: string;
  role: "موظف" | "مدير" | "صاحب شركة";
  email: string;
  commissionRate: number;
  permissions: UserPermission;
  avatar?: string;
  createdAt: number;
  fcmToken?: string;
}

export interface UserTargets {
  [username: string]: number;
}

export interface Transfer {
  num: string;
  date: string;
  from: string;
  to: string;
  items: number;
  by: string;
  createdBy: string | null;
}

export interface StockCount {
  num: string;
  date: string;
  warehouse: string;
  changes: number;
  note: string;
  by: string;
  details: string;
  createdBy: string | null;
}

export interface Quotation {
  num: string;
  date: string;
  validUntil: string;
  customer: string;
  items: { name: string; qty: number; price: number; total: number }[];
  total: number;
  by: string;
  createdBy: string | null;
}

export interface Visit {
  rep: string;
  customer: string;
  date: string;
  distance: number;
  status: string;
  createdBy: string | null;
}

export interface TreasuryTransfer {
  rep: string;
  amount: number;
  date: string;
  note: string;
  by: string;
}

export interface AuditLogEntry {
  timestamp: string;
  user: string;
  action: string;
  details: string;
}

export interface SystemSettings {
  companyName: string;
  companyTax: string;
  companyPhone1: string;
  companyPhone2: string;
  companyPhone3: string;
  companyAddress: string;
  companyLogo: string;
  primaryColor: string;
  secondaryColor: string;
  darkMode: boolean;
  fontSize: "small" | "medium" | "large";
  syncAuto: boolean;
  syncInterval: number;
  defaultCommissionRate: number;
  users: User[];
}
