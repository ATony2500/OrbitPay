import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthState {
  token: string | null;
  publicKey: string | null;
  userName: string | null;
  network: 'testnet' | 'mainnet';
  setSession: (token: string, publicKey: string, name: string, network: 'testnet' | 'mainnet') => void;
  clearSession: () => void;
  isAuthenticated: () => boolean;
}

export const useMobileAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      publicKey: null,
      userName: null,
      network: 'testnet',
      setSession: (token, publicKey, userName, network) =>
        set({ token, publicKey, userName, network }),
      clearSession: () => set({ token: null, publicKey: null, userName: null }),
      isAuthenticated: () => !!get().token,
    }),
    {
      name: 'orbitpay-mobile-auth',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
