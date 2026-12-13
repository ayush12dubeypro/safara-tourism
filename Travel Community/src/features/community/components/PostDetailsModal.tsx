'use client';

import { useState, useEffect } from 'react';
import { X, Heart, MessageSquare, Send } from 'lucide-react';
import { CommunityPost } from '../types/community.types';
import { communityService } from '../services/community.service';
import { shortsService } from '../../shorts/services/shorts.service';
import { Comment } from '../../shorts/types/shorts.types';
import { formatDistanceToNow } from 'date-fns';

export default function PostDetailsModal({ post, onClose, onUpdate }: { post: CommunityPost, onClose: () => void, onUpdate: () => void }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadComments = async () => {
    const data = await shortsService.getComments(post.id);
    setComments(data);
  };

  useEffect(() => {
    let cancelled = false;
    void shortsService.getComments(post.id).then((data) => {
      if (!cancelled) setComments(data);
    });
    return () => {
      cancelled = true;
    };
  }, [post.id]);

  const handleLike = async () => {
    await communityService.likePost(post.id);
    onUpdate();
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    
    setIsSubmitting(true);
    await shortsService.addComment(post.id, newComment);
    setNewComment('');
    await loadComments();
    setIsSubmitting(false);
    onUpdate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white border border-gray-100 rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col h-[85vh] shadow-2xl">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-100 flex-shrink-0">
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
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-full p-2 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold bg-blue-50 text-blue-700 px-3 py-1 rounded-full uppercase tracking-wider w-fit">{post.category}</span>
            <h2 className="text-2xl font-black text-gray-900 leading-tight">{post.title}</h2>
            {post.destinationId && (
              <div className="font-semibold text-blue-600 text-sm">
                📍 {post.destinationId.replace('dest-', '').replace(/^\w/, c => c.toUpperCase())}
              </div>
            )}
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{post.content}</p>
          </div>

          <div className="flex items-center gap-6 py-4 border-y border-gray-100 text-gray-500 font-medium">
            <button onClick={handleLike} className={`flex items-center gap-2 hover:text-pink-600 transition-colors ${post.likedByCurrentUser ? 'text-pink-600' : ''}`}>
              <Heart className={`w-5 h-5 ${post.likedByCurrentUser ? 'fill-current' : ''}`} /> {post.likesCount}
            </button>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" /> {post.commentsCount}
            </div>
          </div>

          {/* Comments Section */}
          <div className="flex flex-col gap-4">
            <h3 className="font-bold text-gray-900">Comments ({comments.length})</h3>
            {comments.length === 0 ? (
              <div className="text-center text-gray-400 py-6 text-sm">No comments yet. Be the first!</div>
            ) : (
              comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${c.userId}`} alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex flex-col bg-gray-50 rounded-2xl px-4 py-3 flex-1">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-gray-900 text-sm">@{c.userId}</span>
                      <span className="text-xs text-gray-500">{formatDistanceToNow(new Date(c.createdAt))} ago</span>
                    </div>
                    <p className="text-gray-700 text-sm mt-1">{c.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Comment Input */}
        <form onSubmit={handleCommentSubmit} className="p-4 bg-white border-t border-gray-100 flex gap-3 flex-shrink-0">
          <input 
            type="text" 
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 bg-gray-50 border-none rounded-full px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button 
            type="submit" 
            disabled={!newComment.trim() || isSubmitting}
            className="bg-blue-600 text-white rounded-full p-2.5 disabled:opacity-50 hover:bg-blue-700 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
