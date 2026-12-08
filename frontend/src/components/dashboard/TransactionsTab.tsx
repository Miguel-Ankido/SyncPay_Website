import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CATEGORIES_META,
  CATEGORY_MAP,
  downloadTransactionsCsv,
  formatBRL,
  getBankColor,
} from '../../lib/financeUtils';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import { useSubscription } from '../../context/subscriptionContextDef';
import type { Transaction, TransactionType } from '../../types/finance';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

interface TransactionsTabProps {
  onNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onOpenUpgrade?: () => void;
}

export const TransactionsTab: React.FC<TransactionsTabProps> = ({
  onNewTransaction,
  onEditTransaction,
  onOpenUpgrade,
}) => {
  const { user } = useAuth();
  const { transactions, accounts, deleteTransaction } = useFinance();
  const { historyDaysLimit } = useSubscription();

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [periodMode, setPeriodMode] = useState<'MONTH' | 'ALL'>('MONTH');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [accountFilter, setAccountFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const now = new Date();
  const currentYear = selectedDate.getFullYear();
  const currentMonthIdx = selectedDate.getMonth();
  const isCurrentMonth = currentYear === now.getFullYear() && currentMonthIdx === now.getMonth();

  const accountsMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const acc of accounts) {
      map.set(acc.id, acc.name);
    }
    return map;
  }, [accounts]);

  const handlePrevMonth = () => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    setPeriodMode('MONTH');
  };

  const handleNextMonth = () => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    setPeriodMode('MONTH');
  };

  const historyCutoffMs = useMemo(() => {
    if (historyDaysLimit === null) return null;
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - historyDaysLimit);
    return cutoff.getTime();
  }, [historyDaysLimit]);

  const hiddenOldCount = useMemo(() => {
    if (historyCutoffMs === null) return 0;
    return transactions.filter((tx) => tx.timestamp < historyCutoffMs).length;
  }, [transactions, historyCutoffMs]);

  const isViewingOlderThanFreeLimit = useMemo(() => {
    if (historyCutoffMs === null) return false;
    if (periodMode === 'ALL') return hiddenOldCount > 0;
    const endOfSelectedMonth = new Date(currentYear, currentMonthIdx + 1, 0, 23, 59, 59, 999).getTime();
    return endOfSelectedMonth < historyCutoffMs;
  }, [historyCutoffMs, periodMode, hiddenOldCount, currentYear, currentMonthIdx]);

  const filteredTransactions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (historyCutoffMs !== null && tx.timestamp < historyCutoffMs) {
        return false;
      }

      const txDate = new Date(tx.timestamp);
      const matchesPeriod =
        periodMode === 'ALL' ||
        (txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonthIdx);
      if (!matchesPeriod) return false;

      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (accountFilter !== 'ALL' && tx.accountId !== accountFilter) return false;

      if (q) {
        const hay = `${tx.title} ${tx.bankName} ${tx.note || ''} ${CATEGORY_MAP[tx.category]?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    transactions,
    historyCutoffMs,
    periodMode,
    currentYear,
    currentMonthIdx,
    typeFilter,
    categoryFilter,
    accountFilter,
    searchTerm,
  ]);

  const periodIncome = useMemo(
    () => filteredTransactions.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0),
    [filteredTransactions],
  );
  const periodExpense = useMemo(
    () => filteredTransactions.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0),
    [filteredTransactions],
  );
  const periodBalance = periodIncome - periodExpense;

  const groupedTransactions = useMemo(() => {
    const groups: Array<{ label: string; items: Transaction[] }> = [];
    const indexByLabel = new Map<string, number>();

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    for (const tx of filteredTransactions) {
      const d = new Date(tx.timestamp);
      let label: string;
      if (d.toDateString() === today.toDateString()) {
        label = 'HOJE';
      } else if (d.toDateString() === yesterday.toDateString()) {
        label = 'ONTEM';
      } else {
        label = d
          .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
          .toUpperCase();
      }

      const existingIdx = indexByLabel.get(label);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(tx);
      } else {
        indexByLabel.set(label, groups.length);
        groups.push({ label, items: [tx] });
      }
    }

    return groups;
  }, [filteredTransactions]);

  const handleQuickDelete = async (id: string) => {
    await deleteTransaction(id);
    setDeletingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Ações */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
            Movimentações
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Extrato Completo</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadTransactionsCsv(filteredTransactions, user?.name)}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#250d30] hover:bg-[#371547] disabled:opacity-40 border border-brandPurple/45 text-xs font-bold text-slate-200 transition"
          >
            <Download className="w-4 h-4 text-brandPurple-light" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={onNewTransaction}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs sm:text-sm shadow-neon transition"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Lançamento</span>
          </button>
        </div>
      </div>

      {/* Navegação Temporal + Resumo do Período */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#140a1d]/90 border border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mês anterior"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center">
            <p className="text-base font-black text-white">
              {periodMode === 'ALL'
                ? 'Todo o Histórico'
                : `${MONTH_NAMES[currentMonthIdx]} ${currentYear}`}
            </p>
            <div className="mt-1 flex items-center justify-center gap-2">
              {isCurrentMonth && periodMode === 'MONTH' ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neon/15 text-neon border border-neon/35">
                  MÊS ATUAL
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(new Date());
                    setPeriodMode('MONTH');
                  }}
                  className="text-[11px] font-bold text-brandPurple-light hover:text-neon transition"
                >
                  Voltar para hoje ↺
                </button>
              )}
              <button
                type="button"
                onClick={() => setPeriodMode((m) => (m === 'ALL' ? 'MONTH' : 'ALL'))}
                className="text-[11px] font-bold text-slate-400 hover:text-white underline"
              >
                {periodMode === 'ALL' ? 'Filtrar por mês' : 'Ver tudo'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Próximo mês"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="lg:col-span-2 grid grid-cols-3 gap-3 p-4 rounded-2xl bg-gradient-to-r from-[#250d30]/80 to-[#140a1d] border border-brandPurple/35">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Entradas
            </span>
            <span className="text-sm sm:text-lg font-black text-neon">+ {formatBRL(periodIncome)}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Saídas
            </span>
            <span className="text-sm sm:text-lg font-black text-rose-400">- {formatBRL(periodExpense)}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Balanço
            </span>
            <span
              className={`text-sm sm:text-lg font-black ${
                periodBalance >= 0 ? 'text-white' : 'text-rose-400'
              }`}
            >
              {periodBalance >= 0 ? '+ ' : '- '}
              {formatBRL(Math.abs(periodBalance))}
            </span>
          </div>
        </div>
      </div>

      {/* Barra de Busca e Filtros */}
      <div className="p-4 rounded-2xl bg-[#140a1d]/90 border border-white/10 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por estabelecimento, banco ou observação..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'EXPENSE', 'INCOME'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                typeFilter === t
                  ? 'bg-brandPurple text-white border-brandPurple'
                  : 'bg-black/35 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {t === 'ALL' ? 'Todas' : t === 'EXPENSE' ? 'Saídas' : 'Entradas'}
            </button>
          ))}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#15081f] border border-white/10 text-xs font-semibold text-slate-200 focus:outline-none focus:border-neon"
          >
            <option value="ALL">Todas Categorias</option>
            {CATEGORIES_META.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          {accounts.length > 0 && (
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#15081f] border border-white/10 text-xs font-semibold text-slate-200 focus:outline-none focus:border-neon"
            >
              <option value="ALL">Todas Contas</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Aviso de limite de histórico (90 dias no plano Free) */}
      {historyDaysLimit !== null && isViewingOlderThanFreeLimit && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#250d30]/90 to-[#140a1d] border border-brandPurple/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-slate-200">
            <Crown className="w-4 h-4 text-neon flex-shrink-0 mt-0.5" />
            <span>
              O plano <strong>FREE</strong> exibe movimentações dos últimos{' '}
              <strong>{historyDaysLimit} dias</strong>
              {hiddenOldCount > 0 ? ` (${hiddenOldCount} lançamento(s) mais antigo(s) preservados na nuvem)` : ''}.
              Faça upgrade para o <strong>Pro</strong> ou <strong>Ultra</strong> para acessar o histórico completo.
            </span>
          </div>
          {onOpenUpgrade && (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="px-4 py-2 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition self-start sm:self-center flex-shrink-0"
            >
              Desbloquear Histórico
            </button>
          )}
        </div>
      )}

      {/* Lista Agrupada */}
      {filteredTransactions.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#140a1d]/70 border border-dashed border-white/15 text-center">
          <p className="text-lg font-extrabold text-white">Nenhuma movimentação encontrada</p>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 mb-5">
            Tente alterar o filtro ou adicione uma nova transação neste período.
          </p>
          <button
            type="button"
            onClick={onNewTransaction}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-neon text-slate-950 font-black text-xs shadow-neon"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Lançamento</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedTransactions.map((group) => (
            <div key={group.label}>
              <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2.5 px-1">
                {group.label} ({group.items.length})
              </h4>
              <div className="rounded-3xl bg-[#140a1d]/90 border border-white/10 divide-y divide-white/5 overflow-hidden">
                {group.items.map((tx) => {
                  const cat = CATEGORY_MAP[tx.category];
                  const bankStyle = getBankColor(tx.bankName);
                  const accountName = tx.accountId ? accountsMap.get(tx.accountId) : null;
                  const timeStr = new Date(tx.timestamp).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={tx.id}
                      className="p-4 hover:bg-white/[0.03] transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 border border-white/10"
                          style={{ backgroundColor: `${cat.color}20` }}
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-white truncate">{tx.title}</p>
                            {tx.installmentTotal && tx.installmentTotal > 1 && (
                              <span
                                title={
                                  tx.installmentTotalAmount
                                    ? `Total da compra: ${formatBRL(tx.installmentTotalAmount)}`
                                    : undefined
                                }
                                className="px-2 py-0.5 rounded-md text-[10px] font-black bg-[#250d30] text-neon border border-neon/40"
                              >
                                {tx.installmentNumber || 1}/{tx.installmentTotal}
                              </span>
                            )}
                            {tx.isBusiness && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-brandPurple/25 text-brandPurple-light border border-brandPurple/40">
                                PJ
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-400">
                            <span
                              className="px-2 py-0.5 rounded-md font-bold text-[10px]"
                              style={{ backgroundColor: bankStyle.color, color: bankStyle.textColor }}
                            >
                              {tx.bankName}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white/5 text-slate-300 font-semibold">
                              {cat.name}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white/5 text-slate-400">
                              {tx.paymentMethod}
                            </span>
                            {accountName && <span>• {accountName}</span>}
                            <span>• {timeStr}</span>
                          </div>

                          {tx.note && (
                            <p className="text-xs text-slate-400 italic mt-1 truncate">{tx.note}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
                        <span
                          className={`text-base font-black ${
                            tx.type === 'INCOME' ? 'text-neon' : 'text-rose-400'
                          }`}
                        >
                          {tx.type === 'INCOME' ? '+ ' : '- '}
                          {formatBRL(tx.amount)}
                        </span>

                        {deletingId === tx.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleQuickDelete(tx.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="px-2 py-1.5 rounded-lg bg-white/10 text-slate-300 text-[11px]"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              aria-label="Editar transação"
                              className="p-2 rounded-xl text-slate-400 hover:text-neon hover:bg-white/10 transition"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(tx.id)}
                              aria-label="Excluir transação"
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
