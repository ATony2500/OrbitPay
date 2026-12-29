import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Keypair, StrKey } from '@stellar/stellar-sdk';
import { randomBytes } from 'crypto';
import { UsersService } from '../users/users.service';

// In-memory challenge store — replace with Redis in production
const challengeStore = new Map<string, { challenge: string; expiresAt: number }>();

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Issue a one-time challenge for a public key.
   * The wallet must sign this challenge to prove ownership.
   */
  issueChallenge(publicKey: string): { challenge: string; expiresAt: string } {
    if (!StrKey.isValidEd25519PublicKey(publicKey)) {
      throw new UnauthorizedException('Invalid Stellar public key');
    }

    const challenge = `orbitpay:auth:${randomBytes(32).toString('hex')}`;
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
    challengeStore.set(publicKey, { challenge, expiresAt });

    return { challenge, expiresAt: new Date(expiresAt).toISOString() };
  }

  /**
   * Verify a signed challenge.
   * The client must sign the challenge bytes with its private key.
   * We verify the signature against the public key — the wallet never sends us its secret.
   */
  async verifyChallenge(
    publicKey: string,
    signedChallenge: string,
    network: 'testnet' | 'mainnet',
  ) {
    if (!StrKey.isValidEd25519PublicKey(publicKey)) {
      throw new UnauthorizedException('Invalid public key');
    }

    const stored = challengeStore.get(publicKey);
    if (!stored) {
      throw new UnauthorizedException('No challenge found. Request a new one.');
    }

    if (Date.now() > stored.expiresAt) {
      challengeStore.delete(publicKey);
      throw new UnauthorizedException('Challenge expired. Request a new one.');
    }

    // Verify the Ed25519 signature
    // Freighter prepends "Stellar Signed Message:\n" then SHA-256 hashes before signing
    try {
      const keypair = Keypair.fromPublicKey(publicKey);
      const { createHash } = await import('crypto');
      const tagged = Buffer.concat([
        Buffer.from('Stellar Signed Message:\n', 'utf-8'),
        Buffer.from(stored.challenge, 'utf-8'),
      ]);
      const messageHash = createHash('sha256').update(tagged).digest();
      const signatureBytes = Buffer.from(signedChallenge, 'base64');
      const valid = keypair.verify(messageHash, signatureBytes);

      if (!valid) {
        throw new UnauthorizedException('Invalid signature');
      }
    } catch (err) {
      // Re-throw UnauthorizedException as-is; wrap anything unexpected
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException('Signature verification failed');
    }

    challengeStore.delete(publicKey);

    // Find or create user
    const user = await this.usersService.findOrCreate(publicKey, network);

    const token = this.jwtService.sign({
      sub: user.id,
      publicKey,
      network,
    });

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email },
      wallet: { publicKey, network },
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }
}
