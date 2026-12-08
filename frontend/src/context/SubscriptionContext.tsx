import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PLAN_CONFIG,
  canPlanUseFeature,
  isPlanExpired,
  normalizePlanSource,
  normalizePlanTier,
  resolveEffectivePlan,
  type PlanFeatureKey,
} from '../lib/plans';
import { supabase } from '../lib/supabase';
import { useAuth } from './authContextDef';
import {
  SubscriptionContext,
  type UserSubscriptionRecord,
} from './subscriptionContextDef';

interface LoadedSubscriptionState {
  loadedForUserId: string | null;
  subscription: UserSubscriptionRecord | null;
  inAdminUsersTable: boolean;
  error: string | null;
}

const EMPTY_STATE: LoadedSubscriptionState = {
  loadedForUserId: null,
  subscription: null,
  inAdminUsersTable: false,
  error: null,
};

async function fetchUserSubscriptionAndAdmin(userId: string): Promise<LoadedSubscriptionState> {
  try {
    const [subRes, adminRes] = await Promise.all([
      supabase
        .from('user_subscriptions')
        .select('user_id, plan_tier, plan_source, plan_expires_at, granted_note, updated_at')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('admin_users')
        .select('user_id, email')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    let subscription: UserSubscriptionRecord | null = null;
    if (!subRes.error && subRes.data) {
      subscription = {
        userId: String(subRes.data.user_id),
        planTier: normalizePlanTier(subRes.data.plan_tier),
        planSource: normalizePlanSource(subRes.data.plan_source),
        planExpiresAt:
          typeof subRes.data.plan_expires_at === 'string' ? subRes.data.plan_expires_at : null,
        grantedNote:
          typeof subRes.data.granted_note === 'string' ? subRes.data.granted_note : null,
        updatedAt: typeof subRes.data.updated_at === 'string' ? subRes.data.updated_at : null,
      };
    }

    const inAdminUsersTable = Boolean(!adminRes.error && adminRes.data?.user_id === userId);

    const missingTablesOnly =
      subRes.error?.message?.toLowerCase().includes('does not exist') ||
      subRes.error?.message?.toLowerCase().includes('could not find the table');

    return {
      loadedForUserId: userId,
      subscription,
      inAdminUsersTable,
      error: subRes.error && !missingTablesOnly ? subRes.error.message : null,
    };
  } catch (err) {
    return {
      loadedForUserId: userId,
      subscription: null,
      inAdminUsersTable: false,
      error: err instanceof Error ? err.message : 'Não foi possível verificar sua assinatura.',
    };
  }
}

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [state, setState] = useState<LoadedSubscriptionState>(EMPTY_STATE);

  const refreshSubscription = useCallback(async () => {
    if (!userId) return;
    const next = await fetchUserSubscriptionAndAdmin(userId);
    setState(next);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let active = true;
    fetchUserSubscriptionAndAdmin(userId).then((next) => {
      if (active) {
        setState(next);
      }
    });

    const channel = supabase
      .channel(`syncpay_sub_${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_subscriptions',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchUserSubscriptionAndAdmin(userId).then((next) => {
            if (active) {
              setState(next);
            }
          });
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const isLoading = Boolean(userId) && state.loadedForUserId !== userId;
  const activeSubscription =
    userId && state.loadedForUserId === userId ? state.subscription : null;
  const inAdminUsersTable =
    Boolean(userId) && state.loadedForUserId === userId && state.inAdminUsersTable;

  const isAdmin = inAdminUsersTable || user?.role === 'admin';

  const rawTier = activeSubscription?.planTier ?? 'free';
  const rawExpiresAt = activeSubscription?.planExpiresAt ?? null;
  const isExpired = isPlanExpired(rawTier, rawExpiresAt);
  const effectivePlan = resolveEffectivePlan(rawTier, rawExpiresAt);
  const planDef = PLAN_CONFIG[effectivePlan];

  const canUse = useCallback(
    (feature: PlanFeatureKey) => canPlanUseFeature(effectivePlan, feature),
    [effectivePlan],
  );

  const value = useMemo(
    () => ({
      subscription: activeSubscription,
      effectivePlan,
      isExpired,
      isAdmin,
      isAdminInTable: inAdminUsersTable,
      isLoading,
      error: userId && state.loadedForUserId === userId ? state.error : null,
      walletLimit: planDef.walletLimit,
      historyDaysLimit: planDef.historyDaysLimit,
      isProOrAbove: effectivePlan === 'pro' || effectivePlan === 'ultra',
      isUltra: effectivePlan === 'ultra',
      canUse,
      refreshSubscription,
    }),
    [
      activeSubscription,
      effectivePlan,
      isExpired,
      isAdmin,
      inAdminUsersTable,
      isLoading,
      userId,
      state.loadedForUserId,
      state.error,
      planDef.walletLimit,
      planDef.historyDaysLimit,
      canUse,
      refreshSubscription,
    ],
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
};
