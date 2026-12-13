'use client';

import { useState } from 'react';
import { X, Star } from 'lucide-react';
import { communityService } from '../services/community.service';

export default function ReviewForm({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [destination, setDestination] = useState('');
  const [overallRating, setOverallRating] = useState(0);
  const [safetyRating, setSafetyRating] = useState(0);
  const [travelType, setTravelType] = useState('Solo');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content || !destination || overallRating === 0) return;
    setIsSubmitting(true);
    
    await new Promise(resolve => setTimeout(resolve, 800)); // simulate network delay

    await communityService.createReview({
      title,
      content,
      destinationId: `dest-${destination.toLowerCase()}`,
      overallRating,
      safetyRating: safetyRating || undefined,
      travelType,
      travelTips: [],
      dateVisited: new Date().toISOString().split('T')[0],
      images: []
    });

    setIsSubmitting(false);
    onSuccess();
  };

  const renderStars = (rating: number, setRating: (val: number) => void) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button 
            key={star} 
            type="button" 
            onClick={() => setRating(star)}
            className="focus:outline-none"
          >
            <Star className={`w-6 h-6 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-600'}`} />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white border border-gray-100 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] shadow-2xl">
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-xl font-black text-gray-900">Write Review</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-full p-2 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5 overflow-y-auto">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Destination <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="E.g., Tokyo, Japan"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Title <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summary of your experience"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              required
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-6 my-2">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-gray-900">Overall Rating <span className="text-red-500">*</span></label>
              {renderStars(overallRating, setOverallRating)}
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-gray-900">Safety Rating</label>
              {renderStars(safetyRating, setSafetyRating)}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Travel Type</label>
            <select 
              value={travelType}
              onChange={(e) => setTravelType(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            >
              <option>Solo</option>
              <option>Couple</option>
              <option>Family</option>
              <option>Friends</option>
              <option>Business</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Review <span className="text-red-500">*</span></label>
            <textarea 
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share details of your experience..."
              rows={4}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow resize-none"
              required
            />
          </div>
          
          <div className="flex justify-end gap-3 mt-4 pt-6 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-6 py-3 text-sm font-bold text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={!title || !content || !destination || overallRating === 0 || isSubmitting}
              className="bg-black text-white font-bold rounded-xl px-8 py-3 text-sm disabled:opacity-50 hover:bg-gray-800 transition-colors shadow-md"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
