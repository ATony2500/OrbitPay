import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findOrCreate(publicKey: string, network: string) {
    const existing = await this.prisma.user.findFirst({
      where: { wallets: { some: { publicKey, network } } },
      include: { wallets: true },
    });

    if (existing) return existing;

    return this.prisma.user.create({
      data: {
        name: `User ${publicKey.slice(0, 6)}`,
        email: null,
        wallets: {
          create: { publicKey, network },
        },
      },
      include: { wallets: true },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id }, include: { wallets: true } });
  }

  async updateProfile(id: string, data: { name?: string; email?: string }) {
    return this.prisma.user.update({ where: { id }, data });
  }
}
