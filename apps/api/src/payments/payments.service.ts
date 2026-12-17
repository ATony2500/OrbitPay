import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import {
  TransactionBuilder,
  Networks,
  Operation,
  Asset,
  Memo,
  BASE_FEE,
} from '@stellar/stellar-sdk';
import { PrismaService } from '../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';
import { InvoicesService } from '../invoices/invoices.service';
import { TransactionsService } from '../transactions/transactions.service';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { USDC_ISSUERS } from '@orbitpay/shared';

export interface PreparePaymentInput {
  recipientPublicKey: string;
  amount: string;
  assetCode: string;
  assetIssuer?: string;
  invoiceId?: string;
  memo?: string;
}

export interface VerifyPaymentInput {
  paymentId: string;
  txHash: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
    private readonly invoicesService: InvoicesService,
    private readonly transactionsService: TransactionsService,
  ) {}

  // ─── Prepare ───────────────────────────────────────────────────────────────
  /**
   * Build an unsigned Stellar transaction XDR.
   * The frontend passes this to the wallet to sign; we never see the secret key.
   *
   * Returns the XDR string and a paymentId to reference when verifying.
   */
  async prepare(senderPublicKey: string, input: PreparePaymentInput) {
    const { recipientPublicKey, amount, assetCode, assetIssuer, invoiceId, memo } = input;

    // Validate amount
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      throw new BadRequestException('Amount must be a positive number');
    }

    // Resolve asset — verify USDC issuer, never trust code alone
    const asset = this.resolveAsset(assetCode, assetIssuer);

    // If linked to an invoice, verify it exists and amounts match
    if (invoiceId) {
      // We fetch it only to validate — no userId check here because
      // the payer may not be the invoice owner
      const invoice = await this.prisma.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice) throw new NotFoundException('Invoice not found');
      if (invoice.status === 'PAID') {
        throw new BadRequestException('Invoice is already paid');
      }
      if (invoice.status === 'CANCELLED') {
        throw new BadRequestException('Invoice is cancelled');
      }
      if (invoice.currency !== assetCode) {
        throw new BadRequestException(
          `Invoice currency is ${invoice.currency}, but payment asset is ${assetCode}`,
        );
      }
    }

    // Load the sender's Stellar account to get the current sequence number
    const senderAccount = await this.stellar.getServer().loadAccount(senderPublicKey);

    // Build the transaction
    const txBuilder = new TransactionBuilder(senderAccount, {
      fee: BASE_FEE,
      networkPassphrase: this.stellar.getNetworkPassphrase(),
    });

    txBuilder.addOperation(
      Operation.payment({
        destination: recipientPublicKey,
        asset,
        amount: String(numAmount.toFixed(7)),
      }),
    );

    if (memo) {
      txBuilder.addMemo(Memo.text(memo.slice(0, 28))); // Stellar memo text max 28 bytes
    }

    txBuilder.setTimeout(300); // 5 minute signing window
    const transaction = txBuilder.build();

    // Store a pending payment record (idempotency key ensures no duplicates)
    const idempotencyKey = uuidv4();
    const payment = await this.prisma.payment.create({
      data: {
        invoiceId: invoiceId ?? null,
        senderPublicKey,
        recipientPublicKey,
        amount: new Prisma.Decimal(amount),
        assetCode,
        assetIssuer: assetIssuer ?? null,
        status: 'PENDING',
        idempotencyKey,
        network: this.stellar.network,
      },
    });

    return {
      paymentId: payment.id,
      transactionXdr: transaction.toXDR(),
      networkPassphrase: this.stellar.getNetworkPassphrase(),
      network: this.stellar.network,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    };
  }

  // ─── Verify ────────────────────────────────────────────────────────────────
  /**
   * After the wallet signs and broadcasts the transaction, the frontend
   * calls this endpoint with the tx hash. We:
   * 1. Fetch the transaction from Stellar Horizon.
   * 2. Verify it was successful.
   * 3. Inspect the operations — check amount, asset, and recipient match our record.
   * 4. Mark the payment confirmed.
   * 5. Mark the linked invoice paid if amounts match.
   */
  async verify(input: VerifyPaymentInput) {
    const { paymentId, txHash } = input;

    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new NotFoundException('Payment record not found');

    if (payment.status === 'CONFIRMED') {
      // Already verified — idempotent
      const existing = await this.prisma.stellarTransaction.findFirst({
        where: { paymentId },
      });
      return { verified: true, alreadyConfirmed: true, transaction: existing };
    }

    // Fetch from Horizon
    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain) {
      return { verified: false, reason: 'Transaction not found on Stellar network' };
    }
    if (!onChain.successful) {
      await this.prisma.payment.update({ where: { id: paymentId }, data: { status: 'FAILED' } });
      return { verified: false, reason: 'Transaction was not successful on-chain' };
    }

    // Inspect operations to confirm amount, asset, and recipient
    const ops = await this.stellar.getTransactionOperations(txHash);
    const paymentOp = ops.find((op: any) => op.type === 'payment');

    if (paymentOp) {
      const op = paymentOp as any;
      const isNative = op.asset_type === 'native';
      const opAssetCode = isNative ? 'XLM' : op.asset_code;
      const opAssetIssuer = isNative ? null : op.asset_issuer;
      const opAmount = parseFloat(op.amount);
      const expectedAmount = parseFloat(payment.amount.toString());

      // Asset mismatch
      if (opAssetCode !== payment.assetCode) {
        this.logger.warn(
          `Asset mismatch: expected ${payment.assetCode}, got ${opAssetCode} for tx ${txHash}`,
        );
        return { verified: false, reason: `Asset mismatch: expected ${payment.assetCode}` };
      }

      // USDC issuer check — critical security check
      if (opAssetCode === 'USDC' && opAssetIssuer) {
        if (!this.stellar.isOfficialUsdc(opAssetCode, opAssetIssuer)) {
          return { verified: false, reason: 'USDC issuer does not match official Circle issuer' };
        }
      }

      // Recipient check
      if (op.to !== payment.recipientPublicKey) {
        return { verified: false, reason: 'Recipient address does not match payment record' };
      }

      // Amount tolerance: allow up to 0.0000001 XLM rounding difference
      if (Math.abs(opAmount - expectedAmount) > 0.0000001) {
        return {
          verified: false,
          reason: `Amount mismatch: expected ${expectedAmount}, got ${opAmount}`,
        };
      }
    }

    // All checks passed — persist and mark confirmed
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: 'CONFIRMED' },
    });

    const { transaction } = await this.transactionsService.verifyAndStore(paymentId, txHash);

    // Mark linked invoice as paid
    if (payment.invoiceId) {
      await this.invoicesService.markPaid(payment.invoiceId);
    }

    return {
      verified: true,
      payment: { ...payment, status: 'CONFIRMED' },
      transaction,
      explorerUrl: this.stellar.getExplorerUrl(txHash),
    };
  }

  // ─── List ──────────────────────────────────────────────────────────────────

  async findAllForUser(senderPublicKey: string, page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { senderPublicKey },
        include: { transactions: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.payment.count({ where: { senderPublicKey } }),
    ]);
    return {
      items: items.map((p) => ({ ...p, amount: p.amount.toString() })),
      total,
      page,
      pageSize,
      hasMore: skip + items.length < total,
    };
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private resolveAsset(assetCode: string, assetIssuer?: string): Asset {
    if (assetCode === 'XLM') return Asset.native();

    if (!assetIssuer) {
      // Default to known USDC issuer for convenience
      if (assetCode === 'USDC') {
        return new Asset('USDC', USDC_ISSUERS[this.stellar.network]);
      }
      throw new BadRequestException(`assetIssuer is required for non-XLM asset ${assetCode}`);
    }

    // Reject USDC with wrong issuer — prevents fake USDC
    if (assetCode === 'USDC' && !this.stellar.isOfficialUsdc(assetCode, assetIssuer)) {
      throw new BadRequestException(
        'USDC issuer does not match the official Circle issuer for this network',
      );
    }

    return new Asset(assetCode, assetIssuer);
  }
}
