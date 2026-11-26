import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  CATEGORIES_META,
  CATEGORY_MAP,
  decodeBankDescription,
  encodeBankDescription,
  generateUuid,
  getBankColor,
  normalizeCategoryId,
} from '../lib/financeUtils';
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
import { useAuth } from './authContextDef';
import {
  FinanceContext,
  type AccountCalculatedBalance,
  type AccountInput,
  type TransactionInput,
} from './financeContextDef';

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['PIX', 'DEBIT', 'CREDIT', 'TRANSFER', 'CASH'];
const VALID_ACCOUNT_TYPES: AccountType[] = ['CHECKING', 'CREDIT_CARD', 'INVESTMENT', 'CASH'];

function parseDbTransaction(row: Record<string, unknown>): Transaction | null {
  const id = typeof row.id === 'string' ? row.id : '';
  const userId = typeof row.user_id === 'string' ? row.user_id : '';
  const amount = Number(row.amount);
  const type = row.type === 'INCOME' ? 'INCOME' : row.type === 'EXPENSE' ? 'EXPENSE' : null;
  const dateStr = typeof row.date === 'string' ? row.date : '';

  if (!id || !userId || !Number.isFinite(amount) || !type || !dateStr) {
    return null;
  }

  const parsedTs = new Date(dateStr).getTime();
  const timestamp = Number.isNaN(parsedTs) ? Date.now() : parsedTs;
  const { bankName, note } = decodeBankDescription(
    typeof row.description === 'string' ? row.description : undefined,
  );
  const rawMethod = typeof row.payment_method === 'string' ? row.payment_method : 'PIX';
  const paymentMethod: PaymentMethod = VALID_PAYMENT_METHODS.includes(rawMethod as PaymentMethod)
    ? (rawMethod as PaymentMethod)
    : 'PIX';

  return {
    id,
    userId,
    accountId: typeof row.account_id === 'string' ? row.account_id : undefined,
    title:
      typeof row.merchant === 'string' && row.merchant.trim()
        ? row.merchant.trim()
        : type === 'INCOME'
          ? 'Receita'
          : 'Despesa',
    amount,
    type,
    paymentMethod,
    category: normalizeCategoryId(
      typeof row.category_id === 'string' ? row.category_id : undefined,
      type,
    ),
    bankName,
    note,
    timestamp,
    dateIso: new Date(timestamp).toISOString(),
    isBusiness: row.is_business === true,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  };
}

function parseDbAccount(row: Record<string, unknown>): Account | null {
  const id = typeof row.id === 'string' ? row.id : '';
  const userId = typeof row.user_id === 'string' ? row.user_id : '';
  const name = typeof row.name === 'string' ? row.name : '';
  const rawType = typeof row.type === 'string' ? row.type : 'CHECKING';
  const type: AccountType = VALID_ACCOUNT_TYPES.includes(rawType as AccountType)
    ? (rawType as AccountType)
    : 'CHECKING';

  if (!id || !userId || !name) {
    return null;
  }

  const icon = typeof row.icon === 'string' ? row.icon : undefined;
  const isCustomBank = icon && icon !== 'wallet' && icon !== '🏦' && icon !== '💳' && icon !== '📈' && icon !== '💵';
  const initialBalance = Number(row.initial_balance);

  return {
    id,
    userId,
    name,
    type,
    color: typeof row.color === 'string' && row.color ? row.color : '#A855F7',
    bank: isCustomBank ? icon : undefined,
    icon,
    initialBalance: Number.isFinite(initialBalance) ? initialBalance : 0,
    isActive: row.is_active !== false,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
    isDeleted: row.is_deleted === true,
  };
}

