import React from 'react';
import { Crown, Lock, X } from 'lucide-react';
import { useSubscription } from '../../context/subscriptionContextDef';
import type { PlanTier } from '../../lib/plans';
import { PricingCards } from '../PricingCards';

export type UpgradeReason = 'wallet_limit' | 'history_limit' | 'business_mode' | 'general';

interface UpgradePlanModalProps {
  isOpen: boolean;
  reason?: UpgradeReason;
  highlightedPlan?: PlanTier;
  onClose: () => void;
}

const REASON_COPY: Record<UpgradeReason, { eyebrow: string; title: string; subtitle: string }> = {
  wallet_limit: {
    eyebrow: 'Limite de Carteiras Atingido',
    title: 'Desbloqueie Carteiras & Contas Ilimitadas',
    subtitle:
      'Seu plano Free permite até 2 carteiras/contas ativas. Faça upgrade para o SyncPay Pro ou Ultra e cadastre todos os seus bancos, cartões e investimentos sem limite.',
  },
  history_limit: {
    eyebrow: 'Histórico Completo',
    title: 'Acesse Todo o Seu Histórico Financeiro',
    subtitle:
      'No plano Free, a consulta exibe os últimos 90 dias. Com o SyncPay Pro ou Ultra você navega por todo o seu histórico e compara meses sem restrições.',
  },
  business_mode: {
    eyebrow: 'Recurso Exclusivo Ultra',
    title: 'Ative o Modo PJ / MEI no SyncPay Ultra',
    subtitle:
      'Separe movimentações PF × PJ com a marcação Lançamento PJ e acompanhe o teto anual de faturamento MEI (R$ 81 mil) diretamente no painel.',
  },
  general: {
    eyebrow: 'Planos SyncPay',
    title: 'Escolha o Plano Ideal para Você',
    subtitle:
      'Evolua para o SyncPay Pro ou Ultra para liberar recursos avançados de automação, projeções e gestão PF + PJ.',
  },
};

export const UpgradePlanModal: React.FC<UpgradePlanModalProps> = ({
  isOpen,
  reason = 'general',
  highlightedPlan,
  onClose,
}) => {
  const { effectivePlan, subscription, isExpired } = useSubscription();

  if (!isOpen) return null;

  const copy = REASON_COPY[reason];
  const resolvedHighlight: PlanTier =
    highlightedPlan ?? (reason === 'business_mode' ? 'ultra' : 'pro');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/50 shadow-deep-purple p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-neon/15 border border-neon/45 flex items-center justify-center flex-shrink-0">
              {reason === 'general' ? (
                <Crown className="w-5 h-5 text-neon" />
              ) : (
                <Lock className="w-5 h-5 text-neon" />
              )}
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-neon">
                {copy.eyebrow}
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">{copy.title}</h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">{copy.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isExpired && subscription?.planExpiresAt && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-950/50 border border-amber-500/45 text-amber-100 text-xs">
            Seu plano anterior (<strong>{subscription.planTier.toUpperCase()}</strong>) expirou em{' '}
            <strong>
              {new Date(subscription.planExpiresAt).toLocaleDateString('pt-BR')}
            </strong>
            . Sua conta está operando no plano <strong>FREE</strong> até a renovação.
          </div>
        )}

        <PricingCards
          currentPlan={effectivePlan}
          highlightedPlan={resolvedHighlight}
          compact
        />
      </div>
    </div>
  );
};
