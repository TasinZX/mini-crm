import { createContext, useContext } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ value, children }) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// Convenience: workspace members (for assignee pickers)
export function useMembers() {
  const { user } = useAuth();
  return user?.workspace?.members || [];
}
