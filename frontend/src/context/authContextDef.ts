import { createContext, useContext } from 'react';
import type { AuthUserProfile } from '../types/auth';

export interface AuthResult {
  success: boolean;
  error?: string;
  requiresEmailConfirmation?: boolean;
}

export interface AuthContextData {
  user: AuthUserProfile | null;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (
    name: string,
    email: string,
    password: string,
    monthlyIncome?: number,
  ) => Promise<AuthResult>;
  updateProfile: (data: {
    name: string;
    avatarUrl?: string;
    monthlyIncome?: number | null;
  }) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  verifyPasswordResetCode: (email: string, code: string) => Promise<AuthResult>;
  completePasswordReset: (newPassword: string) => Promise<AuthResult>;
  cancelPasswordRecovery: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function useAuth(): AuthContextData {
  return useContext(AuthContext);
}
