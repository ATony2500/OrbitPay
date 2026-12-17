'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { preparePayment, verifyPayment, PreparePaymentInput } from '@/lib/api/payments';

type PaymentStep =
  | 'idle'
  | 'preparing'
  | 'signing'
  | 'submitting'
  | 'verifying'
  | 'confirmed'
  | 'failed';

interface PaymentState {
  step: PaymentStep;
  error: string | null;
  txHash: string | null;
  explorerUrl: string | null;
}

/**
 * Executes a full Stellar payment:
 * 1. Build XDR on backend (prepare)
 * 2. Sign in Freighter
 * 3. Submit signed transaction to Stellar
 * 4. Verify on backend (checks amount, asset, recipient on-chain)
 */
export function usePayment() {
  const { token } = useAuthStore();
  const [state, setState] = useState<PaymentState>({
    step: 'idle',
    error: null,
    txHash: null,
    explorerUrl: null,
  });

  const reset = () => setState({ step: 'idle', error: null, txHash: null, explorerUrl: null });

  const execute = async (input: PreparePaymentInput) => {
    if (!token) {
      setState((s) => ({ ...s, step: 'failed', error: 'Not authenticated' }));
      return;
    }

    setState({ step: 'preparing', error: null, txHash: null, explorerUrl: null });

    try {
      // 1. Get unsigned XDR from backend
      const prepared = await preparePayment(token, input);

      // 2. Sign with Freighter
      setState((s) => ({ ...s, step: 'signing' }));

      const { signTransaction } = await import('@stellar/freighter-api');
      let signedXdr: string;
      try {
        const result = await signTransaction(prepared.transactionXdr, {
          networkPassphrase: prepared.networkPassphrase,
        });
        // freighter-api v3+ returns { signedTxXdr, signerAddress }
        signedXdr =
          typeof result === 'string'
            ? result
            : (result as { signedTxXdr: string }).signedTxXdr;
      } catch {
        throw new Error(
          'You declined to sign the transaction. Approve it in Freighter to continue.',
        );
      }

      // 3. Submit signed transaction to Stellar network
      setState((s) => ({ ...s, step: 'submitting' }));

      const { TransactionBuilder, Networks } = await import('@stellar/stellar-sdk');
      // Dynamic import of Horizon Server to avoid SSR issues
      const { Horizon } = await import('@stellar/stellar-sdk');
      const server = new Horizon.Server('https://horizon-testnet.stellar.org');

      const tx = TransactionBuilder.fromXDR(signedXdr, prepared.networkPassphrase);
      const submitResult = await server.submitTransaction(tx);
      const txHash = submitResult.hash;

      setState((s) => ({ ...s, txHash, step: 'verifying' }));

      // 4. Verify on backend — checks amount, asset, recipient match our record
      const verification = await verifyPayment(token, prepared.paymentId, txHash);

      if (!verification.verified) {
        throw new Error(verification.reason ?? 'Payment verification failed');
      }

      setState({
        step: 'confirmed',
        error: null,
        txHash,
        explorerUrl: verification.explorerUrl ?? null,
      });

      return { txHash, explorerUrl: verification.explorerUrl };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed. Please try again.';
      setState((s) => ({ ...s, step: 'failed', error: message }));
      throw err;
    }
  };

  return { ...state, execute, reset, isLoading: !['idle', 'confirmed', 'failed'].includes(state.step) };
}
