import { WalletInfo, WalletError, StellarNetwork } from '@/types/stellar';
import { StellarWalletsKit } from '@stellar/wallets-kit';
import { Server, Networks, TransactionBuilder, BASE_FEE } from '@stellar/stellar-sdk';

export class WalletService {
  private kit: StellarWalletsKit;
  private server: Server;
  private network: StellarNetwork;

  constructor(network: StellarNetwork) {
    this.network = network;
    this.server = new Server(network.rpcUrl);
    this.kit = new StellarWalletsKit({
      network: {
        networkType: network.network,
        networkPassphrase: network.passphrase,
      },
      selectedWalletId: 'freighter',
    });
  }

  async getAvailableWallets(): Promise<WalletInfo[]> {
    try {
      const wallets = await this.kit.getSupportedWallets();
      return wallets.map(wallet => ({
        publicKey: '',
        name: wallet.name,
        icon: wallet.icon,
        isConnected: false,
      }));
    } catch (error) {
      throw new WalletError({
        type: 'NETWORK_ERROR',
        message: 'Failed to fetch available wallets',
        code: 'WALLET_FETCH_ERROR',
      });
    }
  }

  async connectWallet(walletId: string): Promise<WalletInfo> {
    try {
      await this.kit.setWallet(walletId);
      const { address } = await this.kit.getAddress();
      
      if (!address) {
        throw new WalletError({
          type: 'WALLET_NOT_FOUND',
          message: 'Wallet not found or not connected',
          code: 'WALLET_NOT_CONNECTED',
        });
      }

      const account = await this.server.loadAccount(address);
      const walletInfo = await this.kit.getWalletInfo();

      return {
        publicKey: address,
        name: walletInfo.name,
        icon: walletInfo.icon,
        isConnected: true,
      };
    } catch (error) {
      if (error instanceof WalletError) {
        throw error;
      }
      throw new WalletError({
        type: 'WALLET_NOT_FOUND',
        message: 'Failed to connect wallet',
        code: 'CONNECTION_FAILED',
      });
    }
  }

  async disconnectWallet(): Promise<void> {
    try {
      await this.kit.disconnect();
    } catch (error) {
      throw new WalletError({
        type: 'NETWORK_ERROR',
        message: 'Failed to disconnect wallet',
        code: 'DISCONNECT_FAILED',
      });
    }
  }

  async getBalance(publicKey: string): Promise<{ balance: number; asset: string }[]> {
    try {
      const account = await this.server.loadAccount(publicKey);
      return account.balances.map((balance: any) => ({
        balance: parseFloat(balance.balance),
        asset: balance.asset_type === 'native' ? 'XLM' : balance.asset_code,
      }));
    } catch (error) {
      throw new WalletError({
        type: 'NETWORK_ERROR',
        message: 'Failed to fetch balance',
        code: 'BALANCE_FETCH_ERROR',
      });
    }
  }

  async sendTransaction(
    destination: string,
    amount: string,
    asset: string = 'XLM'
  ): Promise<{ transactionHash: string; status: string }> {
    try {
      const sourcePublicKey = await this.kit.getAddress();
      const sourceAccount = await this.server.loadAccount(sourcePublicKey.address);

      // Check balance
      const balance = await this.getBalance(sourcePublicKey.address);
      const xlmBalance = balance.find(b => b.asset === 'XLM')?.balance || 0;
      
      if (xlmBalance < parseFloat(amount) + BASE_FEE) {
        throw new WalletError({
          type: 'INSUFFICIENT_BALANCE',
          message: 'Insufficient XLM balance for transaction',
          code: 'INSUFFICIENT_FUNDS',
        });
      }

      const transaction = new TransactionBuilder(sourceAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.network.passphrase,
      })
        .addOperation(
          asset === 'XLM'
            ? {
                type: 'payment',
                destination,
                amount,
                asset: 'native',
              }
            : {
                type: 'payment',
                destination,
                amount,
                asset: {
                  code: asset,
                  issuer: destination, // Simplified for demo
                },
              }
        )
        .addMemo({ memo: 'StellarFundFlow Donation' })
        .setTimeout(30)
        .build();

      const signedTransaction = await this.kit.signTransaction(transaction);
      const result = await this.server.sendTransaction(signedTransaction);

      if (result.successful) {
        return {
          transactionHash: result.hash,
          status: 'success',
        };
      } else {
        throw new WalletError({
          type: 'TRANSACTION_REJECTED',
          message: 'Transaction was rejected',
          code: 'TX_REJECTED',
        });
      }
    } catch (error) {
      if (error instanceof WalletError) {
        throw error;
      }
      throw new WalletError({
        type: 'TRANSACTION_REJECTED',
        message: 'Transaction failed',
        code: 'TX_FAILED',
      });
    }
  }

  async signAndSubmitTransaction(xdr: string): Promise<{ hash: string; status: string }> {
    try {
      const signedTx = await this.kit.signTransaction(xdr);
      const result = await this.server.sendTransaction(signedTx);

      if (result.successful) {
        return {
          hash: result.hash,
          status: 'success',
        };
      } else {
        throw new WalletError({
          type: 'TRANSACTION_REJECTED',
          message: 'Contract transaction was rejected',
          code: 'CONTRACT_TX_REJECTED',
        });
      }
    } catch (error) {
      if (error instanceof WalletError) {
        throw error;
      }
      throw new WalletError({
        type: 'TRANSACTION_REJECTED',
        message: 'Failed to sign and submit transaction',
        code: 'SIGN_SUBMIT_FAILED',
      });
    }
  }

  getNetwork(): StellarNetwork {
    return this.network;
  }
}

// Wallet error class
class WalletError extends Error {
  public type: WalletError['type'];
  public code?: string;

  constructor({ type, message, code }: { type: WalletError['type']; message: string; code?: string }) {
    super(message);
    this.type = type;
    this.code = code;
    this.name = 'WalletError';
  }
}

export const TESTNET_NETWORK: StellarNetwork = {
  network: 'testnet',
  passphrase: Networks.TESTNET,
  rpcUrl: 'https://horizon-testnet.stellar.org',
};

export const MAINNET_NETWORK: StellarNetwork = {
  network: 'mainnet',
  passphrase: Networks.PUBLIC,
  rpcUrl: 'https://horizon.stellar.org',
};
