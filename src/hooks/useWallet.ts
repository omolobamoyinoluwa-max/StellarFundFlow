import { useState, useEffect, useCallback } from 'react';
import { WalletInfo, WalletError, TransactionStatus } from '@/types/stellar';
import { WalletService, TESTNET_NETWORK } from '@/lib/wallet-service';
import { RealContractService } from '@/lib/contract-service-real';
import toast from 'react-hot-toast';

export const useWallet = () => {
  const [walletService] = useState(() => new WalletService(TESTNET_NETWORK));
  const [contractService] = useState(() => new RealContractService('testnet'));
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [balance, setBalance] = useState<{ balance: number; asset: string }[]>([]);
  const [transactions, setTransactions] = useState<TransactionStatus[]>([]);
  const [availableWallets, setAvailableWallets] = useState<WalletInfo[]>([]);

  useEffect(() => {
    loadAvailableWallets();
  }, []);

  const loadAvailableWallets = async () => {
    try {
      const wallets = await walletService.getAvailableWallets();
      setAvailableWallets(wallets);
    } catch (error) {
      console.error('Failed to load wallets:', error);
    }
  };

  const connectWallet = useCallback(async (walletId: string) => {
    setIsConnecting(true);
    try {
      const connectedWallet = await walletService.connectWallet(walletId);
      setWallet(connectedWallet);
      
      // Load balance
      const accountBalance = await walletService.getBalance(connectedWallet.publicKey);
      setBalance(accountBalance);
      
      toast.success(`Connected to ${connectedWallet.name}`);
      return connectedWallet;
    } catch (error) {
      const walletError = error as WalletError;
      handleWalletError(walletError);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [walletService]);

  const disconnectWallet = useCallback(async () => {
    try {
      await walletService.disconnectWallet();
      setWallet(null);
      setBalance([]);
      toast.success('Wallet disconnected');
    } catch (error) {
      const walletError = error as WalletError;
      handleWalletError(walletError);
    }
  }, [walletService]);

  const refreshBalance = useCallback(async () => {
    if (!wallet) return;
    
    try {
      const accountBalance = await walletService.getBalance(wallet.publicKey);
      setBalance(accountBalance);
    } catch (error) {
      const walletError = error as WalletError;
      handleWalletError(walletError);
    }
  }, [wallet, walletService]);

  const sendTransaction = useCallback(async (
    destination: string,
    amount: string,
    asset: string = 'XLM'
  ) => {
    if (!wallet) throw new Error('Wallet not connected');

    const transactionId = `tx_${Date.now()}`;
    
    // Add pending transaction
    const pendingTx: TransactionStatus = {
      id: transactionId,
      status: 'pending',
      amount: parseFloat(amount),
      from: wallet.publicKey,
      timestamp: Date.now(),
    };
    
    setTransactions(prev => [...prev, pendingTx]);
    
    try {
      const result = await walletService.sendTransaction(destination, amount, asset);
      
      // Update transaction status with hash
      setTransactions(prev => 
        prev.map(tx => 
          tx.id === transactionId 
            ? { ...tx, status: 'success', hash: result.transactionHash }
            : tx
        )
      );
      
      toast.success('Transaction sent successfully!');
      await refreshBalance();
      
      return result;
    } catch (error) {
      const walletError = error as WalletError;
      
      // Update transaction status to failed
      setTransactions(prev => 
        prev.map(tx => 
          tx.id === transactionId 
            ? { ...tx, status: 'failed' }
            : tx
        )
      );
      
      handleWalletError(walletError);
      throw error;
    }
  }, [wallet, walletService, refreshBalance]);

  const trackTransactionStatus = useCallback(async (transactionHash: string) => {
    try {
      const status = await contractService.getTransactionStatus(transactionHash);
      
      setTransactions(prev => 
        prev.map(tx => 
          tx.hash === transactionHash 
            ? { ...tx, status: status.status, amount: status.amount }
            : tx
        )
      );
      
      return status;
    } catch (error) {
      console.error('Failed to track transaction status:', error);
      return null;
    }
  }, [contractService]);

  const signContractTransaction = useCallback(async (xdr: string) => {
    if (!wallet) throw new Error('Wallet not connected');

    try {
      const result = await walletService.signAndSubmitTransaction(xdr);
      await refreshBalance();
      return result;
    } catch (error) {
      const walletError = error as WalletError;
      handleWalletError(walletError);
      throw error;
    }
  }, [wallet, walletService, refreshBalance]);

  const handleWalletError = (error: WalletError) => {
    switch (error.type) {
      case 'WALLET_NOT_FOUND':
        toast.error('Wallet not found. Please install and unlock your wallet extension.');
        break;
      case 'TRANSACTION_REJECTED':
        toast.error('Transaction was rejected. Please try again.');
        break;
      case 'INSUFFICIENT_BALANCE':
        toast.error('Insufficient balance. Please add more XLM to your wallet.');
        break;
      case 'NETWORK_ERROR':
        toast.error('Network error. Please check your connection and try again.');
        break;
      default:
        toast.error('An unexpected error occurred. Please try again.');
    }
  };

  const clearTransactions = useCallback(() => {
    setTransactions([]);
  }, []);

  return {
    wallet,
    isConnecting,
    balance,
    transactions,
    availableWallets,
    connectWallet,
    disconnectWallet,
    refreshBalance,
    sendTransaction,
    signContractTransaction,
    trackTransactionStatus,
    clearTransactions,
    isConnected: wallet?.isConnected ?? false,
  };
};
