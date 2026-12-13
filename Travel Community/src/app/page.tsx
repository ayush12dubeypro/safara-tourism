import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-8">
      <h1 className="text-4xl font-bold mb-4">SAFARA</h1>
      <p className="text-gray-400 mb-8 text-center max-w-md">
        Welcome to SAFARA. This is the main application. 
      </p>
      <div className="flex gap-4">
        <Link href="/shorts" className="bg-white text-black font-semibold px-6 py-3 rounded-full hover:bg-gray-200 transition-colors">
          Open Shorts
        </Link>
        <Link href="/community" className="bg-blue-600 text-white font-semibold px-6 py-3 rounded-full hover:bg-blue-700 transition-colors">
          Open Community
        </Link>
      </div>
    </div>
  );
}
