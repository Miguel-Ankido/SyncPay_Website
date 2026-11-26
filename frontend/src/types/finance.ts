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
  timestamp: number;
  dateIso: string;
  isBusiness: boolean;
  updatedAt: string;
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
