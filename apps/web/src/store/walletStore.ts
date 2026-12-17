import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WalletBalance, StellarNetwork } from '@orbitpay/shared';

interface WalletState {
  publicKey: string | null;
  network: StellarNetwork;
  balances: WalletBalance[];
  isConnected: boolean;
  isConnecting: boolean;

  setWallet: (publicKey: string, network: StellarNetwork) => void;
  setBalances: (balances: WalletBalance[]) => void;
  setConnecting: (v: boolean) => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set) => ({
      publicKey: null,
      network: 'testnet',
      balances: [],
      isConnected: false,
      isConnecting: false,

      setWallet: (publicKey, network) =>
        set({ publicKey, network, isConnected: true, isConnecting: false }),

      setBalances: (balances) => set({ balances }),

      setConnecting: (v) => set({ isConnecting: v }),

      disconnect: () => {
        // Clear the auth cookie so middleware redirects correctly
        if (typeof document !== 'undefined') {
          document.cookie = 'orbitpay-token=; path=/; max-age=0';
        }
        set({ publicKey: null, balances: [], isConnected: false, isConnecting: false });
      },
    }),
    {
      name: 'orbitpay-wallet',
      // Only persist public key and network — never any secrets
      partialize: (state) => ({
        publicKey: state.publicKey,
        network: state.network,
        isConnected: state.isConnected,
      }),
    },
  ),
);
