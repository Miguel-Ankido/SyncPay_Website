import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  FlaskConical,
  Loader2,
  Lock,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/authContextDef';
import { useFinance } from '../../context/financeContextDef';
import {
  adminService,
  testNotificationParser,
  type BankPingResult,
  type DeviceHealthReportRow,
  type HealthMetrics,
  type ParserTestResult,
  type SystemOverview,
} from '../../lib/adminService';
import type { ApkReleaseInfo } from '../../lib/apkRelease';
import { formatBRL } from '../../lib/financeUtils';

interface AdminTabProps {
  releaseInfo: ApkReleaseInfo;
  onBackToOverview: () => void;
}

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

function formatDateTime(iso: string): string {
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

export const AdminTab: React.FC<AdminTabProps> = ({ releaseInfo, onBackToOverview }) => {
  const { user } = useAuth();
  const { lastSyncedAt, isSyncing, transactions, accounts } = useFinance();

  const [overview, setOverview] = useState<SystemOverview>(EMPTY_OVERVIEW);
  const [health, setHealth] = useState<HealthMetrics>(EMPTY_HEALTH);
  const [deviceReports, setDeviceReports] = useState<DeviceHealthReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<BankPingResult | null>(null);

  // Laboratório de Parser Bancário (espelho do Diagnóstico Mobile)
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

  const fetchAllAdminData = useCallback(async () => {
    const [nextOverview, nextHealth, nextDevices] = await Promise.all([
      adminService.fetchSystemOverview(),
      adminService.fetchHealthMetrics(),
      adminService.fetchDeviceHealthReports(8),
    ]);
    return { nextOverview, nextHealth, nextDevices };
  }, []);

  const loadMetrics = useCallback(async () => {
    if (!user || user.role !== 'admin') return;

    setLoading(true);
    setErrorMsg('');

    try {
      const { nextOverview, nextHealth, nextDevices } = await fetchAllAdminData();
      setOverview(nextOverview);
      setHealth(nextHealth);
      setDeviceReports(nextDevices);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível carregar as métricas do sistema.');
    } finally {
      setLoading(false);
    }
  }, [user, fetchAllAdminData]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    let active = true;

    fetchAllAdminData()
      .then(({ nextOverview, nextHealth, nextDevices }) => {
        if (!active) return;
        setOverview(nextOverview);
        setHealth(nextHealth);
        setDeviceReports(nextDevices);
        setErrorMsg('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Não foi possível carregar as métricas do sistema.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, fetchAllAdminData]);

  const handleBankPing = async () => {
    setPinging(true);
    const result = await adminService.testBankPing();
    setPingResult(result);
    setPinging(false);
  };

  const handleRunParserTest = (pkg = simPackage, title = simTitle, text = simText) => {
    setSimResult(testNotificationParser(pkg, title, text));
  };

  if (user?.role !== 'admin') {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-[#140a1d]/95 border border-rose-500/35 text-center max-w-lg mx-auto my-10">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-rose-400" />
        </div>
        <h2 className="text-2xl font-black text-white">Acesso Restrito</h2>
        <p className="text-sm text-slate-300 mt-2">
          Este painel está disponível apenas para administradores autorizados (perfil dev/admin).
        </p>
        <button
          type="button"
          onClick={onBackToOverview}
          className="mt-6 px-5 py-2.5 rounded-xl bg-neon hover:bg-neon-hover text-slate-950 font-black text-xs shadow-neon transition"
        >
          Voltar à Visão Geral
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
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#250d30] via-[#1a0924] to-[#11071a] border border-brandPurple/50 shadow-deep-purple flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-neon/15 border border-neon/45 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-6 h-6 text-neon" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-brandPurple-light">
                Administração &amp; Dev Console
              </span>
              <span className="px-2 py-0.5 rounded-full bg-neon/15 border border-neon/40 text-neon text-[10px] font-black uppercase">
                RBAC Admin Ativo
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-0.5">Saúde do Sistema</h2>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-300">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  overview.supabaseOnline ? 'bg-neon animate-pulse' : 'bg-rose-400'
                }`}
              />
              <span>
                {overview.supabaseOnline
                  ? `Sistema operacional / Online (${formatLatency(overview.apiLatencyMs)})`
                  : 'Sistema local / Nuvem indisponível'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={pinging}
            onClick={() => void handleBankPing()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neon hover:bg-neon-hover disabled:opacity-50 text-slate-950 font-black text-xs shadow-neon transition"
          >
            {pinging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            <span>Testar Ping do Banco</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadMetrics()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 transition"
          >
            <RefreshCw className={`w-4 h-4 text-brandPurple-light ${loading ? 'animate-spin' : ''}`} />
            <span>Recarregar Métricas</span>
          </button>
        </div>
      </div>

      {/* Resultado do Ping */}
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
                    : 'Conectado via consulta fallback (execute o bloco RBAC do supabase_schema.sql para habilitar admin_ping).'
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

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/45 text-rose-200 text-xs sm:text-sm flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!loading && !overview.rpcAvailable && overview.supabaseOnline && (
        <div className="p-4 rounded-2xl bg-amber-950/45 border border-amber-500/40 text-amber-100 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
          <span>
            Exibindo contagens via fallback local (apenas sua sessão RLS). Para ver o total global de
            utilizadores e transações da nuvem, execute a seção <strong>8. RBAC Administrativo</strong> de{' '}
            <code className="px-1 py-0.5 rounded bg-black/40 text-neon">supabase_schema.sql</code> no SQL Editor do
            Supabase.
          </span>
        </div>
      )}

      {/* KPIs Globais */}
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
            {transactions.length} carregadas nesta conta • {accounts.length} conta(s)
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

      {/* Linha Principal: Saúde da Infra + Telemetria dos Parsers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card Saúde do Sistema & Segurança */}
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
              <span className="font-mono text-xs text-brandPurple-light truncate max-w-[210px]" title={user.id}>
                {user.email} (admin)
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 bg-black/35 border border-white/10 rounded-xl p-3">
            Apenas contagens e indicadores técnicos agregados são enviados à nuvem. Códigos 2FA, senhas e tokens
            são descartados localmente no dispositivo antes da persistência.
          </p>
        </div>

        {/* Card Telemetria dos Parsers */}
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

          <p className="text-[11px] text-slate-400">
            Métricas alimentadas por <code className="text-brandPurple-light">public.system_health_metrics</code> com
            leitura exclusiva para <code className="text-neon">public.is_admin()</code>.
          </p>
        </div>
      </div>

      {/* Relatórios de Saúde de Dispositivos Mobile */}
      <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-neon" />
            <div>
              <h3 className="text-lg font-extrabold text-white">Saúde dos Dispositivos Android</h3>
              <p className="text-xs text-slate-400">
                Últimos diagnósticos recebidos do app mobile via <code className="text-brandPurple-light">report_device_health</code>
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-slate-300">
            {deviceReports.length} registro(s)
          </span>
        </div>

        {deviceReports.length === 0 ? (
          <div className="p-6 rounded-2xl bg-black/30 border border-dashed border-white/15 text-center text-xs text-slate-400">
            Nenhum relatório de saúde recebido ainda. Ao abrir o Painel Admin no app Android, o dispositivo envia o
            status do SQLite e fila de sincronização automaticamente.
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

      {/* Laboratório de Diagnóstico de Parser Bancário (Web) */}
      <div className="p-6 rounded-3xl bg-[#140a1d]/90 border border-brandPurple/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="w-5 h-5 text-neon" />
            <div>
              <h3 className="text-lg font-extrabold text-white">Laboratório de Parser Bancário (Dev)</h3>
              <p className="text-xs text-slate-400">
                Simule notificações reais do Nubank, NuPay, PicPay ou Inter para validar extração de estabelecimento e bloqueios de segurança
              </p>
            </div>
          </div>
          <Activity className="w-4 h-4 text-brandPurple-light hidden sm:block" />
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
  );
};
