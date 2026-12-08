import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Cpu,
  Crown,
  Database,
  Download,
  FlaskConical,
  Gift,
  Loader2,
  Lock,
  MailPlus,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import { useSubscription } from '../../context/subscriptionContextDef';
import {
  adminService,
  testNotificationParser,
  type AdminUserSubscriptionRow,
  type BankPingResult,
  type DeviceHealthReportRow,
  type HealthMetrics,
  type ParserTestResult,
  type SystemOverview,
  type VipEmailGrantRow,
} from '../../lib/adminService';
import type { ApkReleaseInfo } from '../../lib/apkRelease';
import { formatBRL } from '../../lib/financeUtils';
import {
  formatPlanSourceLabel,
  getPlanBadgeStyle,
  isPlanExpired,
  type PlanTier,
} from '../../lib/plans';

interface AdminTabProps {
  releaseInfo: ApkReleaseInfo;
  onBackToOverview: () => void;
}

type AdminSectionTab = 'users_plans' | 'system_health';
type UserPlanFilter = 'all' | 'free' | 'pro' | 'ultra' | 'admin_grant';

const EMPTY_OVERVIEW: SystemOverview = {
  totalUsers: 0,
  totalCloudTransactions: 0,
  waitlistCount: null,
  supabaseOnline: false,
  apiLatencyMs: null,
  rpcAvailable: false,
};

const EMPTY_HEALTH: HealthMetrics = {
  parserMetrics: [],
  blockedSecurityEvents: 0,
  averageLatencyMs: null,
};

const PARSER_PRESETS = [
  {
    id: 'nubank-amazon',
    label: 'Nubank Amazon',
    packageName: 'com.nu.production',
    title: 'Compra no crédito aprovada',
    text: 'Compra de R$ 17,90 no crédito aprovada em Amazon para o cartão com final 1234.',
  },
  {
    id: 'nubank-nupay',
    label: 'Nubank NuPay Uber',
    packageName: 'com.nu.production',
    title: 'Compra aprovada',
    text: 'Compra de R$ 53,95 em 1x no crédito sem juros com NuPay aprovada em Uber.',
  },
  {
    id: 'picpay',
    label: 'PicPay',
    packageName: 'com.picpay',
    title: 'PicPay',
    text: 'Você pagou R$ 28,50 para Padaria Central',
  },
  {
    id: 'inter',
    label: 'Banco Inter',
    packageName: 'br.com.intermedium',
    title: 'Banco Inter',
    text: 'Você recebeu um Pix no valor de R$ 150,00 de Ana Silva',
  },
  {
    id: 'security-2fa',
    label: 'Teste 2FA (Bloqueio)',
    packageName: 'com.nu.production',
    title: 'Código de segurança',
    text: 'Use o token 849201 para confirmar o acesso.',
  },
];

