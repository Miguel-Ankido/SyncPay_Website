import React, { useCallback, useEffect, useState } from 'react';
import type { Session, User as SupabaseAuthUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { AuthUserProfile, UserRole } from '../types/auth';
import { AuthContext, type AuthResult } from './authContextDef';

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de acessar (verifique a caixa de entrada ou spam).';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
  }
  if (lower.includes('password should be at least')) {
    return 'A senha deve possuir pelo menos 6 caracteres.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.';
  }
  if (lower.includes('invalid email')) {
    return 'Informe um endereço de e-mail válido.';
  }
  return message;
}

function normalizeRole(role: unknown): UserRole {
  return role === 'admin' ? 'admin' : 'user';
}

async function fetchProfileRecord(authUser: SupabaseAuthUser): Promise<{
  role: UserRole;
  name?: string;
  avatarUrl?: string;
  monthlyIncome?: number;
}> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role, name, avatar_url, monthly_income')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!error && data) {
      return {
        role: normalizeRole(data.role),
        name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : undefined,
        avatarUrl: typeof data.avatar_url === 'string' && data.avatar_url.trim() ? data.avatar_url.trim() : undefined,
        monthlyIncome:
          data.monthly_income !== null && data.monthly_income !== undefined && Number(data.monthly_income) > 0
            ? Number(data.monthly_income)
            : undefined,
      };
    }

    // Fallback caso colunas extras ainda não existam em profiles
    const { data: minData } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .maybeSingle();

    return { role: normalizeRole(minData?.role) };
  } catch {
    return { role: 'user' };
  }
}

async function buildAppUser(authUser: SupabaseAuthUser): Promise<AuthUserProfile> {
  const profile = await fetchProfileRecord(authUser);
  const metadataName = authUser.user_metadata?.display_name ?? authUser.user_metadata?.name;
  const fallbackName =
    typeof metadataName === 'string' && metadataName.trim().length > 0
      ? metadataName.trim()
      : authUser.email?.split('@')[0] ?? 'Usuário SyncPay';

  const metadataIncome =
    authUser.user_metadata?.monthly_income !== undefined &&
    authUser.user_metadata?.monthly_income !== null &&
    Number(authUser.user_metadata.monthly_income) > 0
      ? Number(authUser.user_metadata.monthly_income)
      : undefined;

  const metadataAvatar =
    typeof authUser.user_metadata?.avatar_url === 'string' && authUser.user_metadata.avatar_url.trim()
      ? authUser.user_metadata.avatar_url.trim()
      : undefined;

  return {
    id: authUser.id,
    name: profile.name || fallbackName,
    email: authUser.email ?? '',
    createdAt: authUser.created_at ? new Date(authUser.created_at).getTime() : Date.now(),
    role: profile.role,
    avatarUrl: profile.avatarUrl ?? metadataAvatar,
    monthlyIncome: profile.monthlyIncome ?? metadataIncome,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const applySession = async (session: Session | null) => {
      if (!session?.user) {
        if (isMounted) setUser(null);
        return;
      }
      const nextUser = await buildAppUser(session.user);
      if (isMounted) {
        setUser(nextUser);
      }
    };

    const initSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!error) {
          await applySession(data.session);
        }
      } catch (err) {
        console.error('Erro ao restaurar sessão Supabase:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    initSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session).catch((err) => {
        console.error('Erro ao atualizar sessão:', err);
      });
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error || !data.user) {
        return {
          success: false,
          error: translateAuthError(error?.message || 'Não foi possível entrar.'),
        };
      }

      const appUser = await buildAppUser(data.user);
      setUser(appUser);
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? translateAuthError(err.message) : 'Erro inesperado ao entrar.',
      };
    }
  }, []);

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      monthlyIncome?: number,
    ): Promise<AuthResult> => {
      try {
        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const incomeVal = monthlyIncome !== undefined && monthlyIncome > 0 ? monthlyIncome : undefined;

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              name: cleanName,
              display_name: cleanName,
              monthly_income: incomeVal,
            },
          },
        });

        if (error || !data.user) {
          return {
            success: false,
            error: translateAuthError(error?.message || 'Não foi possível concluir o cadastro.'),
          };
        }

        if (!data.session) {
          return {
            success: true,
            requiresEmailConfirmation: true,
          };
        }

        // Atualiza perfil público de forma resiliente caso trigger ou colunas existam
        await supabase
          .from('profiles')
          .upsert(
            {
              id: data.user.id,
              name: cleanName,
              monthly_income: incomeVal ?? null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' },
          )
          .then(() => undefined, () => undefined);

        const appUser = await buildAppUser(data.user);
        setUser({ ...appUser, name: cleanName, monthlyIncome: incomeVal });
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? translateAuthError(err.message) : 'Erro inesperado ao criar conta.',
        };
      }
    },
    [],
  );

  const updateProfile = useCallback(
    async (data: {
      name: string;
      avatarUrl?: string;
      monthlyIncome?: number | null;
    }): Promise<AuthResult> => {
      if (!user) {
        return { success: false, error: 'Sessão expirada. Entre novamente.' };
      }

      const trimmedName = data.name.trim();
      if (!trimmedName) {
        return { success: false, error: 'O nome não pode ficar em branco.' };
      }

      const nextIncome =
        data.monthlyIncome === null
          ? undefined
          : data.monthlyIncome !== undefined
            ? data.monthlyIncome > 0
              ? data.monthlyIncome
              : undefined
            : user.monthlyIncome;

      const nextAvatar = data.avatarUrl !== undefined ? data.avatarUrl.trim() || undefined : user.avatarUrl;

      try {
        const { error: authError } = await supabase.auth.updateUser({
          data: {
            name: trimmedName,
            display_name: trimmedName,
            avatar_url: nextAvatar ?? null,
            monthly_income: nextIncome ?? null,
          },
        });

        if (authError) {
          return { success: false, error: translateAuthError(authError.message) };
        }

        // Persiste também na tabela profiles se disponível
        await supabase
          .from('profiles')
          .upsert(
            {
              id: user.id,
              name: trimmedName,
              avatar_url: nextAvatar ?? null,
              monthly_income: nextIncome ?? null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' },
          )
          .then(() => undefined, () => undefined);

        setUser({
          ...user,
          name: trimmedName,
          avatarUrl: nextAvatar,
          monthlyIncome: nextIncome,
        });

        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Não foi possível atualizar o perfil.',
        };
      }
    },
    [user],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: window.location.origin,
      });
      if (error) {
        return { success: false, error: translateAuthError(error.message) };
      }
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Falha ao enviar e-mail de recuperação.',
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        updateProfile,
        sendPasswordReset,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
