'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ApiClient } from './api';

interface User {
  id: string;
  email: string;
  role: string;
  clinic?: {
    id: string;
    name: string;
    registrationNumber?: string;
  };
  doctor?: {
    id: string;
    fullName: string;
    qualification: string;
    specialization?: string;
    registrationNumber: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check initial auth token
    const storedToken = localStorage.getItem('siddha_auth_token');
    const storedUser = localStorage.getItem('siddha_user_data');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('siddha_auth_token');
        localStorage.removeItem('siddha_user_data');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await ApiClient.auth.login({ email, password });
      ApiClient.setToken(response.accessToken);
      localStorage.setItem('siddha_user_data', JSON.stringify(response.user));
      setToken(response.accessToken);
      setUser(response.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    ApiClient.auth.logout();
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

