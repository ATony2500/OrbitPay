import { Controller, Get } from '@nestjs/common';

// Full implementation with JWT guard comes in Stage 2
@Controller('users')
export class UsersController {
  @Get('me')
  getMe() {
    return { message: 'Auth guard integration coming in Stage 2' };
  }
}