function formatSupabaseFinanceError(err: unknown): string {
  const message =
    err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
      ? err.message
      : 'Erro ao comunicar com o Supabase.';

  if (message.toLowerCase().includes('relation') && message.toLowerCase().includes('does not exist')) {
    return 'Tabela ainda não provisionada no Supabase. Execute o script SQL de referência (supabase_schema.sql) no seu painel Supabase.';
  }
  if (message.toLowerCase().includes('row-level security')) {
    return 'Permissão RLS negada no Supabase. Verifique as políticas da tabela para o usuário autenticado.';
  }
  return message;
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id;

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgetLimits, setBudgetLimits] = useState<Partial<Record<CategoryId, number>>>({});

  const refreshData = useCallback(async () => {
    if (!userId) {
      setTransactions([]);
      setAccounts([]);
      setBudgetLimits({});
      setSyncError(null);
      return;
    }

    setIsSyncing(true);
    setSyncError(null);

    try {
      const [txRes, accRes, budgetRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*')
          .eq('user_id', userId)
          .eq('is_deleted', false)
          .order('date', { ascending: false }),
        supabase
          .from('accounts')
          .select('*')
          .eq('user_id', userId)
          .eq('is_deleted', false)
          .order('updated_at', { ascending: false }),
        supabase
          .from('budgets')
          .select('category_id, limit_amount')
          .eq('user_id', userId),
      ]);

      const firstError = txRes.error || accRes.error || budgetRes.error;
      if (firstError) {
        setSyncError(formatSupabaseFinanceError(firstError));
      }

      if (Array.isArray(txRes.data)) {
        const parsedTx = (txRes.data as Array<Record<string, unknown>>)
          .map(parseDbTransaction)
          .filter((item): item is Transaction => item !== null)
          .sort((a, b) => b.timestamp - a.timestamp);
        setTransactions(parsedTx);
      }

      if (Array.isArray(accRes.data)) {
        const parsedAcc = (accRes.data as Array<Record<string, unknown>>)
          .map(parseDbAccount)
          .filter((item): item is Account => item !== null);
        setAccounts(parsedAcc);
      }

      if (Array.isArray(budgetRes.data)) {
        const nextLimits: Partial<Record<CategoryId, number>> = {};
        for (const row of budgetRes.data as Array<Record<string, unknown>>) {
          const catId = String(row.category_id) as CategoryId;
          const val = Number(row.limit_amount);
          if (CATEGORY_MAP[catId] && Number.isFinite(val)) {
            nextLimits[catId] = val;
          }
        }
        setBudgetLimits(nextLimits);
      }

      setLastSyncedAt(new Date());
    } catch (err) {
      setSyncError(formatSupabaseFinanceError(err));
    } finally {
      setIsSyncing(false);
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      return undefined;
    }

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setIsLoading(true);
        void refreshData();
      }
    });

    const channel = supabase
      .channel(`syncpay-web-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${userId}` },
        () => {
          void refreshData();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'accounts', filter: `user_id=eq.${userId}` },
        () => {
          void refreshData();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budgets', filter: `user_id=eq.${userId}` },
        () => {
          void refreshData();
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [userId, refreshData]);

  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const id = generateUuid();
      const nowIso = new Date().toISOString();
      const txTimestamp = new Date(input.dateIso).getTime();
      const validIso = Number.isNaN(txTimestamp) ? nowIso : new Date(txTimestamp).toISOString();

      const payload = {
        id,
        user_id: userId,
        account_id: input.accountId || null,
        category_id: input.category,
        amount: input.amount,
        type: input.type,
        payment_method: input.paymentMethod,
        merchant: input.title.trim() || (input.type === 'INCOME' ? 'Receita' : 'Despesa'),
        description: encodeBankDescription(input.bankName, input.note),
        date: validIso,
        is_business: Boolean(input.isBusiness),
        updated_at: nowIso,
        is_deleted: false,
      };

      const { error } = await supabase.from('transactions').insert([payload]);
      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      const newTx: Transaction = {
        id,
        userId,
        accountId: input.accountId || undefined,
        title: payload.merchant,
        amount: input.amount,
        type: input.type,
        paymentMethod: input.paymentMethod,
        category: input.category,
        bankName: input.bankName || 'Manual',
        note: input.note?.trim() || undefined,
        timestamp: new Date(validIso).getTime(),
        dateIso: validIso,
        isBusiness: payload.is_business,
        updatedAt: nowIso,
      };

      setTransactions((prev) => [newTx, ...prev].sort((a, b) => b.timestamp - a.timestamp));
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  const updateTransaction = useCallback(
    async (id: string, input: TransactionInput): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const nowIso = new Date().toISOString();
      const txTimestamp = new Date(input.dateIso).getTime();
      const validIso = Number.isNaN(txTimestamp) ? nowIso : new Date(txTimestamp).toISOString();

      const payload = {
        account_id: input.accountId || null,
        category_id: input.category,
        amount: input.amount,
        type: input.type,
        payment_method: input.paymentMethod,
        merchant: input.title.trim() || (input.type === 'INCOME' ? 'Receita' : 'Despesa'),
        description: encodeBankDescription(input.bankName, input.note),
        date: validIso,
        is_business: Boolean(input.isBusiness),
        updated_at: nowIso,
      };

      const { error } = await supabase
        .from('transactions')
        .update(payload)
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      setTransactions((prev) =>
        prev
          .map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  accountId: input.accountId || undefined,
                  title: payload.merchant,
                  amount: input.amount,
                  type: input.type,
                  paymentMethod: input.paymentMethod,
                  category: input.category,
                  bankName: input.bankName || 'Manual',
                  note: input.note?.trim() || undefined,
                  timestamp: new Date(validIso).getTime(),
                  dateIso: validIso,
                  isBusiness: payload.is_business,
                  updatedAt: nowIso,
                }
              : tx,
          )
          .sort((a, b) => b.timestamp - a.timestamp),
      );
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      // Soft delete compatível com sincronização offline-first do app Android
      const { error } = await supabase
        .from('transactions')
        .update({
          is_deleted: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  const addAccount = useCallback(
    async (input: AccountInput): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const id = generateUuid();
      const nowIso = new Date().toISOString();
      const iconToSave = input.bank || 'wallet';

      const payload = {
        id,
        user_id: userId,
        name: input.name.trim(),
        type: input.type,
        color: input.color || '#A855F7',
        icon: iconToSave,
        initial_balance: input.initialBalance,
        is_active: input.isActive,
        updated_at: nowIso,
        is_deleted: false,
      };

      const { error } = await supabase.from('accounts').insert([payload]);
      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      const newAcc: Account = {
        id,
        userId,
        name: payload.name,
        type: input.type,
        color: payload.color,
        bank: input.bank,
        icon: iconToSave,
        initialBalance: input.initialBalance,
        isActive: input.isActive,
        updatedAt: nowIso,
      };

      setAccounts((prev) => [newAcc, ...prev]);
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  const updateAccount = useCallback(
    async (id: string, input: AccountInput): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const nowIso = new Date().toISOString();
      const iconToSave = input.bank || 'wallet';

      const payload = {
        name: input.name.trim(),
        type: input.type,
        color: input.color || '#A855F7',
        icon: iconToSave,
        initial_balance: input.initialBalance,
        is_active: input.isActive,
        updated_at: nowIso,
      };

      const { error } = await supabase
        .from('accounts')
        .update(payload)
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === id
            ? {
                ...acc,
                name: payload.name,
                type: input.type,
                color: payload.color,
                bank: input.bank,
                icon: iconToSave,
                initialBalance: input.initialBalance,
                isActive: input.isActive,
                updatedAt: nowIso,
              }
            : acc,
        ),
      );
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  const deleteAccount = useCallback(
    async (id: string): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const { error } = await supabase
        .from('accounts')
        .update({
          is_deleted: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      setAccounts((prev) => prev.filter((acc) => acc.id !== id));
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  const updateCategoryBudget = useCallback(
    async (categoryId: CategoryId, newLimit: number): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const cleanLimit = Math.max(0, Number(newLimit) || 0);
      const nowIso = new Date().toISOString();

      const { error } = await supabase.from('budgets').upsert(
        [
          {
            user_id: userId,
            category_id: categoryId,
            limit_amount: cleanLimit,
            updated_at: nowIso,
          },
        ],
        { onConflict: 'user_id,category_id' },
      );

      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      setBudgetLimits((prev) => ({
        ...prev,
        [categoryId]: cleanLimit,
      }));
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId],
  );

  // Saldos calculados por conta (Saldo Inicial + Receitas - Despesas vinculadas)
  const accountBalances = useMemo<Record<string, AccountCalculatedBalance>>(() => {
    const map: Record<string, AccountCalculatedBalance> = {};
    for (const acc of accounts) {
      map[acc.id] = {
        initial: acc.initialBalance,
        income: 0,
        expense: 0,
        current: acc.initialBalance,
        txCount: 0,
      };
    }

    for (const tx of transactions) {
      if (!tx.accountId || !map[tx.accountId]) continue;
      if (tx.type === 'INCOME') {
        map[tx.accountId].income += tx.amount;
        map[tx.accountId].current += tx.amount;
      } else {
        map[tx.accountId].expense += tx.amount;
        map[tx.accountId].current -= tx.amount;
      }
      map[tx.accountId].txCount += 1;
    }

    return map;
  }, [accounts, transactions]);

  const totalIncome = useMemo(
    () => transactions.filter((t) => t.type === 'INCOME').reduce((sum, t) => sum + t.amount, 0),
    [transactions],
  );

  const totalExpenses = useMemo(
    () => transactions.filter((t) => t.type === 'EXPENSE').reduce((sum, t) => sum + t.amount, 0),
    [transactions],
  );

  const accountsInitialTotal = useMemo(
    () => accounts.filter((a) => a.isActive).reduce((sum, a) => sum + a.initialBalance, 0),
    [accounts],
  );

  const totalBalance = accountsInitialTotal + (totalIncome - totalExpenses);

  // Categorias com gastos do mês corrente + tetos sincronizados
  const categories = useMemo<CategoryBudget[]>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const spentByCat: Record<CategoryId, number> = {
      food: 0,
      transport: 0,
      entertainment: 0,
      bills: 0,
      shopping: 0,
      salary: 0,
      others: 0,
    };

    for (const t of transactions) {
      if (t.type !== 'EXPENSE') continue;
      const d = new Date(t.timestamp);
      if (d.getFullYear() === year && d.getMonth() === month) {
        spentByCat[t.category] = (spentByCat[t.category] || 0) + t.amount;
      }
    }

    return CATEGORIES_META.map((cat) => ({
      id: cat.id,
      name: cat.name,
      color: cat.color,
      budgetLimit: budgetLimits[cat.id] !== undefined ? budgetLimits[cat.id]! : cat.defaultLimit,
      spent: spentByCat[cat.id] || 0,
    }));
  }, [transactions, budgetLimits]);

  const monthlyBudget = useMemo(() => {
    const expenseCategories = categories.filter((c) => c.id !== 'salary');
    const limit = expenseCategories.reduce((sum, c) => sum + c.budgetLimit, 0);
    const spent = expenseCategories.reduce((sum, c) => sum + c.spent, 0);
    const remaining = Math.max(0, limit - spent);
    const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    return { limit, spent, remaining, percentage };
  }, [categories]);

  // Fluxo semanal (Segunda -> Domingo da semana atual)
  const weeklyData = useMemo<DaySpending[]>(() => {
    const now = new Date();
    const currentDay = now.getDay();
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);

    const daysName = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    const shorts = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

    const slots = daysName.map((dayName, idx) => {
      const slotDate = new Date(monday);
      slotDate.setDate(monday.getDate() + idx);
      const start = slotDate.getTime();
      const end = start + 86400000;
      const isToday = now.toDateString() === slotDate.toDateString();

      const amount = transactions
        .filter((t) => t.type === 'EXPENSE' && t.timestamp >= start && t.timestamp < end)
        .reduce((acc, t) => acc + t.amount, 0);

      return { dayName, short: shorts[idx], amount, isToday };
    });

    const maxAmount = Math.max(...slots.map((s) => s.amount), 0);
    const totalWeek = slots.reduce((acc, s) => acc + s.amount, 0);

    return slots.map((s) => ({
      ...s,
      isPeak: maxAmount > 0 && s.amount === maxAmount,
      percentage: totalWeek > 0 ? Math.round((s.amount / totalWeek) * 100) : 0,
    }));
  }, [transactions]);

  // Histórico mensal dos últimos 6 meses
  const monthlyHistory = useMemo<MonthSpending[]>(() => {
    const now = new Date();
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
    ];
    const monthShorts = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const list: MonthSpending[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth();
      const start = new Date(year, month, 1, 0, 0, 0).getTime();
      const end = new Date(year, month + 1, 1, 0, 0, 0).getTime();

      const income = transactions
        .filter((t) => t.type === 'INCOME' && t.timestamp >= start && t.timestamp < end)
        .reduce((acc, t) => acc + t.amount, 0);

      const expense = transactions
        .filter((t) => t.type === 'EXPENSE' && t.timestamp >= start && t.timestamp < end)
        .reduce((acc, t) => acc + t.amount, 0);

      list.push({
        monthKey: `${year}-${month}`,
        monthName: monthNames[month],
        short: monthShorts[month],
        income,
        expense,
        balance: income - expense,
      });
    }

    return list;
  }, [transactions]);

  // Ranking e quebra de gastos por banco
  const bankSummaries = useMemo<BankSpendingSummary[]>(() => {
    const map = new Map<
      string,
      { spent: number; income: number; count: number; catCounts: Record<string, number> }
    >();

    for (const tx of transactions) {
      const key = tx.bankName || 'Manual';
      const entry = map.get(key) || { spent: 0, income: 0, count: 0, catCounts: {} };
      if (tx.type === 'EXPENSE') {
        entry.spent += tx.amount;
        entry.catCounts[tx.category] = (entry.catCounts[tx.category] || 0) + tx.amount;
      } else {
        entry.income += tx.amount;
      }
      entry.count += 1;
      map.set(key, entry);
    }

    return Array.from(map.entries())
      .map(([bankName, stats]) => {
        let topCatId: CategoryId = 'others';
        let maxVal = -1;
        Object.entries(stats.catCounts).forEach(([catId, val]) => {
          if (val > maxVal) {
            maxVal = val;
            topCatId = catId as CategoryId;
          }
        });

        const breakdown = Object.entries(stats.catCounts)
          .filter(([, val]) => val > 0)
          .map(([catId, val]) => {
            const id = catId as CategoryId;
            return {
              categoryId: id,
              categoryName: CATEGORY_MAP[id]?.name || 'Outros',
              color: CATEGORY_MAP[id]?.color || '#94A3B8',
              amount: val,
              percentage: stats.spent > 0 ? Math.round((val / stats.spent) * 100) : 0,
            };
          })
          .sort((a, b) => b.amount - a.amount);

        return {
          bankName,
          totalSpent: stats.spent,
          totalReceived: stats.income,
          transactionCount: stats.count,
          topCategoryName: CATEGORY_MAP[topCatId]?.name || 'Outros',
          color: getBankColor(bankName).color,
          breakdown,
        };
      })
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [transactions]);

  return (
    <FinanceContext.Provider
      value={{
        isLoading,
        isSyncing,
        syncError,
        lastSyncedAt,
        transactions,
        accounts,
        accountBalances,
        categories,
        bankSummaries,
        weeklyData,
        monthlyHistory,
        totalBalance,
        accountsInitialTotal,
        totalIncome,
        totalExpenses,
        monthlyBudget,
        refreshData,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addAccount,
        updateAccount,
        deleteAccount,
        updateCategoryBudget,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

// Re-export type for convenience without ESLint react-refresh friction
export type { TransactionType };
