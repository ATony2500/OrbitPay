import { Controller, Get, Param, Query } from '@nestjs/common';
import { InvoicesService } from './invoices.service';

/**
 * Public endpoint — no JWT required.
 * Used by payment links shared with clients who may not have an OrbitPay account.
 */
@Controller('pay')
export class PayController {
  constructor(private readonly invoicesService: InvoicesService) {}

  /**
   * GET /pay/:invoiceNumber?token=<token>
   * Returns public invoice details for displaying a payment page.
   */
  @Get(':token')
  findByToken(@Param('token') token: string) {
    return this.invoicesService.findByPaymentLink(token);
  }
}
