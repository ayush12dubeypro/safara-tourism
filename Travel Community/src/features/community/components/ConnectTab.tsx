'use client';

import { useEffect, useState } from 'react';
import { UserPlus, MapPin, Calendar, Globe2, Activity } from 'lucide-react';
import { TravelerProfile } from '../types/community.types';
import { communityService } from '../services/community.service';
import { shortsService } from '../../shorts/services/shorts.service';
import { User } from '../../shorts/types/shorts.types';
import ProfileForm from './ProfileForm';

export default function ConnectTab() {
  const [profiles, setProfiles] = useState<(TravelerProfile & { user: User | null; matchScore?: number })[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    async function loadTravelers() {
      const data = await communityService.getTravelers();
      // Dummy logic for Match Score (random deterministic based on ID)
      const enriched = await Promise.all(
        data.map(async (p) => {
          const user = await shortsService.getUser(p.id);
          const nameLen = user?.displayName?.length || 5;
          const matchScore = Math.min(99, Math.max(40, (nameLen * 7 + p.interests.length * 10) % 100));
          return { ...p, user, matchScore };
        })
      );
      setProfiles(enriched);
    }
    loadTravelers();
  }, []);

  const filtered = profiles.filter(p => {
    const term = search.toLowerCase();
    return p.user?.displayName.toLowerCase().includes(term) || 
           p.user?.username.toLowerCase().includes(term) ||
           p.currentDestinationId?.toLowerCase().includes(term) ||
           p.interests.some(i => i.toLowerCase().includes(term));
  });

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center bg-white border border-gray-100 rounded-3xl p-4 shadow-sm">
        <input 
          type="text" 
          placeholder="Search travelers, destinations, interests..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm bg-gray-50 border-none rounded-full px-4 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button 
          onClick={() => setShowForm(true)}
          className="hidden md:flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-full px-6 py-2.5 text-sm shadow-md hover:shadow-lg transition-all hover:-translate-y-0.5"
        >
          <UserPlus className="w-4 h-4" /> Edit Profile
        </button>
      </div>

      {showForm && (
        <ProfileForm 
          onClose={() => setShowForm(false)} 
          onSuccess={() => {
            setShowForm(false);
            window.location.reload(); // simple reload to reflect changes
          }} 
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center text-gray-500 py-16 bg-white rounded-3xl border border-gray-100 shadow-sm">
            <Activity className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900 mb-2">No travelers found.</h3>
            <p className="text-sm">Try adjusting your filters.</p>
          </div>
        ) : (
          filtered.map(profile => <TravelerCard key={profile.id} profile={profile} />)
        )}
      </div>

      {/* Mobile FAB */}
      <div className="md:hidden fixed bottom-24 right-4 z-50">
        <button 
          onClick={() => setShowForm(true)}
          className="w-14 h-14 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-105 transition-transform"
        >
          <UserPlus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

function TravelerCard({ profile }: { profile: TravelerProfile & { user: User | null; matchScore?: number } }) {
  const [connectState, setConnectState] = useState(profile.connectionStatus);

  const handleConnect = () => {
    setConnectState(prev => prev === 'none' ? 'requested' : 'none');
  };

  const destName = profile.currentDestinationId?.replace('dest-', '').replace(/^\w/, c => c.toUpperCase());

  return (
    <div className="bg-white border border-gray-100 rounded-3xl p-6 flex flex-col gap-5 shadow-sm hover:shadow-xl transition-all group overflow-hidden relative">
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl -mr-10 -mt-10 opacity-50"></div>
      
      {/* Header */}
      <div className="flex justify-between items-start relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-100 overflow-hidden flex-shrink-0 shadow-inner">
            {profile.user?.avatarUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={profile.user.avatarUrl} alt={profile.user.username} className="w-full h-full object-cover" />
            )}
          </div>
          <div>
            <h3 className="font-black text-gray-900 text-lg leading-tight">{profile.user?.displayName || 'Traveler'}</h3>
            <span className="text-sm text-gray-500 font-medium">@{profile.user?.username || profile.id}</span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs font-bold text-green-700 bg-green-50 px-2.5 py-1 rounded-full">{profile.matchScore}% Match</span>
          <span className="text-[10px] font-bold text-gray-400 mt-2 uppercase tracking-widest">{profile.travelerType}</span>
        </div>
      </div>
      
      {destName && (
        <div className="flex items-center gap-2 text-sm text-blue-700 font-bold bg-blue-50/50 p-3 rounded-2xl border border-blue-100/50 relative z-10">
          <MapPin className="w-5 h-5 text-blue-500" /> Heading to {destName}
        </div>
      )}

      <p className="text-sm text-gray-700 leading-relaxed font-medium relative z-10">{profile.bio}</p>

      <div className="flex flex-col gap-3 text-sm text-gray-600 font-medium relative z-10">
        {profile.travelDates && (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" /> {profile.travelDates}
          </div>
        )}
        {profile.languages && profile.languages.length > 0 && (
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-gray-400" /> {profile.languages.join(', ')}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 mt-2 relative z-10">
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Interests</h4>
        <div className="flex flex-wrap gap-2">
          {profile.interests.map(interest => (
            <span key={interest} className="text-xs font-semibold bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full">{interest}</span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 relative z-10">
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Looking For</h4>
        <div className="flex flex-wrap gap-2">
          {profile.lookingFor.map(lf => (
            <span key={lf} className="text-xs font-semibold border border-gray-200 text-gray-600 px-3 py-1.5 rounded-full">{lf}</span>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-4 flex gap-3 relative z-10">
        <button 
          onClick={handleConnect}
          className={`flex-1 py-3 rounded-2xl text-sm font-bold transition-all shadow-sm ${
            connectState === 'none' 
              ? 'bg-black text-white hover:bg-gray-800' 
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}
        >
          {connectState === 'none' && 'Connect'}
          {connectState === 'requested' && 'Requested'}
          {connectState === 'connected' && 'Message'}
        </button>
        <button className="flex-1 py-3 rounded-2xl text-sm font-bold bg-gray-50 text-gray-900 border border-gray-200 hover:bg-gray-100 transition-colors shadow-sm">
          View Profile
        </button>
      </div>
    </div>
  );
}
