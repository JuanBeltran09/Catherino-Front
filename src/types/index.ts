export type DirectPaymentMethod = 'EFECTIVO' | 'TARJETA' | 'NEQUI';
export type PaymentMethod = DirectPaymentMethod | 'MIXTO';
export type InvoiceStatus = 'PENDIENTE' | 'PAGADA';
export type LayawayStatus = 'ACTIVO' | 'RETIRADO' | 'CANCELADO';
export type RecurrenceFrequency = 'SEMANAL' | 'QUINCENAL' | 'MENSUAL' | 'ANUAL';
export type DateRangePeriod = 'day' | 'month' | 'year' | 'custom';

export interface Brand {
  id: string;
  name: string;
  contactInfo: string | null;
  active: boolean;
  createdAt: string;
  _count?: { products: number; invoices: number };
}

export interface Category {
  id: string;
  name: string;
  defaultSizes: string[];
  active: boolean;
  createdAt: string;
  _count?: { products: number };
}

export interface ProductVariant {
  id: string;
  productId: string;
  size: string;
  purchasePrice: number;
  minSalePrice: number | null;
  salePrice: number | null;
  effectiveMinSalePrice: number;
  effectiveSalePrice: number;
  stock: number;
  reservedStock: number;
  sku: string | null;
  active: boolean;
}

export interface Product {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  color: string | null;
  purchasePrice: number;
  minSalePrice: number;
  salePrice: number;
  categoryId: string;
  brandId: string;
  active: boolean;
  category: Category;
  brand: Brand;
  variants: ProductVariant[];
  totalStock: number;
  totalReservedStock: number;
}

export interface PurchaseInvoiceItem {
  id: string;
  invoiceId: string;
  productVariantId: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
  productVariant: ProductVariant & {
    product: Product;
  };
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  brandId: string;
  totalAmount: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  paidAt: string | null;
  notes: string | null;
  brand: Brand;
  items: PurchaseInvoiceItem[];
}

export interface SaleItem {
  id: string;
  saleId: string;
  productVariantId: string;
  quantity: number;
  unitSalePrice: number;
  unitCost: number;
  subtotal: number;
  profit: number;
  productVariant: ProductVariant & {
    product: Product;
  };
}

export interface PaymentSplitInput {
  amount: number;
  paymentMethod: DirectPaymentMethod;
  nequiAccount?: string;
}

export interface SalePayment {
  id: string;
  amount: number;
  paymentMethod: PaymentMethod;
  nequiAccount: string | null;
}

export interface NequiSettlement {
  status: 'SETTLED' | 'PARTIAL' | 'PENDING';
  settledAmount: number;
  totalNequiAmount: number;
}

export interface NequiAccountBalance {
  account: string;
  totalReceived: number;
  totalExpenses: number;
  totalTransferredToCash: number;
  pendingBalance: number;
}

export interface Sale {
  id: string;
  saleDate: string;
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
  paymentMethod: PaymentMethod;
  nequiAccount: string | null;
  layawayId: string | null;
  notes: string | null;
  cancelled: boolean;
  cancelledAt: string | null;
  layaway?: { id: string; customerName: string } | null;
  payments?: SalePayment[];
  nequiSettlement?: NequiSettlement | null;
  items: SaleItem[];
}

export interface LayawayItem {
  id: string;
  layawayId: string;
  productVariantId: string;
  quantity: number;
  agreedUnitPrice: number;
  unitCostSnapshot: number;
  productVariant: ProductVariant & {
    product: Product;
  };
}

export interface LayawayPayment {
  id: string;
  layawayId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  nequiAccount: string | null;
  paidAt: string;
  notes: string | null;
}

export interface Layaway {
  id: string;
  customerName: string;
  customerPhone: string | null;
  totalAmount: number;
  paidAmount: number;
  pendingBalance: number;
  status: LayawayStatus;
  expiresAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  refunded: boolean;
  refundedAmount: number;
  refundMethod: PaymentMethod | null;
  refundNequiAccount: string | null;
  refundedAt: string | null;
  notes: string | null;
  createdAt: string;
  items: LayawayItem[];
  payments: LayawayPayment[];
  sale?: { id: string; saleDate: string } | null;
}

export interface LayawaySummary {
  activeCount: number;
  totalHeldAmount: number;
  totalPendingBalance: number;
  totalReservedItems: number;
  heldByPaymentMethod: Record<DirectPaymentMethod, number>;
}

export interface Expense {
  id: string;
  concept: string;
  category: string;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  nequiAccount: string | null;
  templateId: string | null;
  periodKey: string | null;
  notes: string | null;
  template?: { id: string; name: string; frequency: RecurrenceFrequency } | null;
}

