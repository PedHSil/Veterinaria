import { useEffect, useState, type ReactNode } from 'react';

import { AuthContext, type User } from './AuthContext';
import { api, ApiError } from '../lib/api';

interface AuthProviderProps {
  children: ReactNode;
}

interface LoginResponse {
  user: User;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // O token fica num cookie httpOnly (o front nao consegue ler nem checar
  // se ele existe), entao a unica forma de saber se ha uma sessao valida e
  // perguntar pro servidor. Se nao houver cookie ou ele estiver expirado,
  // /auth/me responde 401 e tratamos como deslogado.
  useEffect(() => {
    api
      .get<User>('/auth/me')
      .then((restoredUser) => setUser(restoredUser))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { user: loggedUser } = await api.post<LoginResponse>('/auth/login', {
        email,
        password,
      });

      setUser(loggedUser);
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message, { cause: err });
      }

      throw new Error('Não foi possível conectar ao servidor. Verifique se o backend está rodando.', {
        cause: err,
      });
    }
  };

  const logout = () => {
    setUser(null);
    // Dispara em segundo plano - a UI ja desloga na hora, independente do
    // resultado. O importante e que o cookie e a sessao no servidor sejam
    // invalidados o quanto antes.
    api.post('/auth/logout').catch(() => {
      // Se a chamada falhar (ex: backend fora do ar), o cookie ainda expira
      // sozinho em ate 8h - nao ha nada mais a fazer aqui do lado do cliente.
    });
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
