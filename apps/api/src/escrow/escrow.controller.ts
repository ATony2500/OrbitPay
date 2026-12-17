import {
  Controller, Get, Post, Body, Param, UseGuards,
} from '@nestjs/common';
import {
  IsString, IsArray, ValidateNested, IsNumberString,
  IsOptional, IsEnum, Length, ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { EscrowService } from './escrow.service';

class MilestoneInputDto {
  @IsString() description!: string;
  @IsNumberString() amount!: string;
}

class CreateEscrowDto {
  @IsString() @Length(56, 56) payeePublicKey!: string;
  @IsEnum(['USDC', 'XLM', 'EURC']) assetCode!: string;
  @IsOptional() @IsString() assetIssuer?: string;
  @IsOptional() @IsString() description?: string;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => MilestoneInputDto)
  milestones!: MilestoneInputDto[];
}

class ConfirmTxDto {
  @IsString() txHash!: string;
}

class ConfirmMilestoneTxDto {
  @IsString() milestoneId!: string;
  @IsString() txHash!: string;
}

@Controller('escrows')
@UseGuards(JwtAuthGuard)
export class EscrowController {
  constructor(private readonly escrowService: EscrowService) {}

  /** POST /escrows — create escrow + return XDRs to sign */
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEscrowDto) {
    return this.escrowService.create(user.publicKey, dto);
  }

  /** GET /escrows — list all escrows for the authenticated wallet */
  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.escrowService.findAllForUser(user.publicKey);
  }

  /** GET /escrows/:id — escrow detail with on-chain state */
  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.escrowService.findOne(id, user.publicKey);
  }

  /** POST /escrows/:id/confirm-deploy — link contract ID after initialize tx */
  @Post(':id/confirm-deploy')
  confirmDeploy(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ConfirmTxDto,
  ) {
    return this.escrowService.confirmDeploy(id, user.publicKey, dto.txHash);
  }

  /** POST /escrows/:id/fund — get fund_escrow XDR */
  @Post(':id/fund')
  buildFund(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.escrowService.buildFundXdr(id, user.publicKey);
  }

  /** POST /escrows/:id/confirm-funded — mark funded after tx confirmed */
  @Post(':id/confirm-funded')
  confirmFunded(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ConfirmTxDto,
  ) {
    return this.escrowService.confirmFunded(id, user.publicKey, dto.txHash);
  }

  /** POST /escrows/:id/approve — approve a milestone (payer only) */
  @Post(':id/approve')
  buildApprove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body('milestoneId') milestoneId: string,
  ) {
    return this.escrowService.buildApproveXdr(id, milestoneId, user.publicKey);
  }

  /** POST /escrows/:id/confirm-approved — persist approval after tx */
  @Post(':id/confirm-approved')
  confirmApproved(@Param('id') id: string, @Body() dto: ConfirmMilestoneTxDto) {
    return this.escrowService.confirmApproved(id, dto.milestoneId, dto.txHash);
  }

  /** POST /escrows/:id/release — release approved milestone (payee only) */
  @Post(':id/release')
  buildRelease(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body('milestoneId') milestoneId: string,
  ) {
    return this.escrowService.buildReleaseXdr(id, milestoneId, user.publicKey);
  }

  /** POST /escrows/:id/confirm-released — persist release after tx */
  @Post(':id/confirm-released')
  confirmReleased(@Param('id') id: string, @Body() dto: ConfirmMilestoneTxDto) {
    return this.escrowService.confirmReleased(id, dto.milestoneId, dto.txHash);
  }

  /** POST /escrows/:id/refund — refund to payer (payer only, before approvals) */
  @Post(':id/refund')
  buildRefund(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.escrowService.buildRefundXdr(id, user.publicKey);
  }

  /** POST /escrows/:id/confirm-refunded — persist refund after tx */
  @Post(':id/confirm-refunded')
  confirmRefunded(@Param('id') id: string, @Body() dto: ConfirmTxDto) {
    return this.escrowService.confirmRefunded(id, dto.txHash);
  }
}
