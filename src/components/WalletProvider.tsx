'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useWallet } from '@/hooks/useWallet';

interface WalletContextType {
  wallet: any;
  isConnecting: boolean;
  balance: any[];
  transactions: any[];
  availableWallets: any[];
  connectWallet: (walletId: string) => Promise<any>;
  disconnectWallet: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  sendTransaction: (destination: string, amount: string, asset?: string) => Promise<any>;
  signContractTransaction: (xdr: string) => Promise<any>;
  clearTransactions: () => void;
  isConnected: boolean;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const walletData = useWallet();

  return (
    <WalletContext.Provider value={walletData}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWalletContext() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWalletContext must be used within a WalletProvider');
  }
  return context;
}
