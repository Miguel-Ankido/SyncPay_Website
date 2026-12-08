import React from 'react';
import { Sparkles } from 'lucide-react';
import type { PlanTier } from '../lib/plans';
import { PricingCards } from './PricingCards';

interface PricingSectionProps {
  currentPlan?: PlanTier | null;
  isAuthenticated: boolean;
  onStartFree: () => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  currentPlan = null,
  isAuthenticated,
  onStartFree,
}) => {
  const handleSelectPlan = (tier: PlanTier) => {
    if (tier === 'free' && !isAuthenticated) {
      onStartFree();
    }
  };

  return (
    <section id="pricing" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#250d30] border border-brandPurple/45 text-neon text-xs font-black uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Planos &amp; Preços</span>
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Comece grátis e evolua no seu ritmo
          </h2>
          <p className="text-sm sm:text-base text-slate-300 mt-3">
            Sincronização em tempo real entre Android e Web em todos os planos. Desbloqueie carteiras
            ilimitadas, projeção de faturas e modo PJ/MEI quando precisar.
          </p>
        </div>

        <PricingCards
          currentPlan={currentPlan}
          highlightedPlan="pro"
          onSelectPlan={handleSelectPlan}
        />
      </div>
    </section>
  );
};
