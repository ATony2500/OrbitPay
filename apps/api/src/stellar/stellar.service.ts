import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Horizon, Networks } from '@stellar/stellar-sdk';
import { STELLAR_NETWORKS, USDC_ISSUERS } from '@orbitpay/shared';

@Injectable()
export class StellarService {
  private readonly logger = new Logger(StellarService.name);
  private readonly server: Horizon.Server;
  private readonly networkPassphrase: string;
  private readonly network: 'testnet' | 'mainnet';

  constructor(private readonly config: ConfigService) {
    this.network = (config.get<string>('STELLAR_NETWORK') ?? 'testnet') as 'testnet' | 'mainnet';
    const networkConfig = STELLAR_NETWORKS[this.network];
    this.server = new Horizon.Server(networkConfig.horizonUrl);
    this.networkPassphrase =
      this.network === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET;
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

  /**
   * Verify an asset is the official USDC — checking both code AND issuer.
   * Never trust an asset solely by its code.
   */
  isOfficialUsdc(assetCode: string, assetIssuer: string): boolean {
    return assetCode === 'USDC' && assetIssuer === USDC_ISSUERS[this.network];
  }

  /**
   * Load a Stellar account and return its balances.
   */
  async getAccountBalances(publicKey: string) {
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
        const nonNative = b as Horizon.HorizonApi.BalanceLine & { asset_code: string; asset_issuer: string };
        return {
          asset: `${nonNative.asset_code}:${nonNative.asset_issuer}`,
          assetCode: nonNative.asset_code,
          assetIssuer: nonNative.asset_issuer,
          balance: nonNative.balance,
          isNative: false,
        };
      });
    } catch (err) {
      this.logger.warn(`Could not load account ${publicKey}: ${err}`);
      return [];
    }
  }

  /**
   * Fetch a transaction by hash and verify it on the network.
   * Returns null if the transaction does not exist or is not yet confirmed.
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
      };
    } catch {
      return null;
    }
  }
}
