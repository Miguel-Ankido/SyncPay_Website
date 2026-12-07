import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Globe,
  LayoutDashboard,
  Loader2,
  LogOut,
  PieChart,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smartphone,
  Target,
  Wallet,
} from 'lucide-react';
import type { ApkReleaseInfo } from '../../lib/apkRelease';
import { formatBRL, isImageAvatarUri } from '../../lib/financeUtils';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import type { Account, Transaction } from '../../types/finance';
import { AccountsTab } from './AccountsTab';
import { AccountModal } from './AccountModal';
import { AdminTab } from './AdminTab';
import { AlertsCenterModal } from './AlertsCenterModal';
import { AnalyticsTab } from './AnalyticsTab';
import { BudgetsTab } from './BudgetsTab';
import { OverviewTab, type DashboardTabKey } from './OverviewTab';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { TransactionModal } from './TransactionModal';
import { TransactionsTab } from './TransactionsTab';

interface DashboardWorkspaceProps {
  onGoToLanding: () => void;
  onApkDownloadStarted: () => void;
  releaseInfo: ApkReleaseInfo;
}

const TABS: Array<{ key: DashboardTabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
  { key: 'transactions', label: 'Extrato', icon: ArrowLeftRight },
  { key: 'accounts', label: 'Contas', icon: Wallet },
  { key: 'budgets', label: 'Limites', icon: Target },
  { key: 'analytics', label: 'Gráficos', icon: PieChart },
];

