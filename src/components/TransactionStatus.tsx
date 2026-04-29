'use client';

import { motion } from 'framer-motion';
import { TransactionStatus as TransactionStatusType } from '@/types/stellar';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  ExternalLink,
  Loader2
} from 'lucide-react';

interface TransactionStatusProps {
  transactions: TransactionStatusType[];
}

export function TransactionStatus({ transactions }: TransactionStatusProps) {
  const getStatusIcon = (status: TransactionStatusType['status']) => {
    switch (status) {
      case 'pending':
        return <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: TransactionStatusType['status']) => {
    switch (status) {
      case 'pending':
        return 'border-yellow-500 bg-yellow-500 bg-opacity-10';
      case 'success':
        return 'border-green-500 bg-green-500 bg-opacity-10';
      case 'failed':
        return 'border-red-500 bg-red-500 bg-opacity-10';
      default:
        return 'border-gray-500 bg-gray-500 bg-opacity-10';
    }
  };

  const getStatusText = (status: TransactionStatusType['status']) => {
    switch (status) {
      case 'pending':
        return 'Processing';
      case 'success':
        return 'Completed';
      case 'failed':
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getExplorerUrl = (hash?: string) => {
    if (!hash) return '#';
    return `https://stellar.expert/explorer/testnet/tx/${hash}`;
  };

  return (
    <motion.div 
      className="glass rounded-2xl p-6"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
          <Clock className="w-5 h-5 text-blue-400" />
          <span>Transactions</span>
        </h3>
        <div className="text-xs text-gray-400">
          {transactions.length} recent
        </div>
      </div>

      <div className="space-y-3 max-h-64 overflow-y-auto">
        {transactions.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400 text-sm">No transactions yet</p>
          </div>
        ) : (
          transactions.map((transaction, index) => (
            <motion.div
              key={transaction.id}
              className={`glass-dark rounded-xl p-4 border-l-4 ${getStatusColor(transaction.status)}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    {getStatusIcon(transaction.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="text-white font-medium text-sm">
                        {getStatusText(transaction.status)}
                      </h4>
                      {transaction.amount && (
                        <span className="text-purple-400 text-sm font-medium">
                          {transaction.amount} XLM
                        </span>
                      )}
                    </div>
                    {transaction.from && (
                      <p className="text-gray-400 text-xs mt-1">
                        From: {formatAddress(transaction.from)}
                      </p>
                    )}
                    <p className="text-gray-500 text-xs mt-2">
                      {new Date(transaction.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                
                {transaction.hash && (
                  <a
                    href={getExplorerUrl(transaction.hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-400 hover:text-purple-300 transition-colors"
                    title="View on Stellar Explorer"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {transactions.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-700">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                <span className="text-gray-400">Pending</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span className="text-gray-400">Success</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                <span className="text-gray-400">Failed</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
