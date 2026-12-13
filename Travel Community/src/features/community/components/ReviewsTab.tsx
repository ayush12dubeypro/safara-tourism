'use client';

import { useEffect, useState } from 'react';
import { Plus, Star, ThumbsUp, MapPin } from 'lucide-react';
import { CommunityReview } from '../types/community.types';
import { communityService } from '../services/community.service';
import { formatDistanceToNow } from 'date-fns';
import ReviewForm from './ReviewForm';

export default function ReviewsTab() {
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const loadReviews = async () => {
    const data = await communityService.getReviews();
    setReviews(data);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadReviews();
  }, []);

  const filteredReviews = reviews.filter(rev => {
    return rev.title.toLowerCase().includes(search.toLowerCase()) || rev.content.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center bg-white border border-gray-100 rounded-3xl p-4 shadow-sm">
        <input 
          type="text" 
          placeholder="Filter reviews by destination or keyword..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm bg-gray-50 border-none rounded-full px-4 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button 
          onClick={() => setShowForm(true)}
          className="hidden md:flex items-center gap-2 bg-black text-white font-bold rounded-full px-6 py-2.5 text-sm shadow-md hover:bg-gray-800 transition-colors"
        >
          <Plus className="w-4 h-4" /> Write Review
        </button>
      </div>

      {showForm && (
        <ReviewForm 
          onClose={() => setShowForm(false)} 
          onSuccess={() => {
            setShowForm(false);
            loadReviews();
          }} 
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredReviews.length === 0 ? (
          <div className="col-span-full text-center text-gray-500 py-16 bg-white rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-2">No reviews found.</h3>
            <p className="text-sm">Be the first to share your experience!</p>
          </div>
        ) : (
          filteredReviews.map(review => <ReviewCard key={review.id} review={review} onUpdate={loadReviews} />)
        )}
      </div>

      {/* Mobile FAB */}
      <div className="md:hidden fixed bottom-24 right-4 z-50">
        <button 
          onClick={() => setShowForm(true)}
          className="w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-105 transition-transform"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

function ReviewCard({ review, onUpdate }: { review: CommunityReview, onUpdate: () => void }) {
  const handleHelpful = async () => {
    await communityService.markReviewHelpful(review.id);
    onUpdate();
  };

  const destName = review.destinationId.replace('dest-', '').replace(/^\w/, c => c.toUpperCase());

  return (
    <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow flex flex-col cursor-pointer group">
      {/* Review Image Header */}
      <div className="h-48 bg-gray-200 relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={['Goa', 'Bali', 'Manali', 'Japan', 'Kerala'].includes(destName) ? `/destinations/${destName}.png` : '/destinations/Goa.png'} alt={destName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <div className="flex items-center gap-1 text-sm font-semibold mb-1 text-blue-200 drop-shadow-md">
            <MapPin className="w-4 h-4" /> {destName}
          </div>
          <h3 className="text-xl font-bold leading-tight drop-shadow-md">{review.title}</h3>
        </div>
        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md rounded-full px-3 py-1 flex items-center gap-1 shadow-lg">
          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
          <span className="font-bold text-gray-900 text-sm">{review.overallRating.toFixed(1)}</span>
        </div>
      </div>
      
      <div className="p-5 flex flex-col gap-4 flex-1">
        <p className="text-sm text-gray-600 line-clamp-3">{review.content}</p>

        {review.travelTips && review.travelTips.length > 0 && (
          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100/50 mt-auto">
            <h4 className="text-xs font-bold text-amber-800 mb-2 uppercase tracking-widest">Travel Tips</h4>
            <ul className="list-disc pl-4 flex flex-col gap-1">
              {review.travelTips.map((tip, idx) => (
                <li key={idx} className="text-sm text-amber-900/80 leading-snug">{tip}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 bg-gray-50 p-3 rounded-2xl">
          {review.safetyRating && <div>Safety: <span className="text-gray-900 font-bold">{review.safetyRating}/5</span></div>}
          {review.valueRating && <div>Value: <span className="text-gray-900 font-bold">{review.valueRating}/5</span></div>}
          {review.cleanlinessRating && <div>Clean: <span className="text-gray-900 font-bold">{review.cleanlinessRating}/5</span></div>}
          <div>Type: <span className="text-gray-900 font-bold capitalize">{review.travelType}</span></div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          <div className="flex flex-col text-xs text-gray-400">
            <span className="font-semibold text-gray-900">@{review.authorId}</span>
            <span>{formatDistanceToNow(new Date(review.createdAt))} ago</span>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); handleHelpful(); }} 
            className={`flex items-center gap-1.5 text-sm font-bold transition-colors px-3 py-1.5 rounded-full ${review.markedHelpfulByCurrentUser ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
          >
            <ThumbsUp className={`w-4 h-4 ${review.markedHelpfulByCurrentUser ? 'fill-current' : ''}`} /> Helpful ({review.helpfulCount})
          </button>
        </div>
      </div>
    </div>
  );
}
