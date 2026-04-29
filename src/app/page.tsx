'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { WalletConnect } from '@/components/WalletConnect';
import { CampaignCard } from '@/components/CampaignCard';
import { DonationFeed } from '@/components/DonationFeed';
import { TransactionStatus } from '@/components/TransactionStatus';
import { useWalletContext } from '@/components/WalletProvider';
import { CrowdfundingCampaign, EventData } from '@/types/stellar';
import { RealContractService } from '@/lib/contract-service-real';
import { formatDistanceToNow } from 'date-fns';

export default function Home() {
  const { isConnected, wallet, transactions } = useWalletContext();
  const [campaign, setCampaign] = useState<CrowdfundingCampaign | null>(null);
  const [events, setEvents] = useState<EventData[]>([]);
  const [contractService] = useState(() => new RealContractService('testnet'));

  useEffect(() => {
    // Load campaign data
    const loadCampaign = async () => {
      try {
        const campaignData = await contractService.getCampaignInfo('GDRBBVC6BO2HH2CMVOBISUABECUFIJNEMYDZPC3M6QH5Y52M3TQWAY6Q');
        setCampaign(campaignData);
      } catch (error) {
        console.error('Failed to load campaign:', error);
      }
    };

    // Load events
    const loadEvents = async () => {
      try {
        const eventData = await contractService.getEvents('GDRBBVC6BO2HH2CMVOBISUABECUFIJNEMYDZPC3M6QH5Y52M3TQWAY6Q');
        setEvents(eventData);
      } catch (error) {
        console.error('Failed to load events:', error);
      }
    };

    // Set up real-time event listening
    const setupEventListening = async () => {
      try {
        await contractService.listenForEvents('GDRBBVC6BO2HH2CMVOBISUABECUFIJNEMYDZPC3M6QH5Y52M3TQWAY6Q', (newEvent: EventData) => {
          setEvents(prev => [newEvent, ...prev].slice(0, 10)); // Keep only latest 10 events
        });
      } catch (error) {
        console.error('Failed to set up event listening:', error);
      }
    };

    if (isConnected) {
      loadCampaign();
      loadEvents();
      setupEventListening();
    }
  }, [isConnected, contractService]);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <motion.header 
        className="text-center mb-12"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-6xl font-bold text-white mb-4 animate-float">
          StellarFundFlow
        </h1>
        <p className="text-xl text-purple-200 mb-8">
          Next-Generation Crowdfunding on Stellar
        </p>
        <WalletConnect />
      </motion.header>

      {/* Main Content */}
      {isConnected && campaign ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Campaign Card */}
          <motion.div 
            className="lg:col-span-2"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <CampaignCard campaign={campaign} />
          </motion.div>

          {/* Sidebar */}
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {/* Transaction Status */}
            {transactions.length > 0 && (
              <TransactionStatus transactions={transactions} />
            )}

            {/* Live Donation Feed */}
            <DonationFeed events={events} />
          </motion.div>
        </div>
      ) : (
        <motion.div 
          className="text-center py-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div className="glass rounded-2xl p-12 max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-4">
              Welcome to StellarFundFlow
            </h2>
            <p className="text-purple-200 mb-8">
              Connect your wallet to start exploring crowdfunding campaigns with real-time updates and multi-wallet support.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Multi-Wallet Support</h3>
                <p className="text-purple-200 text-sm">
                  Connect with Freighter, xBull, Albedo, and more
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Real-Time Updates</h3>
                <p className="text-purple-200 text-sm">
                  Live donation tracking and instant notifications
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Smart Contract Security</h3>
                <p className="text-purple-200 text-sm">
                  Escrow system with milestone-based releases
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
