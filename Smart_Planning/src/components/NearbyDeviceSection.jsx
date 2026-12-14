import React, { useEffect, useState } from 'react';
import { AlertTriangle, Compass, MapPin, Navigation, Train, Utensils } from 'lucide-react';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Lakshadweep',
];

export default function NearbyDeviceSection() {
  const [query, setQuery] = useState('Marine Drive, Mumbai');
  const [selectedState, setSelectedState] = useState('Maharashtra');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [stateGuide, setStateGuide] = useState(null);
  const [error, setError] = useState('');

  const fetchNearby = async (params) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams(params);
      const res = await fetch(`/api/live/nearby?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.message || 'Could not load nearby recommendations.');
      } else {
        setData(json);
        if (json.stateGuide) {
          setStateGuide(json.stateGuide);
          setSelectedState(json.stateGuide.state);
        }
      }
    } catch {
      setError('Smart Planning live nearby service is offline.');
    } finally {
      setLoading(false);
    }
  };

  const fetchStateGuide = async (stateName) => {
    setSelectedState(stateName);
    try {
      const res = await fetch(`/api/live/state-guide?state=${encodeURIComponent(stateName)}`);
      const json = await res.json();
      if (json.ok && json.guide) setStateGuide(json.guide);
    } catch {
      /* keep current state guide */
    }
  };

  const useDeviceLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void fetchNearby({
          lat: String(pos.coords.latitude),
          lon: String(pos.coords.longitude),
          radiusKm: '5',
        });
      },
      () => {
        setLoading(false);
        setError('Location permission denied — search any landmark like "Marine Drive, Mumbai" below.');
      },
    );
  };

  useEffect(() => {
    void fetchNearby({ q: 'Marine Drive, Mumbai', state: 'Maharashtra', radiusKm: '5' });
  }, []);

  return (
    <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Live Location-Aware Explorer</p>
          <h2 className="text-2xl font-bold text-gray-900">Nearby Device: Famous Places, Stations, Food &amp; Safety</h2>
          <p className="text-sm text-gray-600">
            Find nearby landmarks, railway/metro stations, local cuisine, cultural context, and safety alerts across Indian states.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={useDeviceLocation}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Navigation className="h-4 w-4" />
            <span>Use My Device GPS</span>
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void fetchNearby({ q: query, state: selectedState, radiusKm: '5' });
        }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter place or landmark (e.g. Marine Drive, Mumbai)"
          className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900"
        />
        <select
          aria-label="Select Indian State"
          value={selectedState}
          onChange={(e) => void fetchStateGuide(e.target.value)}
          className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 bg-white"
        >
          {INDIAN_STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#fb792b] px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
        >
          {loading ? 'Checking...' : 'Explore Nearby'}
        </button>
      </form>

      {error && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</div>}

      {data?.dangerZone && (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
            data.dangerZone.isDangerZone
              ? 'border-red-300 bg-red-50 text-red-900 font-semibold'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{data.dangerZone.recommendation}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-gray-200 p-4 space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-gray-900">
            <MapPin className="h-4 w-4 text-orange-600" />
            <span>Famous Places Nearby</span>
          </div>
          {data?.famousPlaces?.length ? (
            <ul className="space-y-1.5 text-sm text-gray-700">
              {data.famousPlaces.slice(0, 5).map((p) => (
                <li key={p.name} className="flex justify-between gap-2">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs text-gray-500 shrink-0">{p.distanceKm} km · {p.travelEstimate}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gray-500">Top places: {(stateGuide?.famousPlaces || []).join(', ')}</p>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 p-4 space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-gray-900">
            <Train className="h-4 w-4 text-blue-600" />
            <span>Nearest Stations</span>
          </div>
          {data?.nearbyStations?.length ? (
            <ul className="space-y-1.5 text-sm text-gray-700">
              {data.nearbyStations.map((s) => (
                <li key={`${s.name}-${s.distanceKm}`} className="flex justify-between gap-2">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-xs text-gray-500 shrink-0">{s.distanceKm} km · {s.travelEstimate}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gray-500">Enter a landmark or tap Use My Device GPS to view closest railway/metro stations.</p>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 p-4 space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-gray-900">
            <Utensils className="h-4 w-4 text-emerald-600" />
            <span>{stateGuide?.state || selectedState}: Food &amp; Culture</span>
          </div>
          {stateGuide && (
            <div className="text-sm text-gray-700 space-y-2">
              <div>
                <strong className="block mb-1.5">Must-try Food (tap dish to find nearby shops):</strong>
                <div className="flex flex-wrap gap-1.5">
                  {stateGuide.famousFood.map((dish) => (
                    <button
                      key={dish}
                      type="button"
                      onClick={() => void fetchNearby({
                        q: query || selectedState,
                        dish,
                        state: selectedState,
                        ...(data?.center?.latitude ? { lat: data.center.latitude, lon: data.center.longitude } : {}),
                      })}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
                    >
                      {dish}
                    </button>
                  ))}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stateGuide.famousFood[0]} near ${data?.center?.label || query || selectedState}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    Map Food Spots
                  </a>
                </div>
              </div>
              <div className="text-xs text-gray-600 flex items-start gap-1.5">
                <Compass className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gray-500" />
                <span>{stateGuide.culture}</span>
              </div>
            </div>
          )}
          {data?.nearbyFoodSpots?.length > 0 && (
            <div className="pt-2 border-t border-gray-100 space-y-1.5">
              <strong className="text-xs text-gray-800 block">Nearby Eateries &amp; Shops:</strong>
              {data.nearbyFoodSpots.slice(0, 4).map((f) => (
                <div key={`${f.name}-${f.distanceKm}`} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-gray-800 truncate">{f.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-gray-500">{f.distanceKm} km</span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.name} ${data?.center?.label || query || selectedState}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-slate-700"
                    >
                      Map
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