function formatLatency(value: number | null): string {
  return value === null ? '--' : `${value} ms`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(iso: string | null): string {
  if (!iso) return 'Vitalício';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDateInput(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateInputValue(d);
}

function addYearsToDateInput(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  return toDateInputValue(d);
}

function toEndOfDayIso(dateInput: string): string | null {
  const match = dateInput.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 23, 59, 59, 999);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const AdminTab: React.FC<AdminTabProps> = ({ releaseInfo, onBackToOverview }) => {
  const { user } = useAuth();
  const { isAdmin, isAdminInTable, refreshSubscription } = useSubscription();
  const { lastSyncedAt, isSyncing, transactions, accounts } = useFinance();

  const [section, setSection] = useState<AdminSectionTab>('users_plans');

  // --- Estado: Usuários, Planos & VIP Grants ---
  const [allUsers, setAllUsers] = useState<AdminUserSubscriptionRow[]>([]);
  const [vipGrants, setVipGrants] = useState<VipEmailGrantRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');

  const [searchEmail, setSearchEmail] = useState('');
  const [planFilter, setPlanFilter] = useState<UserPlanFilter>('all');

  // Formulário "Liberar Plano por E-mail"
  const [grantEmail, setGrantEmail] = useState('');
  const [grantPlan, setGrantPlan] = useState<PlanTier>('ultra');
  const [grantLifetime, setGrantLifetime] = useState(true);
  const [grantExpiresDate, setGrantExpiresDate] = useState(() => addDaysToDateInput(30));
  const [grantNote, setGrantNote] = useState('');
  const [grantSubmitting, setGrantSubmitting] = useState(false);
  const [grantFeedback, setGrantFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [busyRowEmail, setBusyRowEmail] = useState<string | null>(null);
  const [removingVipEmail, setRemovingVipEmail] = useState<string | null>(null);

  // --- Estado: Saúde do Sistema & Telemetria ---
  const [overview, setOverview] = useState<SystemOverview>(EMPTY_OVERVIEW);
  const [health, setHealth] = useState<HealthMetrics>(EMPTY_HEALTH);
  const [deviceReports, setDeviceReports] = useState<DeviceHealthReportRow[]>([]);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState('');
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<BankPingResult | null>(null);

  // Laboratório de Parser Bancário
  const [simPackage, setSimPackage] = useState(PARSER_PRESETS[0].packageName);
  const [simTitle, setSimTitle] = useState(PARSER_PRESETS[0].title);
  const [simText, setSimText] = useState(PARSER_PRESETS[0].text);
  const [simResult, setSimResult] = useState<ParserTestResult>(() =>
    testNotificationParser(
      PARSER_PRESETS[0].packageName,
      PARSER_PRESETS[0].title,
      PARSER_PRESETS[0].text,
    ),
  );

  const fetchUsersAndVips = useCallback(async () => {
    const [usersRes, vipRes] = await Promise.all([
      adminService.listUsers(null, null),
      adminService.listVipGrants(),
    ]);
    return { usersRes, vipRes };
  }, []);

  const fetchAllHealthData = useCallback(async () => {
    const [nextOverview, nextHealth, nextDevices] = await Promise.all([
      adminService.fetchSystemOverview(),
      adminService.fetchHealthMetrics(),
      adminService.fetchDeviceHealthReports(8),
    ]);
    return { nextOverview, nextHealth, nextDevices };
  }, []);

  const reloadUsersAndVips = useCallback(async () => {
    if (!user || !isAdmin) return;
    setUsersLoading(true);
    setUsersError('');
    try {
      const { usersRes, vipRes } = await fetchUsersAndVips();
      setAllUsers(usersRes.data);
      setVipGrants(vipRes.data);
      setUsersError(usersRes.error || vipRes.error || '');
    } catch (err) {
      setUsersError(
        err instanceof Error ? err.message : 'Não foi possível carregar usuários e assinaturas.',
      );
    } finally {
      setUsersLoading(false);
    }
  }, [user, isAdmin, fetchUsersAndVips]);

  const reloadHealthMetrics = useCallback(async () => {
    if (!user || !isAdmin) return;
    setHealthLoading(true);
    setHealthError('');
    try {
      const { nextOverview, nextHealth, nextDevices } = await fetchAllHealthData();
      setOverview(nextOverview);
      setHealth(nextHealth);
      setDeviceReports(nextDevices);
    } catch (err) {
      setHealthError(
        err instanceof Error ? err.message : 'Não foi possível carregar as métricas do sistema.',
      );
    } finally {
      setHealthLoading(false);
    }
  }, [user, isAdmin, fetchAllHealthData]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    let active = true;

    fetchUsersAndVips()
      .then(({ usersRes, vipRes }) => {
        if (!active) return;
        setAllUsers(usersRes.data);
        setVipGrants(vipRes.data);
        setUsersError(usersRes.error || vipRes.error || '');
      })
      .catch((err) => {
        if (!active) return;
        setUsersError(
          err instanceof Error ? err.message : 'Erro ao carregar usuários e cortesias.',
        );
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });

    fetchAllHealthData()
      .then(({ nextOverview, nextHealth, nextDevices }) => {
        if (!active) return;
        setOverview(nextOverview);
        setHealth(nextHealth);
        setDeviceReports(nextDevices);
        setHealthError('');
      })
      .catch((err) => {
        if (!active) return;
        setHealthError(
          err instanceof Error ? err.message : 'Erro ao carregar telemetria do sistema.',
        );
      })
      .finally(() => {
        if (active) setHealthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isAdmin, fetchUsersAndVips, fetchAllHealthData]);

  // Estatísticas consolidadas dos 5 cards de resumo
  const summaryStats = useMemo(() => {
    let freeCount = 0;
    let proPaidCount = 0;
    let ultraPaidCount = 0;
    let courtesyCount = 0;

    for (const row of allUsers) {
      if (row.effectivePlan === 'free') {
        freeCount += 1;
      } else if (row.planSource === 'admin_grant') {
        courtesyCount += 1;
      } else if (row.effectivePlan === 'pro') {
        proPaidCount += 1;
      } else if (row.effectivePlan === 'ultra') {
        ultraPaidCount += 1;
      }
    }

    return {
      total: allUsers.length,
      freeCount,
      proPaidCount,
      ultraPaidCount,
      courtesyCount,
      pendingVipCount: vipGrants.length,
    };
  }, [allUsers, vipGrants]);

  // Lista filtrada para a tabela
  const filteredUsers = useMemo(() => {
    const q = searchEmail.trim().toLowerCase();
    return allUsers.filter((row) => {
      if (q && !row.email.toLowerCase().includes(q)) {
        return false;
      }
      if (planFilter === 'all') return true;
      if (planFilter === 'admin_grant') {
        return row.planSource === 'admin_grant' && row.effectivePlan !== 'free';
      }
      return row.effectivePlan === planFilter;
    });
  }, [allUsers, searchEmail, planFilter]);

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantFeedback(null);

    const cleanEmail = grantEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setGrantFeedback({
        type: 'error',
        message: 'Informe um endereço de e-mail válido.',
      });
      return;
    }

    let expiresIso: string | null = null;
    if (grantPlan !== 'free' && !grantLifetime) {
      expiresIso = toEndOfDayIso(grantExpiresDate);
      if (!expiresIso) {
        setGrantFeedback({
          type: 'error',
          message: 'Selecione uma data de validade válida ou marque a opção Vitalício.',
        });
        return;
      }
    }

    setGrantSubmitting(true);
    const { data, error } = await adminService.setUserPlan({
      targetEmail: cleanEmail,
      newPlan: grantPlan,
      expiresAt: expiresIso,
      note: grantNote,
    });
    setGrantSubmitting(false);

    if (error || !data) {
      setGrantFeedback({
        type: 'error',
        message: error || 'Não foi possível aplicar o plano.',
      });
      return;
    }

    const planLabel = data.planTier.toUpperCase();
    const validityLabel =
      data.planTier === 'free'
        ? ''
        : data.planExpiresAt
          ? ` (válido até ${formatShortDate(data.planExpiresAt)})`
          : ' (Vitalício)';

    if (data.status === 'vip_preauthorized') {
      setGrantFeedback({
        type: 'success',
        message: `E-mail pré-autorizado! Assim que ${data.email} criar conta, entrará direto no plano ${planLabel}${validityLabel}.`,
      });
    } else if (data.status === 'vip_removed') {
      setGrantFeedback({
        type: 'success',
        message: `Pré-autorização VIP de ${data.email} removida.`,
      });
    } else {
      setGrantFeedback({
        type: 'success',
        message: `Plano de ${data.email} atualizado na hora para ${planLabel}${validityLabel}.`,
      });
    }

    setGrantEmail('');
    setGrantNote('');
    await Promise.all([reloadUsersAndVips(), refreshSubscription()]);
  };

  const handleQuickRowPlanChange = async (
    row: AdminUserSubscriptionRow,
    targetPlan: PlanTier,
  ) => {
    setBusyRowEmail(row.email);
    setGrantFeedback(null);

    const { data, error } = await adminService.setUserPlan({
      targetEmail: row.email,
      newPlan: targetPlan,
      expiresAt: null,
      note: targetPlan === 'free' ? null : row.grantedNote || 'Cortesia Admin',
    });

    setBusyRowEmail(null);

    if (error || !data) {
      setGrantFeedback({
        type: 'error',
        message: error || `Erro ao atualizar o plano de ${row.email}.`,
      });
      return;
    }

    setGrantFeedback({
      type: 'success',
      message:
        targetPlan === 'free'
          ? `${row.email} rebaixado para o plano FREE.`
          : `${row.email} promovido para ${targetPlan.toUpperCase()} (Vitalício).`,
    });

    await Promise.all([reloadUsersAndVips(), refreshSubscription()]);
  };

  const handleLoadUserIntoForm = (row: AdminUserSubscriptionRow) => {
    setGrantEmail(row.email);
    setGrantPlan(row.effectivePlan);
    if (row.planExpiresAt) {
      setGrantLifetime(false);
      setGrantExpiresDate(toDateInputValue(new Date(row.planExpiresAt)));
    } else {
      setGrantLifetime(true);
    }
    setGrantNote(row.grantedNote || '');
    setGrantFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveVip = async (email: string) => {
    setRemovingVipEmail(email);
    setGrantFeedback(null);
    const { error } = await adminService.removeVipGrant(email);
    setRemovingVipEmail(null);

    if (error) {
      setGrantFeedback({ type: 'error', message: error });
      return;
    }

    setGrantFeedback({
      type: 'success',
      message: `Pré-autorização VIP de ${email} removida com sucesso.`,
    });
    await reloadUsersAndVips();
  };

  const handleBankPing = async () => {
    setPinging(true);
    const result = await adminService.testBankPing();
    setPingResult(result);
    setPinging(false);
  };

  const handleRunParserTest = (pkg = simPackage, title = simTitle, text = simText) => {
    setSimResult(testNotificationParser(pkg, title, text));
  };

  if (!isAdmin) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-[#140a1d]/95 border border-rose-500/35 text-center max-w-lg mx-auto my-10">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-rose-400" />
        </div>
        <h2 className="text-2xl font-black text-white">Acesso Restrito</h2>
        <p className="text-sm text-slate-300 mt-2">
          Este painel está disponível apenas para administradores cadastrados na tabela{' '}
          <code className="text-neon">admin_users</code>.
        </p>
        <button
          type="button"
          onClick={onBackToOverview}
          className="mt-6 px-5 py-2.5 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition"
        >
          Voltar ao Painel Financeiro
        </button>
      </div>
    );
  }

  const parserMetrics =
    health.parserMetrics.length > 0
      ? health.parserMetrics
      : [
          { parserName: 'Nubank', successRate: 0, averageLatencyMs: 0, recordedAt: '' },
          { parserName: 'PicPay', successRate: 0, averageLatencyMs: 0, recordedAt: '' },
          { parserName: 'Banco Inter', successRate: 0, averageLatencyMs: 0, recordedAt: '' },
        ];

  const latestDevice = deviceReports[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Administrativo */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#250d30] via-[#1a0924] to-[#11071a] border border-brandPurple/50 shadow-deep-purple flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-neon/15 border border-neon/45 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-6 h-6 text-neon" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-brandPurple-light">
                Painel Administrativo (/admin)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-neon/15 border border-neon/40 text-neon text-[10px] font-black uppercase">
                {isAdminInTable ? 'admin_users Verificado' : 'Perfil Dev'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-0.5">
              Gestão de Planos, Cortesias &amp; Sistema
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Promova ou rebaixe usuários pelo e-mail, libere planos vitalícios para família e monitore a saúde da nuvem.
            </p>
          </div>
        </div>

        {/* Sub-navegação Admin */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-2xl bg-black/45 border border-white/10">
            <button
              type="button"
              onClick={() => setSection('users_plans')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition ${
                section === 'users_plans'
                  ? 'bg-neon text-slate-950 shadow-neon'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Usuários &amp; Planos</span>
            </button>
            <button
              type="button"
              onClick={() => setSection('system_health')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition ${
                section === 'system_health'
                  ? 'bg-neon text-slate-950 shadow-neon'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Saúde &amp; Telemetria</span>
            </button>
          </div>

          <button
            type="button"
            disabled={section === 'users_plans' ? usersLoading : healthLoading}
            onClick={() =>
              void (section === 'users_plans' ? reloadUsersAndVips() : reloadHealthMetrics())
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 transition"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-brandPurple-light ${
                (section === 'users_plans' ? usersLoading : healthLoading) ? 'animate-spin' : ''
              }`}
            />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* Aviso caso o usuário ainda não tenha rodado o INSERT em admin_users */}
      {!isAdminInTable && (
        <div className="p-4 rounded-2xl bg-amber-950/45 border border-amber-500/45 text-amber-100 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block text-amber-200">
              Atenção: finalize o cadastro do primeiro admin em public.admin_users
            </strong>
            <span>
              Execute <code className="px-1 py-0.5 rounded bg-black/40 text-neon">supabase_monetization_migration.sql</code>{' '}
              no SQL Editor do Supabase e insira seu e-mail (<code className="text-white">{user?.email}</code>) em{' '}
              <code className="px-1 py-0.5 rounded bg-black/40 text-neon">public.admin_users</code> para liberar as
              funções de promoção/rebaixamento de planos.
            </span>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ABA 1: USUÁRIOS, PLANOS & CORTESIAS VIP                              */}
      {/* =================================================================== */}
      {section === 'users_plans' && (
        <div className="space-y-6">
          {/* 5 Cards de Resumo */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            <div className="p-4 rounded-3xl bg-[#140a1d]/90 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Total Usuários
                </span>
                <Users className="w-4 h-4 text-brandPurple-light" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-white">{summaryStats.total}</p>
              <span className="text-[11px] text-slate-400">Contas cadastradas</span>
            </div>

            <div className="p-4 rounded-3xl bg-[#140a1d]/90 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Free
                </span>
                <Sparkles className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-200">
                {summaryStats.freeCount}
              </p>
              <span className="text-[11px] text-slate-400">Plano gratuito</span>
            </div>

            <div className="p-4 rounded-3xl bg-[#140a1d]/90 border border-brandPurple/35">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brandPurple-light">
                  Pro (Pagos)
                </span>
                <Zap className="w-4 h-4 text-brandPurple-light" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-[#d8b4fe]">
                {summaryStats.proPaidCount}
              </p>
              <span className="text-[11px] text-slate-400">Via checkout</span>
            </div>

            <div className="p-4 rounded-3xl bg-[#140a1d]/90 border border-neon/35">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-neon">
                  Ultra (Pagos)
                </span>
                <Crown className="w-4 h-4 text-neon" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-neon">
                {summaryStats.ultraPaidCount}
              </p>
              <span className="text-[11px] text-slate-400">Via checkout</span>
            </div>

            <div className="col-span-2 sm:col-span-1 p-4 rounded-3xl bg-gradient-to-br from-[#250d30] to-[#140a1d] border border-neon/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-neon">
                  Cortesias
                </span>
                <Gift className="w-4 h-4 text-neon" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-white">
                {summaryStats.courtesyCount}
              </p>
              <span className="text-[11px] text-slate-300">
                admin_grant • {summaryStats.pendingVipCount} VIP(s) pendente(s)
              </span>
            </div>
          </div>

          {/* Bloco "Liberar Plano por E-mail" (Ação Rápida) */}
          <div className="p-6 rounded-3xl bg-gradient-to-b from-[#250d30]/85 via-[#170921] to-[#12071a] border border-brandPurple/45 shadow-deep-purple space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-neon/15 border border-neon/45 flex items-center justify-center flex-shrink-0">
                  <MailPlus className="w-5 h-5 text-neon" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Liberar Plano por E-mail</h3>
                  <p className="text-xs text-slate-300">
                    Se o e-mail já tiver conta, atualiza na hora. Se ainda não tiver conta (Pro/Ultra), fica pré-autorizado como VIP!
                  </p>
                </div>
              </div>
            </div>

            {grantFeedback && (
              <div
                className={`p-3.5 rounded-2xl border text-xs sm:text-sm flex items-start justify-between gap-3 ${
                  grantFeedback.type === 'success'
                    ? 'bg-emerald-950/50 border-neon/50 text-emerald-100'
                    : 'bg-rose-950/55 border-rose-500/50 text-rose-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {grantFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-neon flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  )}
                  <span className="font-semibold">{grantFeedback.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setGrantFeedback(null)}
                  className="text-xs opacity-75 hover:opacity-100 font-bold flex-shrink-0"
                >
                  Fechar
                </button>
              </div>
            )}

            <form onSubmit={handleGrantSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Input E-mail */}
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    E-mail do Usuário
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="ex: familia@email.com"
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-black/45 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon transition"
                  />
                </div>

                {/* Seletor de Plano */}
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Plano
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/45 border border-white/15">
                    {(['free', 'pro', 'ultra'] as PlanTier[]).map((tier) => {
                      const active = grantPlan === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setGrantPlan(tier)}
                          className={`py-2 rounded-lg text-xs font-black uppercase transition ${
                            active
                              ? tier === 'ultra'
                                ? 'bg-neon text-slate-950 shadow-neon'
                                : tier === 'pro'
                                  ? 'bg-brandPurple text-white'
                                  : 'bg-white/20 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Observação Opcional */}
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Observação (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="Ex: Família, Beta tester, Parceria..."
                    value={grantNote}
                    onChange={(e) => setGrantNote(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-black/45 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon transition"
                  />
                </div>
              </div>

              {/* Validade / Vitalício (quando Pro ou Ultra) */}
              {grantPlan !== 'free' && (
                <div className="p-4 rounded-2xl bg-black/35 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={grantLifetime}
                      onChange={(e) => setGrantLifetime(e.target.checked)}
                      className="w-4 h-4 accent-[#A3E635]"
                    />
                    <div>
                      <span className="text-xs sm:text-sm font-black text-white block">
                        Vitalício (sem expiração)
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Desmarque para definir uma data limite de validade
                      </span>
                    </div>
                  </label>

                  {!grantLifetime && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-brandPurple-light" />
                        <input
                          type="date"
                          value={grantExpiresDate}
                          onChange={(e) => setGrantExpiresDate(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-[#15081f] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-neon"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setGrantExpiresDate(addDaysToDateInput(30))}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-neon transition"
                      >
                        +30 dias
                      </button>
                      <button
                        type="button"
                        onClick={() => setGrantExpiresDate(addDaysToDateInput(90))}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-200 transition"
                      >
                        +90 dias
                      </button>
                      <button
                        type="button"
                        onClick={() => setGrantExpiresDate(addYearsToDateInput(1))}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-brandPurple-light transition"
                      >
                        +1 ano
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-slate-400">
                  Alterações são validadas no banco via <code className="text-neon">admin_set_user_plan</code>{' '}
                  (SECURITY DEFINER).
                </p>
                <button
                  type="submit"
                  disabled={grantSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-neon hover:bg-neon-hover disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm shadow-neon transition"
                >
                  {grantSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Crown className="w-4 h-4" />
                  )}
                  <span>
                    {grantPlan === 'free'
                      ? 'Rebaixar para Free'
                      : `Liberar ${grantPlan.toUpperCase()} por E-mail`}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Erro de carregamento de usuários */}
          {usersError && (
            <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/45 text-rose-200 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{usersError}</span>
            </div>
          )}

          {/* Tabela de Usuários */}
          <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-white">Usuários Cadastrados</h3>
                <p className="text-xs text-slate-400">
                  Exibindo {filteredUsers.length} de {allUsers.length} conta(s)
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative min-w-[230px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por e-mail..."
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/45 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-neon"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: 'all', label: 'Todos' },
                      { key: 'free', label: 'Free' },
                      { key: 'pro', label: 'Pro' },
                      { key: 'ultra', label: 'Ultra' },
                      { key: 'admin_grant', label: 'Cortesias' },
                    ] as Array<{ key: UserPlanFilter; label: string }>
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setPlanFilter(item.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        planFilter === item.key
                          ? 'bg-[#250d30] text-neon border-neon/50'
                          : 'bg-black/35 text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {usersLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-300">
                <Loader2 className="w-6 h-6 text-neon animate-spin" />
                <span className="text-xs font-semibold">Carregando usuários do Supabase...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/30 border border-dashed border-white/15 text-center text-xs text-slate-400">
                Nenhum usuário encontrado com os filtros selecionados.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px]">
                      <th className="py-3 pr-4">E-mail / Cadastro</th>
                      <th className="py-3 pr-4">Plano Atual</th>
                      <th className="py-3 pr-4">Origem</th>
                      <th className="py-3 pr-4">Validade</th>
                      <th className="py-3 pr-4">Nota</th>
                      <th className="py-3 text-right">Ações Rápidas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredUsers.map((row) => {
                      const badge = getPlanBadgeStyle(row.effectivePlan);
                      const expired = isPlanExpired(row.planTier, row.planExpiresAt);
                      const isBusy = busyRowEmail === row.email;

                      return (
                        <tr key={row.userId} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-4">
                            <p className="font-bold text-white">{row.email}</p>
                            <p className="text-[10px] text-slate-400">
                              Criado em {formatDateTime(row.createdAt)}
                            </p>
                          </td>

                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-black uppercase ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              {expired && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[9px] font-bold">
                                  {row.planTier.toUpperCase()} expirado
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 pr-4">
                            <span
                              className={`text-[11px] font-semibold ${
                                row.planSource === 'admin_grant'
                                  ? 'text-neon'
                                  : row.planSource === 'checkout'
                                    ? 'text-brandPurple-light'
                                    : 'text-slate-400'
                              }`}
                            >
                              {formatPlanSourceLabel(row.planSource)}
                            </span>
                          </td>

                          <td className="py-3 pr-4 text-slate-200 font-medium">
                            {row.effectivePlan === 'free' && !expired
                              ? '—'
                              : formatShortDate(row.planExpiresAt)}
                          </td>

                          <td className="py-3 pr-4 text-slate-300 max-w-[160px] truncate" title={row.grantedNote || ''}>
                            {row.grantedNote || '—'}
                          </td>

                          <td className="py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {isBusy ? (
                                <Loader2 className="w-4 h-4 text-neon animate-spin" />
                              ) : (
                                <>
                                  {row.effectivePlan !== 'pro' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleQuickRowPlanChange(row, 'pro')}
                                      className="px-2.5 py-1 rounded-lg bg-brandPurple/25 hover:bg-brandPurple/40 border border-brandPurple/50 text-[#d8b4fe] text-[10px] font-black transition"
                                    >
                                      Pro
                                    </button>
                                  )}
                                  {row.effectivePlan !== 'ultra' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleQuickRowPlanChange(row, 'ultra')}
                                      className="px-2.5 py-1 rounded-lg bg-neon/15 hover:bg-neon/25 border border-neon/45 text-neon text-[10px] font-black transition"
                                    >
                                      Ultra
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleLoadUserIntoForm(row)}
                                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-[10px] font-bold transition"
                                  >
                                    Editar
                                  </button>
                                  {row.effectivePlan !== 'free' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleQuickRowPlanChange(row, 'free')}
                                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-[10px] font-bold transition"
                                    >
                                      Free
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Lista de E-mails VIP Pré-autorizados */}
          <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-brandPurple/35 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Gift className="w-5 h-5 text-neon" />
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    E-mails VIP Pré-autorizados (Aguardando Cadastro)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Assim que a pessoa criar conta com um destes e-mails, a trigger automática aplica o plano na hora.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#250d30] border border-brandPurple/45 text-xs font-bold text-neon">
                {vipGrants.length} pendente(s)
              </span>
            </div>

            {usersLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 text-neon animate-spin" />
                <span>Carregando pré-autorizações VIP...</span>
              </div>
            ) : vipGrants.length === 0 ? (
              <div className="p-6 rounded-2xl bg-black/30 border border-dashed border-white/15 text-center text-xs text-slate-400">
                Nenhum e-mail VIP aguardando cadastro no momento. Use o formulário acima para pré-autorizar um familiar ou beta tester antes mesmo de ele baixar o app.
              </div>
            ) : (
              <div className="divide-y divide-white/5 rounded-2xl bg-black/30 border border-white/10 overflow-hidden">
                {vipGrants.map((vip) => {
                  const badge = getPlanBadgeStyle(vip.planTier);
                  const removing = removingVipEmail === vip.email;
                  return (
                    <div
                      key={vip.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white truncate">{vip.email}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-black uppercase ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[11px] text-slate-300 font-semibold">
                            • {formatShortDate(vip.planExpiresAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {vip.grantedNote ? `Nota: ${vip.grantedNote} • ` : ''}
                          Pré-autorizado em {formatDateTime(vip.createdAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={removing}
                        onClick={() => void handleRemoveVip(vip.email)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-50 border border-rose-500/35 text-rose-300 text-xs font-bold transition self-start sm:self-center flex-shrink-0"
                      >
                        {removing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Remover</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ABA 2: SAÚDE DO SISTEMA, TELEMETRIA & PARSER LAB                     */}
      {/* =================================================================== */}
      {section === 'system_health' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#140a1d]/90 border border-white/10">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  overview.supabaseOnline ? 'bg-neon animate-pulse' : 'bg-rose-400'
                }`}
              />
              <span className="font-bold">
                {overview.supabaseOnline
                  ? `Sistema operacional / Online (${formatLatency(overview.apiLatencyMs)})`
                  : 'Sistema local / Nuvem indisponível'}
              </span>
            </div>

            <button
              type="button"
              disabled={pinging}
              onClick={() => void handleBankPing()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neon hover:bg-neon-hover disabled:opacity-50 text-slate-950 font-black text-xs shadow-neon transition"
            >
              {pinging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              <span>Testar Ping do Banco</span>
            </button>
          </div>

          {pingResult && (
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm ${
                pingResult.online
                  ? 'bg-emerald-950/45 border-neon/45 text-emerald-100'
                  : 'bg-rose-950/50 border-rose-500/45 text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {pingResult.online ? (
                  <CheckCircle2 className="w-5 h-5 text-neon flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
                )}
                <div>
                  <strong className="font-black block">
                    {pingResult.online
                      ? `Supabase respondeu em ${pingResult.latencyMs ?? 0} ms`
                      : 'Falha ao conectar com o Supabase'}
                  </strong>
                  <span className="text-xs opacity-85">
                    {pingResult.online
                      ? pingResult.viaRpc
                        ? `RPC admin_ping autenticada • UTC: ${pingResult.serverTime}`
                        : 'Conectado via consulta fallback.'
                      : pingResult.error || 'Verifique a conexão ou credenciais.'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPingResult(null)}
                className="text-xs font-bold opacity-75 hover:opacity-100 px-2 py-1"
              >
                Fechar
              </button>
            </div>
          )}

          {healthError && (
            <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/45 text-rose-200 text-xs sm:text-sm flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
              <span>{healthError}</span>
            </div>
          )}

          {/* KPIs de Infraestrutura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Utilizadores
                </span>
                <div className="p-2 rounded-xl bg-brandPurple/15 border border-brandPurple/35">
                  <Users className="w-4 h-4 text-brandPurple-light" />
                </div>
              </div>
              <p className="text-3xl font-black text-white">{overview.totalUsers}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {overview.waitlistCount !== null
                  ? `+ ${overview.waitlistCount} na lista de espera iOS`
                  : 'Perfis registrados na nuvem'}
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Transações na Nuvem
                </span>
                <div className="p-2 rounded-xl bg-neon/10 border border-neon/30">
                  <Database className="w-4 h-4 text-neon" />
                </div>
              </div>
              <p className="text-3xl font-black text-neon">{overview.totalCloudTransactions}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {transactions.length} nesta conta • {accounts.length} conta(s)
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  2FA / Senhas Bloqueados
                </span>
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
              </div>
              <p className="text-3xl font-black text-white">{health.blockedSecurityEvents}</p>
              <p className="text-[11px] text-emerald-300 font-semibold mt-1">
                Política Zero-PII ativa
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-[#140a1d]/90 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Release Android Atual
                </span>
                <div className="p-2 rounded-xl bg-brandPurple/15 border border-brandPurple/35">
                  <Download className="w-4 h-4 text-neon" />
                </div>
              </div>
              <p className="text-3xl font-black text-white">{releaseInfo.version}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {releaseInfo.downloadCount} download(s) • {releaseInfo.sizeFormatted}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Server className="w-5 h-5 text-neon" />
                  <h3 className="text-lg font-extrabold text-white">Infraestrutura &amp; Conformidade</h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-black uppercase">
                  Zero-PII
                </span>
              </div>

              <div className="divide-y divide-white/5 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-400">Latência API Supabase</span>
                  <span className="font-black text-white">{formatLatency(overview.apiLatencyMs)}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-400">Sessão Realtime Web</span>
                  <span className="font-bold text-neon inline-flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" />
                    {isSyncing
                      ? 'Sincronizando...'
                      : lastSyncedAt
                        ? `Ativo (${lastSyncedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})`
                        : 'Conectado'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-400">SQLite Mobile (último reporte)</span>
                  <span
                    className={`font-black ${
                      latestDevice
                        ? latestDevice.sqliteHealthy
                          ? 'text-neon'
                          : 'text-rose-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {latestDevice
                      ? latestDevice.sqliteHealthy
                        ? 'Íntegro'
                        : 'Indisponível'
                      : 'Sem reporte recente'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-400">Fila de Sync Mobile</span>
                  <span className="font-black text-white">
                    {latestDevice ? `${latestDevice.pendingSyncTransactions} pendente(s)` : '--'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-400">Perfil Autenticado</span>
                  <span className="font-mono text-xs text-brandPurple-light truncate max-w-[210px]" title={user?.id}>
                    {user?.email} (admin)
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="w-5 h-5 text-brandPurple-light" />
                    <h3 className="text-lg font-extrabold text-white">Telemetria dos Parsers</h3>
                  </div>
                  <span className="text-xs font-bold text-slate-400">
                    Média: <strong className="text-white">{formatLatency(health.averageLatencyMs)}</strong>
                  </span>
                </div>

                <div className="space-y-4">
                  {parserMetrics.map((metric) => (
                    <div key={metric.parserName} className="p-3.5 rounded-2xl bg-black/35 border border-white/10">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-white">{metric.parserName}</span>
                        <span className="font-black text-neon">{metric.successRate}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brandPurple to-neon transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, metric.successRate))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                        <span>{metric.averageLatencyMs} ms por leitura</span>
                        <span>{metric.recordedAt ? formatDateTime(metric.recordedAt) : 'Aguardando telemetria'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Dispositivos Android */}
          <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-neon" />
                <div>
                  <h3 className="text-lg font-extrabold text-white">Saúde dos Dispositivos Android</h3>
                  <p className="text-xs text-slate-400">
                    Últimos diagnósticos recebidos via <code className="text-brandPurple-light">report_device_health</code>
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-slate-300">
                {deviceReports.length} registro(s)
              </span>
            </div>

            {deviceReports.length === 0 ? (
              <div className="p-6 rounded-2xl bg-black/30 border border-dashed border-white/15 text-center text-xs text-slate-400">
                Nenhum relatório de saúde recebido ainda.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px]">
                      <th className="py-2.5 pr-4">Data / Hora</th>
                      <th className="py-2.5 pr-4">SQLite Local</th>
                      <th className="py-2.5 pr-4">Fila Pendente</th>
                      <th className="py-2.5">Versão App</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {deviceReports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 pr-4 text-slate-200 font-medium">{formatDateTime(rep.recordedAt)}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              rep.sqliteHealthy
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                                : 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                            }`}
                          >
                            {rep.sqliteHealthy ? 'ÍNTEGRO' : 'ERRO'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-white">{rep.pendingSyncTransactions}</td>
                        <td className="py-2.5 text-slate-300">{rep.appVersion || releaseInfo.version}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Laboratório de Parser Bancário */}
          <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-brandPurple/35 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FlaskConical className="w-5 h-5 text-neon" />
                <div>
                  <h3 className="text-lg font-extrabold text-white">Laboratório de Parser Bancário (Dev)</h3>
                  <p className="text-xs text-slate-400">
                    Simule notificações reais do Nubank, NuPay, PicPay ou Inter para validar extração de estabelecimento
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {PARSER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSimPackage(preset.packageName);
                    setSimTitle(preset.title);
                    setSimText(preset.text);
                    handleRunParserTest(preset.packageName, preset.title, preset.text);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-black/40 hover:bg-[#250d30] border border-white/10 hover:border-neon/50 text-xs font-bold text-slate-200 transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Pacote Android
                </label>
                <input
                  type="text"
                  value={simPackage}
                  onChange={(e) => setSimPackage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-neon"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Título da Notificação
                </label>
                <input
                  type="text"
                  value={simTitle}
                  onChange={(e) => setSimTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-neon"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Texto da Notificação
              </label>
              <textarea
                rows={2}
                value={simText}
                onChange={(e) => setSimText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/15 text-xs text-white focus:outline-none focus:border-neon"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleRunParserTest()}
                className="px-5 py-2.5 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition self-start"
              >
                Testar Interpretação
              </button>

              <div
                className={`flex-1 p-3.5 rounded-2xl border text-xs ${
                  simResult.status === 'PARSED_TRANSACTION'
                    ? 'bg-emerald-950/40 border-neon/40 text-emerald-100'
                    : simResult.status === 'IGNORED_SECURITY'
                      ? 'bg-amber-950/40 border-amber-400/45 text-amber-100'
                      : 'bg-black/45 border-white/15 text-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="font-black uppercase tracking-wider text-[10px] text-neon">
                    {simResult.status}
                  </span>
                  <span className="text-[11px] text-slate-300">{simResult.bankName}</span>
                </div>
                {simResult.status === 'PARSED_TRANSACTION' ? (
                  <p className="font-semibold">
                    Estabelecimento: <strong className="text-white">{simResult.merchant}</strong> • Valor:{' '}
                    <strong className={simResult.type === 'INCOME' ? 'text-neon' : 'text-rose-300'}>
                      {simResult.type === 'INCOME' ? '+' : '-'} {formatBRL(simResult.amount || 0)}
                    </strong>{' '}
                    • Método: <strong className="text-white">{simResult.paymentMethod}</strong> • Categoria:{' '}
                    <strong className="text-brandPurple-light">{simResult.category}</strong>
                  </p>
                ) : (
                  <p>{simResult.reason}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
