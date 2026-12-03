export type TransactionType = 'INCOME' | 'EXPENSE';
export type PaymentMethod = 'PIX' | 'DEBIT' | 'CREDIT' | 'TRANSFER' | 'CASH';
export type AccountType = 'CHECKING' | 'CREDIT_CARD' | 'INVESTMENT' | 'CASH';

export type CategoryId =
  | 'food'
  | 'transport'
  | 'entertainment'
  | 'bills'
  | 'shopping'
  | 'salary'
  | 'others';

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  color: string;
  bank?: string;
  icon?: string;
  initialBalance: number;
  isActive: boolean;
  updatedAt: string;
  isDeleted?: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId?: string;
  title: string;
  amount: number;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  category: CategoryId;
  bankName: string;
  note?: string;
  installmentGroupId?: string;
  installmentNumber?: number;
  installmentTotal?: number;
  installmentTotalAmount?: number;
  timestamp: number;
  dateIso: string;
  isBusiness: boolean;
  updatedAt: string;
}

export interface NotificationPreferences {
  alert_installments_enabled: boolean;
  alert_limit_enabled: boolean;
  limit_alert_threshold: number;
  local_push_enabled: boolean;
  updated_at?: string;
}

export type AppAlertKind =
  | 'INSTALLMENT_PROGRESS'
  | 'BUDGET_LIMIT_WARNING'
  | 'BUDGET_LIMIT_EXCEEDED';

export type AppAlertSeverity = 'info' | 'warning' | 'danger';

export interface AppAlert {
  id: string;
  kind: AppAlertKind;
  severity: AppAlertSeverity;
  title: string;
  message: string;
  targetTab?: 'transactions' | 'budgets';
  relatedId?: string;
  createdAt: number;
}

export interface InstallmentPlanSummary {
  groupId: string;
  title: string;
  bankName: string;
  category: CategoryId;
  totalAmount: number;
  totalInstallments: number;
  paidOrCurrentCount: number;
  remainingCount: number;
  remainingAmount: number;
  currentInstallment: number;
  currentAmount: number;
  nextDueDate: number | null;
}

export interface CategoryBudget {
  id: CategoryId;
  name: string;
  color: string;
  budgetLimit: number;
  spent: number;
}

export interface DaySpending {
  dayName: string;
  short: string;
  amount: number;
  isPeak: boolean;
  isToday: boolean;
  percentage: number;
}

export interface MonthSpending {
  monthKey: string;
  monthName: string;
  short: string;
  income: number;
  expense: number;
  balance: number;
}

export interface BankSpendingSummary {
  bankName: string;
  totalSpent: number;
  totalReceived: number;
  transactionCount: number;
  topCategoryName: string;
  color: string;
  breakdown: Array<{
    categoryId: CategoryId;
    categoryName: string;
    color: string;
    amount: number;
    percentage: number;
  }>;
}
