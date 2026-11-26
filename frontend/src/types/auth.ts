export type UserRole = 'user' | 'admin';

export interface AuthUserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: number;
  role: UserRole;
  avatarUrl?: string;
  monthlyIncome?: number;
}
