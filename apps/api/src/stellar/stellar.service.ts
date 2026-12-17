import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Horizon, Networks, Asset, Contract } from '@stellar/stellar-sdk';
import { STELLAR_NETWORKS, USDC_ISSUERS } from '@orbitpay/shared';

export interface StellarBalance {
  asset: string;
  assetCode: string;
  assetIssuer: string | null;
  balance: string;
  isNative: boolean;
  limit?: string;
}

export interface HorizonPayment {
  id: string;
  txHash: string;
  type: string;
  createdAt: string;
  from: string;
  to: string;
  assetCode: string;
  assetIssuer: string | null;
  amount: string;
  isNative: boolean;
}

@Injectable()
export class StellarService {
  private readonly logger = new Logger(StellarService.name);
  private readonly server: Horizon.Server;
  private readonly networkPassphrase: string;
  readonly network: 'testnet' | 'mainnet';

  constructor(private readonly config: ConfigService) {
    this.network = (config.get<string>('STELLAR_NETWORK') ?? 'testnet') as 'testnet' | 'mainnet';
    const networkConfig = STELLAR_NETWORKS[this.network];
    this.server = new Horizon.Server(networkConfig.horizonUrl);
    this.networkPassphrase = this.network === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET;
    this.logger.log(`Stellar service initialized on ${this.network}`);
  }

  getServer() {
    return this.server;
  }

  getNetwork() {
    return this.network;
  }

  getNetworkPassphrase() {
    return this.networkPassphrase;
  }

  getExplorerUrl(txHash: string) {
    return `${STELLAR_NETWORKS[this.network].explorerUrl}/tx/${txHash}`;
  }

  getAccountExplorerUrl(publicKey: string) {
    return `${STELLAR_NETWORKS[this.network].explorerUrl}/account/${publicKey}`;
  }

  /**
   * Verify an asset is the official USDC — checking both code AND issuer.
   * Never trust an asset solely by its code.
   */
  isOfficialUsdc(assetCode: string, assetIssuer: string): boolean {
    return assetCode === 'USDC' && assetIssuer === USDC_ISSUERS[this.network];
  }

  getUsdcAsset(): Asset {
    return new Asset('USDC', USDC_ISSUERS[this.network]);
  }

  /**
   * Derive the Stellar Asset Contract (SAC) address for a given asset.
   * The SAC is the Soroban-compatible contract address for a classic Stellar asset.
   */
  getSacAddress(assetCode: string, assetIssuer: string): string {
    const asset = new Asset(assetCode, assetIssuer);
    return asset.contractId(this.networkPassphrase);
  }

  /**
   * Load a Stellar account and return its balances.
   * Returns empty array if the account does not exist on the network.
   */
  async getAccountBalances(publicKey: string): Promise<StellarBalance[]> {
    try {
      const account = await this.server.loadAccount(publicKey);
      return account.balances.map((b) => {
        if (b.asset_type === 'native') {
          return {
            asset: 'XLM',
            assetCode: 'XLM',
            assetIssuer: null,
            balance: b.balance,
            isNative: true,
          };
        }
        const b2 = b as Horizon.HorizonApi.BalanceLineAsset;
        return {
          asset: `${b2.asset_code}:${b2.asset_issuer}`,
          assetCode: b2.asset_code,
          assetIssuer: b2.asset_issuer,
          balance: b2.balance,
          limit: b2.limit,
          isNative: false,
        };
      });
    } catch (err) {
      this.logger.warn(`Could not load account ${publicKey}: ${String(err)}`);
      return [];
    }
  }

  /**
   * Fetch basic account information.
   */
  async getAccountInfo(publicKey: string) {
    try {
      const account = await this.server.loadAccount(publicKey);
      return {
        publicKey,
        sequence: account.sequence,
        subentryCount: account.subentry_count,
        thresholds: account.thresholds,
        flags: account.flags,
        network: this.network,
        explorerUrl: this.getAccountExplorerUrl(publicKey),
      };
    } catch {
      return null;
    }
  }

  /**
   * Fetch recent payment operations for an account from Horizon.
   * Covers payment, path_payment_strict_send, path_payment_strict_receive operations.
   */
  async getRecentPayments(publicKey: string, limit = 20): Promise<HorizonPayment[]> {
    try {
      const records = await this.server
        .payments()
        .forAccount(publicKey)
        .limit(limit)
        .order('desc')
        .call();

      return records.records
        .filter(
          (op) =>
            op.type === 'payment' ||
            op.type === 'path_payment_strict_send' ||
            op.type === 'path_payment_strict_receive',
        )
        .map((op) => {
          // Type narrowing for payment operations
          const p = op as Horizon.HorizonApi.PaymentOperationResponse;
          const isNative = p.asset_type === 'native';
          return {
            id: p.id,
            txHash: p.transaction_hash,
            type: p.type,
            createdAt: p.created_at,
            from: p.from,
            to: p.to,
            assetCode: isNative ? 'XLM' : (p as any).asset_code ?? 'XLM',
            assetIssuer: isNative ? null : (p as any).asset_issuer ?? null,
            amount: p.amount,
            isNative,
          };
        });
    } catch (err) {
      this.logger.warn(`Could not fetch payments for ${publicKey}: ${String(err)}`);
      return [];
    }
  }

  /**
   * Fetch a transaction by hash and verify it on the network.
   * Returns null if the transaction does not exist or is not confirmed.
   */
  async verifyTransaction(txHash: string) {
    try {
      const tx = await this.server.transactions().transaction(txHash).call();
      return {
        hash: tx.hash,
        ledger: tx.ledger_attr,
        successful: tx.successful,
        createdAt: tx.created_at,
        envelopeXdr: tx.envelope_xdr,
        resultXdr: tx.result_xdr,
        explorerUrl: this.getExplorerUrl(tx.hash),
      };
    } catch {
      return null;
    }
  }

  /**
   * Fetch the payment operations inside a specific transaction.
   * Used to verify amount, asset, sender, and recipient after submission.
   */
  async getTransactionOperations(txHash: string) {
    try {
      const ops = await this.server.operations().forTransaction(txHash).call();
      return ops.records;
    } catch {
      return [];
    }
  }
}
