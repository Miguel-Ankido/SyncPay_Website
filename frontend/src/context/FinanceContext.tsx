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
import {
  buildInstallmentTransactions,
  isFutureInstallment,
  stripInstallmentSuffix,
  summarizeInstallmentPlans,
} from '../lib/installmentUtils';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  evaluateAppAlerts,
} from '../lib/alertEngine';
import type {
  Account,
  AccountType,
  BankSpendingSummary,
  CategoryBudget,
  CategoryId,
  DaySpending,
  MonthSpending,
  NotificationPreferences,
  PaymentMethod,
  Transaction,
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

function asPositiveInt(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n >= 1 ? Math.round(n) : undefined;
}

function asPositiveNum(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function isMissingColumnError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
  const lower = msg.toLowerCase();
  return (
    lower.includes('installment_') ||
    lower.includes('pgrst204') ||
    (lower.includes('column') && lower.includes('does not exist'))
  );
}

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
  const { bankName, note, installment } = decodeBankDescription(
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
    installmentGroupId:
      typeof row.installment_group_id === 'string'
        ? row.installment_group_id
        : installment?.groupId,
    installmentNumber: asPositiveInt(row.installment_number) ?? installment?.number,
    installmentTotal: asPositiveInt(row.installment_total) ?? installment?.total,
    installmentTotalAmount:
      asPositiveNum(row.installment_total_amount) ?? installment?.totalAmount,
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
  const isCustomBank =
    icon && icon !== 'wallet' && icon !== '🏦' && icon !== '💳' && icon !== '📈' && icon !== '💵';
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

function toDbInsertRow(tx: Transaction, includeInstallmentColumns: boolean) {
  const installmentMeta =
    tx.installmentGroupId && tx.installmentTotal && tx.installmentTotal > 1
      ? {
          groupId: tx.installmentGroupId,
          number: tx.installmentNumber || 1,
          total: tx.installmentTotal,
          totalAmount: tx.installmentTotalAmount,
        }
      : undefined;

  const base = {
    id: tx.id,
    user_id: tx.userId,
    account_id: tx.accountId || null,
    category_id: tx.category,
    amount: tx.amount,
    type: tx.type,
    payment_method: tx.paymentMethod,
    merchant: tx.title,
    description: encodeBankDescription(tx.bankName, tx.note, installmentMeta),
    date: tx.dateIso,
    is_business: tx.isBusiness,
    updated_at: tx.updatedAt,
    is_deleted: false,
  };

  if (!includeInstallmentColumns) {
    return base;
  }

  return {
    ...base,
    installment_group_id: tx.installmentGroupId ?? null,
    installment_number: tx.installmentNumber ?? null,
    installment_total: tx.installmentTotal ?? null,
    installment_total_amount: tx.installmentTotalAmount ?? null,
  };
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
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);

  useEffect(() => {
    if (!userId) {
      setNotificationPreferences(DEFAULT_NOTIFICATION_PREFERENCES);
      setDismissedAlertIds([]);
      return;
    }

    const prefsKey = `syncpay:notification_prefs:${userId}`;
    const dismissedKey = `syncpay:dismissed_alerts:${userId}`;

    try {
      const rawPrefs = window.localStorage.getItem(prefsKey);
      if (rawPrefs) {
        setNotificationPreferences({ ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(rawPrefs) });
      }
      const rawDismissed = window.localStorage.getItem(dismissedKey);
      if (rawDismissed) {
        const parsed = JSON.parse(rawDismissed);
        if (Array.isArray(parsed)) setDismissedAlertIds(parsed);
      }
    } catch {
      // ignore storage errors
    }

    supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data) {
          const synced: NotificationPreferences = {
            alert_installments_enabled: data.alert_installments_enabled !== false,
            alert_limit_enabled: data.alert_limit_enabled !== false,
            limit_alert_threshold: Number.isFinite(Number(data.limit_alert_threshold))
              ? Math.min(100, Math.max(50, Number(data.limit_alert_threshold)))
              : 80,
            local_push_enabled: data.local_push_enabled !== false,
            updated_at: typeof data.updated_at === 'string' ? data.updated_at : undefined,
          };
          setNotificationPreferences(synced);
          try {
            window.localStorage.setItem(prefsKey, JSON.stringify(synced));
          } catch {
            // ignore
          }
        }
      });
  }, [userId]);

  const updateNotificationPreferences = useCallback(
    async (partial: Partial<NotificationPreferences>) => {
      const next: NotificationPreferences = {
        ...notificationPreferences,
        ...partial,
        limit_alert_threshold: Math.min(
          100,
          Math.max(
            50,
            Number(partial.limit_alert_threshold ?? notificationPreferences.limit_alert_threshold) ||
              80,
          ),
        ),
        updated_at: new Date().toISOString(),
      };

      setNotificationPreferences(next);

      if (userId) {
        try {
          window.localStorage.setItem(`syncpay:notification_prefs:${userId}`, JSON.stringify(next));
        } catch {
          // ignore
        }

        await supabase
          .from('notification_preferences')
          .upsert(
            [
              {
                user_id: userId,
                alert_installments_enabled: next.alert_installments_enabled,
                alert_limit_enabled: next.alert_limit_enabled,
                limit_alert_threshold: next.limit_alert_threshold,
                local_push_enabled: next.local_push_enabled,
                updated_at: next.updated_at,
              },
            ],
            { onConflict: 'user_id' },
          )
          .then(() => undefined, () => undefined);
      }
    },
    [notificationPreferences, userId],
  );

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

  const upsertTransactionsWithFallback = useCallback(async (items: Transaction[]) => {
    const extRows = items.map((t) => toDbInsertRow(t, true));
    const { error } = await supabase.from('transactions').upsert(extRows, { onConflict: 'id' });
    if (error) {
      if (isMissingColumnError(error)) {
        const baseRows = items.map((t) => toDbInsertRow(t, false));
        const { error: fallbackError } = await supabase
          .from('transactions')
          .upsert(baseRows, { onConflict: 'id' });
        if (fallbackError) {
          throw fallbackError;
        }
        return;
      }
      throw error;
    }
  }, []);

  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const instCount = Math.max(1, Math.round(input.installmentCount || 1));
      const nowIso = new Date().toISOString();
      const firstDateIso = input.firstInstallmentDateIso || input.dateIso;
      const parsedTs = new Date(firstDateIso).getTime();
      const validTs = Number.isNaN(parsedTs) ? Date.now() : parsedTs;

      if (instCount > 1) {
        const groupId = generateUuid();
        const generated = buildInstallmentTransactions({
          groupId,
          userId,
          accountId: input.accountId || undefined,
          title: input.title.trim() || (input.type === 'INCOME' ? 'Receita Parcelada' : 'Compra Parcelada'),
          totalAmount: input.amount,
          installmentCount: instCount,
          firstDateTimestamp: validTs,
          type: input.type,
          category: input.category,
          bankName: input.bankName || 'Manual',
          paymentMethod: input.paymentMethod || 'CREDIT',
          note: input.note?.trim() || undefined,
          isBusiness: Boolean(input.isBusiness),
          generateId: generateUuid,
        });

        try {
          await upsertTransactionsWithFallback(generated);
        } catch (err) {
          return { success: false, error: formatSupabaseFinanceError(err) };
        }

        setTransactions((prev) => [...generated, ...prev].sort((a, b) => b.timestamp - a.timestamp));
        setLastSyncedAt(new Date());
        return { success: true };
      }

      const id = generateUuid();
      const validIso = new Date(validTs).toISOString();
      const newTx: Transaction = {
        id,
        userId,
        accountId: input.accountId || undefined,
        title: input.title.trim() || (input.type === 'INCOME' ? 'Receita' : 'Despesa'),
        amount: input.amount,
        type: input.type,
        paymentMethod: input.paymentMethod,
        category: input.category,
        bankName: input.bankName || 'Manual',
        note: input.note?.trim() || undefined,
        timestamp: validTs,
        dateIso: validIso,
        isBusiness: Boolean(input.isBusiness),
        updatedAt: nowIso,
      };

      try {
        await upsertTransactionsWithFallback([newTx]);
      } catch (err) {
        return { success: false, error: formatSupabaseFinanceError(err) };
      }

      setTransactions((prev) => [newTx, ...prev].sort((a, b) => b.timestamp - a.timestamp));
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId, upsertTransactionsWithFallback],
  );

  const updateTransaction = useCallback(
    async (id: string, input: TransactionInput): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const existing = transactions.find((t) => t.id === id);
      const nowIso = new Date().toISOString();
      const txTimestamp = new Date(input.dateIso).getTime();
      const validTs = Number.isNaN(txTimestamp) ? Date.now() : txTimestamp;
      const validIso = new Date(validTs).toISOString();

      const updatedTx: Transaction = {
        id,
        userId,
        accountId: input.accountId || undefined,
        title: input.title.trim() || (input.type === 'INCOME' ? 'Receita' : 'Despesa'),
        amount: input.amount,
        type: input.type,
        paymentMethod: input.paymentMethod,
        category: input.category,
        bankName: input.bankName || 'Manual',
        note: input.note?.trim() || undefined,
        installmentGroupId: existing?.installmentGroupId,
        installmentNumber: existing?.installmentNumber,
        installmentTotal: existing?.installmentTotal,
        installmentTotalAmount: existing?.installmentTotalAmount,
        timestamp: validTs,
        dateIso: validIso,
        isBusiness: Boolean(input.isBusiness),
        updatedAt: nowIso,
      };

      try {
        await upsertTransactionsWithFallback([updatedTx]);
      } catch (err) {
        return { success: false, error: formatSupabaseFinanceError(err) };
      }

      setTransactions((prev) =>
        prev
          .map((tx) => (tx.id === id ? updatedTx : tx))
          .sort((a, b) => b.timestamp - a.timestamp),
      );
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId, transactions, upsertTransactionsWithFallback],
  );

  const convertTransactionToInstallments = useCallback(
    async (
      tx: Transaction,
      installmentCount: number,
      firstDateIso?: string,
    ): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

      const count = Math.max(2, Math.min(48, Math.round(installmentCount)));
      const groupId = tx.installmentGroupId || generateUuid();
      const totalAmount =
        tx.installmentTotalAmount && tx.installmentTotalAmount > 0
          ? tx.installmentTotalAmount
          : tx.amount;
      const firstTs = firstDateIso ? new Date(firstDateIso).getTime() : tx.timestamp;
      const validFirstTs = Number.isNaN(firstTs) ? tx.timestamp : firstTs;
      const baseTitle = stripInstallmentSuffix(tx.title) || 'Compra Parcelada';

      const generated = buildInstallmentTransactions({
        groupId,
        userId,
        accountId: tx.accountId,
        title: baseTitle,
        totalAmount,
        installmentCount: count,
        firstDateTimestamp: validFirstTs,
        type: tx.type,
        category: tx.category,
        bankName: tx.bankName,
        paymentMethod: tx.paymentMethod || 'CREDIT',
        note: tx.note,
        isBusiness: tx.isBusiness,
        generateId: generateUuid,
      });

      const [firstInst, ...restInst] = generated;
      const allInstallments: Transaction[] = [{ ...firstInst, id: tx.id }, ...restInst];

      try {
        await upsertTransactionsWithFallback(allInstallments);
      } catch (err) {
        return { success: false, error: formatSupabaseFinanceError(err) };
      }

      setTransactions((prev) => {
        const filtered = prev.filter(
          (item) =>
            item.id !== tx.id && (!tx.installmentGroupId || item.installmentGroupId !== groupId),
        );
        return [...allInstallments, ...filtered].sort((a, b) => b.timestamp - a.timestamp);
      });
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId, upsertTransactionsWithFallback],
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };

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

  const deleteInstallmentGroup = useCallback(
    async (groupId: string): Promise<{ success: boolean; error?: string }> => {
      if (!userId) return { success: false, error: 'Sessão inválida.' };
      if (!groupId) return { success: false, error: 'Grupo inválido.' };

      const matchingIds = transactions
        .filter((t) => t.installmentGroupId === groupId)
        .map((t) => t.id);

      if (matchingIds.length === 0) {
        return { success: true };
      }

      const { error } = await supabase
        .from('transactions')
        .update({
          is_deleted: true,
          updated_at: new Date().toISOString(),
        })
        .in('id', matchingIds)
        .eq('user_id', userId);

      if (error) {
        return { success: false, error: formatSupabaseFinanceError(error) };
      }

      setTransactions((prev) => prev.filter((tx) => tx.installmentGroupId !== groupId));
      setLastSyncedAt(new Date());
      return { success: true };
    },
    [userId, transactions],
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

  // Transações realizadas até a competência atual (parcelas futuras não distorcem saldo)
  const realizedTransactions = useMemo(
    () => transactions.filter((t) => !isFutureInstallment(t)),
    [transactions],
  );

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

    for (const tx of realizedTransactions) {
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
  }, [accounts, realizedTransactions]);

  const totalIncome = useMemo(
    () =>
      realizedTransactions
        .filter((t) => t.type === 'INCOME')
        .reduce((sum, t) => sum + t.amount, 0),
    [realizedTransactions],
  );

  const totalExpenses = useMemo(
    () =>
      realizedTransactions
        .filter((t) => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + t.amount, 0),
    [realizedTransactions],
  );

  const futureInstallmentsTotal = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'EXPENSE' && isFutureInstallment(t))
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions],
  );

  const accountsInitialTotal = useMemo(
    () => accounts.filter((a) => a.isActive).reduce((sum, a) => sum + a.initialBalance, 0),
    [accounts],
  );

  const totalBalance = accountsInitialTotal + (totalIncome - totalExpenses);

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

  const installmentPlans = useMemo(
    () => summarizeInstallmentPlans(transactions),
    [transactions],
  );

  const appAlerts = useMemo(
    () =>
      evaluateAppAlerts({
        transactions,
        categories,
        monthlyBudget,
        preferences: notificationPreferences,
        dismissedIds: dismissedAlertIds,
      }),
    [transactions, categories, monthlyBudget, notificationPreferences, dismissedAlertIds],
  );

  const unreadAlertsCount = appAlerts.length;

  const dismissAlert = useCallback(
    (alertId: string) => {
      setDismissedAlertIds((prev) => {
        const next = Array.from(new Set([...prev, alertId])).slice(-200);
        if (userId) {
          try {
            window.localStorage.setItem(`syncpay:dismissed_alerts:${userId}`, JSON.stringify(next));
          } catch {
            // ignore
          }
        }
        return next;
      });
    },
    [userId],
  );

  const dismissAllAlerts = useCallback(() => {
    const ids = appAlerts.map((a) => a.id);
    if (ids.length === 0) return;
    setDismissedAlertIds((prev) => {
      const next = Array.from(new Set([...prev, ...ids])).slice(-200);
      if (userId) {
        try {
          window.localStorage.setItem(`syncpay:dismissed_alerts:${userId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, [appAlerts, userId]);

  const restoreDismissedAlerts = useCallback(() => {
    setDismissedAlertIds([]);
    if (userId) {
      try {
        window.localStorage.removeItem(`syncpay:dismissed_alerts:${userId}`);
      } catch {
        // ignore
      }
    }
  }, [userId]);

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

  const bankSummaries = useMemo<BankSpendingSummary[]>(() => {
    const map = new Map<
      string,
      { spent: number; income: number; count: number; catCounts: Record<string, number> }
    >();

    for (const tx of realizedTransactions) {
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
  }, [realizedTransactions]);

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
        futureInstallmentsTotal,
        monthlyBudget,
        installmentPlans,
        notificationPreferences,
        updateNotificationPreferences,
        appAlerts,
        unreadAlertsCount,
        dismissAlert,
        dismissAllAlerts,
        restoreDismissedAlerts,
        refreshData,
        addTransaction,
        updateTransaction,
        convertTransactionToInstallments,
        deleteTransaction,
        deleteInstallmentGroup,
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
