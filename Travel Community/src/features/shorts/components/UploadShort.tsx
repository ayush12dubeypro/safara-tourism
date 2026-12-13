'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { CURRENT_USER } from '../services/current-user.service';
import { Destination } from '../types/shorts.types';

export default function UploadShort({ onClose, onUploadComplete }: { onClose: () => void, onUploadComplete: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [destination, setDestination] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.type.startsWith('video/')) {
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      alert("Please select a valid video file.");
    }
  };

  const handleUpload = async () => {
    if (!file || !caption) return;
    setIsUploading(true);
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // In local dev, we might use Blob URL or FileReader for persistence.
    // For simplicity, we just use the preview URL as the stored URL (won't persist across hard reloads, but works for demo)
    
    const db = await import('../services/idb').then(m => m.getDB());
    if (db) {
      const destId = destination ? `dest-${Date.now()}` : undefined;
      let destObj: Destination | undefined;
      
      if (destination) {
        destObj = {
          id: destId!,
          name: destination,
          country: 'Unknown'
        };
        await db.put('destinations', destObj);
      }

      await db.put('shorts', {
        id: `short-${Date.now()}`,
        creatorId: CURRENT_USER.id,
        videoUrl: previewUrl || '',
        audioMode: 'original',
        caption,
        hashtags: ['#travel'],
        category: 'Travel',
        likesCount: 0,
        commentsCount: 0,
        savesCount: 0,
        sharesCount: 0,
        likedByCurrentUser: false,
        savedByCurrentUser: false,
        createdAt: new Date().toISOString(),
        destination: destObj
      });
    }

    setIsUploading(false);
    onUploadComplete();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col pointer-events-auto">
      <div className="flex justify-between items-center p-4 border-b border-gray-800">
        <h2 className="text-white font-semibold">New Short</h2>
        <button onClick={onClose} className="text-white"><X /></button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 text-white">
        {!previewUrl ? (
          <label className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:bg-gray-900 transition-colors">
            <span className="text-gray-400">Select Video</span>
            <input type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
          </label>
        ) : (
          <div className="relative h-64 bg-gray-900 rounded-lg overflow-hidden">
            <video src={previewUrl} className="w-full h-full object-contain" autoPlay muted loop />
            <button 
              onClick={() => { setFile(null); setPreviewUrl(null); }}
              className="absolute top-2 right-2 bg-black/50 p-1 rounded-full text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        
        <div className="flex flex-col gap-2">
          <label className="text-sm text-gray-400">Caption</label>
          <textarea 
            className="bg-gray-900 border border-gray-700 rounded-lg p-3 text-white placeholder-gray-500 focus:outline-none focus:border-white"
            placeholder="Write a caption..."
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-gray-400">Destination (optional)</label>
          <input 
            type="text"
            className="bg-gray-900 border border-gray-700 rounded-lg p-3 text-white placeholder-gray-500 focus:outline-none focus:border-white"
            placeholder="e.g. Manali, India"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
        </div>

        <button 
          onClick={handleUpload}
          disabled={!file || !caption || isUploading}
          className="mt-4 bg-white text-black font-semibold rounded-lg py-3 px-4 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isUploading ? 'Publishing...' : 'Publish'}
        </button>
      </div>
    </div>
  );
}
