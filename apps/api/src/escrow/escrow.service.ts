import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';
import { SorobanService } from '../stellar/soroban.service';
import { USDC_ISSUERS } from '@orbitpay/shared';

export interface CreateEscrowInput {
  payeePublicKey: string;
  assetCode: string;
  assetIssuer?: string;
  description?: string;
  milestones: Array<{ description: string; amount: string }>;
}

export interface SubmitTxInput {
  txHash: string;
}

/** Convert a decimal USDC string to i128 units (7 decimal places). */
function usdcToUnits(amount: string): bigint {
  const [whole, frac = ''] = amount.split('.');
  const fracPadded = frac.padEnd(7, '0').slice(0, 7);
  return BigInt(whole) * 10_000_000n + BigInt(fracPadded);
}

@Injectable()
export class EscrowService {
  private readonly logger = new Logger(EscrowService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
    private readonly soroban: SorobanService,
  ) {}

  // ─── Create (off-chain record + build initialize XDR) ────────────────────

  /**
   * Create an escrow record and return the XDR to initialize the contract.
   * The payer signs and submits the XDR, then calls confirmDeploy.
   */
  async create(payerPublicKey: string, input: CreateEscrowInput) {
    // Validate milestones
    if (!input.milestones.length) {
      throw new BadRequestException('At least one milestone is required');
    }
    for (const m of input.milestones) {
      if (isNaN(parseFloat(m.amount)) || parseFloat(m.amount) <= 0) {
        throw new BadRequestException(`Invalid milestone amount: ${m.amount}`);
      }
    }

    // USDC issuer check
    const assetIssuer =
      input.assetIssuer ??
      (input.assetCode === 'USDC' ? USDC_ISSUERS[this.stellar.network] : null);

    if (input.assetCode === 'USDC' && assetIssuer) {
      if (!this.stellar.isOfficialUsdc(input.assetCode, assetIssuer)) {
        throw new BadRequestException('USDC issuer does not match official Circle issuer');
      }
    }

    const totalAmount = input.milestones
      .reduce((sum, m) => sum + parseFloat(m.amount), 0)
      .toFixed(7);

    // Persist the escrow record before contract deployment
    const escrow = await this.prisma.escrow.create({
      data: {
        payerPublicKey,
        payeePublicKey: input.payeePublicKey,
        amount: new Prisma.Decimal(totalAmount),
        assetCode: input.assetCode,
        assetIssuer: assetIssuer ?? null,
        status: 'CREATED',
        network: this.stellar.network,
        description: input.description ?? null,
        milestones: {
          create: input.milestones.map((m, i) => ({
            description: m.description,
            amount: new Prisma.Decimal(m.amount),
            status: 'PENDING',
            order: i,
          })),
        },
      },
      include: { milestones: true },
    });

    // Build XDRs for initialize + each add_milestone + fund_escrow
    // so the payer can sign them in sequence
    const response: { escrowId: string; xdrs: Record<string, string>; contractId: string } = {
      escrowId: escrow.id,
      contractId: this.soroban.getContractId(),
      xdrs: {},
    };

    if (this.soroban.hasContract() && assetIssuer) {
      try {
        const tokenAddress = `${input.assetCode}:${assetIssuer}`;
        // In Soroban, SAC (Stellar Asset Contract) address is derived from the asset
        // For testnet USDC we use the SAC contract address
        const sacAddress = this.stellar.getSacAddress(input.assetCode, assetIssuer);

        response.xdrs.initialize = await this.soroban.buildInitializeXdr(
          payerPublicKey,
          input.payeePublicKey,
          sacAddress,
        );

        // Build XDRs for each milestone
        for (let i = 0; i < input.milestones.length; i++) {
          const m = input.milestones[i];
          const units = usdcToUnits(m.amount);
          response.xdrs[`add_milestone_${i}`] = await this.soroban.buildAddMilestoneXdr(
            payerPublicKey,
            m.description,
            units,
          );
        }

        response.xdrs.fund_escrow = await this.soroban.buildFundEscrowXdr(payerPublicKey);
      } catch (err) {
        this.logger.warn(`XDR build failed (contract may not be deployed): ${String(err)}`);
        // Return escrow record without XDRs — UI will show manual deploy instructions
      }
    }

    return { escrow: this.serialize(escrow), ...response };
  }

