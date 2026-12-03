import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/financeContextDef';
import { formatBRL } from '../../lib/financeUtils';
import type { DashboardTabKey } from './OverviewTab';

interface AlertsCenterModalProps {
  isOpen: boolean;
  initialTab?: 'ALERTS' | 'PREFERENCES';
  onClose: () => void;
  onNavigateTab: (tab: DashboardTabKey) => void;
}

const THRESHOLD_OPTIONS = [70, 75, 80, 85, 90];

const AlertsCenterModalContent: React.FC<{
  initialTab: 'ALERTS' | 'PREFERENCES';
  onClose: () => void;
  onNavigateTab: (tab: DashboardTabKey) => void;
}> = ({ initialTab, onClose, onNavigateTab }) => {
  const {
    appAlerts,
    installmentPlans,
    futureInstallmentsTotal,
    notificationPreferences,
    updateNotificationPreferences,
    dismissAlert,
    dismissAllAlerts,
    restoreDismissedAlerts,
  } = useFinance();

  const [tab, setTab] = useState<'ALERTS' | 'PREFERENCES'>(initialTab);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#250d30] via-[#170921] to-[#0c0714] border border-brandPurple/45 shadow-deep-purple p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-brandPurple-light">
              Monitoramento Inteligente
            </span>
            <h3 className="text-2xl font-black text-white mt-0.5">
              Alertas &amp; Controle de Notificações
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

        {/* Abas */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/40 border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => setTab('ALERTS')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
              tab === 'ALERTS'
                ? 'bg-[#250d30] text-neon border border-neon/45'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Alertas Ativos ({appAlerts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('PREFERENCES')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-black transition ${
              tab === 'PREFERENCES'
                ? 'bg-[#250d30] text-neon border border-neon/45'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Preferências</span>
          </button>
        </div>

        {tab === 'ALERTS' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {installmentPlans.length > 0 ? (
                <span className="text-xs font-semibold text-slate-300">
                  {installmentPlans.length} parcelamento(s) ativo(s)
                  {futureInstallmentsTotal > 0
                    ? ` • ${formatBRL(futureInstallmentsTotal)} em parcelas futuras`
                    : ''}
                </span>
              ) : (
                <span className="text-xs text-slate-400">
                  Resumo em tempo real das suas regras ativas
                </span>
              )}

              {appAlerts.length > 0 ? (
                <button
                  type="button"
                  onClick={() => dismissAllAlerts()}
                  className="text-xs font-bold text-brandPurple-light hover:text-neon transition"
                >
                  Marcar tudo como lido
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => restoreDismissedAlerts()}
                  className="text-xs font-bold text-slate-400 hover:text-white transition"
                >
                  Reexibir dispensados
                </button>
              )}
            </div>

            {appAlerts.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/35 border border-white/10 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-neon mx-auto" />
                <p className="text-sm font-bold text-white">Nenhum alerta pendente agora</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  {!notificationPreferences.alert_installments_enabled &&
                  !notificationPreferences.alert_limit_enabled
                    ? 'Os avisos de parcelas e limites estão desativados na aba Preferências.'
                    : 'Você está dentro dos limites configurados ou já dispensou os avisos atuais.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {appAlerts.map((alert) => {
                  const isDanger = alert.severity === 'danger';
                  const isWarning = alert.severity === 'warning';
                  const Icon =
                    alert.kind === 'INSTALLMENT_PROGRESS'
                      ? CalendarClock
                      : isDanger
                        ? ShieldAlert
                        : AlertTriangle;

                  return (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-2xl border ${
                        isDanger
                          ? 'bg-rose-950/45 border-rose-500/45'
                          : isWarning
                            ? 'bg-amber-950/40 border-amber-500/45'
                            : 'bg-black/40 border-brandPurple/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2 rounded-xl flex-shrink-0 ${
                              isDanger
                                ? 'bg-rose-500/20 text-rose-400'
                                : isWarning
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-[#250d30] text-neon'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider ${
                                isDanger
                                  ? 'text-rose-400'
                                  : isWarning
                                    ? 'text-amber-300'
                                    : 'text-neon'
                              }`}
                            >
                              {alert.kind === 'INSTALLMENT_PROGRESS'
                                ? 'Parcelamento'
                                : alert.kind === 'BUDGET_LIMIT_EXCEEDED'
                                  ? 'Limite Excedido'
                                  : 'Proximidade de Limite'}
                            </span>
                            <h4 className="text-sm font-extrabold text-white mt-0.5">
                              {alert.title}
                            </h4>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                              {alert.message}
                            </p>

                            {alert.targetTab && (
                              <button
                                type="button"
                                onClick={() => {
                                  onNavigateTab(alert.targetTab!);
                                  onClose();
                                }}
                                className="mt-2.5 text-xs font-bold text-neon hover:underline"
                              >
                                {alert.targetTab === 'budgets'
                                  ? 'Abrir Limites & Orçamento →'
                                  : 'Ver no Extrato →'}
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => dismissAlert(alert.id)}
                          className="text-[11px] font-bold text-slate-400 hover:text-white flex-shrink-0"
                        >
                          Dispensar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Toggle 1: Parcelas Restantes */}
            <label className="p-4 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-white">Avisos de parcelas restantes</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Mostra quantas parcelas faltam concluir e o valor restante das compras parceladas.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notificationPreferences.alert_installments_enabled}
                onChange={(e) =>
                  void updateNotificationPreferences({
                    alert_installments_enabled: e.target.checked,
                  })
                }
                className="w-5 h-5 accent-[#A3E635] flex-shrink-0"
              />
            </label>

            {/* Toggle 2: Limite de Gastos + Threshold */}
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-white">
                    Avisos de limite chegando e valor restante
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Avisa ao atingir o percentual de alerta do orçamento e informa quanto falta para o teto.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={notificationPreferences.alert_limit_enabled}
                  onChange={(e) =>
                    void updateNotificationPreferences({ alert_limit_enabled: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#A3E635] flex-shrink-0"
                />
              </label>

              {notificationPreferences.alert_limit_enabled && (
                <div className="pt-3 border-t border-white/10">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Gatilho de alerta de limite ({notificationPreferences.limit_alert_threshold}%)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {THRESHOLD_OPTIONS.map((pct) => {
                      const active = notificationPreferences.limit_alert_threshold === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            void updateNotificationPreferences({ limit_alert_threshold: pct })
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                            active
                              ? 'bg-[#250d30] border-neon text-neon'
                              : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Toggle 3: Notificações Locais no Celular (sincronizado via Supabase com Mobile) */}
            <label className="p-4 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-white">
                  Notificações na barra do celular (App Android)
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sincroniza com seu aplicativo SyncPay no Android para exibir alertas na barra do sistema.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notificationPreferences.local_push_enabled}
                onChange={(e) =>
                  void updateNotificationPreferences({ local_push_enabled: e.target.checked })
                }
                className="w-5 h-5 accent-[#A3E635] flex-shrink-0"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

export const AlertsCenterModal: React.FC<AlertsCenterModalProps> = ({
  isOpen,
  initialTab = 'ALERTS',
  onClose,
  onNavigateTab,
}) => {
  if (!isOpen) return null;
  return (
    <AlertsCenterModalContent
      key={initialTab}
      initialTab={initialTab}
      onClose={onClose}
      onNavigateTab={onNavigateTab}
    />
  );
};
