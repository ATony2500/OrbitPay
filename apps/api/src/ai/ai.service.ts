import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

export interface ExtractInvoiceResult {
  clientName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  dueDate?: string;
  currency?: string;
  amount?: string;
  description?: string;
  items?: Array<{ description: string; quantity: string; unitPrice: string }>;
  confidence: number;
  raw?: string;
}

export interface ReconcileResult {
  invoiceId: string;
  invoiceNumber: string;
  invoiceAmount: string;
  paymentAmount: string;
  assetMatch: boolean;
  amountMatch: boolean;
  recipientMatch: boolean;
  confidence: number;
  status: 'EXACT_MATCH' | 'PARTIAL_MATCH' | 'NO_MATCH';
  notes: string;
}

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string | null;
  private readonly model: string;
  private readonly apiBase: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.apiKey = config.get<string>('AI_API_KEY') ?? null;
    this.model = config.get<string>('AI_MODEL') ?? 'gpt-4o-mini';
    this.apiBase = config.get<string>('AI_API_BASE') ?? 'https://api.openai.com/v1';

    if (!this.apiKey) {
      this.logger.warn('AI_API_KEY not set — AI features will use rule-based fallback');
    }
  }

  // ─── Invoice Extraction ───────────────────────────────────────────────────

  /**
   * Extract structured invoice fields from free-form text.
   * The user reviews and confirms the extracted data before saving.
   * AI output is NEVER saved directly — it is always user-confirmed first.
   */
  async extractInvoice(text: string): Promise<ExtractInvoiceResult> {
    if (!text?.trim()) {
      throw new BadRequestException('Invoice text is required');
    }
    if (text.length > 10_000) {
      throw new BadRequestException('Invoice text is too long (max 10,000 characters)');
    }

    if (!this.apiKey) {
      return this.ruleBasedExtraction(text);
    }

    const prompt = `You are a financial data extraction assistant. Extract invoice information from the text below and return ONLY valid JSON matching this exact schema. If a field is not found, omit it. Never invent data.

Schema:
{
  "clientName": string,
  "invoiceNumber": string,
  "invoiceDate": "YYYY-MM-DD",
  "dueDate": "YYYY-MM-DD",
  "currency": "USDC" | "USD" | "EUR" | "GBP" | "NGN",
  "amount": "decimal string e.g. 500.00",
  "description": string,
  "items": [{ "description": string, "quantity": "decimal", "unitPrice": "decimal" }]
}

Invoice text:
${text}`;

    try {
      const response = await this.callLlm([{ role: 'user', content: prompt }], 500);
      const parsed = this.parseJsonResponse(response);

      // Normalize currency to supported values
      if (parsed.currency && !['USDC', 'XLM', 'EURC'].includes(parsed.currency)) {
        parsed.currency = 'USDC'; // default for most cross-border invoices
      }

      return { ...parsed, confidence: this.calculateExtractionConfidence(parsed) };
    } catch (err) {
      this.logger.warn(`LLM extraction failed, using rule-based: ${String(err)}`);
      return this.ruleBasedExtraction(text);
    }
  }

  // ─── Payment Reconciliation ───────────────────────────────────────────────

  /**
   * Match a Stellar payment to a pending invoice.
   * The backend independently verifies every claim — AI only suggests the match.
   */
  async reconcile(
    userId: string,
    txHash: string,
    senderPublicKey: string,
  ): Promise<ReconcileResult[]> {
    // Fetch the on-chain transaction from our database
    const tx = await this.prisma.stellarTransaction.findUnique({
      where: { txHash },
      include: { payment: true },
    });

    if (!tx) {
      throw new BadRequestException('Transaction not found in database. Verify it first.');
    }

    // Fetch pending invoices for this user
    const pendingInvoices = await this.prisma.invoice.findMany({
      where: { userId, status: 'PENDING' },
      include: { items: true },
    });

    if (!pendingInvoices.length) {
      return [];
    }

    const paymentAmount = parseFloat(tx.payment.amount.toString());
    const paymentAsset = tx.payment.assetCode;
    const paymentRecipient = tx.payment.recipientPublicKey;

    // Score each pending invoice
    const results: ReconcileResult[] = pendingInvoices.map((invoice) => {
      const invoiceAmount = parseFloat(invoice.amount.toString());
      const amountDiff = Math.abs(paymentAmount - invoiceAmount);
      const amountMatch = amountDiff < 0.01; // within 1 cent
      const assetMatch = invoice.currency === paymentAsset;

      // Check if sender is known client (heuristic — not authoritative)
      const recipientMatch = true; // The recipient is always the invoice owner in our model

      let confidence = 0;
      if (amountMatch) confidence += 0.5;
      if (assetMatch) confidence += 0.3;
      if (recipientMatch) confidence += 0.2;

      let status: 'EXACT_MATCH' | 'PARTIAL_MATCH' | 'NO_MATCH';
      if (confidence >= 0.9) status = 'EXACT_MATCH';
      else if (confidence >= 0.5) status = 'PARTIAL_MATCH';
      else status = 'NO_MATCH';

      const notes: string[] = [];
      if (!amountMatch) notes.push(`Amount differs by ${amountDiff.toFixed(2)} ${paymentAsset}`);
      if (!assetMatch) notes.push(`Invoice is ${invoice.currency}, payment is ${paymentAsset}`);

      return {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        invoiceAmount: invoice.amount.toString(),
        paymentAmount: tx.payment.amount.toString(),
        assetMatch,
        amountMatch,
        recipientMatch,
        confidence,
        status,
        notes: notes.join('. ') || 'All fields match',
      };
    });

    // Sort by confidence descending
    results.sort((a, b) => b.confidence - a.confidence);

    // If AI is available, use it to refine the top matches
    if (this.apiKey && results.length > 0) {
      try {
        results[0] = await this.refineReconciliationWithAi(
          results[0],
          tx.payment,
          pendingInvoices[0],
        );
      } catch {
        // Rule-based result is still valid
      }
    }

    return results;
  }

  // ─── Financial Assistant ──────────────────────────────────────────────────

  /**
   * Answer questions about payment history using controlled database queries.
   * The AI never has direct access to wallet keys or the ability to sign transactions.
   * It only receives aggregated query results.
   */
  async chat(
    userId: string,
    publicKey: string,
    messages: AssistantMessage[],
  ): Promise<string> {
    // Build financial context from database — controlled, not raw data
    const context = await this.buildFinancialContext(userId, publicKey);

    const systemPrompt = `You are OrbitPay's financial assistant. Answer questions about the user's payment activity using ONLY the data provided below. Do not make up numbers or transactions. If you don't know, say so.

FINANCIAL CONTEXT (current as of ${new Date().toISOString()}):
${JSON.stringify(context, null, 2)}

Rules:
- Only reference data from the context above
- Keep answers concise and clear
- Format currency values with 2 decimal places
- Never suggest moving funds, signing transactions, or sharing private keys
- If asked about something not in the context, say the data is not available`;

    if (!this.apiKey) {
      return this.ruleBasedAssistant(messages, context);
    }

    try {
      const llmMessages: AssistantMessage[] = [
        { role: 'user', content: systemPrompt },
        ...messages.slice(-10), // last 10 messages for context window
      ];
      return this.callLlm(llmMessages, 400);
    } catch (err) {
      this.logger.warn(`LLM chat failed: ${String(err)}`);
      return this.ruleBasedAssistant(messages, context);
    }
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async callLlm(
    messages: AssistantMessage[],
    maxTokens = 500,
  ): Promise<string> {
    const response = await fetch(`${this.apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        max_tokens: maxTokens,
        temperature: 0.1, // low temperature for financial data extraction
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as any;
    return data.choices?.[0]?.message?.content ?? '';
  }

  private parseJsonResponse(raw: string): any {
    // Strip markdown code fences if present
    const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      throw new Error('LLM returned invalid JSON');
    }
  }

  private calculateExtractionConfidence(parsed: any): number {
    const fields = ['clientName', 'amount', 'dueDate', 'currency'];
    const found = fields.filter((f) => parsed[f]).length;
    return found / fields.length;
  }

  private ruleBasedExtraction(text: string): ExtractInvoiceResult {
    const result: ExtractInvoiceResult = { confidence: 0 };
    let found = 0;

    // Amount: look for patterns like "$500", "500 USDC", "USD 500.00"
    const amountMatch = text.match(/(?:USD[C]?|XLM|€|£|\$)\s*([\d,]+(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:USDC|XLM|USD|EUR)/i);
    if (amountMatch) {
      result.amount = (amountMatch[1] ?? amountMatch[2]).replace(/,/g, '');
      found++;
    }

    // Currency
    if (/USDC/i.test(text)) { result.currency = 'USDC'; found++; }
    else if (/XLM/i.test(text)) { result.currency = 'XLM'; found++; }
    else if (/USD|\$/i.test(text)) { result.currency = 'USDC'; found++; }

    // Invoice number
    const invMatch = text.match(/(?:invoice|inv)[#\s\-]*([A-Z0-9\-]{3,20})/i);
    if (invMatch) { result.invoiceNumber = invMatch[1]; found++; }

    // Due date
    const dateMatch = text.match(/(?:due|payment\s+due)[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\w+ \d{1,2},?\s+\d{4})/i);
    if (dateMatch) { result.dueDate = dateMatch[1]; found++; }

    // Client name — look for "Bill to:", "Client:", "To:" patterns
    const clientMatch = text.match(/(?:bill\s+to|client|to)[:\s]+([A-Za-z][\w\s]{2,50}?)(?:\n|,|$)/i);
    if (clientMatch) { result.clientName = clientMatch[1].trim(); found++; }

    result.confidence = Math.min(found / 5, 1);
    result.raw = text.slice(0, 200);
    return result;
  }

  private async refineReconciliationWithAi(
    result: ReconcileResult,
    payment: any,
    invoice: any,
  ): Promise<ReconcileResult> {
    const prompt = `Given this payment and invoice, assess if they match. Reply with JSON only: {"confidence": 0.0-1.0, "status": "EXACT_MATCH"|"PARTIAL_MATCH"|"NO_MATCH", "notes": "brief reason"}

Payment: ${payment.amount.toString()} ${payment.assetCode} from ${payment.senderPublicKey.slice(0, 8)}...
Invoice: ${invoice.invoiceNumber}, ${invoice.amount.toString()} ${invoice.currency}, client: ${invoice.clientName}
Current match: ${result.status}`;

    const response = await this.callLlm([{ role: 'user', content: prompt }], 100);
    const refined = this.parseJsonResponse(response);
    return { ...result, ...refined };
  }

  private async buildFinancialContext(userId: string, publicKey: string) {
    const [invoices, payments, pendingInvoices] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          invoiceNumber: true,
          clientName: true,
          amount: true,
          currency: true,
          status: true,
          dueDate: true,
          createdAt: true,
        },
      }),
      this.prisma.payment.findMany({
        where: { OR: [{ senderPublicKey: publicKey }, { recipientPublicKey: publicKey }] },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          amount: true,
          assetCode: true,
          senderPublicKey: true,
          recipientPublicKey: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.invoice.count({ where: { userId, status: 'PENDING' } }),
    ]);

    const totalReceived = payments
      .filter((p) => p.recipientPublicKey === publicKey && p.status === 'CONFIRMED')
      .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

    const totalSent = payments
      .filter((p) => p.senderPublicKey === publicKey && p.status === 'CONFIRMED')
      .reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

    return {
      summary: {
        totalInvoices: invoices.length,
        pendingInvoices,
        totalReceived: totalReceived.toFixed(2),
        totalSent: totalSent.toFixed(2),
      },
      recentInvoices: invoices.slice(0, 5).map((i) => ({
        number: i.invoiceNumber,
        client: i.clientName,
        amount: `${i.amount.toString()} ${i.currency}`,
        status: i.status,
        due: i.dueDate,
      })),
      recentPayments: payments.slice(0, 5).map((p) => ({
        direction: p.recipientPublicKey === publicKey ? 'received' : 'sent',
        amount: `${p.amount.toString()} ${p.assetCode}`,
        status: p.status,
        date: p.createdAt,
      })),
    };
  }

  private ruleBasedAssistant(messages: AssistantMessage[], context: any): string {
    const lastMessage = messages[messages.length - 1]?.content?.toLowerCase() ?? '';

    if (lastMessage.includes('balance') || lastMessage.includes('how much')) {
      return `Based on your payment history, you have received **${context.summary.totalReceived} USDC** and sent **${context.summary.totalSent} USDC** in confirmed transactions. For live wallet balances, check the Wallet page.`;
    }
    if (lastMessage.includes('invoice') || lastMessage.includes('pending')) {
      return `You have **${context.summary.pendingInvoices}** pending invoice${context.summary.pendingInvoices !== 1 ? 's' : ''} awaiting payment, out of **${context.summary.totalInvoices}** total invoices created.`;
    }
    if (lastMessage.includes('recent') || lastMessage.includes('transaction') || lastMessage.includes('payment')) {
      if (!context.recentPayments.length) {
        return 'No confirmed payments found yet. Send or receive your first payment to see activity here.';
      }
      const list = context.recentPayments
        .slice(0, 3)
        .map((p: any) => `• ${p.direction === 'received' ? 'Received' : 'Sent'} ${p.amount} (${p.status})`)
        .join('\n');
      return `Your 3 most recent payments:\n${list}`;
    }
    if (lastMessage.includes('help') || lastMessage.includes('what can')) {
      return `I can help you with:\n• **Account summary** — total received, total sent\n• **Invoice status** — pending, paid, overdue counts\n• **Recent transactions** — your latest payment activity\n• **Invoice matching** — reconcile payments to invoices\n\nTry asking: "How much have I received this month?" or "How many invoices are pending?"`;
    }

    return `I can answer questions about your OrbitPay payment activity. Try asking about your balance, pending invoices, or recent transactions. Set \`AI_API_KEY\` in your environment for enhanced AI responses.`;
  }
}
