import React, { useState } from 'react';
import { Check, Crown, Sparkles, Zap } from 'lucide-react';
import { formatBRL } from '../lib/financeUtils';
import {
  PLAN_CONFIG,
  PLAN_ORDER,
  getAnnualSavingsPercent,
  type BillingCycle,
  type PlanTier,
} from '../lib/plans';

interface PricingCardsProps {
  currentPlan?: PlanTier | null;
  highlightedPlan?: PlanTier;
  onSelectPlan?: (tier: PlanTier, cycle: BillingCycle) => void;
  compact?: boolean;
}

export const PricingCards: React.FC<PricingCardsProps> = ({
  currentPlan = null,
  highlightedPlan = 'pro',
  onSelectPlan,
  compact = false,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  const maxSavings = Math.max(
    getAnnualSavingsPercent('pro'),
    getAnnualSavingsPercent('ultra'),
  );

  const handlePlanAction = (tier: PlanTier) => {
    const def = PLAN_CONFIG[tier];
    if (def.checkoutUrl) {
      window.open(def.checkoutUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (onSelectPlan) {
      onSelectPlan(tier, billingCycle);
    }

    if (tier !== 'free') {
      const cycleLabel = billingCycle === 'annual' ? 'anual' : 'mensal';
      const price = billingCycle === 'annual' ? def.annualPrice : def.monthlyPrice;
      setSelectedNotice(
        `Plano ${def.name} (${cycleLabel} • ${formatBRL(price)}) selecionado! O checkout online será conectado em breve. Se você recebeu cortesia VIP, o acesso é liberado automaticamente no seu e-mail.`,
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toggle Mensal / Anual */}
      <div className="flex flex-col items-center justify-center gap-2">
        <div className="inline-flex items-center p-1 rounded-2xl bg-black/45 border border-brandPurple/40">
          <button
            type="button"
            onClick={() => {
              setBillingCycle('monthly');
              setSelectedNotice(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition ${
              billingCycle === 'monthly'
                ? 'bg-[#250d30] text-white border border-brandPurple/60 shadow-purple-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => {
              setBillingCycle('annual');
              setSelectedNotice(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition flex items-center gap-2 ${
              billingCycle === 'annual'
                ? 'bg-neon text-slate-950 shadow-neon'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Anual</span>
            {maxSavings > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                  billingCycle === 'annual'
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-neon/15 text-neon border border-neon/35'
                }`}
              >
                -{maxSavings}%
              </span>
            )}
          </button>
        </div>
      </div>

      {selectedNotice && (
        <div className="p-4 rounded-2xl bg-[#250d30]/90 border border-neon/45 text-xs sm:text-sm text-slate-100 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-neon flex-shrink-0 mt-0.5" />
            <span>{selectedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedNotice(null)}
            className="text-xs font-bold text-slate-400 hover:text-white flex-shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Grid de 3 Planos */}
      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-3 gap-4' : 'lg:grid-cols-3 gap-6'}`}>
        {PLAN_ORDER.map((tier) => {
          const def = PLAN_CONFIG[tier];
          const isCurrent = currentPlan === tier;
          const isHighlighted = tier === highlightedPlan;
          const isUltra = tier === 'ultra';
          const price =
            billingCycle === 'annual' ? def.annualPrice : def.monthlyPrice;
          const monthlyEquivalent =
            billingCycle === 'annual' && def.annualPrice > 0
              ? def.annualPrice / 12
              : null;
          const savingsPct = getAnnualSavingsPercent(tier);

          return (
            <div
              key={tier}
              className={`relative rounded-3xl flex flex-col justify-between transition ${
                compact ? 'p-5' : 'p-6 sm:p-7'
              } ${
                isHighlighted
                  ? 'bg-gradient-to-b from-[#250d30] via-[#1a0a24] to-[#110619] border-2 border-neon/75 shadow-deep-purple'
                  : isUltra
                    ? 'bg-gradient-to-b from-[#250d30]/80 via-[#160820] to-[#0f0617] border border-brandPurple/55'
                    : 'bg-[#140a1d]/90 border border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                        isUltra
                          ? 'bg-neon/15 border-neon/45 text-neon'
                          : tier === 'pro'
                            ? 'bg-brandPurple/20 border-brandPurple/50 text-brandPurple-light'
                            : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      {isUltra ? (
                        <Crown className="w-4 h-4" />
                      ) : tier === 'pro' ? (
                        <Zap className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-white leading-tight">{def.name}</h3>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {def.shortLabel}
                      </span>
                    </div>
                  </div>

                  {isCurrent ? (
                    <span className="px-2.5 py-1 rounded-full bg-neon/15 border border-neon/50 text-neon text-[10px] font-black uppercase">
                      Seu Plano
                    </span>
                  ) : def.badge ? (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                        isHighlighted
                          ? 'bg-neon text-slate-950 border-neon'
                          : 'bg-[#250d30] text-brandPurple-light border-brandPurple/50'
                      }`}
                    >
                      {def.badge}
                    </span>
                  ) : null}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed min-h-[36px]">{def.tagline}</p>

                <div className="my-5 pb-5 border-b border-white/10">
                  {price === 0 ? (
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-white">R$ 0</span>
                      <span className="text-xs text-slate-400 font-semibold">/ para sempre</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl sm:text-4xl font-black text-white">
                          {formatBRL(price)}
                        </span>
                        <span className="text-xs text-slate-400 font-semibold">
                          /{billingCycle === 'annual' ? 'ano' : 'mês'}
                        </span>
                      </div>
                      {monthlyEquivalent !== null ? (
                        <p className="text-[11px] font-bold text-neon mt-1">
                          Equivale a {formatBRL(monthlyEquivalent)}/mês • Economize {savingsPct}%
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-400 mt-1">
                          ou {formatBRL(def.annualPrice)}/ano (economize {savingsPct}%)
                        </p>
                      )}
                    </>
                  )}
                </div>

                <ul className="space-y-2.5 text-xs text-slate-200">
                  {def.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          tier === 'free'
                            ? 'bg-white/10 text-slate-300'
                            : 'bg-neon/15 text-neon'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => handlePlanAction(tier)}
                className={`mt-6 w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-black transition ${
                  isCurrent
                    ? 'bg-white/5 border border-white/10 text-slate-400 cursor-default'
                    : isHighlighted
                      ? 'bg-neon hover:bg-neon-hover text-slate-950 shadow-neon'
                      : isUltra
                        ? 'bg-[#250d30] hover:bg-[#371547] text-neon border border-neon/50'
                        : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                }`}
              >
                {isCurrent
                  ? 'Plano Ativo'
                  : tier === 'free'
                    ? currentPlan
                      ? 'Plano Gratuito'
                      : 'Começar Grátis'
                    : def.ctaLabel}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
