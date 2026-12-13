import React from 'react';
import { CalendarDays, Edit3, Eye, MapPin, Route, Share2, Trash2 } from 'lucide-react';
import { formatDateShort } from '../../../utils/date';
import { formatCurrency } from '../../../utils/format';
import { calculateBudgetUsedPercent } from '../utils/budget';

const statusStyles = {
  planned: 'bg-black text-white',
  active: 'bg-[#0055FF] text-white',
  completed: 'bg-green-100 text-green-800',
  draft: 'bg-gray-100 text-gray-700',
};

const TripCard = ({ trip, onViewDetails, onEditTrip, onViewItinerary, onAddExpense, onShare, onDelete }) => {
  const usedPercent = calculateBudgetUsedPercent(trip.totalBudget, trip.actualSpent);
  const cappedPercent = Math.min(100, usedPercent);

  return (
    <article className="bg-white rounded-[32px] p-5 md:p-6 shadow-sm border border-gray-100">
      <div className="flex flex-col lg:flex-row gap-6 lg:items-stretch">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase ${statusStyles[trip.status] || statusStyles.draft}`}>
                  {trip.status}
                </span>
                <span className="rounded-full bg-blue-50 text-blue-700 px-4 py-1.5 text-xs font-bold">SAFARA Trip ID {trip.safaraTripId}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900">{trip.title}</h2>
              <div className="flex flex-wrap gap-3 text-sm text-gray-500 mt-2">
                <span className="flex items-center gap-1"><MapPin size={16} /> {trip.city}</span>
                <span className="flex items-center gap-1"><CalendarDays size={16} /> {formatDateShort(trip.startDate)} - {formatDateShort(trip.endDate)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-5">
            {trip.regions.map((region) => (
              <span key={region} className="rounded-full bg-gray-100 text-gray-600 px-3 py-1.5 text-xs font-bold">{region}</span>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-[#f5f6f8] p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-[11px] uppercase font-bold text-gray-500">Budget progress</p>
                <p className="font-bold text-gray-900">Spent {formatCurrency({ amount: trip.actualSpent, currency: 'INR' })} / {formatCurrency({ amount: trip.totalBudget, currency: 'INR' })}</p>
              </div>
              <p className={`font-bold ${trip.remainingBudget < 0 ? 'text-red-600' : 'text-green-700'}`}>
                Remaining {formatCurrency({ amount: trip.remainingBudget, currency: 'INR' })}
              </p>
            </div>
            <div className="h-3 bg-white rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${trip.remainingBudget < 0 ? 'bg-red-500' : 'bg-[#0055FF]'}`} style={{ width: `${cappedPercent}%` }} />
            </div>
            <p className="text-[11px] font-bold text-gray-500 mt-2">{usedPercent}% of budget used</p>
          </div>
        </div>

        <div className="lg:w-[260px] flex flex-col justify-between gap-4">
          <div className="rounded-2xl bg-blue-50 p-4">
            <p className="text-[11px] uppercase font-bold text-blue-900">Valid until</p>
            <p className="font-bold text-blue-700">{formatDateShort(trip.expiresAt)}</p>
          </div>
          <div className="grid grid-cols-1 gap-2">
            <button type="button" onClick={onViewItinerary} className="rounded-full bg-[#0055FF] text-white px-5 py-3 font-semibold hover:bg-blue-700 flex items-center justify-center gap-2">
              <Route size={17} /> View Itinerary
            </button>
            <button type="button" onClick={onViewDetails} className="rounded-full border border-gray-200 px-5 py-3 font-semibold hover:bg-gray-50 flex items-center justify-center gap-2">
              <Eye size={17} /> View Details
            </button>
            <button type="button" onClick={onEditTrip} className="rounded-full border border-gray-200 px-5 py-3 font-semibold hover:bg-gray-50 flex items-center justify-center gap-2">
              <Edit3 size={17} /> Edit Trip
            </button>
          </div>
          <div className="flex gap-2">
            {onAddExpense && <button type="button" onClick={onAddExpense} className="flex-1 rounded-full bg-gray-100 px-3 py-2 text-xs font-bold hover:bg-gray-200">Add Expense</button>}
            {onShare && <button type="button" onClick={onShare} className="rounded-full bg-gray-100 p-2 hover:bg-gray-200" aria-label="Share trip"><Share2 size={16} /></button>}
            {onDelete && <button type="button" onClick={onDelete} className="rounded-full bg-gray-100 p-2 hover:bg-gray-200" aria-label="Delete trip"><Trash2 size={16} /></button>}
          </div>
        </div>
      </div>
    </article>
  );
};

export default TripCard;
