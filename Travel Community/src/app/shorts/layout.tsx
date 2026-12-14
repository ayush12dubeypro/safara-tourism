import { Metadata } from 'next';
import Link from 'next/link';
import { X } from 'lucide-react';

export const metadata: Metadata = {
  title: 'SAFARA Shorts',
  description: 'Vertical travel short videos',
};

export default function ShortsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-black min-h-screen text-white overflow-hidden">
      {/* A simple header placeholder if needed */}
      <header className="absolute top-0 w-full z-30 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent pointer-events-none">
        <Link href="/community" className="text-xl font-bold tracking-tight text-white hover:opacity-80 transition-opacity pointer-events-auto">
          SAFARA
        </Link>
        <Link href="/community" className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors pointer-events-auto">
          <X className="w-5 h-5 text-white" />
        </Link>
      </header>
      <main className="h-[100dvh] w-full max-w-md mx-auto sm:border-x sm:border-gray-800 relative bg-black">
        {children}
      </main>
    </div>
  );
}
