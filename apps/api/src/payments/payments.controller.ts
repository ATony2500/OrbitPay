import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import {
  IsString, IsNumberString, IsOptional, IsEnum, Length,
} from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { PaymentsService } from './payments.service';

class PreparePaymentDto {
  @IsString() @Length(56, 56) recipientPublicKey!: string;
  @IsNumberString() amount!: string;
  @IsEnum(['USDC', 'XLM', 'EURC']) assetCode!: string;
  @IsOptional() @IsString() assetIssuer?: string;
  @IsOptional() @IsString() invoiceId?: string;
  @IsOptional() @IsString() memo?: string;
}

class VerifyPaymentDto {
  @IsString() paymentId!: string;
  @IsString() txHash!: string;
}

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * POST /payments/prepare
   * Builds an unsigned Stellar transaction XDR ready for wallet signing.
   */
  @Post('prepare')
  prepare(@CurrentUser() user: AuthenticatedUser, @Body() dto: PreparePaymentDto) {
    return this.paymentsService.prepare(user.publicKey, dto);
  }

  /**
   * POST /payments/verify
   * Verifies a submitted transaction on-chain and marks payment confirmed.
   */
  @Post('verify')
  verify(@Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verify(dto);
  }

  /**
   * GET /payments
   * Returns payment history for the authenticated wallet.
   */
  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.paymentsService.findAllForUser(
      user.publicKey,
      page ? parseInt(page, 10) : 1,
      pageSize ? parseInt(pageSize, 10) : 20,
    );
  }
}
