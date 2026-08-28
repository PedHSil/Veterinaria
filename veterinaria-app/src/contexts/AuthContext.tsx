import { useState, type ReactNode } from 'react';

import {
  AuthContext,
  type User,
  type UserRole,
} from './AuthContext';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * ATENÇÃO: autenticação de demonstração.
 *
 * `login()` apenas escolhe um usuário fixo por papel, sem senha e sem
 * backend — não há verificação real de identidade. O ProtectedRoute usa
 * esse estado só para esconder/mostrar telas no cliente; isso NÃO é
 * controle de acesso de verdade. Quando a API for integrada, cada rota
 * sensível (financeiro, receitas, usuários) precisa validar a role no
 * servidor também — nunca confiar apenas nesse estado do front.
 */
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