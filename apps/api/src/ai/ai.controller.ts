import { Controller, Get } from '@nestjs/common';

@Controller('ai')
export class AiController {
  @Get()
  index() {
    return { message: 'AI endpoints coming in Stage 5' };
  }
}
