import {
  normalizePlanSource,
  normalizePlanTier,
  resolveEffectivePlan,
  type PlanSource,
  type PlanTier,
} from './plans';
import { supabase } from './supabase';

export interface AdminUserSubscriptionRow {
  userId: string;
  email: string;
  createdAt: string;
  planTier: PlanTier;
  planSource: PlanSource;
  planExpiresAt: string | null;
  grantedNote: string | null;
  updatedAt: string;
  effectivePlan: PlanTier;
}

export interface VipEmailGrantRow {
  id: string;
  email: string;
  planTier: 'pro' | 'ultra';
  planExpiresAt: string | null;
  grantedNote: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface AdminSetPlanResult {
  status: 'updated_user' | 'vip_preauthorized' | 'vip_removed';
  userId?: string;
  email: string;
  planTier: PlanTier;
  planSource?: PlanSource;
  planExpiresAt?: string | null;
  grantedNote?: string | null;
}

function translateAdminRpcError(rawMessage: string | undefined): string {
  const msg = (rawMessage || '').trim();
  const lower = msg.toLowerCase();
  if (lower.includes('forbidden')) {
    return 'Acesso negado: confirme que seu e-mail foi cadastrado na tabela public.admin_users no SQL Editor do Supabase.';
  }
  if (lower.includes('could not find the function') || lower.includes('does not exist')) {
    return 'Funções administrativas não encontradas no Supabase. Execute o arquivo supabase_monetization_migration.sql no SQL Editor.';
  }
  return msg || 'Ocorreu um erro inesperado ao comunicar com o Supabase.';
}

export interface SystemOverview {
  totalUsers: number;
  totalCloudTransactions: number;
  waitlistCount: number | null;
  supabaseOnline: boolean;
  apiLatencyMs: number | null;
  rpcAvailable: boolean;
}

export interface ParserHealthMetric {
  parserName: string;
  successRate: number;
  averageLatencyMs: number;
  recordedAt: string;
}

export interface HealthMetrics {
  parserMetrics: ParserHealthMetric[];
  blockedSecurityEvents: number;
  averageLatencyMs: number | null;
}

export interface DeviceHealthReportRow {
  id: number;
  sqliteHealthy: boolean;
  pendingSyncTransactions: number;
  appVersion: string | null;
  recordedAt: string;
}

export interface BankPingResult {
  online: boolean;
  latencyMs: number | null;
  serverTime: string | null;
  viaRpc: boolean;
  error?: string;
}

export interface ParserTestResult {
  status:
    | 'PARSED_TRANSACTION'
    | 'IGNORED_SECURITY'
    | 'IGNORED_DECLINED'
    | 'IGNORED_PROMO'
    | 'PARSE_NO_MATCH';
  bankName: string;
  reason: string;
  amount?: number;
  type?: 'INCOME' | 'EXPENSE';
  paymentMethod?: 'PIX' | 'DEBIT' | 'CREDIT' | 'TRANSFER';
  merchant?: string;
  category?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function asNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

function parseBrazilianAmount(rawVal: string): number {
  const cleaned = rawVal.trim().replace(/[.,;:]+$/, '');
  if (!cleaned) return 0;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized =
      cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  }
  const amount = Number.parseFloat(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

const SECURITY_TERMS = ['codigo', 'token', 'senha', 'verificacao', 'seguranca', 'autenticacao', '2fa', 'otp'];
const DECLINED_TERMS = ['compra negada', 'compra recusada', 'compra nao aprovada', 'saldo insuficiente', 'limite insuficiente', 'cartao bloqueado', 'pix recusado'];
const PROMO_TERMS = ['promocao', 'oferta', 'cashback', 'cupom', 'emprestimo', 'pre-aprovado', 'fatura fechada', 'fatura fechou'];

const PACKAGE_TO_BANK: Record<string, string> = {
  'com.nu.production': 'Nubank',
  'com.picpay': 'PicPay',
  'br.com.intermedium': 'Banco Inter',
  'com.itau': 'Itaú',
  'br.com.bb.android': 'Banco do Brasil',
  'com.santander.app': 'Santander',
  'com.bradesco': 'Bradesco',
  'br.com.gabba.Caixa': 'Caixa',
  'com.c6bank.app': 'C6 Bank',
  'com.mercadopago.wallet': 'Mercado Pago',
  'br.com.uol.ps.myaccount': 'PagBank',
  'com.google.android.apps.walletnfcrel': 'Google Wallet',
  'com.samsung.android.spay': 'Samsung Wallet',
};

function cleanWebMerchant(raw: string, bankName: string): string {
  const cleaned = (raw || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/^(?:estabelecimento|local|loja)\s*[:\-–]?\s*/i, '')
    .replace(/^(?:em|no|na|para)\s+/i, '')
    .replace(/\s+(?:foi\s+)?(?:aprovad[ao]|processad[ao]|realizad[ao]|efetuad[ao]|conclu[ií]d[ao]|confirmad[ao])(?:\s+com\s+sucesso)?\b.*$/i, '')
    .replace(/\s+(?:no\s+valor\s+de|de)\s+(?:r\$|brl).*$/i, '')
    .replace(/\s+em\s+\d+\s*x\b.*$/i, '')
    .replace(/\s+(?:no|na|a|à)\s+(?:fun[çc][aã]o\s+)?(?:cr[eé]dito|d[eé]bito)\b.*$/i, '')
    .replace(/\s+(?:com|via|pelo)\s+(?:o\s+)?(?:nupay|nu\s+pay|google\s+pay|samsung\s+pay|apple\s+pay|pix)\b.*$/i, '')
    .replace(/\s+(?:para\s+o|no|com\s+o|com|via)\s+(?:seu\s+)?cart[aã]o\b.*$/i, '')
    .replace(/\s+(?:com\s+)?final\s+\*{0,4}\d{4}\b.*$/i, '')
    .replace(/\s*[:|•–-]+\s*(?:\d+\s*x\b|em\s+\d+\s*x\b|no\s+(?:cr[eé]dito|d[eé]bito)|nupay|nu\s+pay|cart[aã]o).*$/i, '')
    .replace(/[.,;:\-–—|•\s]+$/g, '')
    .replace(/^[.,;:\-–—|•\s]+/g, '')
    .trim();

  const norm = normalizeText(cleaned);
  if (
    !cleaned ||
    cleaned.length < 2 ||
    norm === normalizeText(bankName) ||
    /^(?:credito|debito|nupay|nu pay|pix|cartao|compra)$/.test(norm)
  ) {
    return '';
  }
  return cleaned.slice(0, 60);
}

export function testNotificationParser(
  packageName: string,
  title: string,
  text: string,
): ParserTestResult {
  const bankName = PACKAGE_TO_BANK[packageName.trim()] || 'Banco Genérico';
  const combined = `${title} ${text}`.trim();
  const normalized = normalizeText(combined);

  const secHit = SECURITY_TERMS.find((t) => normalized.includes(t));
  if (secHit) {
    return {
      status: 'IGNORED_SECURITY',
      bankName,
      reason: `Bloqueada pela política Zero-PII / segurança (termo: "${secHit}").`,
    };
  }

  const decHit = DECLINED_TERMS.find((t) => normalized.includes(t));
  if (decHit) {
    return {
      status: 'IGNORED_DECLINED',
      bankName,
      reason: `Ignorada por ser transação recusada ou bloqueada (termo: "${decHit}").`,
    };
  }

  const promoHit = PROMO_TERMS.find((t) => normalized.includes(t));
  if (promoHit) {
    return {
      status: 'IGNORED_PROMO',
      bankName,
      reason: `Ignorada por ser notificação promocional ou fatura fechada (termo: "${promoHit}").`,
    };
  }

  const moneyMatch = combined.match(/(?:R\$|BRL)[\s\u00A0]*(\d[\d.,]*)/i);
  const amount = moneyMatch ? parseBrazilianAmount(moneyMatch[1]) : 0;
  if (amount <= 0) {
    return {
      status: 'PARSE_NO_MATCH',
      bankName,
      reason: 'Nenhum valor monetário em R$ identificado no texto.',
    };
  }

  const isIncome = /\b(recebeu|recebido|recebida|te pagou|pix recebido|transferencia recebida|estorno|reembolso)\b/.test(
    normalized,
  );
  const type: 'INCOME' | 'EXPENSE' = isIncome ? 'INCOME' : 'EXPENSE';
  const paymentMethod: 'PIX' | 'DEBIT' | 'CREDIT' | 'TRANSFER' = normalized.includes('pix')
    ? 'PIX'
    : normalized.includes('debito') && !normalized.includes('credito')
      ? 'DEBIT'
      : normalized.includes('boleto')
        ? 'TRANSFER'
        : 'CREDIT';

  let merchant: string;
  if (isIncome) {
    const fromMatch = combined.match(/r\$\s*[\d.,]+\s+de\s+(.+)/i);
    merchant = cleanWebMerchant(fromMatch?.[1] || '', bankName) || `Recebimento ${bankName}`;
  } else {
    const beforeMoney = text.match(
      /(?:compra|pagamento)\s+(?:em|na|no)\s+(.+?)\s+(?:no\s+valor\s+de|de|por)\s+r\$/i,
    );
    merchant = cleanWebMerchant(beforeMoney?.[1] || '', bankName);

    if (!merchant && moneyMatch?.index !== undefined) {
      const after = combined.slice(moneyMatch.index + moneyMatch[0].length);
      const stripped = after
        .replace(/^\s*(?:em\s+\d+\s*x\b|no\s+(?:cr[eé]dito|d[eé]bito)\b|sem\s+juros\b|com\s+nupay\b|(?:foi\s+)?aprovad[ao]\b|no\s+cart[aã]o(?:\s+virtual)?(?:\s+final\s+\d{4})?\b|[,.;:\-–—])+/gi, '')
        .trim();
      merchant = cleanWebMerchant(stripped, bankName);
      if (!merchant) {
        const prepRegex = /\b(?:em|na|no|para)\s+/gi;
        let m: RegExpExecArray | null;
        while ((m = prepRegex.exec(after)) !== null) {
          const cand = cleanWebMerchant(after.slice(m.index + m[0].length), bankName);
          if (cand) {
            merchant = cand;
            break;
          }
        }
      }
    }

    if (!merchant && title.trim()) {
      const titlePrep = title.match(/\b(?:em|na|no|para)\s+(.+)/i);
      merchant = cleanWebMerchant(titlePrep?.[1] || '', bankName);
      if (!merchant && !/^(?:compra|pix|pagamento|transfer)/i.test(normalizeText(title))) {
        merchant = cleanWebMerchant(title, bankName);
      }
    }
    if (!merchant) {
      merchant = `Compra ${bankName}`;
    }
  }

  const mNorm = normalizeText(merchant);
  const category = isIncome
    ? 'Salário/Renda'
    : /uber|99|posto|shell|ipiranga|metro/.test(mNorm)
      ? 'Transporte'
      : /amazon|shopee|mercado livre|magalu|drogasil/.test(mNorm)
        ? 'Compras'
        : /supermercado|mercado|padaria|ifood|restaurante|cafe|pizza/.test(mNorm)
          ? 'Alimentação'
          : /netflix|spotify|cinema|steam|youtube/.test(mNorm)
            ? 'Lazer'
            : /enel|sabesp|claro|vivo|internet|aluguel/.test(mNorm)
              ? 'Contas Fixas'
              : 'Outros';

  return {
    status: 'PARSED_TRANSACTION',
    bankName,
    reason: `Notificação interpretada com sucesso (${bankName} • ${paymentMethod}).`,
    amount,
    type,
    paymentMethod,
    merchant,
    category,
  };
}

export const adminService = {
  async fetchSystemOverview(): Promise<SystemOverview> {
    const startedAt = Date.now();
    let waitlistCount: number | null = null;

    try {
      const waitlistRes = await supabase
        .from('waitlist')
        .select('*', { count: 'exact', head: true });
      if (!waitlistRes.error && typeof waitlistRes.count === 'number') {
        waitlistCount = waitlistRes.count;
      }
    } catch {
      // waitlist admin read policy may not be applied yet
    }

    try {
      const { data, error } = await supabase.rpc('admin_system_overview');
      if (error) {
        const [profilesRes, txRes] = await Promise.all([
          supabase.from('profiles').select('*', { count: 'exact', head: true }),
          supabase.from('transactions').select('*', { count: 'exact', head: true }).eq('is_deleted', false),
        ]);

        if (profilesRes.error && txRes.error) {
          return {
            totalUsers: 0,
            totalCloudTransactions: 0,
            waitlistCount,
            supabaseOnline: false,
            apiLatencyMs: null,
            rpcAvailable: false,
          };
        }

        return {
          totalUsers: profilesRes.count ?? 1,
          totalCloudTransactions: txRes.count ?? 0,
          waitlistCount,
          supabaseOnline: true,
          apiLatencyMs: Date.now() - startedAt,
          rpcAvailable: false,
        };
      }

      const row = asRecord(Array.isArray(data) ? data[0] : data);
      return {
        totalUsers: asNumber(row?.total_users, 1),
        totalCloudTransactions: asNumber(row?.total_cloud_transactions, 0),
        waitlistCount,
        supabaseOnline: true,
        apiLatencyMs: Date.now() - startedAt,
        rpcAvailable: true,
      };
    } catch {
      return {
        totalUsers: 0,
        totalCloudTransactions: 0,
        waitlistCount,
        supabaseOnline: false,
        apiLatencyMs: null,
        rpcAvailable: false,
      };
    }
  },

  async fetchHealthMetrics(): Promise<HealthMetrics> {
    try {
      const { data, error } = await supabase
        .from('system_health_metrics')
        .select('parser_name, success_rate, blocked_security_events, average_latency_ms, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(100);

      if (error || !data) {
        return { parserMetrics: [], blockedSecurityEvents: 0, averageLatencyMs: null };
      }

      const latestByParser = new Map<string, ParserHealthMetric>();
      let blockedSecurityEvents = 0;

      for (const raw of data as unknown[]) {
        const row = asRecord(raw);
        const parserName = asString(row?.parser_name);
        if (!row || !parserName) continue;

        if (!latestByParser.has(parserName)) {
          latestByParser.set(parserName, {
            parserName,
            successRate: asNumber(row.success_rate),
            averageLatencyMs: asNumber(row.average_latency_ms),
            recordedAt: asString(row.recorded_at),
          });
          blockedSecurityEvents += asNumber(row.blocked_security_events);
        }
      }

      const parserMetrics = Array.from(latestByParser.values());
      const averageLatencyMs =
        parserMetrics.length > 0
          ? Math.round(
              parserMetrics.reduce((sum, item) => sum + item.averageLatencyMs, 0) /
                parserMetrics.length,
            )
          : null;

      return { parserMetrics, blockedSecurityEvents, averageLatencyMs };
    } catch {
      return { parserMetrics: [], blockedSecurityEvents: 0, averageLatencyMs: null };
    }
  },

  async fetchDeviceHealthReports(limit = 8): Promise<DeviceHealthReportRow[]> {
    try {
      const { data, error } = await supabase
        .from('device_health_reports')
        .select('id, sqlite_healthy, pending_sync_transactions, app_version, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(limit);

      if (error || !Array.isArray(data)) {
        return [];
      }

      return data.map((item) => {
        const row = asRecord(item);
        return {
          id: asNumber(row?.id),
          sqliteHealthy: asBoolean(row?.sqlite_healthy, true),
          pendingSyncTransactions: asNumber(row?.pending_sync_transactions),
          appVersion: row?.app_version ? String(row.app_version) : null,
          recordedAt: asString(row?.recorded_at),
        };
      });
    } catch {
      return [];
    }
  },

  async testBankPing(): Promise<BankPingResult> {
    const startedAt = Date.now();
    try {
      const { data, error } = await supabase.rpc('admin_ping');
      if (!error) {
        return {
          online: true,
          latencyMs: Date.now() - startedAt,
          serverTime: typeof data === 'string' ? data : new Date().toISOString(),
          viaRpc: true,
        };
      }

      // Fallback caso RPC admin_ping ainda não tenha sido criada no Supabase
      const fallbackStart = Date.now();
      const { error: probeError } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true });

      if (!probeError) {
        return {
          online: true,
          latencyMs: Date.now() - fallbackStart,
          serverTime: new Date().toISOString(),
          viaRpc: false,
          error: error.message,
        };
      }

      return {
        online: false,
        latencyMs: null,
        serverTime: null,
        viaRpc: false,
        error: probeError.message || error.message,
      };
    } catch (err) {
      return {
        online: false,
        latencyMs: null,
        serverTime: null,
        viaRpc: false,
        error: err instanceof Error ? err.message : 'Falha ao conectar ao Supabase.',
      };
    }
  },

  async listUsers(
    searchEmail?: string | null,
    filterPlan?: string | null,
  ): Promise<{ data: AdminUserSubscriptionRow[]; error: string | null }> {
    try {
      const { data, error } = await supabase.rpc('admin_list_users', {
        search_email: searchEmail?.trim() ? searchEmail.trim() : null,
        filter_plan: filterPlan && filterPlan !== 'all' ? filterPlan : null,
      });

      if (error) {
        return { data: [], error: translateAdminRpcError(error.message) };
      }

      const rows = Array.isArray(data) ? (data as unknown[]) : [];
      const mapped: AdminUserSubscriptionRow[] = rows
        .map((item) => {
          const row = asRecord(item);
          if (!row) return null;
          const planTier = normalizePlanTier(row.plan_tier);
          const planExpiresAt =
            typeof row.plan_expires_at === 'string' ? row.plan_expires_at : null;
          const effectivePlan = row.effective_plan
            ? normalizePlanTier(row.effective_plan)
            : resolveEffectivePlan(planTier, planExpiresAt);

          return {
            userId: asString(row.user_id),
            email: asString(row.email),
            createdAt: asString(row.created_at),
            planTier,
            planSource: normalizePlanSource(row.plan_source),
            planExpiresAt,
            grantedNote: typeof row.granted_note === 'string' ? row.granted_note : null,
            updatedAt: asString(row.updated_at),
            effectivePlan,
          };
        })
        .filter((item): item is AdminUserSubscriptionRow => Boolean(item && item.userId));

      return { data: mapped, error: null };
    } catch (err) {
      return {
        data: [],
        error: translateAdminRpcError(err instanceof Error ? err.message : undefined),
      };
    }
  },

  async setUserPlan(params: {
    targetEmail: string;
    newPlan: PlanTier;
    expiresAt?: string | null;
    note?: string | null;
  }): Promise<{ data: AdminSetPlanResult | null; error: string | null }> {
    try {
      const { data, error } = await supabase.rpc('admin_set_user_plan', {
        target_email: params.targetEmail.trim().toLowerCase(),
        new_plan: params.newPlan,
        expires_at: params.expiresAt ?? null,
        note: params.note?.trim() ? params.note.trim() : null,
      });

      if (error) {
        return { data: null, error: translateAdminRpcError(error.message) };
      }

      const rec = asRecord(data);
      const rawStatus = asString(rec?.status);
      const status: AdminSetPlanResult['status'] =
        rawStatus === 'vip_preauthorized'
          ? 'vip_preauthorized'
          : rawStatus === 'vip_removed'
            ? 'vip_removed'
            : 'updated_user';

      return {
        data: {
          status,
          userId: typeof rec?.user_id === 'string' ? rec.user_id : undefined,
          email: asString(rec?.email, params.targetEmail.trim().toLowerCase()),
          planTier: normalizePlanTier(rec?.plan_tier ?? params.newPlan),
          planSource: rec?.plan_source ? normalizePlanSource(rec.plan_source) : undefined,
          planExpiresAt:
            typeof rec?.plan_expires_at === 'string' ? rec.plan_expires_at : null,
          grantedNote: typeof rec?.granted_note === 'string' ? rec.granted_note : null,
        },
        error: null,
      };
    } catch (err) {
      return {
        data: null,
        error: translateAdminRpcError(err instanceof Error ? err.message : undefined),
      };
    }
  },

  async listVipGrants(): Promise<{ data: VipEmailGrantRow[]; error: string | null }> {
    try {
      const { data, error } = await supabase.rpc('admin_list_vip_grants');

      if (error) {
        return { data: [], error: translateAdminRpcError(error.message) };
      }

      const rows = Array.isArray(data) ? (data as unknown[]) : [];
      const mapped: VipEmailGrantRow[] = rows
        .map((item) => {
          const row = asRecord(item);
          if (!row) return null;
          const tier = row.plan_tier === 'ultra' ? 'ultra' : 'pro';
          return {
            id: asString(row.id),
            email: asString(row.email),
            planTier: tier,
            planExpiresAt:
              typeof row.plan_expires_at === 'string' ? row.plan_expires_at : null,
            grantedNote: typeof row.granted_note === 'string' ? row.granted_note : null,
            createdBy: typeof row.created_by === 'string' ? row.created_by : null,
            createdAt: asString(row.created_at),
          };
        })
        .filter((item): item is VipEmailGrantRow => Boolean(item && item.email));

      return { data: mapped, error: null };
    } catch (err) {
      return {
        data: [],
        error: translateAdminRpcError(err instanceof Error ? err.message : undefined),
      };
    }
  },

  async removeVipGrant(
    targetEmail: string,
  ): Promise<{ removed: boolean; error: string | null }> {
    try {
      const { data, error } = await supabase.rpc('admin_remove_vip_grant', {
        target_email: targetEmail.trim().toLowerCase(),
      });

      if (error) {
        return { removed: false, error: translateAdminRpcError(error.message) };
      }

      return { removed: Boolean(data), error: null };
    } catch (err) {
      return {
        removed: false,
        error: translateAdminRpcError(err instanceof Error ? err.message : undefined),
      };
    }
  },
};
