import { WalletError } from '@/types/stellar';
import toast from 'react-hot-toast';

export class BlockchainErrorHandler {
  static handle(error: any, context: string = '') {
    console.error(`Blockchain error in ${context}:`, error);

    // Stellar SDK specific errors
    if (error?.response?.status === 400) {
      toast.error('Invalid transaction format. Please check your inputs.');
      return { type: 'INVALID_FORMAT', message: 'Transaction format is invalid' };
    }

    if (error?.response?.status === 404) {
      toast.error('Transaction not found. It may still be processing.');
      return { type: 'TRANSACTION_NOT_FOUND', message: 'Transaction not found' };
    }

    if (error?.response?.status === 500) {
      toast.error('Stellar network error. Please try again later.');
      return { type: 'NETWORK_ERROR', message: 'Stellar network error' };
    }

    // Timeout errors
    if (error?.message?.includes('timeout') || error?.code === 'ETIMEDOUT') {
      toast.error('Transaction timed out. Please check the status later.');
      return { type: 'TIMEOUT_ERROR', message: 'Transaction timeout' };
    }

    // Network connectivity issues
    if (error?.code === 'ENOTFOUND' || error?.code === 'ECONNREFUSED') {
      toast.error('Network connection failed. Please check your internet.');
      return { type: 'NETWORK_ERROR', message: 'Network connection failed' };
    }

    // Insufficient balance
    if (error?.message?.includes('insufficient') || error?.message?.includes('balance')) {
      toast.error('Insufficient balance. Please add more XLM to your wallet.');
      return { type: 'INSUFFICIENT_BALANCE', message: 'Insufficient balance' };
    }

    // Transaction rejected
    if (error?.message?.includes('rejected') || error?.message?.includes('declined')) {
      toast.error('Transaction was rejected by the wallet.');
      return { type: 'TRANSACTION_REJECTED', message: 'Transaction rejected' };
    }

    // Contract specific errors
    if (error?.message?.includes('contract')) {
      if (error?.message?.includes('not found')) {
        toast.error('Contract not found. Please check the contract address.');
        return { type: 'CONTRACT_NOT_FOUND', message: 'Contract not found' };
      }
      
      if (error?.message?.includes('failed')) {
        toast.error('Contract execution failed. Please check the parameters.');
        return { type: 'CONTRACT_EXECUTION_FAILED', message: 'Contract execution failed' };
      }
    }

    // Wallet specific errors
    if (error?.message?.includes('wallet')) {
      if (error?.message?.includes('not found') || error?.message?.includes('not installed')) {
        toast.error('Wallet not found. Please install a Stellar wallet extension.');
        return { type: 'WALLET_NOT_FOUND', message: 'Wallet not found' };
      }
      
      if (error?.message?.includes('locked') || error?.message?.includes('unlock')) {
        toast.error('Wallet is locked. Please unlock your wallet.');
        return { type: 'WALLET_LOCKED', message: 'Wallet is locked' };
      }
    }

    // Generic fallback
    const errorMessage = error?.message || 'An unexpected blockchain error occurred';
    toast.error(errorMessage);
    return { type: 'UNKNOWN_ERROR', message: errorMessage };
  }

  static async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000,
    context: string = ''
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt === maxRetries) {
          this.handle(error, `${context} (final attempt)`);
          throw error;
        }

        // Don't retry on certain errors
        if (this.shouldNotRetry(error)) {
          this.handle(error, context);
          throw error;
        }

        const delay = baseDelay * Math.pow(2, attempt - 1);
        console.log(`Retrying operation in ${delay}ms (attempt ${attempt}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError;
  }

  private static shouldNotRetry(error: any): boolean {
    const message = error?.message?.toLowerCase() || '';
    
    // Don't retry on authentication or validation errors
    if (message.includes('rejected') || 
        message.includes('invalid') || 
        message.includes('unauthorized') ||
        message.includes('insufficient')) {
      return true;
    }

    // Don't retry on wallet not found
    if (message.includes('not found') || message.includes('not installed')) {
      return true;
    }

    return false;
  }

  static validateTransactionParams(destination: string, amount: string): void {
    if (!destination || destination.trim() === '') {
      throw new Error('Destination address is required');
    }

    if (!amount || amount.trim() === '') {
      throw new Error('Amount is required');
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      throw new Error('Amount must be a positive number');
    }

    if (amountNum < 0.0000001) {
      throw new Error('Amount is too small (minimum 0.0000001 XLM)');
    }

    // Basic Stellar address validation
    if (!destination.startsWith('G') || destination.length !== 56) {
      throw new Error('Invalid Stellar address format');
    }
  }

  static validateDonationParams(amount: string, campaignTarget: number): void {
    if (!amount || amount.trim() === '') {
      throw new Error('Donation amount is required');
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      throw new Error('Donation amount must be positive');
    }

    if (amountNum < 1) {
      throw new Error('Minimum donation is 1 XLM');
    }

    if (amountNum > campaignTarget) {
      throw new Error(`Donation cannot exceed campaign target of ${campaignTarget} XLM`);
    }
  }

  static async checkNetworkStatus(): Promise<boolean> {
    try {
      const response = await fetch('https://horizon-testnet.stellar.org');
      return response.ok;
    } catch (error) {
      console.error('Network status check failed:', error);
      return false;
    }
  }

  static async waitForTransaction(
    transactionHash: string,
    maxWaitTime: number = 60000,
    checkInterval: number = 3000
  ): Promise<{ status: 'success' | 'failed' | 'timeout'; result?: any }> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      try {
        const response = await fetch(`https://horizon-testnet.stellar.org/transactions/${transactionHash}`);
        
        if (response.ok) {
          const result = await response.json();
          return {
            status: result.successful ? 'success' : 'failed',
            result
          };
        }
      } catch (error) {
        // Continue waiting
      }
      
      await new Promise(resolve => setTimeout(resolve, checkInterval));
    }
    
    return { status: 'timeout' };
  }
}
