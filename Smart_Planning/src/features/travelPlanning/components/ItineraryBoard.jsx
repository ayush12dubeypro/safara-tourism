import React, { useMemo } from 'react';
import { Clock, IndianRupee, Plus, Trash2 } from 'lucide-react';
import { formatDateShort } from '../../../utils/date';

const ItineraryBoard = ({ days, filter = 'all', onToggleActivity, onRemoveActivity, onAddActivity, onAddEstimate }) => {
  const visibleDays = useMemo(() => {
    if (filter !== 'done') return days;
    return days
      .map((day) => ({ ...day, activities: day.activities.filter((activity) => activity.done) }))
      .filter((day) => day.activities.length > 0);
  }, [days, filter]);

  return (
    <section className="space-y-4">
      {filter === 'done' && (
        <div className="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase">Completed stops</p>
            <h2 className="text-xl font-bold text-gray-900">Done items in your itinerary</h2>
          </div>
          <p className="text-sm font-semibold text-gray-500">{visibleDays.reduce((total, day) => total + day.activities.length, 0)} completed</p>
        </div>
      )}

      {visibleDays.length === 0 && (
        <div className="bg-white rounded-[24px] p-8 shadow-sm border border-gray-100 text-center">
          <h3 className="text-xl font-bold text-gray-900">No completed stops yet</h3>
          <p className="text-sm text-gray-500 mt-2">Tick a stop in the itinerary and it will appear here.</p>
        </div>
      )}

      {visibleDays.map((day) => (
        <article key={day.id} className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <p className="text-xs font-bold text-blue-600 uppercase">Day {day.day} · {formatDateShort(day.date)}</p>
            <h3 className="text-xl font-bold text-gray-900">{day.title}</h3>
            <p className="text-sm text-gray-500 mt-1">
              Suggested daily budget ₹{day.suggestedDailyBudget?.toLocaleString('en-IN') || 0} · Planned stops ₹{day.dailyEstimatedCost?.toLocaleString('en-IN') || 0}
            </p>
          </div>
          {filter !== 'done' && (
            <button type="button" onClick={() => onAddActivity(day.id)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold hover:bg-gray-50 flex items-center gap-2 w-max">
              <Plus size={16} /> Add stop
            </button>
          )}
        </div>
        <div className="space-y-3">
          {day.activities.map((activity) => (
            <div key={activity.id} className="flex items-start gap-3 rounded-2xl bg-[#f5f6f8] p-4">
              <input type="checkbox" checked={activity.done} onChange={() => onToggleActivity(day.id, activity.id)} className="mt-1" aria-label={`Mark ${activity.title} complete`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                  <Clock size={14} /> {activity.time} · Estimated ₹{activity.estimatedCost.toLocaleString('en-IN')}
                </div>
                <p className={`font-bold text-gray-900 ${activity.done ? 'line-through text-gray-400' : ''}`}>{activity.title}</p>
                <p className="text-sm text-gray-500">{activity.note}</p>
                {activity.estimatedCost > 0 && (
                  <button type="button" onClick={() => onAddEstimate(day, activity)} className="mt-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-blue-600 flex items-center gap-1 w-max">
                    <IndianRupee size={12} /> Add {activity.estimatedCost.toLocaleString('en-IN')} to expenses
                  </button>
                )}
              </div>
              <button type="button" onClick={() => onRemoveActivity(day.id, activity.id)} className="rounded-full p-2 hover:bg-white" aria-label={`Remove ${activity.title}`}>
                <Trash2 size={16} className="text-gray-500" />
              </button>
            </div>
          ))}
        </div>
      </article>
      ))}
    </section>
  );
};

export default ItineraryBoard;
