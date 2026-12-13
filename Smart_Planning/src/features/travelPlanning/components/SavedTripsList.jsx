import React from 'react';
import { CalendarDays, Edit3, Eye, MapPin, Route } from 'lucide-react';
import { formatCurrency } from '../../../utils/format';
import { calculateBudgetUsedPercent } from '../utils/budget';

const SavedTripsList = ({ trips, onViewDetails, onEditTrip, onViewItinerary }) => (
  <section className="bg-white rounded-[32px] p-5 md:p-8 shadow-sm border border-gray-100">
    <h2 className="text-xl font-bold text-gray-900 mb-5">My Trips to India ({trips.length})</h2>
    <div className="space-y-5">
      {trips.map((trip) => {
        const usedPercent = calculateBudgetUsedPercent(trip.totalBudget, trip.actualSpent);
        const cappedPercent = Math.min(100, usedPercent);
        return (
          <article key={trip.id} className="rounded-[24px] border border-gray-100 shadow-sm p-5 md:p-7 bg-white">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
              <div className="flex gap-4">
                <div className="w-20 h-20 rounded-3xl bg-[#0055FF] text-white flex items-center justify-center shadow-md shrink-0">
                  <MapPin size={34} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">{trip.title}</h3>
                  <p className="text-xl text-gray-500 capitalize">{trip.city}</p>
                  <p className="flex items-center gap-2 text-sm text-gray-500 mt-3">
                    <CalendarDays size={16} /> {trip.startDate} - {trip.endDate}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#0055FF] text-white px-4 py-2 text-xs font-bold uppercase w-max">{trip.status}</span>
            </div>

            <div className="mt-6 rounded-2xl bg-blue-50 border border-blue-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-blue-950">SAFARA Trip ID</p>
                <p className="text-sm font-bold text-blue-700">{trip.safaraTripId}</p>
              </div>
              <span className="rounded-full border border-blue-200 bg-white text-blue-700 px-4 py-2 text-xs font-bold w-max">Expires: {trip.expiresAt}</span>
            </div>

            <div className="mt-6">
              <div className="flex justify-between gap-3 text-sm font-semibold text-gray-600 mb-2">
                <span>Budget Progress</span>
                <span>{formatCurrency({ amount: trip.actualSpent, currency: 'INR' })} / {formatCurrency({ amount: trip.totalBudget, currency: 'INR' })}</span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-[#0055FF]" style={{ width: `${cappedPercent}%` }} />
              </div>
              <p className="text-sm text-gray-500 mt-2">{formatCurrency({ amount: trip.remainingBudget, currency: 'INR' })} remaining</p>
            </div>

            <div className="mt-6">
              <h4 className="font-bold text-gray-900 mb-3">Regions</h4>
              <div className="flex flex-wrap gap-2">
                {trip.regions.map((region) => <span key={region} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700">{region}</span>)}
              </div>
            </div>

            <div className="border-t border-gray-100 mt-6 pt-5 grid md:grid-cols-3 gap-3">
              <button type="button" onClick={() => onViewDetails(trip)} className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold hover:bg-gray-50 flex items-center justify-center gap-2">
                <Eye size={17} /> View Details
              </button>
              <button type="button" onClick={() => onEditTrip(trip)} className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold hover:bg-gray-50 flex items-center justify-center gap-2">
                <Edit3 size={17} /> Edit Trip
              </button>
              <button type="button" onClick={() => onViewItinerary(trip)} className="rounded-xl bg-[#0055FF] text-white px-5 py-3 font-semibold hover:bg-blue-700 flex items-center justify-center gap-2">
                <Route size={17} /> View Itinerary
              </button>
            </div>
          </article>
        );
      })}
    </div>
  </section>
);

export default SavedTripsList;
