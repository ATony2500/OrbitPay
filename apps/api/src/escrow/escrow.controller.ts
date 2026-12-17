import { Controller, Get } from '@nestjs/common';

@Controller('escrows')
export class EscrowController {
  @Get()
  findAll() {
    return { items: [], message: 'Soroban escrow coming in Stage 4' };
  }
}
