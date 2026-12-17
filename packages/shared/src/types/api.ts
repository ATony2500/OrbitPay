export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface AuthChallenge {
  challenge: string;
  expiresAt: string;
}

export interface AuthVerifyDto {
  publicKey: string;
  signedChallenge: string;
  network: 'testnet' | 'mainnet';
}

export interface AuthSession {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  wallet: {
    publicKey: string;
    network: string;
  };
  expiresAt: string;
}

export interface AiExtractResult {
  clientName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  dueDate?: string;
  currency?: string;
  amount?: string;
  description?: string;
  confidence: number;
}

export interface ReconciliationResult {
  invoiceId: string;
  transactionHash: string;
  amountMatch: boolean;
  assetMatch: boolean;
  recipientMatch: boolean;
  confidence: number;
  status: 'exact_match' | 'partial_match' | 'no_match';
  notes?: string;
}
