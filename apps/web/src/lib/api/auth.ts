import { api } from './client';
import type { AuthChallenge, AuthSession } from '@orbitpay/shared';

/**
 * Request a one-time challenge for the given public key.
 */
export async function requestChallenge(publicKey: string): Promise<AuthChallenge> {
  return api.post<AuthChallenge>('/auth/challenge', { publicKey });
}

/**
 * Verify a signed challenge and return a JWT session.
 */
export async function verifyChallenge(
  publicKey: string,
  signedChallenge: string,
  network: 'testnet' | 'mainnet',
): Promise<AuthSession> {
  return api.post<AuthSession>('/auth/verify', { publicKey, signedChallenge, network });
}

/**
 * Fetch the current user's profile (requires auth token).
 */
export async function getMe(token: string) {
  return api.get('/users/me', token);
}
