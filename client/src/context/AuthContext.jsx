
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react';

import { authService } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => authService.getToken());

  const [user, setUser] = useState(() => {
    const savedToken = authService.getToken();

    return savedToken
      ? authService.getCurrentUser()
      : null;
  });

  // Remove old demo user data when no login token exists
  useEffect(() => {
    if (!token) {
      localStorage.removeItem('nexusflow_user');
      setUser(null);
    }
  }, [token]);

  // Real email and password login
  const login = async (email, password) => {
    const data = await authService.login(email, password);

    localStorage.setItem('nexusflow_token', data.token);
    localStorage.setItem(
      'nexusflow_user',
      JSON.stringify(data.user)
    );

    setToken(data.token);
    setUser(data.user);

    return data;
  };

  // Logout
  const logout = () => {
    authService.logout();

    localStorage.removeItem('nexusflow_token');
    localStorage.removeItem('nexusflow_user');

    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    login,
    logout,
    isAuthenticated: Boolean(token && user),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