export const DashboardWorkspace: React.FC<DashboardWorkspaceProps> = ({
  onGoToLanding,
  onApkDownloadStarted,
  releaseInfo,
}) => {
  const { user, logout } = useAuth();
  const { isLoading, isSyncing, syncError, lastSyncedAt, refreshData, unreadAlertsCount } =
    useFinance();

  const [activeTab, setActiveTab] = useState<DashboardTabKey>('overview');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [accModalOpen, setAccModalOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<Account | null>(null);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [alertsModalState, setAlertsModalState] = useState<{
    open: boolean;
    tab: 'ALERTS' | 'PREFERENCES';
  }>({ open: false, tab: 'ALERTS' });

  const isAdmin = user?.role === 'admin';
  const visibleTabs = useMemo(
    () =>
      isAdmin
        ? [...TABS, { key: 'admin' as DashboardTabKey, label: 'Admin', icon: ShieldCheck }]
        : TABS,
    [isAdmin],
  );
  const resolvedActiveTab: DashboardTabKey =
    activeTab === 'admin' && !isAdmin ? 'overview' : activeTab;

  const openAlertsModal = (tab: 'ALERTS' | 'PREFERENCES' = 'ALERTS') => {
    setAlertsModalState({ open: true, tab });
  };

  const openNewTransaction = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const openNewAccount = () => {
    setEditingAcc(null);
    setAccModalOpen(true);
  };

  const openEditAccount = (acc: Account) => {
    setEditingAcc(acc);
    setAccModalOpen(true);
  };

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';

  return (
    <div className="min-h-screen bg-[#0c0714] text-slate-100 flex flex-col">
      {/* Header do Painel */}
      <header className="sticky top-0 z-30 bg-[#12071b]/90 backdrop-blur-xl border-b border-deepPurple-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoToLanding}
              title="Voltar à página inicial"
              className="flex items-center gap-2.5 group text-left"
            >
              <img
                src="/logo.png"
                alt="SyncPay"
                className="w-10 h-10 rounded-xl bg-[#250d30] p-1 border border-brandPurple/45 object-contain"
              />
              <div>
                <span className="text-lg sm:text-xl font-black text-white block leading-none">
                  Sync<span className="text-neon">Pay</span>
                </span>
                <span className="text-[10px] font-semibold text-brandPurple-light tracking-wider uppercase">
                  Painel Web
                </span>
              </div>
            </button>

            <div className="hidden md:flex items-center gap-2 ml-4 px-3 py-1.5 rounded-full bg-[#250d30]/75 border border-brandPurple/35 text-[11px] text-slate-300">
              <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-400 animate-ping' : 'bg-neon'}`} />
              <span>
                {isSyncing
                  ? 'Sincronizando...'
                  : lastSyncedAt
                    ? `Realtime (${lastSyncedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})`
                    : 'Conectado Supabase'}
              </span>
              <button
                type="button"
                onClick={() => refreshData()}
                aria-label="Sincronizar agora"
                className="p-0.5 text-slate-400 hover:text-neon transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={openNewTransaction}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition"
            >
              <Plus className="w-4 h-4" />
              <span>Lançar</span>
            </button>

            <a
              href={releaseInfo.apkUrl}
              download="SyncPay.apk"
              onClick={onApkDownloadStarted}
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#250d30] hover:bg-[#371547] border border-brandPurple/45 text-xs font-bold text-slate-200 transition"
            >
              <Smartphone className="w-3.5 h-3.5 text-neon" />
              <span>App Android</span>
            </a>

            <button
              type="button"
              onClick={onGoToLanding}
              title="Ver Landing Page"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 transition"
            >
              <Globe className="w-3.5 h-3.5 text-brandPurple-light" />
              <span className="hidden sm:inline">Site</span>
            </button>

            <button
              type="button"
              onClick={() => openAlertsModal('ALERTS')}
              title="Central de Alertas e Preferências de Notificações"
              className="relative p-2.5 rounded-xl bg-[#250d30]/90 hover:bg-[#371547] border border-brandPurple/45 text-slate-200 transition"
            >
              <Bell className="w-4 h-4 text-neon" />
              {unreadAlertsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-neon text-slate-950 text-[10px] font-black flex items-center justify-center">
                  {unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-[#250d30]/90 hover:bg-[#371547] border border-brandPurple/45 transition"
            >
              <div className="w-7 h-7 rounded-lg bg-black/40 border border-white/10 flex items-center justify-center text-xs font-black text-neon overflow-hidden">
                {isImageAvatarUri(user?.avatarUrl) ? (
                  <img src={user?.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.avatarUrl || userInitial}</span>
                )}
              </div>
              <span className="hidden sm:inline text-xs font-bold text-white max-w-[110px] truncate">
                {user?.name?.split(' ')[0]}
              </span>
              {isAdmin && (
                <span className="hidden md:inline px-1.5 py-0.5 rounded bg-neon/15 border border-neon/45 text-neon text-[9px] font-black uppercase">
                  ADM
                </span>
              )}
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={logout}
              title="Sair da conta"
              className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Container Principal: Sidebar Desktop + Conteúdo */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 flex flex-col lg:flex-row gap-6">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:flex lg:w-64 flex-col gap-5 flex-shrink-0">
          <div className="p-5 rounded-3xl bg-gradient-to-b from-[#250d30] to-[#13071d] border border-brandPurple/40 shadow-deep-purple">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                title="Editar foto e perfil"
                className="w-11 h-11 rounded-2xl bg-black/40 border border-brandPurple/50 flex items-center justify-center text-lg font-black text-neon overflow-hidden flex-shrink-0 hover:border-neon transition"
              >
                {isImageAvatarUri(user?.avatarUrl) ? (
                  <img src={user?.avatarUrl} alt="Foto do usuário" className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.avatarUrl || userInitial}</span>
                )}
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brandPurple-light">
                    Conta Conectada
                  </p>
                  {isAdmin && (
                    <span className="px-1.5 py-0.5 rounded bg-neon/15 border border-neon/45 text-neon text-[9px] font-black uppercase">
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="text-sm font-black text-white truncate mt-0.5">{user?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>
            {user?.monthlyIncome ? (
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400">Renda Mensal</span>
                <span className="font-black text-neon">{formatBRL(user.monthlyIncome)}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="mt-3 text-[11px] font-bold text-neon hover:underline block"
              >
                + Definir renda mensal (opcional)
              </button>
            )}
          </div>

          <nav className="p-2.5 rounded-3xl bg-[#140a1d]/90 border border-white/10 space-y-1">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = resolvedActiveTab === tab.key;
              const isAdminTab = tab.key === 'admin';
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition ${
                    active
                      ? 'bg-[#250d30] text-neon border border-brandPurple/50 shadow-purple-glow'
                      : isAdminTab
                        ? 'text-neon/90 hover:bg-[#250d30]/60 border border-brandPurple/25 mt-2'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active || isAdminTab ? 'text-neon' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </span>
                  {isAdminTab && (
                    <span className="px-1.5 py-0.5 rounded bg-neon/15 text-neon text-[9px] font-black uppercase">
                      DEV
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openNewTransaction}
            className="w-full py-3.5 px-4 rounded-2xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-sm shadow-neon flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Transação</span>
          </button>
        </aside>

        {/* Conteúdo da Aba */}
        <main className="flex-1 min-w-0">
          {syncError && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-950/50 border border-amber-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-100">
                <AlertTriangle className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-amber-300 font-bold">Aviso de Sincronização Supabase</strong>
                  <span>{syncError}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => refreshData()}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 self-start sm:self-center"
              >
                Tentar Novamente
              </button>
            </div>
          )}

          {isLoading && resolvedActiveTab !== 'admin' ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-300">
              <Loader2 className="w-8 h-8 text-neon animate-spin" />
              <p className="text-sm font-semibold">Carregando seus dados financeiros do Supabase...</p>
            </div>
          ) : (
            <>
              {resolvedActiveTab === 'overview' && (
                <OverviewTab
                  onNewTransaction={openNewTransaction}
                  onEditTransaction={openEditTransaction}
                  onNavigateTab={setActiveTab}
                  onOpenProfile={() => setProfileModalOpen(true)}
                  onOpenAlerts={openAlertsModal}
                />
              )}
              {resolvedActiveTab === 'transactions' && (
                <TransactionsTab
                  onNewTransaction={openNewTransaction}
                  onEditTransaction={openEditTransaction}
                />
              )}
              {resolvedActiveTab === 'accounts' && (
                <AccountsTab
                  onNewAccount={openNewAccount}
                  onEditAccount={openEditAccount}
                />
              )}
              {resolvedActiveTab === 'budgets' && <BudgetsTab />}
              {resolvedActiveTab === 'analytics' && <AnalyticsTab />}
              {resolvedActiveTab === 'admin' && (
                <AdminTab
                  releaseInfo={releaseInfo}
                  onBackToOverview={() => setActiveTab('overview')}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Navegação Inferior Fixa no Mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#12071b]/95 backdrop-blur-xl border-t border-deepPurple-border/60 px-2 py-2 flex items-center justify-around">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const active = resolvedActiveTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-bold transition ${
                active ? 'text-neon bg-[#250d30]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modais */}
      <TransactionModal
        isOpen={txModalOpen}
        editingTransaction={editingTx}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
      />

      <AccountModal
        isOpen={accModalOpen}
        editingAccount={editingAcc}
        onClose={() => {
          setAccModalOpen(false);
          setEditingAcc(null);
        }}
      />

      <ProfileSettingsModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onOpenNotificationsMenu={() => {
          setProfileModalOpen(false);
          openAlertsModal('PREFERENCES');
        }}
        onOpenAdminPanel={
          isAdmin
            ? () => {
                setProfileModalOpen(false);
                setActiveTab('admin');
              }
            : undefined
        }
      />

      <AlertsCenterModal
        isOpen={alertsModalState.open}
        initialTab={alertsModalState.tab}
        onClose={() => setAlertsModalState((prev) => ({ ...prev, open: false }))}
        onNavigateTab={setActiveTab}
      />
    </div>
  );
};
