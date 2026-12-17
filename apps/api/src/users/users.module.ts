import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

// Note: UsersController's JwtAuthGuard is provided through AuthModule imports.
// AuthModule imports UsersModule, so we cannot import AuthModule here (circular).
// The guard resolves because PassportModule is global via AppModule imports.
@Module({
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