export interface RecurringExpenseStatus {
  id: string;
  name: string;
  category: string;
  estimatedAmount: number;
  frequency: RecurrenceFrequency;
  dueDay: number | null;
  active: boolean;
  createdAt: string;
  currentPeriodKey: string;
  paidInPeriod: boolean;
  paidExpense: Expense | null;
  nextPeriodLabel: string;
  unpaidPreviousPeriods: string[];
}

export interface CashTransfer {
  id: string;
  amount: number;
  fromMethod: PaymentMethod;
  fromNequiAccount: string | null;
  toMethod: PaymentMethod;
  toNequiAccount: string | null;
  date: string;
  notes: string | null;
}

export interface FinanceSummaryReport {
  range: { start: string; end: string };
  accrued: {
    salesCount: number;
    directSalesAmount: number;
    withdrawnLayawaysAmount: number;
    totalSalesAmount: number;
    totalCostOfGoodsSold: number;
    grossProfit: number;
    grossMarginPct: number;
    totalExpenses: number;
    netProfit: number;
  };
  cashFlow: {
    directSalesCashIn: number;
    totalCashIn: number;
    expensesCashOut: number;
    totalCashOut: number;
    netCashFlow: number;
    byPaymentMethod: Record<DirectPaymentMethod, number>;
    expensesByPaymentMethod: Record<DirectPaymentMethod, number>;
    byNequiAccount: Array<{
      account: string;
      total: number;
    }>;
    expensesByNequiAccount: Array<{
      account: string;
      total: number;
    }>;
    totalTransferredToCash?: number;
    transfers?: CashTransfer[];
  };
  layawaysFlow: {
    paymentsIn: number;
    refundsOut: number;
    netLayawayFlow: number;
    byPaymentMethod: Record<DirectPaymentMethod, number>;
    byNequiAccount: Array<{
      account: string;
      total: number;
    }>;
  };
  layawaysControl: {
    activeCount: number;
    heldAmount: number;
    pendingBalance: number;
    reservedItemsCount: number;
  };
  trend: Array<{
    label: string;
    accruedSales: number;
    grossProfit: number;
    cashIn: number;
    expenses: number;
  }>;
  topProducts: Array<{
    productId: string;
    name: string;
    code: string | null;
    brandName: string;
    unitsSold: number;
    revenue: number;
    profit: number;
  }>;
}

export interface DashboardData {
  today: {
    cashSales: number;
    cashExpenses: number;
    cashOnHand: number;
    accruedSales: number;
    salesCount: number;
    grossProfit: number;
    cashIn: number;
    netCashFlow: number;
  };
  month: {
    accruedSales: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    trend: FinanceSummaryReport['trend'];
    topProducts: FinanceSummaryReport['topProducts'];
  };
  layawaysControl: FinanceSummaryReport['layawaysControl'];
  inventory: {
    totalProducts: number;
    totalUnits: number;
    inventoryValueAtCost: number;
    inventoryValueAtSale: number;
    alertsCount: number;
    alerts: Array<{
      productId: string;
      variantId: string;
      productName: string;
      brandName: string;
      size: string;
      stock: number;
      level: 'OUT' | 'CRITICAL' | 'LOW';
    }>;
  };
  pendingInvoices: Array<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    dueDate: string;
    status: InvoiceStatus;
    brand: { name: string };
  }>;
  recentSales: Array<{
    id: string;
    saleDate: string;
    totalAmount: number;
    totalProfit: number;
    paymentMethod: PaymentMethod;
    nequiAccount: string | null;
    fromLayawayCustomer: string | null;
    itemsSummary: string;
  }>;
}

export interface AdminUser {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  mfaEnabled: boolean;
  mfaConfirmedAt?: string | null;
  lastLoginAt?: string | null;
  invitePending?: boolean;
  inviteExpiresAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface MfaEnrollmentResponse {
  requires2Fa?: false;
  requiresMfaSetup?: true;
  enrollmentToken: string;
  qrDataUrl: string;
  manualSetupKey: string;
  recoveryCodes: string[];
  expiresIn: number;
}

export interface LoginChallengeResponse {
  requires2Fa: true;
  requiresMfaSetup: false;
  tempToken: string;
  expiresIn: number;
}

export type AdminLoginResponse = LoginChallengeResponse | MfaEnrollmentResponse;

export interface AdminSessionResponse {
  accessToken: string;
  expiresIn: number;
  user: AdminUser;
}

export interface AdminInviteResponse {
  admin: AdminUser;
  activationCode: string;
  expiresAt: string;
}
