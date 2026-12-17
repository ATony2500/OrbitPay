import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { randomBytes } from 'crypto';

export interface CreateInvoiceInput {
  clientName: string;
  clientEmail?: string;
  currency: string;
  amount: string;
  dueDate: string;
  description?: string;
  items?: Array<{ description: string; quantity: number; unitPrice: string }>;
}

export interface UpdateInvoiceInput {
  clientName?: string;
  clientEmail?: string;
  currency?: string;
  amount?: string;
  dueDate?: string;
  description?: string;
  status?: string;
}

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Create ────────────────────────────────────────────────────────────────

  async create(userId: string, publicKey: string, input: CreateInvoiceInput) {
    // Validate amount is a positive decimal string
    const amount = parseFloat(input.amount);
    if (isNaN(amount) || amount <= 0) {
      throw new BadRequestException('Amount must be a positive number');
    }

    const invoiceNumber = await this.generateInvoiceNumber(userId);
    const paymentLink = this.generatePaymentLink(invoiceNumber);

    const invoice = await this.prisma.invoice.create({
      data: {
        userId,
        invoiceNumber,
        clientName: input.clientName,
        clientEmail: input.clientEmail ?? null,
        currency: input.currency,
        amount: new Prisma.Decimal(input.amount),
        dueDate: new Date(input.dueDate),
        description: input.description ?? null,
        paymentLink,
        status: 'PENDING',
        items: input.items?.length
          ? {
              create: input.items.map((item) => ({
                description: item.description,
                quantity: new Prisma.Decimal(item.quantity),
                unitPrice: new Prisma.Decimal(item.unitPrice),
              })),
            }
          : undefined,
      },
      include: { items: true },
    });

    return this.serialize(invoice);
  }

  // ─── List ──────────────────────────────────────────────────────────────────

  async findAllForUser(
    userId: string,
    opts: { page?: number; pageSize?: number; status?: string } = {},
  ) {
    const page = opts.page ?? 1;
    const pageSize = Math.min(opts.pageSize ?? 20, 100);
    const skip = (page - 1) * pageSize;

    const where: Prisma.InvoiceWhereInput = { userId };
    if (opts.status) where.status = opts.status as any;

    const [items, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return {
      items: items.map((i) => this.serialize(i)),
      total,
      page,
      pageSize,
      hasMore: skip + items.length < total,
    };
  }

  // ─── Find one ──────────────────────────────────────────────────────────────

  async findOne(userId: string, id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: { items: true, payments: { include: { transactions: true } } },
    });

    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.userId !== userId) throw new ForbiddenException('Not your invoice');

    return this.serialize(invoice);
  }

  // ─── Find by payment link token ───────────────────────────────────────────

  async findByPaymentLink(token: string) {
    // paymentLink format: orbitpay://pay/{invoiceNumber}?token={token}
    // We store the full link, search by invoice number extracted from token
    const invoice = await this.prisma.invoice.findFirst({
      where: { paymentLink: { contains: token } },
      include: { items: true },
    });

    if (!invoice) throw new NotFoundException('Invoice not found');
    return this.serialize(invoice);
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  async update(userId: string, id: string, input: UpdateInvoiceInput) {
    const invoice = await this.prisma.invoice.findUnique({ where: { id } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.userId !== userId) throw new ForbiddenException('Not your invoice');
    if (invoice.status === 'PAID') {
      throw new BadRequestException('Cannot edit a paid invoice');
    }

    const data: Prisma.InvoiceUpdateInput = {};
    if (input.clientName) data.clientName = input.clientName;
    if (input.clientEmail !== undefined) data.clientEmail = input.clientEmail;
    if (input.description !== undefined) data.description = input.description;
    if (input.amount) data.amount = new Prisma.Decimal(input.amount);
    if (input.dueDate) data.dueDate = new Date(input.dueDate);
    if (input.currency) data.currency = input.currency;
    if (input.status) data.status = input.status as any;

    const updated = await this.prisma.invoice.update({
      where: { id },
      data,
      include: { items: true },
    });

    return this.serialize(updated);
  }

  // ─── Cancel ────────────────────────────────────────────────────────────────

  async cancel(userId: string, id: string) {
    const invoice = await this.prisma.invoice.findUnique({ where: { id } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.userId !== userId) throw new ForbiddenException('Not your invoice');
    if (invoice.status === 'PAID') {
      throw new BadRequestException('Cannot cancel a paid invoice');
    }

    return this.prisma.invoice.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { items: true },
    });
  }

  // ─── Mark paid ────────────────────────────────────────────────────────────

  async markPaid(id: string) {
    return this.prisma.invoice.update({
      where: { id },
      data: { status: 'PAID' },
    });
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private async generateInvoiceNumber(userId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.invoice.count({ where: { userId } });
    const seq = String(count + 1).padStart(4, '0');
    return `INV-${year}-${seq}`;
  }

  private generatePaymentLink(invoiceNumber: string): string {
    const token = randomBytes(16).toString('hex');
    const baseUrl = process.env.WEB_URL ?? 'http://localhost:3000';
    return `${baseUrl}/pay/${invoiceNumber}?token=${token}`;
  }

  private serialize(invoice: any) {
    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      clientName: invoice.clientName,
      clientEmail: invoice.clientEmail,
      currency: invoice.currency,
      amount: invoice.amount.toString(),
      dueDate: invoice.dueDate,
      status: invoice.status,
      description: invoice.description,
      paymentLink: invoice.paymentLink,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
      items: (invoice.items ?? []).map((item: any) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toString(),
        total: (parseFloat(item.quantity.toString()) * parseFloat(item.unitPrice.toString())).toFixed(7),
      })),
      payments: invoice.payments ?? undefined,
    };
  }
}
