import { useState, type ReactNode } from 'react';

import {
  AuthContext,
  type User,
  type UserRole,
} from './AuthContext';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);

  const login = (role: UserRole = 'VETERINARIO') => {
    const fakeUser: User =
      role === 'ADMIN'
        ? {
            id: '1',
            name: 'Administrador',
            email: 'admin@demo.com',
            role: 'ADMIN',
          }
        : {
            id: '2',
            name: 'Dr. Veterinário',
            email: 'veterinario@demo.com',
            role: 'VETERINARIO',
          };

    setUser(fakeUser);
  };

  const logout = () => {
    setUser(null);
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}