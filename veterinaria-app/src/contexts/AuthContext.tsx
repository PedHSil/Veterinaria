import { useEffect, useState, type ReactNode } from 'react';

import { AuthContext, type User } from './AuthContext';
import { api, ApiError, getStoredToken, setStoredToken } from '../lib/api';

interface AuthProviderProps {
  children: ReactNode;
}

interface LoginResponse {
  token: string;
  user: User;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();

    if (!token) {
      setIsLoading(false);
      return;
    }

    api
      .get<User>('/auth/me')
      .then((restoredUser) => setUser(restoredUser))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { token, user: loggedUser } = await api.post<LoginResponse>('/auth/login', {
        email,
        password,
      });

      setStoredToken(token);
      setUser(loggedUser);
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message);
      }

      throw new Error('Não foi possível conectar ao servidor. Verifique se o backend está rodando.');
    }
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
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
