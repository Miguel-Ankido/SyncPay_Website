import React, { useState } from 'react';
import { AlertTriangle, Edit3, ShieldAlert } from 'lucide-react';
import { evaluateBudgetExtrapolation, formatBRL } from '../../lib/financeUtils';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import type { CategoryBudget } from '../../types/finance';
import { EditBudgetModal } from './EditBudgetModal';

export const BudgetsTab: React.FC = () => {
  const { user } = useAuth();
  const { monthlyBudget, categories } = useFinance();
  const [selectedCategory, setSelectedCategory] = useState<CategoryBudget | null>(null);

  const userIncome = user?.monthlyIncome && user.monthlyIncome > 0 ? user.monthlyIncome : 0;
  const isOverIncome = userIncome > 0 && monthlyBudget.spent > userIncome;
  const isTotalBudgetOverIncome = userIncome > 0 && monthlyBudget.limit > userIncome;
  const totalBudgetExcess = isTotalBudgetOverIncome ? monthlyBudget.limit - userIncome : 0;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.min(100, Math.max(0, monthlyBudget.percentage));
  const strokeDashoffset = circumference - (circumference * clampedPct) / 100;

  const consolidatedColor =
    monthlyBudget.percentage > 90
      ? '#ef4444'
      : monthlyBudget.percentage >= 75
        ? '#f59e0b'
        : '#A3E635';

  const expenseCategories = categories.filter((c) => c.id !== 'salary');

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
          Metas do Mês
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Limites &amp; Orçamento</h2>
      </div>

      {/* Alerta quando o limite somado das metas extrapola a renda */}
      {isTotalBudgetOverIncome && (
        <div className="p-5 rounded-3xl bg-amber-950/45 border border-amber-500/50 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-300 flex-shrink-0 mt-0.5" />
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
              Limite Extrapolado nas Metas • +{formatBRL(totalBudgetExcess)} acima da renda
            </span>
            <h4 className="text-base font-extrabold text-white mt-0.5">
              A soma dos tetos configurados extrapola sua renda mensal!
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              O orçamento somado das metas (<strong>{formatBRL(monthlyBudget.limit)}</strong>) ultrapassa sua renda
              cadastrada de <strong>{formatBRL(userIncome)}</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Alerta caso gastos ultrapassem a renda */}
      {isOverIncome && (
        <div className="p-5 rounded-3xl bg-rose-950/50 border border-rose-500/50 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-400">
              Alerta Crítico • +{formatBRL(monthlyBudget.spent - userIncome)} acima da renda
            </span>
            <h4 className="text-base font-extrabold text-white mt-0.5">
              Os gastos deste mês ultrapassaram sua renda cadastrada!
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Total gasto no mês: <strong>{formatBRL(monthlyBudget.spent)}</strong> frente à renda de{' '}
              <strong>{formatBRL(userIncome)}</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Cartão Gauge Consolidado */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#250d30]/90 via-[#160a21] to-[#110619] border border-brandPurple/45 shadow-deep-purple flex flex-col md:flex-row items-center gap-8">
        <div className="relative w-36 h-36 flex items-center justify-center flex-shrink-0">
          <svg width="140" height="140" viewBox="0 0 124 124">
            <circle
              cx="62"
              cy="62"
              r={radius}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="10"
              fill="transparent"
            />
            <circle
              cx="62"
              cy="62"
              r={radius}
              stroke={consolidatedColor}
              strokeWidth="10"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              transform="rotate(-90 62 62)"
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-black" style={{ color: consolidatedColor }}>
              {monthlyBudget.percentage}%
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Gasto
            </span>
          </div>
        </div>

        <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-black/35 border border-white/10">
            <div className="flex items-center justify-between gap-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Teto Somado
              </span>
              {isTotalBudgetOverIncome && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black">
                  EXTRAPOLADO
                </span>
              )}
            </div>
            <span
              className={`text-lg font-black mt-1 block ${
                isTotalBudgetOverIncome ? 'text-amber-300' : 'text-white'
              }`}
            >
              {formatBRL(monthlyBudget.limit)}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-black/35 border border-white/10">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gasto do Mês
            </span>
            <span className="text-lg font-black text-rose-400 mt-1 block">
              {formatBRL(monthlyBudget.spent)}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-black/35 border border-white/10">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Restante
            </span>
            <span className="text-lg font-black text-neon mt-1 block">
              {formatBRL(monthlyBudget.remaining)}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-black/35 border border-white/10">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sua Renda
            </span>
            <span className="text-lg font-black text-brandPurple-light mt-1 block">
              {userIncome > 0 ? formatBRL(userIncome) : 'Não informada'}
            </span>
          </div>
        </div>
      </div>

      {/* Lista de Categorias */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
          Progresso por Categoria
        </h3>
        <span className="text-xs text-slate-400">Clique em qualquer card para ajustar o limite</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {expenseCategories.map((cat) => {
          const evalRes = evaluateBudgetExtrapolation(
            cat.spent,
            cat.budgetLimit,
            monthlyBudget.limit,
            userIncome,
          );
          const hasLimit = evalRes.hasLimit;
          const pct = hasLimit ? Math.round((cat.spent / cat.budgetLimit) * 100) : 0;

          let barColor = '#A3E635';
          let badgeText = 'NORMAL';
          let badgeClass = 'bg-neon/10 text-neon border-neon/35';

          if (!hasLimit) {
            barColor = '#475569';
            badgeText = 'SEM LIMITE';
            badgeClass = 'bg-white/5 text-slate-400 border-white/10';
          } else if (pct > 90) {
            barColor = '#ef4444';
            badgeText = pct > 100 ? 'LIMITE EXTRAPOLADO' : pct === 100 ? 'ESTOURADO' : 'CRÍTICO';
            badgeClass = 'bg-rose-500/15 text-rose-400 border-rose-500/35';
          } else if (pct >= 75) {
            barColor = '#f59e0b';
            badgeText = 'ATENÇÃO';
            badgeClass = 'bg-amber-500/15 text-amber-300 border-amber-500/35';
          }

          const extrapolationWarning =
            evalRes.isSpentExtrapolated && evalRes.isSingleLimitOverIncome
              ? `⚠️ Limite extrapolado: gasto excedeu em ${formatBRL(evalRes.spentExcessAmount)} e a meta ultrapassa sua renda em ${formatBRL(evalRes.singleIncomeExcessAmount)}.`
              : evalRes.isSpentExtrapolated
                ? `⚠️ Limite extrapolado na meta: gasto ultrapassou o teto em ${formatBRL(evalRes.spentExcessAmount)}.`
                : evalRes.isSingleLimitOverIncome
                  ? `⚠️ Limite extrapolado na meta: teto definido ultrapassa sua renda mensal em ${formatBRL(evalRes.singleIncomeExcessAmount)}.`
                  : evalRes.isTotalBudgetOverIncome
                    ? `⚠️ Orçamento extrapolado: soma das metas ultrapassa sua renda em ${formatBRL(evalRes.totalIncomeExcessAmount)}.`
                    : null;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`p-5 rounded-3xl bg-[#140a1d]/90 hover:bg-[#1b0d28] border text-left transition group ${
                evalRes.isSpentExtrapolated
                  ? 'border-rose-500/50 hover:border-rose-400'
                  : evalRes.isSingleLimitOverIncome || evalRes.isTotalBudgetOverIncome
                    ? 'border-amber-500/45 hover:border-amber-400'
                    : 'border-white/10 hover:border-brandPurple/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-base font-extrabold text-white">{cat.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${badgeClass}`}>
                    {badgeText}
                  </span>
                  {(evalRes.isSingleLimitOverIncome || evalRes.isTotalBudgetOverIncome) && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black border bg-amber-500/15 text-amber-300 border-amber-500/35">
                      LIMITE EXTRAPOLADO
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-300">
                  <strong className="text-white">{formatBRL(cat.spent)}</strong> /{' '}
                  {hasLimit ? formatBRL(cat.budgetLimit) : 'Sem teto'}
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${hasLimit ? Math.min(100, Math.max(2, pct)) : 0}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>

              {extrapolationWarning && (
                <div
                  className={`mt-3 px-3 py-2 rounded-xl border text-[11px] font-bold ${
                    evalRes.isSpentExtrapolated
                      ? 'bg-rose-950/55 border-rose-500/40 text-rose-200'
                      : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                  }`}
                >
                  {extrapolationWarning}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span>{hasLimit ? `${pct}% utilizado` : 'Toque para definir um teto'}</span>
                <span className="inline-flex items-center gap-1 font-bold text-brandPurple-light group-hover:text-neon transition">
                  <Edit3 className="w-3.5 h-3.5" /> Editar meta
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <EditBudgetModal
        category={selectedCategory}
        onClose={() => setSelectedCategory(null)}
      />
    </div>
  );
};
