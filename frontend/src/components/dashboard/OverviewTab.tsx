import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CreditCard,
  Plus,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CATEGORY_MAP,
  evaluateBudgetExtrapolation,
  formatBRL,
  formatCompactNumber,
  getBankColor,
  isImageAvatarUri,
} from '../../lib/financeUtils';
import { isFutureInstallment } from '../../lib/installmentUtils';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import type { Transaction } from '../../types/finance';

export type DashboardTabKey = 'overview' | 'transactions' | 'accounts' | 'budgets' | 'analytics' | 'admin';

interface OverviewTabProps {
  onNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigateTab: (tab: DashboardTabKey) => void;
  onOpenProfile?: () => void;
  onOpenAlerts?: (initialTab?: 'ALERTS' | 'PREFERENCES') => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  onNewTransaction,
  onEditTransaction,
  onNavigateTab,
  onOpenProfile,
  onOpenAlerts,
}) => {
  const { user } = useAuth();
  const {
    totalBalance,
    accountsInitialTotal,
    totalIncome,
    totalExpenses,
    futureInstallmentsTotal,
    monthlyBudget,
    transactions,
    accounts,
    accountBalances,
    weeklyData,
    categories,
    appAlerts,
    installmentPlans,
    dismissAlert,
  } = useFinance();

  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);

  const firstName = user?.name ? user.name.trim().split(' ')[0] : 'Usuário';
  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';

  const userIncome = user?.monthlyIncome && user.monthlyIncome > 0 ? user.monthlyIncome : 0;
  const currentMonthSpent = monthlyBudget.spent;
  const isOverIncome = userIncome > 0 && currentMonthSpent > userIncome;
  const isNearIncome = userIncome > 0 && !isOverIncome && currentMonthSpent >= userIncome * 0.85;
  const isTotalBudgetOverIncome = userIncome > 0 && monthlyBudget.limit > userIncome;

  const weekTotal = weeklyData.reduce((sum, d) => sum + d.amount, 0);
  const maxDayAmount = Math.max(...weeklyData.map((d) => d.amount), 1);

  const recentTransactions = transactions.filter((t) => !isFutureInstallment(t)).slice(0, 6);
  const topAppAlert = appAlerts[0] || null;
  const activeAccounts = accounts.filter((a) => a.isActive);
  const topBudgetCategories = categories.filter((c) => c.id !== 'salary').slice(0, 4);

  const gaugeColor =
    monthlyBudget.percentage > 90
      ? '#ef4444'
      : monthlyBudget.percentage >= 75
        ? '#f59e0b'
        : '#A3E635';

  return (
    <div className="space-y-6">
      {/* Cabeçalho Home com Foto de Perfil */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#250d30]/90 via-[#170921] to-[#12071a] border border-brandPurple/40 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onOpenProfile}
            title="Editar foto e perfil"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#250d30] border-2 border-brandPurple/60 hover:border-neon flex items-center justify-center text-xl font-black text-neon overflow-hidden flex-shrink-0 transition shadow-purple-glow"
          >
            {isImageAvatarUri(user?.avatarUrl) ? (
              <img
                src={user?.avatarUrl}
                alt={`Foto de ${firstName}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{user?.avatarUrl || userInitial}</span>
            )}
          </button>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-brandPurple-light">
              Bem-vindo(a) de volta
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-white truncate">Olá, {firstName}</h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 hover:text-neon transition flex-shrink-0"
        >
          Editar Foto / Perfil
        </button>
      </div>

      {/* Aviso prioritário do Motor de Alertas (Parcelas Restantes ou Proximidade de Limite) */}
      {topAppAlert && (
        <div
          className={`p-4 sm:p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            topAppAlert.severity === 'danger'
              ? 'bg-rose-950/45 border-rose-500/45'
              : topAppAlert.severity === 'warning'
                ? 'bg-amber-950/45 border-amber-500/45'
                : 'bg-[#250d30]/75 border-brandPurple/50'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-black/35 text-neon flex-shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-neon">
                {topAppAlert.kind === 'INSTALLMENT_PROGRESS'
                  ? 'Alerta de Parcelamento'
                  : 'Alerta de Limite'}
              </span>
              <h4 className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                {topAppAlert.title}
              </h4>
              <p className="text-xs sm:text-sm text-slate-200 mt-0.5">{topAppAlert.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-center flex-shrink-0">
            {onOpenAlerts && (
              <button
                type="button"
                onClick={() => onOpenAlerts('ALERTS')}
                className="px-3.5 py-2 rounded-xl bg-black/40 hover:bg-black/60 border border-white/15 text-xs font-bold text-neon transition"
              >
                Ver Todos ({appAlerts.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissAlert(topAppAlert.id)}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 transition"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {/* Aviso de Metas Extrapoladas */}
      {isTotalBudgetOverIncome && (
        <div className="p-4 sm:p-5 rounded-3xl bg-amber-950/45 border border-amber-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-300 flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Limite Extrapolado nas Metas
              </span>
              <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                A soma dos limites das metas ({formatBRL(monthlyBudget.limit)}) ultrapassa sua renda mensal (
                {formatBRL(userIncome)}) em{' '}
                <strong className="text-amber-300">{formatBRL(monthlyBudget.limit - userIncome)}</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('budgets')}
            className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 transition self-start sm:self-center"
          >
            Ver Metas →
          </button>
        </div>
      )}
      {/* Alertas de Renda Mensal */}
      {isOverIncome && (
        <div className="p-4 sm:p-5 rounded-3xl bg-rose-950/50 border border-rose-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-rose-500/20 text-rose-400 flex-shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-rose-400">
                Alerta Crítico de Orçamento
              </span>
              <h4 className="text-base font-extrabold text-white">
                Seus gastos deste mês ultrapassaram sua renda mensal!
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Despesas no mês ({formatBRL(currentMonthSpent)}) superaram sua renda de{' '}
                {formatBRL(userIncome)} em{' '}
                <strong className="text-rose-300">{formatBRL(currentMonthSpent - userIncome)}</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('budgets')}
            className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-bold text-rose-200 transition self-start sm:self-center"
          >
            Revisar Limites →
          </button>
        </div>
      )}

      {isNearIncome && (
        <div className="p-4 sm:p-5 rounded-3xl bg-amber-950/40 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-300 flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Atenção ({Math.round((currentMonthSpent / userIncome) * 100)}% da renda comprometida)
              </span>
              <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                Você já utilizou {formatBRL(currentMonthSpent)} da sua renda cadastrada de {formatBRL(userIncome)}.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cards de Resumo (4 KPIs principais) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Saldo Consolidado */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#250d30] via-[#1b0a25] to-[#110719] border border-brandPurple/45 shadow-deep-purple">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-brandPurple-light">
              Saldo Consolidado
            </span>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <Wallet className="w-4 h-4 text-neon" />
            </div>
          </div>
          <p className={`text-2xl sm:text-3xl font-black tracking-tight ${totalBalance >= 0 ? 'text-white' : 'text-rose-400'}`}>
            {formatBRL(totalBalance)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {accountsInitialTotal !== 0
              ? `Inclui ${formatBRL(accountsInitialTotal)} em saldos iniciais`
              : `${activeAccounts.length} conta(s) ativa(s)`}
          </p>
        </div>

        {/* Entradas */}
        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Total de Entradas
            </span>
            <div className="p-2 rounded-xl bg-neon/10 border border-neon/25">
              <ArrowUpRight className="w-4 h-4 text-neon" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-neon tracking-tight">
            {formatBRL(totalIncome)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {transactions.filter((t) => t.type === 'INCOME').length} receita(s) registrada(s)
          </p>
        </div>

        {/* Saídas */}
        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Total de Saídas
            </span>
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/25">
              <ArrowDownRight className="w-4 h-4 text-rose-400" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-rose-400 tracking-tight">
            {formatBRL(totalExpenses)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {formatBRL(currentMonthSpent)} gastos neste mês
            {futureInstallmentsTotal > 0 ? ` • +${formatBRL(futureInstallmentsTotal)} futuros` : ''}
          </p>
        </div>

        {/* Orçamento & Economia */}
        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Limite Mensal Restante
            </span>
            <div className="p-2 rounded-xl bg-brandPurple/15 border border-brandPurple/30">
              <TrendingUp className="w-4 h-4 text-brandPurple-light" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {formatBRL(monthlyBudget.remaining)}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, monthlyBudget.percentage)}%`,
                  backgroundColor: gaugeColor,
                }}
              />
            </div>
            <span className="text-[11px] font-bold" style={{ color: gaugeColor }}>
              {monthlyBudget.percentage}%
            </span>
          </div>
        </div>
      </div>

      {/* Linha Central: Fluxo Semanal + Resumo de Limites */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico Fluxo Semanal SVG */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
                Segunda a Domingo
              </span>
              <h3 className="text-lg font-extrabold text-white">Fluxo de Saídas Semanal</h3>
            </div>
            <div className="text-right">
              <span className="block text-[11px] text-slate-400">Total da semana</span>
              <span className="text-base font-black text-neon">{formatBRL(weekTotal)}</span>
            </div>
          </div>

          <div className="w-full">
            <svg viewBox="0 0 420 175" className="w-full h-48 overflow-visible">
              <line x1="12" y1="140" x2="408" y2="140" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <line
                x1="12"
                y1="80"
                x2="408"
                y2="80"
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {weeklyData.map((day, idx) => {
                const slotW = 56;
                const x = 18 + idx * slotW;
                const barW = 28;
                const barH = day.amount > 0 ? Math.max(12, Math.round((day.amount / maxDayAmount) * 105)) : 8;
                const y = 140 - barH;
                const isHovered = hoveredDayIdx === idx;
                const fill = day.isToday
                  ? '#A3E635'
                  : day.isPeak
                    ? '#A855F7'
                    : isHovered
                      ? '#C084FC'
                      : '#2d153d';

                return (
                  <g
                    key={day.dayName}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onMouseLeave={() => setHoveredDayIdx(null)}
                  >
                    {day.amount > 0 && (
                      <text
                        x={x + barW / 2}
                        y={y - 7}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill={day.isToday ? '#A3E635' : '#cbd5e1'}
                      >
                        {formatCompactNumber(day.amount)}
                      </text>
                    )}
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="7"
                      fill={fill}
                      className="transition-all duration-300"
                    />
                    <text
                      x={x + barW / 2}
                      y="162"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={day.isToday ? '800' : '600'}
                      fill={day.isToday ? '#A3E635' : '#94a3b8'}
                    >
                      {day.short}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-neon" /> Hoje
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-brandPurple" /> Pico da semana
              </span>
            </div>
            {hoveredDayIdx !== null && weeklyData[hoveredDayIdx] ? (
              <span className="font-bold text-white">
                {weeklyData[hoveredDayIdx].dayName}: {formatBRL(weeklyData[hoveredDayIdx].amount)} (
                {weeklyData[hoveredDayIdx].percentage}%)
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className="text-brandPurple-light hover:text-neon font-bold transition"
              >
                Ver análise completa →
              </button>
            )}
          </div>
        </div>

        {/* Mini Resumo de Metas por Categoria */}
        <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
                  Orçamento
                </span>
                <h3 className="text-lg font-extrabold text-white">Tetos do Mês</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('budgets')}
                className="text-xs font-bold text-neon hover:underline"
              >
                Ajustar
              </button>
            </div>

            <div className="space-y-4">
              {topBudgetCategories.map((cat) => {
                const pct = cat.budgetLimit > 0 ? Math.round((cat.spent / cat.budgetLimit) * 100) : 0;
                const ext = evaluateBudgetExtrapolation(
                  cat.spent,
                  cat.budgetLimit,
                  monthlyBudget.limit,
                  userIncome,
                );
                const barColor =
                  pct > 90 ? '#ef4444' : pct >= 75 ? '#f59e0b' : cat.color;

                return (
                  <div key={cat.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                      <span className="font-bold text-slate-200 flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="truncate">{cat.name}</span>
                        {ext.isAnyExtrapolated && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-extrabold flex-shrink-0">
                            EXTRAPOLADO
                          </span>
                        )}
                      </span>
                      <span className="text-slate-400 font-semibold flex-shrink-0">
                        <strong className="text-white">{formatBRL(cat.spent)}</strong> /{' '}
                        {cat.budgetLimit > 0 ? formatBRL(cat.budgetLimit) : '∞'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${cat.budgetLimit > 0 ? Math.min(100, pct) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('budgets')}
            className="mt-6 w-full py-2.5 rounded-xl bg-[#250d30] hover:bg-[#371547] border border-brandPurple/40 text-xs font-bold text-white transition"
          >
            Gerenciar Todos os Limites
          </button>
        </div>
      </div>

      {/* Linha Inferior: Minhas Contas + Atividade Recente */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Minhas Contas */}
        <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
                Carteiras
              </span>
              <h3 className="text-lg font-extrabold text-white">Minhas Contas</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('accounts')}
              className="text-xs font-bold text-neon hover:underline"
            >
              Gerenciar
            </button>
          </div>

          {accounts.length === 0 ? (
            <div className="p-5 rounded-2xl bg-black/30 border border-dashed border-white/15 text-center">
              <CreditCard className="w-7 h-7 text-brandPurple-light mx-auto mb-2" />
              <p className="text-xs text-slate-300 font-medium mb-3">
                Nenhuma conta cadastrada ainda.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('accounts')}
                className="px-4 py-2 rounded-xl bg-[#250d30] border border-brandPurple/50 text-xs font-bold text-neon"
              >
                + Adicionar Conta
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {accounts.slice(0, 4).map((acc) => {
                const calc = accountBalances[acc.id];
                const currentBal = calc ? calc.current : acc.initialBalance;
                return (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-black/35 border border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3 h-8 rounded-full flex-shrink-0"
                        style={{ backgroundColor: acc.color || '#A855F7' }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{acc.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {acc.bank || acc.type} {!acc.isActive && '• Inativa'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-black flex-shrink-0 ${
                        currentBal >= 0 ? 'text-white' : 'text-rose-400'
                      }`}
                    >
                      {formatBRL(currentBal)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Atividade Recente */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
                Sincronizado em Tempo Real
              </span>
              <h3 className="text-lg font-extrabold text-white">Atividade Recente</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onNewTransaction}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition"
              >
                <Plus className="w-4 h-4" />
                <span>Nova</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-200 transition"
              >
                Ver Extrato
              </button>
            </div>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-2xl bg-black/25 border border-dashed border-white/15">
              <p className="text-sm font-bold text-white">Nenhuma movimentação registrada ainda</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Lance receitas e despesas aqui pela Web ou receba capturas automáticas do app Android.
              </p>
              <button
                type="button"
                onClick={onNewTransaction}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neon text-slate-950 font-black text-xs shadow-neon"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Primeiro Lançamento</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {recentTransactions.map((tx) => {
                const cat = CATEGORY_MAP[tx.category];
                const bankStyle = getBankColor(tx.bankName);
                const d = new Date(tx.timestamp);

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full py-3.5 px-2 -mx-2 rounded-2xl hover:bg-white/5 transition flex items-center justify-between gap-4 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border border-white/10"
                        style={{ backgroundColor: `${cat.color}20` }}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-white truncate">{tx.title}</p>
                          {tx.installmentTotal && tx.installmentTotal > 1 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#250d30] text-neon border border-neon/40 text-[10px] font-black flex-shrink-0">
                              {tx.installmentNumber || 1}/{tx.installmentTotal}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
                          <span
                            className="px-1.5 py-0.5 rounded font-bold text-[10px]"
                            style={{ backgroundColor: bankStyle.color, color: bankStyle.textColor }}
                          >
                            {tx.bankName}
                          </span>
                          <span>• {cat.name}</span>
                          <span>
                            • {d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}{' '}
                            {d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-sm font-black flex-shrink-0 ${
                        tx.type === 'INCOME' ? 'text-neon' : 'text-rose-400'
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+ ' : '- '}
                      {formatBRL(tx.amount)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {/* Resumo de Compras Parceladas Ativas */}
      {installmentPlans.length > 0 && (
        <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
                Parcelamentos
              </span>
              <h3 className="text-lg font-extrabold text-white">Compras Parceladas Ativas</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="text-xs font-bold text-neon hover:underline"
            >
              Ver no Extrato →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {installmentPlans.slice(0, 6).map((plan) => (
              <div
                key={plan.groupId}
                className="p-4 rounded-2xl bg-black/35 border border-white/10 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{plan.title}</p>
                    <p className="text-[11px] text-slate-400">{plan.bankName}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-[#250d30] border border-neon/40 text-neon text-[11px] font-black flex-shrink-0">
                    {plan.currentInstallment}/{plan.totalInstallments}
                  </span>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {plan.remainingCount > 0
                      ? `Faltam ${plan.remainingCount} de ${plan.totalInstallments}`
                      : 'Última parcela neste mês'}
                  </span>
                  <span className="font-black text-white">
                    {plan.remainingCount > 0 ? formatBRL(plan.remainingAmount) : formatBRL(plan.currentAmount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
