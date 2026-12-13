'use client';

import { useEffect, useState } from 'react';
import { seedDatabase } from '@/features/shorts/services/seed.service';
import ShortsFeed from '@/features/shorts/components/ShortsFeed';

export default function ShortsPage() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        await seedDatabase();
        setIsReady(true);
      } catch (err) {
        console.error("Failed to seed db", err);
      }
    }
    init();
  }, []);

  if (!isReady) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  return <ShortsFeed />;
}
