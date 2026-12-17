import { Injectable } from '@nestjs/common';
import { StellarService } from '../stellar/stellar.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletsService {
  constructor(
    private readonly stellar: StellarService,
    private readonly prisma: PrismaService,
  ) {}

  async getBalances(publicKey: string) {
    return this.stellar.getAccountBalances(publicKey);
  }
}
