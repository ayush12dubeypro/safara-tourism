'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { communityService } from '../services/community.service';
import { CURRENT_USER } from '../../shorts/services/current-user.service';
import { TravelerProfile } from '../types/community.types';
import { getDB } from '../../shorts/services/idb';

export default function ProfileForm({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [bio, setBio] = useState('');
  const [currentDestination, setCurrentDestination] = useState('');
  const [travelDates, setTravelDates] = useState('');
  const [travelerType, setTravelerType] = useState('Solo');
  const [interests, setInterests] = useState('');
  const [lookingFor, setLookingFor] = useState('');
  const [languages, setLanguages] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      const p = await communityService.getProfile(CURRENT_USER.id);
      if (p) {
        setBio(p.bio);
        setCurrentDestination(p.currentDestinationId?.replace('dest-', '') || '');
        setTravelDates(p.travelDates || '');
        setTravelerType(p.travelerType);
        setInterests(p.interests.join(', '));
        setLookingFor(p.lookingFor.join(', '));
        setLanguages(p.languages.join(', '));
      }
    }
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    await new Promise(resolve => setTimeout(resolve, 800)); // simulate network delay

    const db = await getDB();
    if (db) {
      const profile: TravelerProfile = {
        id: CURRENT_USER.id,
        bio,
        currentDestinationId: currentDestination ? `dest-${currentDestination.toLowerCase()}` : undefined,
        travelDates,
        travelerType,
        interests: interests.split(',').map(s => s.trim()).filter(Boolean),
        lookingFor: lookingFor.split(',').map(s => s.trim()).filter(Boolean),
        languages: languages.split(',').map(s => s.trim()).filter(Boolean),
        connectionStatus: 'none',
      };
      await db.put('traveler_profiles', profile);
    }

    setIsSubmitting(false);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white border border-gray-100 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] shadow-2xl">
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-xl font-black text-gray-900">Edit Traveler Profile</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-full p-2 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5 overflow-y-auto">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Bio <span className="text-red-500">*</span></label>
            <textarea 
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other travelers about yourself..."
              rows={3}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow resize-none"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Current / Next Destination</label>
            <input 
              type="text" 
              value={currentDestination}
              onChange={(e) => setCurrentDestination(e.target.value)}
              placeholder="E.g., Tokyo"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-bold text-gray-900">Travel Dates</label>
              <input 
                type="text" 
                value={travelDates}
                onChange={(e) => setTravelDates(e.target.value)}
                placeholder="E.g., Oct 10 - Nov 5"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-bold text-gray-900">Traveler Type</label>
              <select 
                value={travelerType}
                onChange={(e) => setTravelerType(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              >
                <option value="solo">Solo</option>
                <option value="couple">Couple</option>
                <option value="group">Group</option>
                <option value="family">Family</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Interests (comma separated)</label>
            <input 
              type="text" 
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Photography, Food, Hiking..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Looking For (comma separated)</label>
            <input 
              type="text" 
              value={lookingFor}
              onChange={(e) => setLookingFor(e.target.value)}
              placeholder="Travel Buddy, Local Guide, Coffee..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-900">Languages (comma separated)</label>
            <input 
              type="text" 
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              placeholder="English, Spanish..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            />
          </div>
          
          <div className="flex justify-end gap-3 mt-4 pt-6 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-6 py-3 text-sm font-bold text-gray-500 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={!bio || isSubmitting}
              className="bg-black text-white font-bold rounded-xl px-8 py-3 text-sm disabled:opacity-50 hover:bg-gray-800 transition-colors shadow-md"
            >
              {isSubmitting ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