  // ─── Confirm contract deployment ─────────────────────────────────────────

  /**
   * After the payer submits the initialize transaction, link the contract ID
   * to the escrow record.
   */
  async confirmDeploy(escrowId: string, payerPublicKey: string, txHash: string) {
    const escrow = await this.prisma.escrow.findUnique({ where: { id: escrowId } });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.payerPublicKey !== payerPublicKey) throw new ForbiddenException();

    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain?.successful) {
      throw new BadRequestException('Transaction was not successful on-chain');
    }

    return this.prisma.escrow.update({
      where: { id: escrowId },
      data: { contractId: this.soroban.getContractId() },
      include: { milestones: true },
    });
  }

  // ─── Fund escrow ─────────────────────────────────────────────────────────

  async buildFundXdr(escrowId: string, payerPublicKey: string) {
    const escrow = await this.getEscrowOrThrow(escrowId, payerPublicKey);
    if (escrow.status !== 'CREATED') {
      throw new BadRequestException('Escrow is not in CREATED state');
    }
    if (!this.soroban.hasContract()) {
      throw new BadRequestException('Contract not deployed');
    }

    const xdr = await this.soroban.buildFundEscrowXdr(payerPublicKey);
    return { xdr, escrowId };
  }

  async confirmFunded(escrowId: string, payerPublicKey: string, txHash: string) {
    const escrow = await this.getEscrowOrThrow(escrowId, payerPublicKey);
    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain?.successful) throw new BadRequestException('Transaction failed on-chain');

    return this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'FUNDED' },
      include: { milestones: true },
    });
  }

  // ─── Approve milestone ────────────────────────────────────────────────────

  async buildApproveXdr(escrowId: string, milestoneId: string, payerPublicKey: string) {
    const escrow = await this.getEscrowOrThrow(escrowId, payerPublicKey);
    if (escrow.status !== 'FUNDED' && escrow.status !== 'ACTIVE') {
      throw new BadRequestException('Escrow must be FUNDED before approving');
    }

    const milestone = await this.prisma.milestone.findFirst({
      where: { id: milestoneId, escrowId },
    });
    if (!milestone) throw new NotFoundException('Milestone not found');
    if (milestone.status !== 'PENDING') {
      throw new BadRequestException('Milestone is not PENDING');
    }

    if (!this.soroban.hasContract()) {
      // Off-chain approval (demo mode without deployed contract)
      await this.prisma.milestone.update({
        where: { id: milestoneId },
        data: { status: 'APPROVED', approvedAt: new Date() },
      });
      await this.prisma.escrow.update({
        where: { id: escrowId },
        data: { status: 'ACTIVE' },
      });
      return { approved: true, offChain: true };
    }

    const xdr = await this.soroban.buildApproveMilestoneXdr(
      payerPublicKey,
      milestone.order,
    );
    return { xdr, milestoneId, escrowId };
  }

  async confirmApproved(escrowId: string, milestoneId: string, txHash: string) {
    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain?.successful) throw new BadRequestException('Transaction failed on-chain');

    await this.prisma.milestone.update({
      where: { id: milestoneId },
      data: { status: 'APPROVED', approvedAt: new Date() },
    });
    return this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'ACTIVE' },
      include: { milestones: true },
    });
  }

  // ─── Release funds ────────────────────────────────────────────────────────

  async buildReleaseXdr(escrowId: string, milestoneId: string, payeePublicKey: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { milestones: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.payeePublicKey !== payeePublicKey) throw new ForbiddenException();

    const milestone = escrow.milestones.find((m) => m.id === milestoneId);
    if (!milestone) throw new NotFoundException('Milestone not found');
    if (milestone.status !== 'APPROVED') {
      throw new BadRequestException('Milestone must be APPROVED before release');
    }

    if (!this.soroban.hasContract()) {
      // Off-chain release (demo mode)
      await this.prisma.milestone.update({
        where: { id: milestoneId },
        data: { status: 'PAID', releasedAt: new Date() },
      });
      const remaining = escrow.milestones
        .filter((m) => m.id !== milestoneId)
        .every((m) => m.status === 'PAID' || m.id === milestoneId);
      if (remaining) {
        await this.prisma.escrow.update({ where: { id: escrowId }, data: { status: 'COMPLETED' } });
      }
      return { released: true, offChain: true };
    }

    const xdr = await this.soroban.buildReleaseFundsXdr(payeePublicKey, milestone.order);
    return { xdr, milestoneId, escrowId };
  }

  async confirmReleased(escrowId: string, milestoneId: string, txHash: string) {
    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain?.successful) throw new BadRequestException('Transaction failed on-chain');

    await this.prisma.milestone.update({
      where: { id: milestoneId },
      data: { status: 'PAID', releasedAt: new Date() },
    });

    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { milestones: true },
    });

    const allPaid = escrow!.milestones.every(
      (m) => m.id === milestoneId || m.status === 'PAID',
    );

    if (allPaid) {
      await this.prisma.escrow.update({ where: { id: escrowId }, data: { status: 'COMPLETED' } });
    }

    return this.prisma.escrow.findUnique({ where: { id: escrowId }, include: { milestones: true } });
  }

  // ─── Refund ───────────────────────────────────────────────────────────────

  async buildRefundXdr(escrowId: string, payerPublicKey: string) {
    const escrow = await this.getEscrowOrThrow(escrowId, payerPublicKey);
    if (escrow.status !== 'FUNDED') {
      throw new BadRequestException('Can only refund a FUNDED escrow');
    }

    const anyApproved = escrow.milestones.some((m: any) => m.status !== 'PENDING');
    if (anyApproved) {
      throw new BadRequestException('Cannot refund after a milestone has been approved');
    }

    if (!this.soroban.hasContract()) {
      await this.prisma.escrow.update({ where: { id: escrowId }, data: { status: 'REFUNDED' } });
      return { refunded: true, offChain: true };
    }

    const xdr = await this.soroban.buildRefundXdr(payerPublicKey);
    return { xdr, escrowId };
  }

  async confirmRefunded(escrowId: string, txHash: string) {
    const onChain = await this.stellar.verifyTransaction(txHash);
    if (!onChain?.successful) throw new BadRequestException('Transaction failed on-chain');

    return this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'REFUNDED' },
      include: { milestones: true },
    });
  }

  // ─── List and get ─────────────────────────────────────────────────────────

  async findAllForUser(publicKey: string) {
    const escrows = await this.prisma.escrow.findMany({
      where: { OR: [{ payerPublicKey: publicKey }, { payeePublicKey: publicKey }] },
      include: { milestones: true },
      orderBy: { createdAt: 'desc' },
    });
    return escrows.map((e) => this.serialize(e));
  }

  async findOne(escrowId: string, publicKey: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { milestones: { orderBy: { order: 'asc' } } },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.payerPublicKey !== publicKey && escrow.payeePublicKey !== publicKey) {
      throw new ForbiddenException('Not a party to this escrow');
    }

    // Optionally fetch on-chain state if contract is deployed
    let onChainState: unknown = null;
    if (this.soroban.hasContract()) {
      onChainState = await this.soroban.getEscrowState(publicKey);
    }

    return { ...this.serialize(escrow), onChainState };
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async getEscrowOrThrow(escrowId: string, payerPublicKey: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { milestones: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.payerPublicKey !== payerPublicKey) throw new ForbiddenException();
    return escrow;
  }

  private serialize(escrow: any) {
    return {
      id: escrow.id,
      contractId: escrow.contractId,
      payerPublicKey: escrow.payerPublicKey,
      payeePublicKey: escrow.payeePublicKey,
      amount: escrow.amount.toString(),
      assetCode: escrow.assetCode,
      status: escrow.status,
      network: escrow.network,
      description: escrow.description,
      createdAt: escrow.createdAt,
      updatedAt: escrow.updatedAt,
      milestones: (escrow.milestones ?? []).map((m: any) => ({
        id: m.id,
        description: m.description,
        amount: m.amount.toString(),
        status: m.status,
        order: m.order,
        approvedAt: m.approvedAt,
        releasedAt: m.releasedAt,
      })),
    };
  }
}
