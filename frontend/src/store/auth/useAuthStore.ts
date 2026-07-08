import { create } from 'zustand';

export interface UserState {
  id: string;
  email: string;
  fullName: string;
  role: string;
  tenantId: string;
}

interface AuthStore {
  user: UserState | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: UserState, accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
  updateUser: (fullName: string) => void;
}

export const useAuthStore = create<AuthStore>((set) => {
  // Try loading tokens from localStorage if they exist
  const storedUser = localStorage.getItem('invoxa_user');
  const storedAccess = localStorage.getItem('invoxa_access_token');
  const storedRefresh = localStorage.getItem('invoxa_refresh_token');

  return {
    user: storedUser ? JSON.parse(storedUser) : null,
    accessToken: storedAccess || null,
    refreshToken: storedRefresh || null,
    isAuthenticated: !!storedAccess,
    
    setAuth: (user, accessToken, refreshToken) => {
      localStorage.setItem('invoxa_user', JSON.stringify(user));
      localStorage.setItem('invoxa_access_token', accessToken);
      localStorage.setItem('invoxa_refresh_token', refreshToken);
      set({ user, accessToken, refreshToken, isAuthenticated: true });
    },
    
    clearAuth: () => {
      localStorage.removeItem('invoxa_user');
      localStorage.removeItem('invoxa_access_token');
      localStorage.removeItem('invoxa_refresh_token');
      set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
    },

    updateUser: (fullName) => {
      set((state) => {
        if (!state.user) return {};
        const updatedUser = { ...state.user, fullName };
        localStorage.setItem('invoxa_user', JSON.stringify(updatedUser));
        return { user: updatedUser };
      });
    }
  };
});
