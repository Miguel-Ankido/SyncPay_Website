import { createContext, useContext } from 'react';
import type {
  Account,
  AccountType,
  BankSpendingSummary,
  CategoryBudget,
  CategoryId,
  DaySpending,
  MonthSpending,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types/finance';

export interface TransactionInput {
  title: string;
  amount: number;
  type: TransactionType;
  category: CategoryId;
  bankName: string;
  accountId?: string;
  paymentMethod: PaymentMethod;
  dateIso: string;
  note?: string;
  isBusiness?: boolean;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  color: string;
  bank?: string;
  initialBalance: number;
  isActive: boolean;
}

export interface AccountCalculatedBalance {
  initial: number;
  income: number;
  expense: number;
  current: number;
  txCount: number;
}

export interface FinanceContextData {
  isLoading: boolean;
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: Date | null;
  transactions: Transaction[];
  accounts: Account[];
  accountBalances: Record<string, AccountCalculatedBalance>;
  categories: CategoryBudget[];
  bankSummaries: BankSpendingSummary[];
  weeklyData: DaySpending[];
  monthlyHistory: MonthSpending[];
  totalBalance: number;
  accountsInitialTotal: number;
  totalIncome: number;
  totalExpenses: number;
  monthlyBudget: {
    limit: number;
    spent: number;
    remaining: number;
    percentage: number;
  };
  refreshData: () => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<{ success: boolean; error?: string }>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<{ success: boolean; error?: string }>;
  deleteTransaction: (id: string) => Promise<{ success: boolean; error?: string }>;
  addAccount: (input: AccountInput) => Promise<{ success: boolean; error?: string }>;
  updateAccount: (id: string, input: AccountInput) => Promise<{ success: boolean; error?: string }>;
  deleteAccount: (id: string) => Promise<{ success: boolean; error?: string }>;
  updateCategoryBudget: (categoryId: CategoryId, newLimit: number) => Promise<{ success: boolean; error?: string }>;
}

export const FinanceContext = createContext<FinanceContextData>({} as FinanceContextData);

export function useFinance(): FinanceContextData {
  return useContext(FinanceContext);
}
