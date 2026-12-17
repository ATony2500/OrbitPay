import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  /**
   * Return all stored transactions for a user, ordered newest first.
   */
  async findAllForUser(userId: string, page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;

    const [items, total] = await Promise.all([
      this.prisma.stellarTransaction.findMany({
        where: { payment: { invoice: { userId } } },
        include: { payment: true },
        orderBy: { confirmedAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.stellarTransaction.count({
        where: { payment: { invoice: { userId } } },
      }),
    ]);

    return {
      items: items.map((tx) => ({
        id: tx.id,
        txHash: tx.txHash,
        ledger: tx.ledger,
        network: tx.network,
        successful: tx.successful,
        confirmedAt: tx.confirmedAt,
        amount: tx.payment.amount.toString(),
        assetCode: tx.payment.assetCode,
        senderPublicKey: tx.payment.senderPublicKey,
        recipientPublicKey: tx.payment.recipientPublicKey,
        explorerUrl: this.stellar.getExplorerUrl(tx.txHash),
      })),
      total,
      page,
      pageSize,
      hasMore: skip + items.length < total,
    };
  }

  /**
   * Fetch a single transaction by hash.
   * Verifies it on-chain if not yet confirmed in our database.
   */
  async findByHash(txHash: string) {
    const stored = await this.prisma.stellarTransaction.findUnique({
      where: { txHash },
      include: { payment: true },
    });

    // Also fetch live data from Horizon
    const onChain = await this.stellar.verifyTransaction(txHash);

    if (!stored && !onChain) {
      throw new NotFoundException('Transaction not found');
    }

    return {
      stored,
      onChain,
      explorerUrl: this.stellar.getExplorerUrl(txHash),
    };
  }

  /**
   * Verify and persist a transaction submitted by the frontend.
   * Called after the wallet signs and broadcasts a transaction.
   */
  async verifyAndStore(paymentId: string, txHash: string) {
    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain) {
      return { verified: false, message: 'Transaction not found on Stellar network' };
    }

    if (!onChain.successful) {
      return { verified: false, message: 'Transaction exists but was not successful' };
    }

    // Upsert — idempotent if called twice with the same hash
    const tx = await this.prisma.stellarTransaction.upsert({
      where: { txHash },
      create: {
        paymentId,
        txHash,
        ledger: onChain.ledger,
        network: this.stellar.network,
        envelopeXdr: onChain.envelopeXdr,
        resultXdr: onChain.resultXdr,
        successful: onChain.successful,
        confirmedAt: new Date(onChain.createdAt),
      },
      update: {
        successful: onChain.successful,
      },
    });

    return {
      verified: true,
      transaction: {
        ...tx,
        explorerUrl: this.stellar.getExplorerUrl(txHash),
      },
    };
  }
}
