'use client';

import { useEffect, useState } from 'react';
import { Plus, Heart, MessageSquare, Share, MapPin, Compass } from 'lucide-react';
import { CommunityPost } from '../types/community.types';
import { communityService } from '../services/community.service';
import { formatDistanceToNow } from 'date-fns';
import ForumPostComposer from './ForumPostComposer';
import PostDetailsModal from './PostDetailsModal';

export default function ForumTab() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [category, setCategory] = useState('All Categories');
  const [search, setSearch] = useState('');
  const [showComposer, setShowComposer] = useState(false);

  const loadPosts = async () => {
    const data = await communityService.getPosts();
    setPosts(data);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPosts();
  }, []);

  const filteredPosts = posts.filter(post => {
    const matchesCategory = category === 'All Categories' || post.category === category;
    const matchesSearch = post.title.toLowerCase().includes(search.toLowerCase()) || 
                          post.content.toLowerCase().includes(search.toLowerCase()) ||
                          post.destinationId?.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories = ['All Categories', 'Questions', 'Safety', 'Destinations', 'Tips', 'Food'];

  return (
    <div className="flex flex-col lg:flex-row gap-8 w-full items-start">
      {/* Main Feed */}
      <div className="flex-1 flex flex-col gap-6 w-full">
        {/* Feed Controls */}
        <div className="flex flex-col gap-4 w-full bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
          <input 
            type="text" 
            placeholder="Search discussions, destinations, or keywords..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-50 border-none rounded-full px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1 w-full max-w-full">
            {categories.map(c => (
              <button 
                key={c}
                onClick={() => setCategory(c)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-colors border ${
                  category === c 
                    ? 'bg-black text-white border-black' 
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {filteredPosts.length === 0 ? (
            <div className="text-center text-gray-500 py-16 bg-white rounded-3xl border border-gray-100 shadow-sm flex flex-col items-center">
              <Compass className="w-12 h-12 text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">No discussions found</h3>
              <p className="text-sm text-gray-500 mb-6">Start the conversation with other travelers.</p>
              <button 
                onClick={() => setShowComposer(true)}
                className="bg-black text-white px-6 py-2.5 rounded-full font-semibold shadow-md hover:bg-gray-800 transition-colors"
              >
                Create Post
              </button>
            </div>
          ) : (
            filteredPosts.map(post => <ForumPostCard key={post.id} post={post} onUpdate={loadPosts} />)
          )}
        </div>
      </div>

      {/* Sidebar Desktop */}
      <div className="hidden lg:flex w-80 flex-col gap-6 sticky top-32">
        <button 
          onClick={() => setShowComposer(true)}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold rounded-2xl px-4 py-4 text-sm shadow-lg shadow-blue-500/20 transition-all transform hover:scale-[1.02]"
        >
          <Plus className="w-5 h-5" /> Start Discussion
        </button>

        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            Trending Destinations
          </h3>
          <div className="flex flex-col gap-3">
            {['Goa', 'Bali', 'Manali', 'Japan', 'Kerala'].map((dest, i) => (
              <div key={dest} className="flex items-center gap-3 cursor-pointer group">
                <div className="w-10 h-10 rounded-xl bg-gray-100 overflow-hidden relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/destinations/${dest}.png`} alt={dest} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-gray-900 group-hover:text-blue-600 transition-colors">{dest}</div>
                  <div className="text-xs text-gray-500">{120 - i * 15} discussions</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showComposer && (
        <ForumPostComposer 
          onClose={() => setShowComposer(false)} 
          onSuccess={() => {
            setShowComposer(false);
            loadPosts();
          }} 
        />
      )}
      
      {/* Mobile Floating Action Button */}
      <div className="lg:hidden fixed bottom-24 right-4 z-50">
        <button 
          onClick={() => setShowComposer(true)}
          className="w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-105 transition-transform"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

function ForumPostCard({ post, onUpdate }: { post: CommunityPost, onUpdate: () => void }) {
  const [showDetails, setShowDetails] = useState(false);

  const handleLike = async () => {
    await communityService.likePost(post.id);
    onUpdate();
  };

  return (
    <>
      <div 
        onClick={() => setShowDetails(true)}
        className="bg-white border border-gray-100 rounded-3xl p-6 flex flex-col gap-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
      >
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorId}`} alt="avatar" className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-gray-900 text-sm">@{post.authorId}</span>
              <span className="text-xs text-gray-500">{formatDistanceToNow(new Date(post.createdAt))} ago</span>
            </div>
          </div>
          <span className="text-xs font-bold bg-blue-50 text-blue-700 px-3 py-1 rounded-full uppercase tracking-wider">{post.category}</span>
        </div>
        
        {/* Content */}
        <div className="flex flex-col gap-2">
          <h3 className="text-xl font-bold text-gray-900 leading-tight">{post.title}</h3>
          {post.destinationId && (
            <div className="flex items-center gap-1 text-sm font-semibold text-blue-600 mb-1">
              <MapPin className="w-4 h-4" /> {post.destinationId.replace('dest-', '').replace(/^\w/, c => c.toUpperCase())}
            </div>
          )}
          <p className="text-gray-600 leading-relaxed text-sm md:text-base">{post.content}</p>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-6 mt-2 pt-4 border-t border-gray-100 text-gray-500 font-medium">
          <button onClick={(e) => { e.stopPropagation(); handleLike(); }} className={`flex items-center gap-2 hover:text-pink-600 transition-colors ${post.likedByCurrentUser ? 'text-pink-600' : ''}`}>
            <Heart className={`w-5 h-5 ${post.likedByCurrentUser ? 'fill-current' : ''}`} /> {post.likesCount}
          </button>
          <button className="flex items-center gap-2 hover:text-blue-600 transition-colors">
            <MessageSquare className="w-5 h-5" /> {post.commentsCount}
          </button>
          <button 
            onClick={async (e) => {
              e.stopPropagation();
              if (navigator.share) {
                try {
                  await navigator.share({
                    title: post.title,
                    text: `Check out this discussion on SAFARA: ${post.title}`,
                    url: window.location.href,
                  });
                } catch (err) {
                  console.log("Share cancelled or failed", err);
                }
              } else {
                alert("Sharing is not supported on this browser.");
              }
            }} 
            className="flex items-center gap-2 ml-auto hover:text-gray-900 transition-colors"
          >
            <Share className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      {showDetails && (
        <PostDetailsModal 
          post={post} 
          onClose={() => setShowDetails(false)} 
          onUpdate={() => {
            onUpdate();
            // Note: In a real app we'd also update the modal's internal post state if needed.
          }} 
        />
      )}
    </>
  );
}
