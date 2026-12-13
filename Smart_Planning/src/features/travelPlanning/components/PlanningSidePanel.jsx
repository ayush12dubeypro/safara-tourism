import React from 'react';
import { Award, CheckCircle2, FileText, ShieldCheck, Users } from 'lucide-react';
import { communityPrompts, documentChecklist, safetyActions } from '../data/planningData';

const sections = [
  { title: 'Safety Center', icon: ShieldCheck, items: safetyActions },
  { title: 'Documents', icon: FileText, items: documentChecklist },
  { title: 'Community tips', icon: Users, items: communityPrompts },
];

const dashboardTiles = [
  { id: 'days', label: 'Days', tone: 'blue', description: 'View trip days' },
  { id: 'stops', label: 'Stops', tone: 'green', description: 'View all stops' },
  { id: 'done', label: 'Done', tone: 'amber', description: 'View completed stops' },
];

const tileStyles = {
  blue: 'bg-blue-50 text-blue-900 hover:bg-blue-100 focus-visible:ring-blue-500',
  green: 'bg-green-50 text-green-900 hover:bg-green-100 focus-visible:ring-green-500',
  amber: 'bg-amber-50 text-amber-900 hover:bg-amber-100 focus-visible:ring-amber-500',
};

const valueStyles = {
  blue: 'text-blue-700',
  green: 'text-green-700',
  amber: 'text-amber-700',
};

const PlanningSidePanel = ({ stats, activeDashboardTile = 'stops', onDashboardTileClick }) => (
  <aside className="space-y-4">
    <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Trip dashboard</h2>
      <div className="grid grid-cols-3 gap-2">
        {dashboardTiles.map((tile) => (
          <button
            key={tile.id}
            type="button"
            onClick={() => onDashboardTileClick?.(tile.id)}
            aria-pressed={activeDashboardTile === tile.id}
            className={`rounded-2xl p-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 ${tileStyles[tile.tone]} ${activeDashboardTile === tile.id ? 'ring-2 ring-offset-2 ring-black/10' : ''}`}
            title={tile.description}
          >
            <div className={`text-2xl font-bold ${valueStyles[tile.tone]}`}>{tile.id === 'days' ? stats.days : tile.id === 'done' ? stats.completed : stats.activities}</div>
            <div className="text-[11px] font-bold">{tile.label}</div>
          </button>
        ))}
      </div>
    </div>

    {sections.map((section) => {
      const Icon = section.icon;
      return (
        <div key={section.title} className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><Icon size={18} /> {section.title}</h2>
          <div className="space-y-3">
            {section.items.map((item) => (
              <div key={item} className="flex gap-2 text-sm text-gray-600">
                <CheckCircle2 size={16} className="text-green-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      );
    })}

    <div className="bg-black text-white rounded-[24px] p-6 shadow-sm">
      <h2 className="text-lg font-bold mb-2 flex items-center gap-2"><Award size={18} /> Achievements</h2>
      <p className="text-sm text-white/75">Complete itinerary stops and document checks to unlock trip-readiness badges.</p>
    </div>
  </aside>
);

export default PlanningSidePanel;
