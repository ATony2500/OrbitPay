import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { IsString, IsArray, ValidateNested, IsEnum, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { AiService, AssistantMessage } from './ai.service';

class ExtractInvoiceDto {
  @IsString()
  @MaxLength(10_000)
  text!: string;
}

class ReconcileDto {
  @IsString() txHash!: string;
  @IsString() senderPublicKey!: string;
}

class ChatMessageDto {
  @IsEnum(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @IsString()
  @MaxLength(2_000)
  content!: string;
}

class ChatDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages!: ChatMessageDto[];
}

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * POST /ai/extract-invoice
   * Extract structured invoice fields from raw text.
   * The user must review and confirm before saving.
   */
  @Post('extract-invoice')
  extractInvoice(@Body() dto: ExtractInvoiceDto) {
    return this.aiService.extractInvoice(dto.text);
  }

  /**
   * POST /ai/reconcile
   * Match a verified transaction to pending invoices.
   */
  @Post('reconcile')
  reconcile(@CurrentUser() user: AuthenticatedUser, @Body() dto: ReconcileDto) {
    return this.aiService.reconcile(user.id, dto.txHash, dto.senderPublicKey);
  }

  /**
   * POST /ai/chat
   * Financial assistant — answers questions about payment history.
   * Never has access to wallet keys or transaction signing.
   */
  @Post('chat')
  async chat(@CurrentUser() user: AuthenticatedUser, @Body() dto: ChatDto) {
    const response = await this.aiService.chat(user.id, user.publicKey, dto.messages);
    return { response };
  }
}
