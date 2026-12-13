'use client';

import { useEffect, useState } from 'react';
import { X, Send } from 'lucide-react';
import { Comment, TravelShort } from '../types/shorts.types';
import { shortsService } from '../services/shorts.service';

export default function CommentsSheet({ short, onClose }: { short: TravelShort, onClose: () => void }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    async function fetchComments() {
      const data = await shortsService.getComments(short.id);
      setComments(data);
    }
    fetchComments();
  }, [short.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    const comment = await shortsService.addComment(short.id, newComment);
    if (comment) {
      setComments([comment, ...comments]);
      setNewComment('');
    }
  };

  return (
    <div className="absolute inset-x-0 bottom-0 top-[30%] bg-gray-900 rounded-t-2xl z-40 flex flex-col pointer-events-auto border-t border-gray-700 shadow-2xl transition-transform transform translate-y-0">
      <div className="flex justify-between items-center p-4 border-b border-gray-800">
        <h3 className="text-white font-semibold">{short.commentsCount} Comments</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {comments.length === 0 ? (
          <p className="text-center text-gray-500 mt-4 text-sm">No comments yet. Be the first to comment!</p>
        ) : (
          comments.map(c => (
            <div key={c.id} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0"></div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-gray-400">@user</span>
                <span className="text-sm text-white">{c.text}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-gray-800">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input 
            type="text" 
            placeholder="Add comment..." 
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="flex-1 bg-gray-800 border-none rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-gray-600"
          />
          <button type="submit" disabled={!newComment.trim()} className="text-blue-500 disabled:opacity-50 p-2">
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
