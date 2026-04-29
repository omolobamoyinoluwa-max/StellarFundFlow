'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, X, CheckCircle, AlertCircle } from 'lucide-react';
import { useWalletContext } from '@/components/WalletProvider';

export function WalletConnect() {
  const { 
    isConnected, 
    wallet, 
    isConnecting, 
    availableWallets, 
    connectWallet, 
    disconnectWallet 
  } = useWalletContext();
  
  const [showWalletModal, setShowWalletModal] = useState(false);

  if (isConnected && wallet) {
    return (
      <motion.div 
        className="glass rounded-xl p-4 inline-flex items-center space-x-4"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center space-x-3">
          <CheckCircle className="w-5 h-5 text-green-400" />
          <span className="text-white font-medium">
            {wallet.name}
          </span>
          <span className="text-purple-300 text-sm">
            {wallet.publicKey.slice(0, 6)}...{wallet.publicKey.slice(-4)}
          </span>
        </div>
        
        <motion.button
          onClick={() => disconnectWallet()}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Disconnect
        </motion.button>
      </motion.div>
    );
  }

  return (
    <>
      <motion.button
        onClick={() => setShowWalletModal(true)}
        className="glass px-8 py-4 rounded-xl text-white font-semibold hover:bg-white hover:bg-opacity-20 transition-all"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        disabled={isConnecting}
      >
        {isConnecting ? (
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Connecting...</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <Wallet className="w-5 h-5" />
            <span>Connect Wallet</span>
          </div>
        )}
      </motion.button>

      <AnimatePresence>
        {showWalletModal && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowWalletModal(false)}
          >
            <motion.div
              className="glass-dark rounded-2xl p-6 max-w-md w-full"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Select Wallet</h2>
                <button
                  onClick={() => setShowWalletModal(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-3">
                {availableWallets.map((availableWallet) => (
                  <motion.button
                    key={availableWallet.name}
                    onClick={() => {
                      connectWallet(availableWallet.name.toLowerCase());
                      setShowWalletModal(false);
                    }}
                    className="w-full glass rounded-xl p-4 flex items-center space-x-4 hover:bg-white hover:bg-opacity-10 transition-all"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={isConnecting}
                  >
                    <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                      <Wallet className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="text-white font-semibold">{availableWallet.name}</h3>
                      <p className="text-purple-300 text-sm">Connect your {availableWallet.name} wallet</p>
                    </div>
                  </motion.button>
                ))}

                {availableWallets.length === 0 && (
                  <div className="text-center py-8">
                    <AlertCircle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
                    <p className="text-purple-200">
                      No wallets detected. Please install a Stellar wallet extension.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-gray-700">
                <p className="text-purple-300 text-sm text-center">
                  By connecting a wallet, you agree to the Terms of Service and Privacy Policy
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
