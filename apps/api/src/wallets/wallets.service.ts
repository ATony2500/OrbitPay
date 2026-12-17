import { Injectable, NotFoundException } from '@nestjs/common';
import { StellarService } from '../stellar/stellar.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletsService {
  constructor(
    private readonly stellar: StellarService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Fetch live balances from Stellar Horizon for a given public key.
   */
  async getBalances(publicKey: string) {
    return this.stellar.getAccountBalances(publicKey);
  }

  /**
   * Fetch basic account info from Horizon (sequence, subentry count, thresholds).
   */
  async getAccountInfo(publicKey: string) {
    return this.stellar.getAccountInfo(publicKey);
  }

  /**
   * Retrieve wallets stored in the database for a user.
   */
  async getUserWallets(userId: string) {
    return this.prisma.wallet.findMany({ where: { userId } });
  }

  /**
   * Fetch recent payments from Horizon for a public key.
   * Returns raw Horizon payment records — the transactions service handles persistence.
   */
  async getRecentPayments(publicKey: string, limit = 20) {
    return this.stellar.getRecentPayments(publicKey, limit);
  }
}
