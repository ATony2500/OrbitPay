import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { WalletsService } from './wallets.service';

@Controller('wallets')
@UseGuards(JwtAuthGuard)
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  /**
   * GET /wallets/balance
   * Returns live Stellar balances for the authenticated user's wallet.
   */
  @Get('balance')
  async getBalance(@CurrentUser() user: AuthenticatedUser) {
    const balances = await this.walletsService.getBalances(user.publicKey);
    return { publicKey: user.publicKey, network: user.network, balances };
  }

  /**
   * GET /wallets/account
   * Returns Stellar account info (sequence number, thresholds, etc.).
   */
  @Get('account')
  async getAccount(@CurrentUser() user: AuthenticatedUser) {
    return this.walletsService.getAccountInfo(user.publicKey);
  }

  /**
   * GET /wallets/payments?limit=20
   * Returns recent Horizon payment operations for the authenticated wallet.
   */
  @Get('payments')
  async getPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit?: string,
  ) {
    const n = limit ? Math.min(parseInt(limit, 10), 100) : 20;
    return this.walletsService.getRecentPayments(user.publicKey, n);
  }

  /**
   * GET /wallets/list
   * Returns all wallets linked to the user account in the database.
   */
  @Get('list')
  async listWallets(@CurrentUser() user: AuthenticatedUser) {
    return this.walletsService.getUserWallets(user.id);
  }
}
