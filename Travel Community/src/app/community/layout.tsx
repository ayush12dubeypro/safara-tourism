import { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Travel Community | SAFARA',
  description: 'Connect, share, and explore together',
};

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-gray-50 min-h-screen text-gray-900 font-sans flex flex-col">
      <header className="sticky top-0 z-50 w-full px-6 py-4 flex justify-between items-center bg-white/80 backdrop-blur-xl border-b border-gray-200">
        <Link href="/" className="text-2xl font-black tracking-tighter text-black">SAFARA</Link>
        <div className="hidden md:flex flex-1 max-w-md mx-8 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search destinations, discussions, travelers..." 
            className="w-full bg-gray-100 border-none rounded-full pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>
        <nav className="flex gap-6 items-center">
          <Link href="/shorts" className="text-sm font-semibold text-gray-500 hover:text-black transition-colors">Shorts</Link>
          <Link href="/community" className="text-sm font-semibold text-black border-b-2 border-black pb-1">Community</Link>
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 text-white flex items-center justify-center font-bold text-xs shadow-md cursor-pointer">
            ME
          </div>
        </nav>
      </header>
      <main className="flex-1 w-full">
        {children}
      </main>
    </div>
  );
}
