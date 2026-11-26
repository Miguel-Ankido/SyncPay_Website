import React, { useMemo, useState } from 'react';
import { formatBRL, formatCompactNumber } from '../../lib/financeUtils';
import { useFinance } from '../../context/financeContextDef';

export const AnalyticsTab: React.FC = () => {
  const { bankSummaries, categories, monthlyHistory, totalIncome, totalExpenses } = useFinance();
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const currentMonth = monthlyHistory[monthlyHistory.length - 1] || null;
  const prevMonth = monthlyHistory.length >= 2 ? monthlyHistory[monthlyHistory.length - 2] : null;

  const expenseTrend = useMemo(() => {
    if (!currentMonth || !prevMonth || prevMonth.expense === 0) return null;
    return Math.round(((currentMonth.expense - prevMonth.expense) / prevMonth.expense) * 100);
  }, [currentMonth, prevMonth]);

  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;

  // Escala do gráfico de 6 meses
  const maxMonthlyVal = Math.max(
    ...monthlyHistory.map((m) => Math.max(m.income, m.expense)),
    100,
  );

  const chartPoints = useMemo(() => {
    return monthlyHistory.map((m, idx) => {
      const x = 35 + idx * 70;
      const yIncome = 135 - (m.income / maxMonthlyVal) * 105;
      const yExpense = 135 - (m.expense / maxMonthlyVal) * 105;
      return { ...m, x, yIncome, yExpense };
    });
  }, [monthlyHistory, maxMonthlyVal]);

  const incomePolyline = chartPoints.map((p) => `${p.x},${p.yIncome}`).join(' ');
  const expensePolyline = chartPoints.map((p) => `${p.x},${p.yExpense}`).join(' ');

  // Donut SVG por categoria
  const activeCategories = categories.filter((c) => c.id !== 'salary' && c.spent > 0);
  const totalCategorySpent = activeCategories.reduce((sum, c) => sum + c.spent, 0);
  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const arcs = useMemo(() => {
    const sorted = [...activeCategories].sort((a, b) => b.spent - a.spent);
    return sorted.reduce<{
      angle: number;
      items: Array<{
        id: string;
        name: string;
        color: string;
        spent: number;
        percentage: number;
        strokeDash: number;
        rotation: number;
      }>;
    }>(
      (acc, cat) => {
        const fraction = totalCategorySpent > 0 ? cat.spent / totalCategorySpent : 0;
        const strokeDash = fraction * donutCircumference;
        const rotation = acc.angle - 90;
        return {
          angle: acc.angle + fraction * 360,
          items: [
            ...acc.items,
            {
              id: cat.id,
              name: cat.name,
              color: cat.color,
              spent: cat.spent,
              percentage: Math.round(fraction * 100),
              strokeDash,
              rotation,
            },
          ],
        };
      },
      { angle: 0, items: [] },
    ).items;
  }, [activeCategories, totalCategorySpent, donutCircumference]);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
          Analítica Financeira
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-white">Gráficos &amp; Insights</h2>
      </div>

      {/* KPIs Rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Taxa de Retenção
          </span>
          <span
            className={`text-2xl sm:text-3xl font-black mt-1 block ${
              savingsRate >= 0 ? 'text-neon' : 'text-rose-400'
            }`}
          >
            {savingsRate}%
          </span>
          <span className="text-xs text-slate-400">Parcela preservada das receitas</span>
        </div>

        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Despesas do Mês Atual
          </span>
          <span className="text-2xl sm:text-3xl font-black text-rose-400 mt-1 block">
            {formatBRL(currentMonth?.expense ?? 0)}
          </span>
          <span className="text-xs text-slate-400">{currentMonth?.monthName || 'Mês corrente'}</span>
        </div>

        <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Comparativo vs Mês Anterior
          </span>
          <span
            className={`text-2xl sm:text-3xl font-black mt-1 block ${
              expenseTrend === null
                ? 'text-slate-300'
                : expenseTrend <= 0
                  ? 'text-neon'
                  : 'text-rose-400'
            }`}
          >
            {expenseTrend === null ? '—' : `${expenseTrend > 0 ? '↑' : '↓'} ${Math.abs(expenseTrend)}%`}
          </span>
          <span className="text-xs text-slate-400">
            {prevMonth ? `Frente a ${prevMonth.monthName}` : 'Sem histórico comparativo'}
          </span>
        </div>
      </div>

      {/* Gráficos Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Receitas vs Despesas (6 Meses) */}
        <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
                Evolução Semestral
              </span>
              <h3 className="text-lg font-extrabold text-white">Receitas vs Despesas</h3>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-neon" /> Receitas
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-200 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Despesas
              </span>
            </div>
          </div>

          <svg viewBox="0 0 420 170" className="w-full h-52 overflow-visible">
            <line x1="20" y1="135" x2="405" y2="135" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            <line
              x1="20"
              y1="80"
              x2="405"
              y2="80"
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <line
              x1="20"
              y1="25"
              x2="405"
              y2="25"
              stroke="rgba(255,255,255,0.04)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />

            <polyline fill="none" stroke="#A3E635" strokeWidth="3" points={incomePolyline} />
            <polyline fill="none" stroke="#f87171" strokeWidth="3" points={expensePolyline} />

            {chartPoints.map((pt, idx) => (
              <g
                key={pt.monthKey}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredMonthIdx(idx)}
                onMouseLeave={() => setHoveredMonthIdx(null)}
              >
                <line
                  x1={pt.x}
                  y1="20"
                  x2={pt.x}
                  y2="135"
                  stroke={hoveredMonthIdx === idx ? 'rgba(168,85,247,0.35)' : 'transparent'}
                  strokeWidth="12"
                />
                <circle cx={pt.x} cy={pt.yIncome} r={hoveredMonthIdx === idx ? 6 : 4} fill="#A3E635" />
                <circle cx={pt.x} cy={pt.yExpense} r={hoveredMonthIdx === idx ? 6 : 4} fill="#f87171" />
                <text
                  x={pt.x}
                  y="156"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={hoveredMonthIdx === idx ? '800' : '600'}
                  fill={hoveredMonthIdx === idx ? '#A3E635' : '#94a3b8'}
                >
                  {pt.short}
                </text>
              </g>
            ))}
          </svg>

          <div className="mt-3 pt-3 border-t border-white/10 text-xs text-slate-300 min-h-[20px]">
            {hoveredMonthIdx !== null && chartPoints[hoveredMonthIdx] ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-white">{chartPoints[hoveredMonthIdx].monthName}:</strong>
                <div className="flex items-center gap-4">
                  <span className="text-neon font-bold">
                    ↑ {formatBRL(chartPoints[hoveredMonthIdx].income)}
                  </span>
                  <span className="text-rose-400 font-bold">
                    ↓ {formatBRL(chartPoints[hoveredMonthIdx].expense)}
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-slate-400">Passe o mouse sobre os pontos para ver os valores exatos.</span>
            )}
          </div>
        </div>

        {/* Donut Distribuição por Categoria */}
        <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 flex flex-col justify-between">
          <div className="mb-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
              Mês Corrente
            </span>
            <h3 className="text-lg font-extrabold text-white">Distribuição por Categoria</h3>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
            <div className="relative w-36 h-36 flex items-center justify-center flex-shrink-0">
              <svg width="140" height="140" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                  fill="transparent"
                />
                {arcs.map((arc) => (
                  <circle
                    key={arc.id}
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    stroke={arc.color}
                    strokeWidth="12"
                    strokeDasharray={`${arc.strokeDash} ${donutCircumference}`}
                    fill="transparent"
                    transform={`rotate(${arc.rotation} 60 60)`}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total
                </span>
                <span className="text-base font-black text-white">
                  {totalCategorySpent > 0 ? formatCompactNumber(totalCategorySpent) : 'R$ 0'}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {arcs.length === 0 ? (
                <p className="text-xs text-slate-400">Sem despesas registradas neste mês.</p>
              ) : (
                arcs.map((arc) => (
                  <div key={arc.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: arc.color }}
                      />
                      <span className="text-slate-200 font-semibold truncate">{arc.name}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-slate-400">{formatBRL(arc.spent)}</span>
                      <span className="font-black text-white w-9 text-right">{arc.percentage}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Ranking de Bancos / Instituições */}
      <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10">
        <div className="mb-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandPurple-light">
            Consolidado Histórico
          </span>
          <h3 className="text-lg font-extrabold text-white">Ranking por Instituição / Banco</h3>
        </div>

        {bankSummaries.length === 0 ? (
          <p className="text-xs sm:text-sm text-slate-400 py-4">
            Sem lançamentos registrados por instituição ainda.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bankSummaries.map((bank, idx) => (
              <div
                key={bank.bankName}
                className="p-4 rounded-2xl bg-black/35 border border-white/10 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-[#250d30] border border-brandPurple/40 text-xs font-black text-neon flex items-center justify-center flex-shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white truncate">{bank.bankName}</p>
                      <p className="text-[11px] text-slate-400">
                        {bank.transactionCount} lançamento(s) • Maior impacto: {bank.topCategoryName}
                      </p>
                    </div>
                  </div>
                  <span className="text-base font-black text-rose-400 flex-shrink-0">
                    {formatBRL(bank.totalSpent)}
                  </span>
                </div>

                {bank.breakdown.length > 0 && (
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden flex">
                    {bank.breakdown.map((b) => (
                      <div
                        key={b.categoryId}
                        title={`${b.categoryName}: ${formatBRL(b.amount)} (${b.percentage}%)`}
                        style={{ width: `${b.percentage}%`, backgroundColor: b.color }}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
