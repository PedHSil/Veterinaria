import type { UserRole } from '../contexts/AuthContext';

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  active: boolean;
}

export type NewSystemUserInput = Omit<SystemUser, 'id' | 'active'> & {
  active?: boolean;
};
