'use client';

import { useState } from 'react';
import ForumTab from './ForumTab';
import ReviewsTab from './ReviewsTab';
import ConnectTab from './ConnectTab';
import { motion } from 'framer-motion';

export default function CommunityTabs() {
  const [activeTab, setActiveTab] = useState<'forum' | 'reviews' | 'connect'>('forum');

  const tabs = [
    { id: 'forum', label: 'Forum' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'connect', label: 'Connect' },
  ] as const;

  return (
    <div className="flex flex-col gap-8 w-full">
      {/* Tab Navigation */}
      <div className="flex justify-center w-full sticky top-[72px] z-40 py-6 pointer-events-none">
        <div className="flex bg-[rgba(255,255,255,0.94)] backdrop-blur-[12px] border border-[rgba(0,0,0,0.06)] shadow-[0_12px_40px_rgba(0,0,0,0.14)] rounded-[24px] p-1.5 gap-2 overflow-x-auto hide-scrollbar w-full max-w-md mx-auto pointer-events-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 text-center py-2.5 px-4 rounded-full text-sm font-bold capitalize transition-colors ${
                activeTab === tab.id ? 'text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div
                  layoutId="active-tab-bubble"
                  className="absolute inset-0 bg-black rounded-full"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[600px] w-full">
        {activeTab === 'forum' && <ForumTab />}
        {activeTab === 'reviews' && <ReviewsTab />}
        {activeTab === 'connect' && <ConnectTab />}
      </div>
    </div>
  );
}
