import { WalletInfo, StellarNetwork } from '@/types/stellar';
import Server, { Networks, TransactionBuilder, BASE_FEE, Operation, Asset, Memo } from '@stellar/stellar-sdk';
import * as freighter from '@stellar/freighter-api';

export class WalletError extends Error {
  public type: string;
  public code?: string;

  constructor({ type, message, code }: { type: string; message: string; code?: string }) {
    super(message);
    this.type = type;
    this.code = code;
    this.name = 'WalletError';
  }
}

export class WalletService {
  private server: any;
  private network: StellarNetwork;

  constructor(network: StellarNetwork) {
    this.network = network;
    this.server = new Server(network.rpcUrl);
  }

  async getAvailableWallets(): Promise<WalletInfo[]> {
    try {
      return [
        {
          publicKey: '',
          name: 'Freighter',
          icon: 'https://freighter.app/favicon.ico',
          isConnected: false,
        }
      ];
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
      const isConnected = await freighter.isConnected();
      if (!isConnected) {
        throw new WalletError({
          type: 'WALLET_NOT_FOUND',
          message: 'Freighter wallet is not connected',
          code: 'WALLET_NOT_CONNECTED',
        });
      }

      const address = await freighter.getPublicKey();
      if (!address) {
        throw new WalletError({
          type: 'WALLET_NOT_FOUND',
          message: 'Wallet not found or not connected',
          code: 'WALLET_NOT_CONNECTED',
        });
      }

      const account = await this.server.loadAccount(address);

      return {
        publicKey: address,
        name: 'Freighter',
        icon: 'https://freighter.app/favicon.ico',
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
    // Freighter doesn't have a disconnect method
    return Promise.resolve();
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
      const sourcePublicKey = await freighter.getPublicKey();
      if (!sourcePublicKey) {
        throw new WalletError({
          type: 'WALLET_NOT_FOUND',
          message: 'Wallet not connected',
          code: 'WALLET_NOT_CONNECTED',
        });
      }
      
      const sourceAccount = await this.server.loadAccount(sourcePublicKey);

      // Check balance
      const balance = await this.getBalance(sourcePublicKey);
      const xlmBalance = balance.find(b => b.asset === 'XLM')?.balance || 0;
      
      if (xlmBalance < parseFloat(amount) + parseFloat(BASE_FEE)) {
        throw new WalletError({
          type: 'INSUFFICIENT_BALANCE',
          message: 'Insufficient XLM balance for transaction',
          code: 'INSUFFICIENT_FUNDS',
        });
      }

      const assetObj = asset === 'XLM' ? Asset.native() : new Asset(asset, destination);

      const transaction = new TransactionBuilder(sourceAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.network.passphrase,
      })
        .addOperation(Operation.payment({
          destination,
          asset: assetObj,
          amount,
        }))
        .addMemo(Memo.text('StellarFundFlow Donation'))
        .setTimeout(30)
        .build();

      const signedTransaction = await freighter.signTransaction(transaction.toXDR());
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
      const signedTx = await freighter.signTransaction(xdr);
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
