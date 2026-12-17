import { Controller, Get } from '@nestjs/common';

@Controller('transactions')
export class TransactionsController {
  @Get()
  findAll() {
    return { items: [], total: 0, message: 'Transaction history coming in Stage 2' };
  }
}
