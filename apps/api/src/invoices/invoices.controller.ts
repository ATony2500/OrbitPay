import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import {
  IsString, IsEmail, IsOptional, IsNumberString,
  IsISO8601, IsEnum, IsArray, ValidateNested, IsNumber, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { InvoicesService } from './invoices.service';

class InvoiceItemDto {
  @IsString() description!: string;
  @IsNumber() @Min(0.01) quantity!: number;
  @IsNumberString() unitPrice!: string;
}

class CreateInvoiceDto {
  @IsString() clientName!: string;
  @IsOptional() @IsEmail() clientEmail?: string;
  @IsEnum(['USDC', 'XLM', 'EURC']) currency!: string;
  @IsNumberString() amount!: string;
  @IsISO8601() dueDate!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => InvoiceItemDto)
  items?: InvoiceItemDto[];
}

class UpdateInvoiceDto {
  @IsOptional() @IsString() clientName?: string;
  @IsOptional() @IsEmail() clientEmail?: string;
  @IsOptional() @IsNumberString() amount?: string;
  @IsOptional() @IsISO8601() dueDate?: string;
  @IsOptional() @IsString() description?: string;
}

@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateInvoiceDto) {
    return this.invoicesService.create(user.id, user.publicKey, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
  ) {
    return this.invoicesService.findAllForUser(user.id, {
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
      status,
    });
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.invoicesService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateInvoiceDto,
  ) {
    return this.invoicesService.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.invoicesService.cancel(user.id, id);
  }
}
