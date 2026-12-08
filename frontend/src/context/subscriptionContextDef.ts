import { createContext, useContext } from 'react';
import type { PlanFeatureKey, PlanSource, PlanTier } from '../lib/plans';

export interface UserSubscriptionRecord {
  userId: string;
  planTier: PlanTier;
  planSource: PlanSource;
  planExpiresAt: string | null;
  grantedNote: string | null;
  updatedAt: string | null;
}

export interface SubscriptionContextValue {
  subscription: UserSubscriptionRecord | null;
  effectivePlan: PlanTier;
  isExpired: boolean;
  isAdmin: boolean;
  isAdminInTable: boolean;
  isLoading: boolean;
  error: string | null;
  walletLimit: number | null;
  historyDaysLimit: number | null;
  isProOrAbove: boolean;
  isUltra: boolean;
  canUse: (feature: PlanFeatureKey) => boolean;
  refreshSubscription: () => Promise<void>;
}

export const SubscriptionContext = createContext<SubscriptionContextValue | undefined>(undefined);

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error('useSubscription deve ser utilizado dentro de um SubscriptionProvider.');
  }
  return ctx;
}
