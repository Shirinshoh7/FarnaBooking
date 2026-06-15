import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Role = 'admin' | 'consultant' | 'doctor';
export interface AuthUser { id: number; role: Role; fullName: string; doctorId: number | null; }

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  setSession: (accessToken: string, refreshToken: string, user: AuthUser) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null, refreshToken: null, user: null,
      setSession: (accessToken, refreshToken, user) => set({ accessToken, refreshToken, user }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      logout: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'farna-auth', partialize: (state) => ({ user: state.user }) },
  ),
);
