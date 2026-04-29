import { 
  CrowdfundingCampaign, 
  ContractCallParams, 
  EventData, 
  Donor, 
  Milestone 
} from '@/types/stellar';
import StellarSdk from '@stellar/stellar-sdk';
const { Server, Networks, TransactionBuilder, BASE_FEE, Asset, Keypair } = StellarSdk;

export class ContractService {
  private server: Server;
  private networkPassphrase: string;

  constructor(network: 'testnet' | 'mainnet' = 'testnet') {
    this.networkPassphrase = network === 'testnet' ? Networks.TESTNET : Networks.PUBLIC;
    this.server = new Server(
      network === 'testnet' 
        ? 'https://horizon-testnet.stellar.org'
        : 'https://horizon.stellar.org'
    );
  }

  async deployContract(
    contractWasm: Buffer,
    sourcePublicKey: string,
    sourceSecret: string
  ): Promise<{ contractAddress: string; transactionHash: string }> {
    try {
      const sourceKeypair = Keypair.fromSecret(sourceSecret);
      const sourceAccount = await this.server.loadAccount(sourcePublicKey);
      
      // Create transaction to deploy contract
      const transaction = new TransactionBuilder(sourceAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation({
          type: 'create_contract',
          wasm: contractWasm,
        } as any)
        .setTimeout(30)
        .build();

      // Sign and submit transaction
      transaction.sign(sourceKeypair);
      const result = await this.server.sendTransaction(transaction);

      if (result.successful) {
        const contractAddress = this.extractContractAddress(result);
        return {
          contractAddress,
          transactionHash: result.hash,
        };
      } else {
        throw new Error('Contract deployment failed');
      }
    } catch (error) {
      console.error('Contract deployment error:', error);
      throw error;
    }
  }

  async initializeCampaign(
    contractAddress: string,
    title: string,
    description: string,
    creatorPublicKey: string,
    targetAmount: number,
    deadline: number,
    milestones: Milestone[],
    sourceSecret: string
  ): Promise<{ transactionHash: string }> {
    try {
      const sourceKeypair = Keypair.fromSecret(sourceSecret);
      const sourceAccount = await this.server.loadAccount(creatorPublicKey);
      
      // Prepare contract call data
      const callData = this.prepareInitializeCall(
        title,
        description,
        creatorPublicKey,
        targetAmount,
        deadline,
        milestones
      );

      const transaction = new TransactionBuilder(sourceAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation({
          type: 'invoke_contract',
          contract: contractAddress,
          function: 'initialize',
          args: callData,
        } as any)
        .setTimeout(30)
        .build();

      transaction.sign(sourceKeypair);
      const result = await this.server.sendTransaction(transaction);

      if (result.successful) {
        return { transactionHash: result.hash };
      } else {
        throw new Error('Campaign initialization failed');
      }
    } catch (error) {
      console.error('Campaign initialization error:', error);
      throw error;
    }
  }

  async donateToCampaign(
    contractAddress: string,
    donorPublicKey: string,
    donorSecret: string,
    amount: number,
    transactionHash: string
  ): Promise<{ transactionHash: string }> {
    try {
      const donorKeypair = Keypair.fromSecret(donorSecret);
      const donorAccount = await this.server.loadAccount(donorPublicKey);
      
      const callData = this.prepareDonateCall(donorPublicKey, amount, transactionHash);

      const transaction = new TransactionBuilder(donorAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation({
          type: 'invoke_contract',
          contract: contractAddress,
          function: 'donate',
          args: callData,
        } as any)
        .addOperation({
          type: 'payment',
          destination: contractAddress,
          amount: amount.toString(),
          asset: Asset.native(),
        } as any)
        .setTimeout(30)
        .build();

      transaction.sign(donorKeypair);
      const result = await this.server.sendTransaction(transaction);

      if (result.successful) {
        return { transactionHash: result.hash };
      } else {
        throw new Error('Donation failed');
      }
    } catch (error) {
      console.error('Donation error:', error);
      throw error;
    }
  }

  async getCampaignInfo(contractAddress: string): Promise<CrowdfundingCampaign> {
    try {
      // For demo purposes, return mock data
      // In production, you would use Soroban RPC to read contract state
      return {
        id: contractAddress,
        title: 'Demo Campaign',
        description: 'A demonstration crowdfunding campaign',
        targetAmount: 1000,
        currentAmount: 250,
        deadline: Date.now() + 86400000, // 24 hours from now
        creator: 'GDEMO...',
        contractAddress,
        isActive: true,
        donors: [],
        milestones: [],
      };
    } catch (error) {
      console.error('Get campaign info error:', error);
      throw error;
    }
  }

  async getDonations(contractAddress: string): Promise<Donor[]> {
    try {
      // For demo purposes, return mock data
      return [
        {
          address: 'GDONOR1...',
          amount: 100,
          timestamp: Date.now() - 3600000,
          transactionHash: 'tx_hash_1',
        },
        {
          address: 'GDONOR2...',
          amount: 150,
          timestamp: Date.now() - 1800000,
          transactionHash: 'tx_hash_2',
        },
      ];
    } catch (error) {
      console.error('Get donations error:', error);
      throw error;
    }
  }

  async getEvents(contractAddress: string): Promise<EventData[]> {
    try {
      // For demo purposes, return mock data
      return [
        {
          type: 'donation',
          data: { amount: 100, donor: 'GDONOR1...' },
          timestamp: Date.now() - 3600000,
        },
        {
          type: 'milestone_reached',
          data: { milestone: 'First Goal', amount: 200 },
          timestamp: Date.now() - 1800000,
        },
      ];
    } catch (error) {
      console.error('Get events error:', error);
      throw error;
    }
  }

  async withdrawFunds(
    contractAddress: string,
    creatorPublicKey: string,
    creatorSecret: string
  ): Promise<{ transactionHash: string }> {
    try {
      const creatorKeypair = Keypair.fromSecret(creatorSecret);
      const creatorAccount = await this.server.loadAccount(creatorPublicKey);

      const transaction = new TransactionBuilder(creatorAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation({
          type: 'invoke_contract',
          contract: contractAddress,
          function: 'withdraw_funds',
          args: [],
        } as any)
        .setTimeout(30)
        .build();

      transaction.sign(creatorKeypair);
      const result = await this.server.sendTransaction(transaction);

      if (result.successful) {
        return { transactionHash: result.hash };
      } else {
        throw new Error('Fund withdrawal failed');
      }
    } catch (error) {
      console.error('Withdraw funds error:', error);
      throw error;
    }
  }

  // Helper methods
  private extractContractAddress(result: any): string {
    // Extract contract address from transaction result
    // This is a placeholder implementation
    return 'CONTRACT_ADDRESS_PLACEHOLDER';
  }

  private prepareInitializeCall(
    title: string,
    description: string,
    creator: string,
    targetAmount: number,
    deadline: number,
    milestones: Milestone[]
  ): any[] {
    // Prepare contract call arguments for initialization
    return [
      { type: 'string', value: title },
      { type: 'string', value: description },
      { type: 'address', value: creator },
      { type: 'i128', value: targetAmount },
      { type: 'u64', value: deadline },
      { type: 'vec', value: milestones.map(m => ({
        title: m.title,
        description: m.description,
        targetAmount: m.targetAmount,
      }))},
    ];
  }

  private prepareDonateCall(donor: string, amount: number, transactionHash: string): any[] {
    return [
      { type: 'address', value: donor },
      { type: 'i128', value: amount },
      { type: 'string', value: transactionHash },
    ];
  }

  // Real-time event listening
  startEventListening(contractAddress: string, callback: (event: EventData) => void): () => void {
    // For demo purposes, simulate events with setInterval
    // In production, you would use Stellar event streaming
    const interval = setInterval(() => {
      const mockEvent: EventData = {
        type: 'donation',
        data: { 
          amount: Math.floor(Math.random() * 100) + 10,
          donor: `GDONOR${Math.floor(Math.random() * 1000)}...`,
        },
        timestamp: Date.now(),
      };
      callback(mockEvent);
    }, 10000); // Every 10 seconds

    // Return cleanup function
    return () => clearInterval(interval);
  }

  // Utility methods for transaction status tracking
  async getTransactionStatus(transactionHash: string): Promise<'pending' | 'success' | 'failed'> {
    try {
      const transaction = await this.server.transactions().transaction(transactionHash).call();
      return transaction.successful ? 'success' : 'failed';
    } catch (error) {
      return 'pending';
    }
  }

  // Get account balance
  async getAccountBalance(publicKey: string): Promise<{ balance: number; asset: string }[]> {
    try {
      const account = await this.server.loadAccount(publicKey);
      return account.balances.map((balance: any) => ({
        balance: parseFloat(balance.balance),
        asset: balance.asset_type === 'native' ? 'XLM' : balance.asset_code,
      }));
    } catch (error) {
      console.error('Get account balance error:', error);
      throw error;
    }
  }
}
