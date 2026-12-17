import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  expiresAt: string | null;

  setSession: (token: string, user: { id: string; name: string; email: string }, expiresAt: string) => void;
  clearSession: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userId: null,
      userName: null,
      userEmail: null,
      expiresAt: null,

      setSession: (token, user, expiresAt) =>
        set({
          token,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          expiresAt,
        }),

      clearSession: () =>
        set({ token: null, userId: null, userName: null, userEmail: null, expiresAt: null }),

      isAuthenticated: () => {
        const { token, expiresAt } = get();
        if (!token || !expiresAt) return false;
        return new Date(expiresAt) > new Date();
      },
    }),
    {
      name: 'orbitpay-auth',
    },
  ),
);
