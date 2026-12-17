import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Contract,
  TransactionBuilder,
  Networks,
  nativeToScVal,
  scValToNative,
  xdr,
  Address,
  BASE_FEE,
  rpc,
} from '@stellar/stellar-sdk';
import { StellarService } from './stellar.service';

/**
 * SorobanService — builds and submits Soroban contract invocation transactions.
 *
 * For wallet-signed operations (initialize, add_milestone, fund_escrow,
 * approve_milestone, release_funds, refund) we build an unsigned XDR and
 * return it to the frontend, which signs it in Freighter.
 *
 * For read-only operations (get_escrow) we simulate the call directly.
 */
@Injectable()
export class SorobanService {
  private readonly logger = new Logger(SorobanService.name);
  private readonly sorobanRpc: rpc.Server;
  private readonly contractId: string;

  constructor(
    private readonly config: ConfigService,
    private readonly stellar: StellarService,
  ) {
    const rpcUrl =
      config.get<string>('STELLAR_SOROBAN_RPC_URL') ??
      'https://soroban-testnet.stellar.org';

    this.sorobanRpc = new rpc.Server(rpcUrl, { allowHttp: false });

    this.contractId = config.get<string>('ESCROW_CONTRACT_ID') ?? '';

    if (!this.contractId) {
      this.logger.warn(
        'ESCROW_CONTRACT_ID is not set. Deploy the contract and set this env var.',
      );
    }
  }

  getContractId() {
    return this.contractId;
  }

  hasContract() {
    return !!this.contractId;
  }

  /**
   * Build an unsigned invocation XDR for a contract function that requires
   * wallet authorization (invoke_contract_auth).
   *
   * Returns the XDR string — the caller passes it to Freighter to sign,
   * then submits via POST /escrows/:id/submit-tx.
   */
  async buildInvocationXdr(
    callerPublicKey: string,
    functionName: string,
    args: xdr.ScVal[],
  ): Promise<string> {
    if (!this.contractId) {
      throw new Error('Escrow contract not deployed. Set ESCROW_CONTRACT_ID in .env');
    }

    const account = await this.stellar.getServer().loadAccount(callerPublicKey);

    const contract = new Contract(this.contractId);

    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.stellar.getNetworkPassphrase(),
    })
      .addOperation(contract.call(functionName, ...args))
      .setTimeout(300)
      .build();

    // Simulate to get the resource footprint Soroban needs
    const simResult = await this.sorobanRpc.simulateTransaction(tx);

    if (rpc.Api.isSimulationError(simResult)) {
      this.logger.error(`Simulation failed for ${functionName}: ${simResult.error}`);
      throw new Error(`Contract simulation failed: ${simResult.error}`);
    }

    // Assemble the transaction with the simulated auth and resource footprint
    const assembled = rpc.assembleTransaction(tx, simResult).build();
    return assembled.toXDR();
  }

  /**
   * Simulate a read-only contract call and return the result.
   * Does not require a transaction or wallet signature.
   */
  async readContract(functionName: string, args: xdr.ScVal[] = []): Promise<unknown> {
    if (!this.contractId) {
      throw new Error('Escrow contract not deployed');
    }

    // Use a placeholder account for simulation — no auth needed for reads
    const contract = new Contract(this.contractId);

    // For simulation we need a source account — use the contract itself as dummy
    // In practice the caller passes a publicKey for the simulation source
    return null; // Will be replaced by specific method implementations below
  }

  /**
   * Simulate get_escrow and return the parsed result.
   */
  async getEscrowState(callerPublicKey: string): Promise<unknown> {
    if (!this.contractId) return null;

    try {
      const account = await this.stellar.getServer().loadAccount(callerPublicKey);
      const contract = new Contract(this.contractId);

      const tx = new TransactionBuilder(account, {
        fee: BASE_FEE,
        networkPassphrase: this.stellar.getNetworkPassphrase(),
      })
        .addOperation(contract.call('get_escrow'))
        .setTimeout(30)
        .build();

      const simResult = await this.sorobanRpc.simulateTransaction(tx);

      if (rpc.Api.isSimulationError(simResult)) {
        this.logger.warn(`get_escrow simulation failed: ${simResult.error}`);
        return null;
      }

      const successResult = simResult as rpc.Api.SimulateTransactionSuccessResponse;
      if (!successResult.result?.retval) return null;

      return scValToNative(successResult.result.retval);
    } catch (err) {
      this.logger.warn(`getEscrowState error: ${String(err)}`);
      return null;
    }
  }

  // ─── XDR builders for each contract function ─────────────────────────────

  async buildInitializeXdr(
    payerPublicKey: string,
    payeePublicKey: string,
    tokenAddress: string,
  ): Promise<string> {
    return this.buildInvocationXdr(payerPublicKey, 'initialize', [
      new Address(payerPublicKey).toScVal(),
      new Address(payeePublicKey).toScVal(),
      new Address(tokenAddress).toScVal(),
    ]);
  }

  async buildAddMilestoneXdr(
    payerPublicKey: string,
    description: string,
    amountUnits: bigint, // i128 units (e.g. 1 USDC = 10_000_000n)
  ): Promise<string> {
    return this.buildInvocationXdr(payerPublicKey, 'add_milestone', [
      nativeToScVal(description, { type: 'string' }),
      nativeToScVal(amountUnits, { type: 'i128' }),
    ]);
  }

  async buildFundEscrowXdr(payerPublicKey: string): Promise<string> {
    return this.buildInvocationXdr(payerPublicKey, 'fund_escrow', []);
  }

  async buildApproveMilestoneXdr(
    payerPublicKey: string,
    milestoneId: number,
  ): Promise<string> {
    return this.buildInvocationXdr(payerPublicKey, 'approve_milestone', [
      nativeToScVal(milestoneId, { type: 'u32' }),
    ]);
  }

  async buildReleaseFundsXdr(
    payeePublicKey: string,
    milestoneId: number,
  ): Promise<string> {
    return this.buildInvocationXdr(payeePublicKey, 'release_funds', [
      nativeToScVal(milestoneId, { type: 'u32' }),
    ]);
  }

  async buildRefundXdr(payerPublicKey: string): Promise<string> {
    return this.buildInvocationXdr(payerPublicKey, 'refund', []);
  }

  /**
   * Wait for a submitted Soroban transaction to be confirmed and return
   * the result. Polls Soroban RPC with exponential backoff.
   */
  async waitForTransaction(txHash: string, maxAttempts = 10): Promise<unknown> {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const result = await this.sorobanRpc.getTransaction(txHash);
        if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
          return result;
        }
        if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
          throw new Error(`Soroban transaction failed: ${txHash}`);
        }
        // NOT_FOUND — still processing, wait and retry
        await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
      } catch (err) {
        if (i === maxAttempts - 1) throw err;
        await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
      }
    }
    throw new Error(`Transaction ${txHash} did not confirm after ${maxAttempts} attempts`);
  }
}
