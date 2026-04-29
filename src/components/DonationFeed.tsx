'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Heart, TrendingUp, Award, Clock } from 'lucide-react';
import { EventData } from '@/types/stellar';
import { formatDistanceToNow } from 'date-fns';

interface DonationFeedProps {
  events: EventData[];
}

export function DonationFeed({ events }: DonationFeedProps) {
  const getEventIcon = (type: EventData['type']) => {
    switch (type) {
      case 'donation':
        return <Heart className="w-4 h-4 text-pink-400" />;
      case 'milestone_reached':
        return <Award className="w-4 h-4 text-yellow-400" />;
      case 'campaign_completed':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getEventColor = (type: EventData['type']) => {
    switch (type) {
      case 'donation':
        return 'border-pink-500 bg-pink-500 bg-opacity-10';
      case 'milestone_reached':
        return 'border-yellow-500 bg-yellow-500 bg-opacity-10';
      case 'campaign_completed':
        return 'border-green-500 bg-green-500 bg-opacity-10';
      default:
        return 'border-gray-500 bg-gray-500 bg-opacity-10';
    }
  };

  const getEventTitle = (type: EventData['type'], data: any) => {
    switch (type) {
      case 'donation':
        return `New donation of ${data.amount} XLM`;
      case 'milestone_reached':
        return `Milestone reached: ${data.milestone}`;
      case 'campaign_completed':
        return 'Campaign completed successfully!';
      default:
        return 'Event occurred';
    }
  };

  const getEventDescription = (type: EventData['type'], data: any) => {
    switch (type) {
      case 'donation':
        return `From ${data.donor}`;
      case 'milestone_reached':
        return `Target of ${data.amount} XLM achieved`;
      case 'campaign_completed':
        return 'All goals have been met';
      default:
        return '';
    }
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
          <Heart className="w-5 h-5 text-pink-400" />
          <span>Live Activity</span>
        </h3>
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span className="text-xs text-green-400">Live</span>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        <AnimatePresence>
          {events.length === 0 ? (
            <motion.div
              className="text-center py-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <Heart className="w-12 h-12 text-gray-500 mx-auto mb-4" />
              <p className="text-gray-400">No activity yet. Be the first to donate!</p>
            </motion.div>
          ) : (
            events.map((event, index) => (
              <motion.div
                key={`${event.timestamp}-${index}`}
                className={`glass-dark rounded-xl p-4 border-l-4 ${getEventColor(event.type)}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    {getEventIcon(event.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-white font-medium text-sm">
                      {getEventTitle(event.type, event.data)}
                    </h4>
                    <p className="text-gray-400 text-xs mt-1">
                      {getEventDescription(event.type, event.data)}
                    </p>
                    <p className="text-gray-500 text-xs mt-2">
                      {formatDistanceToNow(event.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {events.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-700">
          <p className="text-center text-gray-400 text-sm">
            Showing latest {events.length} activities
          </p>
        </div>
      )}
    </motion.div>
  );
}
