import type { AccountType, CategoryId, PaymentMethod, Transaction } from '../types/finance';

const BANK_PREFIX = '[bank=';
const INST_PREFIX = '[inst=';

export interface InstallmentDescriptionMeta {
  groupId: string;
  number: number;
  total: number;
  totalAmount?: number;
}

/**
 * Mantém compatibilidade 100% bidirecional com o app mobile SmartFinance,
 * que armazena a instituição bancária no início de `description` e metadados
 * opcionais de parcelamento na linha seguinte.
 */
export function encodeBankDescription(
  bankName: string,
  note?: string,
  installment?: InstallmentDescriptionMeta,
): string {
  const cleanBank = (bankName || 'Manual').trim();
  const cleanNote = (note || '').trim();
  const parts: string[] = [];
  if (cleanBank) {
    parts.push(`${BANK_PREFIX}${cleanBank}]`);
  }
  if (
    installment &&
    installment.groupId &&
    installment.total > 1 &&
    installment.number >= 1
  ) {
    const totalAmtStr =
      installment.totalAmount && installment.totalAmount > 0
        ? `|${installment.totalAmount.toFixed(2)}`
        : '';
    parts.push(
      `${INST_PREFIX}${installment.groupId}|${installment.number}/${installment.total}${totalAmtStr}]`,
    );
  }
  if (cleanNote) {
    parts.push(cleanNote);
  }
  return parts.join('\n');
}

export function decodeBankDescription(description?: string | null): {
  bankName: string;
  note?: string;
  installment?: InstallmentDescriptionMeta;
} {
  if (!description) {
    return { bankName: 'Manual', note: undefined };
  }

  let bankName = 'Manual';
  let installment: InstallmentDescriptionMeta | undefined;
  const noteLines: string[] = [];

  const lines = description.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (i === 0 && trimmed.startsWith(BANK_PREFIX) && trimmed.endsWith(']')) {
      const inner = trimmed.slice(BANK_PREFIX.length, -1).trim();
      bankName = inner || 'Manual';
      continue;
    }

    if (trimmed.startsWith(INST_PREFIX) && trimmed.endsWith(']')) {
      const inner = trimmed.slice(INST_PREFIX.length, -1);
      const segments = inner.split('|');
      if (segments.length >= 2) {
        const [groupId, ratio, totalAmtRaw] = segments;
        const [numStr, totalStr] = ratio.split('/');
        const number = Number.parseInt(numStr, 10);
        const total = Number.parseInt(totalStr, 10);
        const totalAmount = totalAmtRaw ? Number.parseFloat(totalAmtRaw) : undefined;
        if (groupId && Number.isFinite(number) && Number.isFinite(total) && total > 1) {
          installment = {
            groupId,
            number,
            total,
            totalAmount:
              totalAmount && Number.isFinite(totalAmount) && totalAmount > 0
                ? totalAmount
                : undefined,
          };
          continue;
        }
      }
    }

    if (trimmed.length > 0 || noteLines.length > 0) {
      noteLines.push(line);
    }
  }

  const note = noteLines.join('\n').trim();
  return {
    bankName,
    note: note || undefined,
    installment,
  };
}

export interface BankConfig {
  name: string;
  color: string;
  textColor: string;
}

export const BANK_CONFIGS: BankConfig[] = [
  { name: 'Nubank', color: '#820AD1', textColor: '#ffffff' },
  { name: 'PicPay', color: '#11C76F', textColor: '#ffffff' },
  { name: 'Banco Inter', color: '#FF7A00', textColor: '#ffffff' },
  { name: 'Itaú', color: '#EC7000', textColor: '#ffffff' },
  { name: 'Bradesco', color: '#CC0000', textColor: '#ffffff' },
  { name: 'Santander', color: '#EA1D2C', textColor: '#ffffff' },
  { name: 'C6 Bank', color: '#242424', textColor: '#ffffff' },
  { name: 'Caixa', color: '#0066B3', textColor: '#ffffff' },
  { name: 'Banco do Brasil', color: '#F8D117', textColor: '#003882' },
  { name: 'Dinheiro', color: '#10B981', textColor: '#ffffff' },
];

export function getBankColor(bankName?: string): { color: string; textColor: string } {
  if (!bankName) return { color: '#A855F7', textColor: '#ffffff' };
  const found = BANK_CONFIGS.find((b) => b.name.toLowerCase() === bankName.toLowerCase());
  return found ? { color: found.color, textColor: found.textColor } : { color: '#A855F7', textColor: '#ffffff' };
}

export interface CategoryMetaItem {
  id: CategoryId;
  name: string;
  color: string;
  defaultLimit: number;
}

export const CATEGORIES_META: CategoryMetaItem[] = [
  { id: 'food', name: 'Alimentação', color: '#F59E0B', defaultLimit: 800 },
  { id: 'transport', name: 'Transporte', color: '#38BDF8', defaultLimit: 300 },
  { id: 'entertainment', name: 'Lazer', color: '#A855F7', defaultLimit: 250 },
  { id: 'bills', name: 'Contas Fixas', color: '#F43F5E', defaultLimit: 1200 },
  { id: 'shopping', name: 'Compras', color: '#EAB308', defaultLimit: 600 },
  { id: 'salary', name: 'Salário/Renda', color: '#A3E635', defaultLimit: 0 },
  { id: 'others', name: 'Outros', color: '#94A3B8', defaultLimit: 400 },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMetaItem> = CATEGORIES_META.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMetaItem>,
);

