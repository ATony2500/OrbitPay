import { Body, Controller, Post, Query } from '@nestjs/common';
import { IsEnum, IsString, Length } from 'class-validator';
import { AuthService } from './auth.service';

class RequestChallengeDto {
  @IsString()
  @Length(56, 56)
  publicKey!: string;
}

class VerifyChallengeDto {
  @IsString()
  @Length(56, 56)
  publicKey!: string;

  @IsString()
  signedChallenge!: string;

  @IsEnum(['testnet', 'mainnet'])
  network!: 'testnet' | 'mainnet';
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('challenge')
  challenge(@Body() dto: RequestChallengeDto) {
    return this.authService.issueChallenge(dto.publicKey);
  }

  @Post('verify')
  verify(@Body() dto: VerifyChallengeDto) {
    return this.authService.verifyChallenge(dto.publicKey, dto.signedChallenge, dto.network);
  }
}
