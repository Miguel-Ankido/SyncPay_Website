import React, { useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { evaluateBudgetExtrapolation, formatBRL } from '../../lib/financeUtils';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import type { CategoryBudget } from '../../types/finance';

interface EditBudgetModalProps {
  category: CategoryBudget | null;
  onClose: () => void;
}

const EditBudgetModalContent: React.FC<{
  category: CategoryBudget;
  onClose: () => void;
}> = ({ category, onClose }) => {
  const { user } = useAuth();
  const { categories, updateCategoryBudget } = useFinance();

  const [limitStr, setLimitStr] = useState(
    category.budgetLimit > 0 ? category.budgetLimit.toFixed(2).replace('.', ',') : '',
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const userIncome = user?.monthlyIncome && user.monthlyIncome > 0 ? user.monthlyIncome : 0;
  const normalized = limitStr.replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, '');
  const parsedLimit = Math.max(0, parseFloat(normalized) || 0);
  const remaining = Math.max(0, parsedLimit - category.spent);

  const otherCategoriesTotal = categories
    .filter((c) => c.id !== category.id && c.id !== 'salary')
    .reduce((sum, c) => sum + c.budgetLimit, 0);
  const newTotalLimit = otherCategoriesTotal + parsedLimit;

  const extrapolation = evaluateBudgetExtrapolation(
    category.spent,
    parsedLimit,
    newTotalLimit,
    userIncome,
  );
  const isOverBudget = extrapolation.isSpentExtrapolated;
  const exceedsIncome =
    extrapolation.isSingleLimitOverIncome || extrapolation.isTotalBudgetOverIncome;

  const handleAddQuick = (increment: number) => {
    const next = parsedLimit + increment;
    setLimitStr(next.toFixed(2).replace('.', ','));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    setSaving(true);
    const res = await updateCategoryBudget(category.id, parsedLimit);
    setSaving(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Não foi possível salvar o limite.');
      return;
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
              Gestão de Metas
            </span>
            <h3 className="text-2xl font-black text-white mt-0.5 flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
              {category.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/10 mb-5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gasto neste mês
            </span>
            <span className="text-base font-black text-rose-400">{formatBRL(category.spent)}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Teto anterior
            </span>
            <span className="text-base font-black text-white">
              {category.budgetLimit > 0 ? formatBRL(category.budgetLimit) : 'Sem teto'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Novo Limite Mensal (R$)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neon font-black text-base">
                R$
              </span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0,00 (0 = sem teto)"
                value={limitStr}
                onChange={(e) => setLimitStr(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-black/45 border border-white/15 text-white text-lg font-black placeholder-slate-500 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
              />
            </div>

            <div className="grid grid-cols-4 gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => handleAddQuick(100)}
                className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200"
              >
                +100
              </button>
              <button
                type="button"
                onClick={() => handleAddQuick(200)}
                className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200"
              >
                +200
              </button>
              <button
                type="button"
                onClick={() => handleAddQuick(500)}
                className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200"
              >
                +500
              </button>
              <button
                type="button"
                onClick={() => setLimitStr('')}
                className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-400"
              >
                Sem teto
              </button>
            </div>
          </div>

          {exceedsIncome && (
            <div className="p-3.5 rounded-2xl bg-amber-950/60 border border-amber-500/50 text-amber-100 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold text-amber-300">
                  Limite extrapolado na meta
                </strong>
                {extrapolation.isSingleLimitOverIncome ? (
                  <>
                    Este valor ultrapassa sua renda mensal ({formatBRL(userIncome)}) em{' '}
                    <strong>{formatBRL(extrapolation.singleIncomeExcessAmount)}</strong>.{' '}
                  </>
                ) : (
                  <>
                    Com este valor, a soma das metas será <strong>{formatBRL(newTotalLimit)}</strong>,
                    ultrapassando sua renda de {formatBRL(userIncome)} em{' '}
                    <strong>{formatBRL(extrapolation.totalIncomeExcessAmount)}</strong>.{' '}
                  </>
                )}
                Você pode salvar mesmo assim — um alerta ficará visível na meta.
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <div
            className={`p-3 rounded-xl text-xs font-semibold border ${
              isOverBudget
                ? 'bg-rose-950/45 border-rose-500/45 text-rose-200'
                : 'bg-emerald-950/35 border-emerald-500/30 text-emerald-200'
            }`}
          >
            {parsedLimit === 0
              ? 'Esta categoria ficará sem limite definido.'
              : isOverBudget
                ? `⚠️ Limite extrapolado pelos gastos: as despesas atuais ultrapassam este teto em ${formatBRL(category.spent - parsedLimit)}.`
                : `Margem disponível após ajuste: ${formatBRL(remaining)}.`}
          </div>

          <button
            type="submit"
            disabled={saving}
            className={`w-full py-3.5 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition ${
              exceedsIncome || isOverBudget
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                : 'bg-neon hover:bg-neon-hover text-slate-950 shadow-neon'
            } disabled:opacity-50`}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {exceedsIncome || isOverBudget
                ? 'Salvar com Limite Extrapolado'
                : 'Confirmar Novo Limite'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};

export const EditBudgetModal: React.FC<EditBudgetModalProps> = ({ category, onClose }) => {
  if (!category) return null;
  return <EditBudgetModalContent key={category.id} category={category} onClose={onClose} />;
};
