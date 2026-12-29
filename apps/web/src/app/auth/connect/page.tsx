'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, ExternalLink, AlertTriangle, CheckCircle } from 'lucide-react';
import { OrbitPayLogo } from '@/components/ui/OrbitPayLogo';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { requestChallenge, verifyChallenge } from '@/lib/api/auth';

type Step = 'idle' | 'connecting' | 'requesting_challenge' | 'signing' | 'verifying' | 'done' | 'error';

const STEP_LABELS: Record<Step, string> = {
  idle: '',
  connecting: 'Connecting to Freighter…',
  requesting_challenge: 'Requesting authentication challenge…',
  signing: 'Please sign the challenge in Freighter…',
  verifying: 'Verifying signature…',
  done: 'Connected!',
  error: '',
};

export default function ConnectWalletPage() {
  const router = useRouter();
  const { setWallet, setConnecting } = useWalletStore();
  const { setSession } = useAuthStore();

  const [step, setStep] = useState<Step>('idle');
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    setStep('connecting');
    setConnecting(true);
    setError(null);

    try {
      // 1. Connect Freighter and get public key
      const { isConnected, requestAccess, getAddress, signMessage } = await import(
        '@stellar/freighter-api'
      );

      const { isConnected: connected } = await isConnected();
      if (!connected) {
        throw new Error(
          'Freighter is not installed. Install it from freighter.app and reload this page.',
        );
      }

      await requestAccess();
      const { address: publicKey, error: addressError } = await getAddress();

      if (addressError || !publicKey) {
        throw new Error(
          addressError ?? 'Could not retrieve public key. Approve the connection request in Freighter.',
        );
      }

      // 2. Request a one-time challenge from the backend
      setStep('requesting_challenge');
      const { challenge } = await requestChallenge(publicKey);
      console.log('[orbitpay] challenge:', challenge);

      // 3. Ask Freighter to sign the challenge
      setStep('signing');
      let signedChallenge: string;
      try {
        const result = await signMessage(challenge, { address: publicKey });

        // Check for error in response
        if (result.error) {
          throw new Error(`Freighter error: ${result.error.message ?? JSON.stringify(result.error)}`);
        }

        const raw = result.signedMessage;
        const actualSigner = result.signerAddress;

        if (raw === null || raw === undefined) {
          throw new Error(
            'Freighter returned no signature. This may be due to the SSL security restriction. Check the browser console and Freighter extension for details.',
          );
        }

        if (typeof raw === 'string') {
          const isHex = /^[0-9a-fA-F]+$/.test(raw);
          console.log('[freighter] raw:', raw, 'isHex:', isHex);
          console.log('[freighter] signerAddress:', actualSigner, 'getAddress:', publicKey);
          // v4 returns base64 directly — use as-is
          signedChallenge = isHex
            ? Buffer.from(raw, 'hex').toString('base64')
            : raw;
        } else {
          signedChallenge = (raw as Buffer).toString('base64');
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Unknown signing error';
        throw new Error(
          msg.includes('declined') || msg.includes('reject')
            ? 'You declined to sign the authentication challenge. Please try again.'
            : msg,
        );
      }

      // 4. Verify signature on the backend and receive JWT
      setStep('verifying');
      const session = await verifyChallenge(publicKey, signedChallenge, 'testnet');

      // 5. Persist session
      setWallet(publicKey, 'testnet');
      setSession(session.token, session.user, session.expiresAt);

      // Set a cookie so middleware can protect app routes
      document.cookie = `orbitpay-token=${session.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Strict`;

      setStep('done');
      setTimeout(() => router.push('/dashboard'), 600);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection failed. Please try again.';
      setError(message);
      setStep('error');
      setConnecting(false);
    }
  };

  const isLoading = !['idle', 'done', 'error'].includes(step);

  return (
    <main className="min-h-screen bg-orbit-gradient flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-1">
            <OrbitPayLogo size={56} />
          </div>
          <h1 className="text-2xl font-bold text-white mt-3">Connect to OrbitPay</h1>
          <p className="text-slate-400 text-sm mt-2">
            Connect your Stellar wallet to send payments, create invoices and manage escrow.
          </p>
        </div>

        <div className="card space-y-4">
          {/* Security notice */}
          <div className="flex gap-3 bg-navy-900/60 border border-navy-700 rounded-xl p-4">
            <Shield size={18} className="text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">Your keys stay yours</p>
              <p className="text-xs text-slate-400 mt-1">
                OrbitPay verifies ownership by asking your wallet to sign a one-time challenge.
                Your secret key never leaves Freighter.
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
              <AlertTriangle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          {/* Progress indicator */}
          {isLoading && (
            <div className="flex items-center gap-3 bg-navy-900/40 border border-navy-700 rounded-xl p-4">
              <div className="w-4 h-4 border-2 border-electric-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              <p className="text-sm text-slate-300">{STEP_LABELS[step]}</p>
            </div>
          )}

          {/* Success */}
          {step === 'done' && (
            <div className="flex items-center gap-3 bg-green-900/30 border border-green-800 rounded-xl p-4">
              <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
              <p className="text-sm text-green-300">Wallet connected. Redirecting to dashboard…</p>
            </div>
          )}

          {/* Freighter button */}
          <button
            onClick={connect}
            disabled={isLoading || step === 'done'}
            className="w-full flex items-center gap-4 bg-surface hover:bg-surface-border border border-surface-border rounded-xl p-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left"
          >
            <div className="w-10 h-10 bg-navy-700 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
              🔭
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Freighter Wallet</p>
              <p className="text-xs text-slate-400">Official Stellar browser extension</p>
            </div>
          </button>

          {/* How it works */}
          <div className="bg-surface rounded-xl p-4 space-y-2">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
              How it works
            </p>
            {[
              'Freighter connects and returns your public key',
              'OrbitPay issues a one-time challenge string',
              'You sign it in Freighter (no funds moved)',
              'OrbitPay verifies the signature and issues a session',
            ].map((s, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="text-xs text-electric-400 font-mono mt-0.5">{i + 1}.</span>
                <span className="text-xs text-slate-400">{s}</span>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-slate-500">
            Don&apos;t have Freighter?{' '}
            <a
              href="https://www.freighter.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-electric-400 hover:text-electric-300 inline-flex items-center gap-1"
            >
              Install it here <ExternalLink size={11} />
            </a>
          </p>

          <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-xl p-3 text-center">
            <p className="text-xs text-yellow-400">
              ⚠️ Running on Stellar Testnet — no real funds used
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
