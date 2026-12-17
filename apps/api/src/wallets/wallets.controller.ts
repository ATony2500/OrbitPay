import { Controller, Get, Query } from '@nestjs/common';
import { WalletsService } from './wallets.service';

@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get('balance')
  async getBalance(@Query('publicKey') publicKey: string) {
    if (!publicKey) return { balances: [] };
    return { balances: await this.walletsService.getBalances(publicKey) };
  }
}
