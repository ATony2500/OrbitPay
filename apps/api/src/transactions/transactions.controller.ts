import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { TransactionsService } from './transactions.service';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  /**
   * GET /transactions?page=1&pageSize=20
   * Returns paginated transaction history for the authenticated user.
   */
  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.transactionsService.findAllForUser(
      user.id,
      page ? parseInt(page, 10) : 1,
      pageSize ? Math.min(parseInt(pageSize, 10), 100) : 20,
    );
  }

  /**
   * GET /transactions/:hash
   * Returns a single transaction with on-chain verification.
   */
  @Get(':hash')
  findOne(@Param('hash') hash: string) {
    return this.transactionsService.findByHash(hash);
  }
}
