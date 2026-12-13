import React from 'react';
import { Calendar, Check, MapPin, Users, X } from 'lucide-react';
import { addDaysISO, todayISO } from '../../../utils/date';
import { destinationIdeas, plannerModes } from '../data/planningData';

const Field = ({ icon, label, children }) => (
  <label className="flex items-center bg-[#f5f6f8] rounded-full px-5 py-3 h-[72px] focus-within:ring-2 focus-within:ring-blue-500">
    <span className="mr-3 text-gray-500">{icon}</span>
    <span className="flex flex-col flex-1 min-w-0">
      <span className="text-[10px] text-gray-500 font-bold uppercase mb-0.5">{label}</span>
      {children}
    </span>
  </label>
);

const TripSetupPanel = ({ plan, editing = false, onChange, onGenerate, onSaveEdit, onCancelEdit }) => {
  const today = todayISO();
  const canSave = plan.startDate <= plan.endDate && Number(plan.travellers) >= 1;

  return (
    <section className={`bg-white rounded-[40px] shadow-lg p-3 md:p-4 -mt-16 relative z-20 border ${editing ? 'border-blue-200 ring-4 ring-blue-50' : 'border-transparent'}`}>
      {editing && (
        <div className="mb-4 rounded-[28px] bg-blue-50 px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase font-black text-[#0055FF] tracking-wide">Editing trip details</p>
            <p className="text-sm font-semibold text-gray-600 mt-1">Change city, dates, travellers, or travel mood, then save to rebuild this trip.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onCancelEdit} className="rounded-full border border-gray-200 bg-white px-5 py-2.5 font-semibold hover:bg-gray-50 flex items-center gap-2">
              <X size={16} /> Cancel
            </button>
            <button type="button" onClick={onSaveEdit} disabled={!canSave} className="rounded-full bg-[#0055FF] text-white px-5 py-2.5 font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
              <Check size={16} /> Save trip
            </button>
          </div>
        </div>
      )}
      <div className="grid md:grid-cols-4 gap-2">
        <Field icon={<MapPin size={20} />} label="Destination">
          <select value={plan.destination} onChange={(event) => onChange({ destination: event.target.value })} className="bg-transparent outline-none font-bold text-sm">
            {destinationIdeas.map((item) => <option key={item.name}>{item.name}</option>)}
          </select>
        </Field>
        <Field icon={<Calendar size={20} />} label="Start date">
          <input type="date" min={today} value={plan.startDate} onChange={(event) => onChange({ startDate: event.target.value, endDate: plan.endDate < event.target.value ? addDaysISO(event.target.value, 2) : plan.endDate })} className="bg-transparent outline-none font-bold text-sm" />
        </Field>
        <Field icon={<Calendar size={20} />} label="End date">
          <input type="date" min={plan.startDate} value={plan.endDate} onChange={(event) => onChange({ endDate: event.target.value })} className="bg-transparent outline-none font-bold text-sm" />
        </Field>
        <Field icon={<Users size={20} />} label="Travellers">
          <input type="number" min="1" max="12" value={plan.travellers} onChange={(event) => onChange({ travellers: event.target.value })} className="bg-transparent outline-none font-bold text-sm w-16" />
        </Field>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mt-4">
        <div className="flex gap-2 overflow-x-auto">
          {plannerModes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChange({ mode: mode.id })}
              className={`rounded-full px-5 py-3 text-sm font-bold whitespace-nowrap transition-colors ${plan.mode === mode.id ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:text-black'}`}
              title={mode.description}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={editing ? onSaveEdit : onGenerate} disabled={editing && !canSave} className="bg-[#0055FF] text-white rounded-full px-8 py-4 font-semibold hover:bg-blue-700 shadow-md disabled:opacity-50 disabled:cursor-not-allowed">
          {editing ? 'Save and rebuild' : 'Build itinerary'}
        </button>
      </div>
    </section>
  );
};

export default TripSetupPanel;
