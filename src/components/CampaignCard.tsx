'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Target, 
  Clock, 
  Users, 
  TrendingUp, 
  Gift, 
  Calendar,
  DollarSign,
  ChevronRight
} from 'lucide-react';
import { CrowdfundingCampaign, Milestone } from '@/types/stellar';
import { useWalletContext } from '@/components/WalletProvider';
import { RealContractService } from '@/lib/contract-service-real';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

interface CampaignCardProps {
  campaign: CrowdfundingCampaign;
}

export function CampaignCard({ campaign }: CampaignCardProps) {
  const { sendTransaction, wallet, trackTransactionStatus } = useWalletContext();
  const [contractService] = useState(() => new RealContractService('testnet'));
  const [donationAmount, setDonationAmount] = useState('');
  const [isDonating, setIsDonating] = useState(false);
  const [showMilestones, setShowMilestones] = useState(false);

  const progress = (campaign.currentAmount / campaign.targetAmount) * 100;
  const isDeadlinePassed = Date.now() > campaign.deadline;
  const timeRemaining = formatDistanceToNow(campaign.deadline, { addSuffix: true });

  const handleDonate = async () => {
    if (!donationAmount || !wallet) return;

    setIsDonating(true);
    try {
      // Use real contract service for donation
      const result = await contractService.donate(
        campaign.contractAddress,
        wallet.publicKey,
        '', // Secret key would be handled by wallet service
        parseFloat(donationAmount)
      );
      
      // Track transaction status
      if (result.transactionHash) {
        await trackTransactionStatus(result.transactionHash);
      }
      
      toast.success(`Donation of ${donationAmount} XLM sent successfully!`);
      setDonationAmount('');
    } catch (error) {
      console.error('Donation failed:', error);
      toast.error('Donation failed. Please try again.');
    } finally {
      setIsDonating(false);
    }
  };

  return (
    <motion.div 
      className="glass rounded-2xl p-8 space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Campaign Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">{campaign.title}</h2>
            <p className="text-purple-200 text-lg">{campaign.description}</p>
          </div>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            campaign.isActive 
              ? 'bg-green-600 text-white' 
              : 'bg-gray-600 text-gray-300'
          }`}>
            {campaign.isActive ? 'Active' : 'Inactive'}
          </div>
        </div>

        {/* Campaign Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-dark rounded-xl p-4">
            <div className="flex items-center space-x-2 text-purple-400 mb-1">
              <Target className="w-4 h-4" />
              <span className="text-sm">Goal</span>
            </div>
            <p className="text-xl font-bold text-white">{campaign.targetAmount} XLM</p>
          </div>

          <div className="glass-dark rounded-xl p-4">
            <div className="flex items-center space-x-2 text-green-400 mb-1">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">Raised</span>
            </div>
            <p className="text-xl font-bold text-white">{campaign.currentAmount} XLM</p>
          </div>

          <div className="glass-dark rounded-xl p-4">
            <div className="flex items-center space-x-2 text-blue-400 mb-1">
              <Users className="w-4 h-4" />
              <span className="text-sm">Donors</span>
            </div>
            <p className="text-xl font-bold text-white">{campaign.donors.length}</p>
          </div>

          <div className="glass-dark rounded-xl p-4">
            <div className="flex items-center space-x-2 text-yellow-400 mb-1">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Time Left</span>
            </div>
            <p className="text-sm font-bold text-white">{timeRemaining}</p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-purple-200">
          <span>{progress.toFixed(1)}% Funded</span>
          <span>{campaign.currentAmount} / {campaign.targetAmount} XLM</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
          <motion.div 
            className="progress-fill h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Donation Form */}
      {campaign.isActive && !isDeadlinePassed && (
        <div className="glass-dark rounded-xl p-6 space-y-4">
          <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
            <Gift className="w-5 h-5 text-purple-400" />
            <span>Make a Donation</span>
          </h3>
          
          <div className="flex space-x-3">
            <input
              type="number"
              value={donationAmount}
              onChange={(e) => setDonationAmount(e.target.value)}
              placeholder="Amount in XLM"
              className="flex-1 bg-gray-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
              min="1"
              step="0.1"
            />
            <motion.button
              onClick={handleDonate}
              disabled={!donationAmount || isDonating}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-xl font-semibold transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {isDonating ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Donating...</span>
                </div>
              ) : (
                'Donate'
              )}
            </motion.button>
          </div>

          <div className="flex space-x-2">
            {[10, 25, 50, 100].map((amount) => (
              <button
                key={amount}
                onClick={() => setDonationAmount(amount.toString())}
                className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-purple-300 rounded-lg text-sm transition-colors"
              >
                {amount} XLM
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Milestones */}
      <div className="space-y-4">
        <motion.button
          onClick={() => setShowMilestones(!showMilestones)}
          className="flex items-center justify-between w-full text-left"
          whileHover={{ scale: 1.02 }}
        >
          <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-purple-400" />
            <span>Milestones</span>
          </h3>
          <ChevronRight 
            className={`w-5 h-5 text-purple-400 transition-transform ${
              showMilestones ? 'rotate-90' : ''
            }`}
          />
        </motion.button>

        <AnimatePresence>
          {showMilestones && (
            <motion.div
              className="space-y-3"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {campaign.milestones.map((milestone, index) => (
                <div
                  key={milestone.id}
                  className={`glass-dark rounded-xl p-4 border-l-4 ${
                    milestone.isCompleted 
                      ? 'border-green-500' 
                      : 'border-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-white font-semibold">{milestone.title}</h4>
                      <p className="text-purple-300 text-sm">{milestone.description}</p>
                      <p className="text-purple-400 text-sm mt-1">
                        Target: {milestone.targetAmount} XLM
                      </p>
                    </div>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      milestone.isCompleted 
                        ? 'bg-green-600' 
                        : 'bg-gray-600'
                    }`}>
                      {milestone.isCompleted && (
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