export const VALID_CATEGORY_IDS: CategoryId[] = [
  'food',
  'transport',
  'entertainment',
  'bills',
  'shopping',
  'salary',
  'others',
];

export function normalizeCategoryId(value: string | undefined | null, type: 'INCOME' | 'EXPENSE'): CategoryId {
  if (value && VALID_CATEGORY_IDS.includes(value as CategoryId)) {
    return value as CategoryId;
  }
  return type === 'INCOME' ? 'salary' : 'others';
}

export const ACCOUNT_TYPES: Array<{ type: AccountType; label: string }> = [
  { type: 'CHECKING', label: 'Conta Corrente' },
  { type: 'CREDIT_CARD', label: 'Cartão de Crédito' },
  { type: 'INVESTMENT', label: 'Investimentos' },
  { type: 'CASH', label: 'Dinheiro / Carteira' },
];

export const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'PIX', label: 'Pix' },
  { value: 'CREDIT', label: 'Crédito' },
  { value: 'DEBIT', label: 'Débito' },
  { value: 'TRANSFER', label: 'Transferência' },
  { value: 'CASH', label: 'Dinheiro' },
];

export const ACCOUNT_COLORS = [
  '#A855F7',
  '#820AD1',
  '#A3E635',
  '#10B981',
  '#38BDF8',
  '#F59E0B',
  '#F43F5E',
  '#EC7000',
];

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatCompactNumber(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return value > 0 ? value.toFixed(0) : '';
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function escapeCsvField(field: string | number | undefined): string {
  if (field === undefined || field === null) return '""';
  const str = String(field).replace(/"/g, '""');
  return `"${str}"`;
}

export function downloadTransactionsCsv(transactions: Transaction[], userName?: string): void {
  let csv = '\uFEFF';
  csv += `# Relatório Financeiro SyncPay (SmartFinance)\n`;
  csv += `# Titular: ${userName || 'Usuário SyncPay'}\n`;
  csv += `# Gerado em: ${new Date().toLocaleString('pt-BR')}\n`;
  csv += `# Total de registros: ${transactions.length}\n\n`;

  const headers = [
    'Data',
    'Hora',
    'Descrição / Estabelecimento',
    'Categoria',
    'Instituição / Banco',
    'Método',
    'Tipo',
    'Valor (R$)',
    'Observações',
  ];
  csv += headers.join(';') + '\n';

  const sorted = [...transactions].sort((a, b) => b.timestamp - a.timestamp);
  for (const t of sorted) {
    const d = new Date(t.timestamp);
    const dateStr = d.toLocaleDateString('pt-BR');
    const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const categoryLabel = CATEGORY_MAP[t.category]?.name || 'Outros';
    const typeLabel = t.type === 'INCOME' ? 'Receita (+)' : 'Despesa (-)';
    const formattedAmount = t.amount.toFixed(2).replace('.', ',');

    csv +=
      [
        escapeCsvField(dateStr),
        escapeCsvField(timeStr),
        escapeCsvField(t.title),
        escapeCsvField(categoryLabel),
        escapeCsvField(t.bankName),
        escapeCsvField(t.paymentMethod),
        escapeCsvField(typeLabel),
        escapeCsvField(formattedAmount),
        escapeCsvField(t.note || ''),
      ].join(';') + '\n';
  }

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `syncpay-extrato-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface BudgetExtrapolationEvaluation {
  hasLimit: boolean;
  isSpentExtrapolated: boolean;
  spentExcessAmount: number;
  isSingleLimitOverIncome: boolean;
  singleIncomeExcessAmount: number;
  isTotalBudgetOverIncome: boolean;
  totalIncomeExcessAmount: number;
  isAnyExtrapolated: boolean;
}

/**
 * Verifica se o avatar salvo é uma URI de imagem (URL externa ou Data URI) em vez de emoji/inicial.
 */
export function isImageAvatarUri(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim().toLowerCase();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://')
  );
}

/**
 * Avalia todas as condições de extrapolação de limite para uma categoria de orçamento
 * (gasto acima do teto, teto da meta acima da renda ou soma das metas acima da renda).
 */
export function evaluateBudgetExtrapolation(
  spent: number,
  budgetLimit: number,
  totalBudgetLimit: number,
  monthlyIncome: number,
): BudgetExtrapolationEvaluation {
  const hasLimit = budgetLimit > 0;
  const isSpentExtrapolated = hasLimit && spent > budgetLimit;
  const spentExcessAmount = isSpentExtrapolated ? spent - budgetLimit : 0;

  const isSingleLimitOverIncome = hasLimit && monthlyIncome > 0 && budgetLimit > monthlyIncome;
  const singleIncomeExcessAmount = isSingleLimitOverIncome ? budgetLimit - monthlyIncome : 0;

  const isTotalBudgetOverIncome =
    hasLimit && monthlyIncome > 0 && totalBudgetLimit > monthlyIncome;
  const totalIncomeExcessAmount = isTotalBudgetOverIncome ? totalBudgetLimit - monthlyIncome : 0;

  return {
    hasLimit,
    isSpentExtrapolated,
    spentExcessAmount,
    isSingleLimitOverIncome,
    singleIncomeExcessAmount,
    isTotalBudgetOverIncome,
    totalIncomeExcessAmount,
    isAnyExtrapolated:
      isSpentExtrapolated || isSingleLimitOverIncome || isTotalBudgetOverIncome,
  };
}

/**
 * Normaliza um código numérico OTP digitado ou colado pelo utilizador.
 */
export function normalizeOtpCode(raw: string): string {
  return raw.replace(/\s+/g, '').replace(/[^0-9]/g, '').trim();
}
