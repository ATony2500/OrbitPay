import { Controller, Get } from '@nestjs/common';

@Controller('payments')
export class PaymentsController {
  @Get()
  index() {
    return { message: 'Payment endpoints coming in Stage 3' };
  }
}
