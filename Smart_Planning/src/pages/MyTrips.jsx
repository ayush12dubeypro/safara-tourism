import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CrossAppNav } from '../components/Header';
import TripCard from '../features/travelPlanning/components/TripCard';
import SavedTripsList from '../features/travelPlanning/components/SavedTripsList';
import { destinationIdeas } from '../features/travelPlanning/data/planningData';
import { estimatePlannedCosts } from '../features/travelPlanning/utils/budget';
import { loadTravelPlanningState } from '../features/travelPlanning/utils/storage';
import { buildTripCardModel } from '../features/travelPlanning/utils/tripCard';
import { todayISO, addDaysISO } from '../utils/date';

const fallbackPlan = {
  destination: 'Goa',
  startDate: todayISO(),
  endDate: addDaysISO(todayISO(), 2),
  travellers: 2,
  mode: 'balanced',
};

const MyTrips = () => {
  const saved = loadTravelPlanningState();
  const plan = saved?.plan || fallbackPlan;
  const destination = destinationIdeas.find((item) => item.name === plan.destination) || destinationIdeas[0];
  const tripCard = useMemo(() => buildTripCardModel({
    plan,
    budget: saved?.budget || 40000,
    expenses: saved?.expenses || [],
    plannedCosts: saved?.plannedCosts || estimatePlannedCosts(plan),
    regions: [plan.destination, ...destination.highlights.slice(0, 2)],
  }), [saved, plan, destination]);

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      <header className="bg-white py-4 px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="font-bold text-gray-900 flex items-center gap-2"><ArrowLeft size={18} /> SAFARA</Link>
        <CrossAppNav light />
      </header>
      <main className="max-w-5xl mx-auto px-4 py-10">
        <section className="bg-white rounded-[32px] p-8 shadow-sm mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">My SAFARA Trips</h1>
          <p className="text-gray-600">Saved Travel Planning trips appear here with live local budget progress. External provider bookings remain managed by their provider until authorized integrations are connected.</p>
        </section>

        <div className="space-y-6">
          <SavedTripsList
            trips={[tripCard]}
            onViewDetails={() => window.location.assign('/travel-planning')}
            onEditTrip={() => window.location.assign('/travel-planning')}
            onViewItinerary={() => window.location.assign('/travel-planning')}
          />

          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Recent trip card</h2>
            <TripCard
              trip={tripCard}
              onViewDetails={() => window.location.assign('/travel-planning')}
              onEditTrip={() => window.location.assign('/travel-planning')}
              onViewItinerary={() => window.location.assign('/travel-planning')}
              onAddExpense={() => window.location.assign('/travel-planning')}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default MyTrips;
