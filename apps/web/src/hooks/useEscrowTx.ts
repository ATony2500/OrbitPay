'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';

type TxStep = 'idle' | 'signing' | 'submitting' | 'confirming' | 'done' | 'error';

interface TxState {
  step: TxStep;
  error: string | null;
  txHash: string | null;
}

/**
 * Signs and submits a Soroban contract invocation XDR via Freighter,
 * then calls the provided confirmFn with the resulting tx hash.
 */
export function useEscrowTx() {
  const [state, setState] = useState<TxState>({ step: 'idle', error: null, txHash: null });

  const reset = () => setState({ step: 'idle', error: null, txHash: null });

  const execute = async (
    xdr: string,
    networkPassphrase: string,
    confirmFn: (txHash: string) => Promise<unknown>,
  ) => {
    setState({ step: 'signing', error: null, txHash: null });

    try {
      // Sign with Freighter
      const { signTransaction } = await import('@stellar/freighter-api');
      let signedXdr: string;
      try {
        const result = await signTransaction(xdr, { networkPassphrase });
        signedXdr =
          typeof result === 'string'
            ? result
            : (result as { signedTxXdr: string }).signedTxXdr;
      } catch {
        throw new Error('You declined to sign the transaction in Freighter.');
      }

      // Submit to Soroban RPC via Stellar Horizon
      setState((s) => ({ ...s, step: 'submitting' }));
      const { TransactionBuilder, Horizon } = await import('@stellar/stellar-sdk');
      const server = new Horizon.Server('https://horizon-testnet.stellar.org');
      const tx = TransactionBuilder.fromXDR(signedXdr, networkPassphrase);
      const result = await server.submitTransaction(tx);
      const txHash = result.hash;

      // Confirm on backend
      setState((s) => ({ ...s, step: 'confirming', txHash }));
      await confirmFn(txHash);

      setState({ step: 'done', error: null, txHash });
      return txHash;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transaction failed';
      setState({ step: 'error', error: message, txHash: null });
      throw err;
    }
  };

  return {
    ...state,
    execute,
    reset,
    isLoading: !['idle', 'done', 'error'].includes(state.step),
  };
}
