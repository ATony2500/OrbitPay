import { Controller, Get } from '@nestjs/common';

@Controller('invoices')
export class InvoicesController {
  @Get()
  findAll() {
    return { items: [], total: 0, message: 'Invoice endpoints coming in Stage 3' };
  }
}
