import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarCheck, IndianRupee, Plane, ShieldCheck } from 'lucide-react';
import PlannerHero from '../features/travelPlanning/components/PlannerHero';
import TripSetupPanel from '../features/travelPlanning/components/TripSetupPanel';
import ItineraryBoard from '../features/travelPlanning/components/ItineraryBoard';
import PlanningSidePanel from '../features/travelPlanning/components/PlanningSidePanel';
import BudgetPanel from '../features/travelPlanning/components/BudgetPanel';
import TripCard from '../features/travelPlanning/components/TripCard';
import { destinationIdeas } from '../features/travelPlanning/data/planningData';
import { buildItinerary, countActivities, plannedCostsFromItinerary } from '../features/travelPlanning/utils/itinerary';
import { addExpense, deleteExpense, editExpense, estimatePlannedCosts } from '../features/travelPlanning/utils/budget';
import { buildTripCardModel } from '../features/travelPlanning/utils/tripCard';
import { loadTravelPlanningState, saveTravelPlanningState } from '../features/travelPlanning/utils/storage';
import { addDaysISO, todayISO } from '../utils/date';

const today = todayISO();
const savedInitialState = loadTravelPlanningState();
const defaultPlan = {
  destination: 'Goa',
  startDate: today,
  endDate: addDaysISO(today, 2),
  travellers: 2,
  mode: 'balanced',
};
function buildBudgetAwarePlan(plan, totalBudget) {
  const planWithBudget = { ...plan, totalBudget };
  const nextDays = buildItinerary(planWithBudget);
  return {
    days: nextDays,
    plannedCosts: plannedCostsFromItinerary(planWithBudget, nextDays),
  };
}

const tabs = [
  { id: 'itinerary', label: 'Itinerary', icon: CalendarCheck },
  { id: 'budget', label: 'Budget', icon: IndianRupee },
  { id: 'bookings', label: 'Bookings', icon: Plane },
  { id: 'safety', label: 'Activated mode', icon: ShieldCheck },
  { id: 'notes', label: 'Notes', icon: BookOpen },
];

const TravelPlanning = () => {
  const [activeTab, setActiveTab] = useState('itinerary');
  const [plan, setPlan] = useState(() => savedInitialState?.plan || defaultPlan);
  const [budget, setBudget] = useState(() => savedInitialState?.budget || 40000);
  const [days, setDays] = useState(() => savedInitialState?.days || buildBudgetAwarePlan(savedInitialState?.plan || defaultPlan, savedInitialState?.budget || 40000).days);
  const [plannedCosts, setPlannedCosts] = useState(() => savedInitialState?.plannedCosts || estimatePlannedCosts(savedInitialState?.plan || defaultPlan));
  const [expenses, setExpenses] = useState(() => savedInitialState?.expenses || []);
  const [expensePreset, setExpensePreset] = useState(null);
  const [isEditingTrip, setIsEditingTrip] = useState(false);
  const [draftPlan, setDraftPlan] = useState(() => savedInitialState?.plan || defaultPlan);
  const [itineraryFilter, setItineraryFilter] = useState('all');
  const [activeDashboardTile, setActiveDashboardTile] = useState('stops');
  const setupPanelRef = useRef(null);
  const itineraryPanelRef = useRef(null);

  useEffect(() => {
    saveTravelPlanningState({ plan, days, budget, plannedCosts, expenses });
  }, [plan, days, budget, plannedCosts, expenses]);

  const destination = destinationIdeas.find((item) => item.name === plan.destination) || destinationIdeas[0];
  const tripCard = useMemo(() => buildTripCardModel({
    plan,
    budget,
    expenses,
    regions: [plan.destination, ...destination.highlights.slice(0, 2)],
  }), [plan, budget, expenses, destination]);
  const stats = useMemo(() => {
    const activities = countActivities(days);
    const completed = days.reduce((total, day) => total + day.activities.filter((activity) => activity.done).length, 0);
    return { days: days.length, activities, completed };
  }, [days]);

  const updatePlan = (patch) => {
    setPlan((current) => {
      const nextPlan = { ...current, ...patch };
      const next = buildBudgetAwarePlan(nextPlan, budget);
      setDays(next.days);
      setPlannedCosts(next.plannedCosts);
      return nextPlan;
    });
  };

  const updateDraftPlan = (patch) => {
    setDraftPlan((current) => ({ ...current, ...patch }));
  };

  const generate = () => {
    const next = buildBudgetAwarePlan(plan, budget);
    setDays(next.days);
    setPlannedCosts(next.plannedCosts);
    setItineraryFilter('all');
    setActiveDashboardTile('stops');
    setActiveTab('itinerary');
  };

  const openTripEditor = () => {
    setDraftPlan(plan);
    setIsEditingTrip(true);
    window.requestAnimationFrame(() => {
      setupPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const saveTripEdit = () => {
    const next = buildBudgetAwarePlan(draftPlan, budget);
    setPlan(draftPlan);
    setDays(next.days);
    setPlannedCosts(next.plannedCosts);
    setIsEditingTrip(false);
    setItineraryFilter('all');
    setActiveDashboardTile('stops');
    setActiveTab('itinerary');
  };

  const cancelTripEdit = () => {
    setDraftPlan(plan);
    setIsEditingTrip(false);
  };

  const updateBudget = (nextBudget) => {
    setBudget(nextBudget);
    const next = buildBudgetAwarePlan(plan, nextBudget);
    setDays(next.days);
    setPlannedCosts(next.plannedCosts);
  };

  const openDashboardSection = (tileId) => {
    setActiveTab('itinerary');
    setActiveDashboardTile(tileId);
    setItineraryFilter(tileId === 'done' ? 'done' : 'all');
    window.requestAnimationFrame(() => {
      itineraryPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'itinerary' && itineraryFilter === 'done') {
      setItineraryFilter('all');
      setActiveDashboardTile('stops');
    }
  };

  const toggleActivity = (dayId, activityId) => {
    setDays((current) => {
      const nextDays = current.map((day) => day.id === dayId ? {
        ...day,
        activities: day.activities.map((activity) => activity.id === activityId ? { ...activity, done: !activity.done } : activity),
      } : day);
      setPlannedCosts(plannedCostsFromItinerary({ ...plan, totalBudget: budget }, nextDays));
      return nextDays;
    });
  };

  const removeActivity = (dayId, activityId) => {
    setDays((current) => {
      const nextDays = current.map((day) => {
        if (day.id !== dayId) return day;
        const activities = day.activities.filter((activity) => activity.id !== activityId);
        return {
          ...day,
          activities,
          dailyEstimatedCost: activities.reduce((total, activity) => total + Number(activity.estimatedCost || 0), 0),
        };
      });
      setPlannedCosts(plannedCostsFromItinerary({ ...plan, totalBudget: budget }, nextDays));
      return nextDays;
    });
  };

  const addActivity = (dayId) => {
    setDays((current) => {
      const nextDays = current.map((day) => {
        if (day.id !== dayId) return day;
        const activity = {
          id: `${day.id}-custom-${day.activities.length}`,
          time: '18:00',
          title: 'Custom stop',
          note: 'Edit this idea in your planning notes.',
          estimatedCost: Math.max(100, Math.round((day.suggestedDailyBudget || 500) * 0.25)),
          category: 'misc',
          done: false,
        };
        const activities = [...day.activities, activity];
        return {
          ...day,
          activities,
          dailyEstimatedCost: activities.reduce((total, item) => total + Number(item.estimatedCost || 0), 0),
        };
      });
      setPlannedCosts(plannedCostsFromItinerary({ ...plan, totalBudget: budget }, nextDays));
      return nextDays;
    });
  };

  const addExpenseFromEstimate = (day, activity) => {
    setExpensePreset({
      amount: activity.estimatedCost,
      category: activity.category || 'activities',
      description: activity.title,
      date: day.date,
      paymentMethod: 'upi',
    });
    setActiveTab('budget');
  };

  const saveExpenseFromModal = (expense) => {
    setExpenses((current) => addExpense(current, expense));
    setExpensePreset(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f6f8] pb-20">
      <header className="absolute top-0 w-full z-50 px-6 py-6 flex justify-between items-center text-white">
        <Link to="/" className="font-black text-2xl tracking-wide">SAFARA</Link>
        <Link to="/" className="rounded-full border border-white/30 px-5 py-2 text-sm font-semibold backdrop-blur-sm hover:bg-white/10 flex items-center gap-2">
          <ArrowLeft size={16} /> Home
        </Link>
      </header>

      <PlannerHero />

      <main className="max-w-[1400px] mx-auto px-4 md:px-6">
        <div ref={setupPanelRef}>
          <TripSetupPanel
            plan={isEditingTrip ? draftPlan : plan}
            editing={isEditingTrip}
            onChange={isEditingTrip ? updateDraftPlan : updatePlan}
            onGenerate={generate}
            onSaveEdit={saveTripEdit}
            onCancelEdit={cancelTripEdit}
          />
        </div>

        <div className="mt-8">
          <TripCard
            trip={tripCard}
            onViewDetails={() => setActiveTab('bookings')}
            onEditTrip={openTripEditor}
            onViewItinerary={() => setActiveTab('itinerary')}
            onAddExpense={() => setActiveTab('budget')}
            onShare={() => navigator.clipboard?.writeText(window.location.href)}
          />
        </div>

        <section ref={itineraryPanelRef} className="grid lg:grid-cols-[1fr_340px] gap-6 mt-8">
          <div className="min-w-0">
            <div className="bg-white rounded-[24px] p-3 shadow-sm border border-gray-100 mb-6">
              <div className="flex gap-2 overflow-x-auto">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => selectTab(tab.id)}
                      className={`flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold whitespace-nowrap ${activeTab === tab.id ? 'bg-black text-white' : 'bg-gray-100 text-gray-600 hover:text-black'}`}
                    >
                      <Icon size={16} /> {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <motion.div key={activeTab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              {activeTab === 'itinerary' && <ItineraryBoard days={days} filter={itineraryFilter} onToggleActivity={toggleActivity} onRemoveActivity={removeActivity} onAddActivity={addActivity} onAddEstimate={addExpenseFromEstimate} />}
              {activeTab === 'budget' && (
                <BudgetPanel
                  budget={budget}
                  expenses={expenses}
                  remainingDays={Math.max(1, days.length)}
                  plannedCosts={plannedCosts}
                  expensePreset={expensePreset}
                  onBudgetChange={updateBudget}
                  onPlannedCostsChange={setPlannedCosts}
                  onPlannedCostChange={(categoryId, value) => setPlannedCosts((current) => ({ ...current, [categoryId]: value }))}
                  onAddExpense={saveExpenseFromModal}
                  onEditExpense={(expenseId, patch) => setExpenses((current) => editExpense(current, expenseId, patch))}
                  onDeleteExpense={(expenseId) => setExpenses((current) => deleteExpense(current, expenseId))}
                  onPresetConsumed={() => setExpensePreset(null)}
                />
              )}
              {activeTab === 'bookings' && (
                <div className="bg-white rounded-[24px] p-8 shadow-sm border border-gray-100">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Connected bookings</h2>
                  <p className="text-gray-500 mb-5">Attach trains, flights, buses, and hotels from SAFARA results to keep the plan in one place.</p>
                  <div className="grid md:grid-cols-4 gap-3">
                    {['Train', 'Flight', 'Bus', 'Hotel'].map((item) => <div key={item} className="rounded-2xl bg-[#f5f6f8] p-4 font-bold text-gray-800">{item}<p className="text-xs text-gray-500 mt-1 font-semibold">No booking linked</p></div>)}
                  </div>
                </div>
              )}
              {activeTab === 'safety' && (
                <div className="bg-white rounded-[24px] p-8 shadow-sm border border-gray-100">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Activated mode</h2>
                  <p className="text-gray-500 mb-5">A safety-first layer for check-ins, safer transit windows, document readiness, and route awareness.</p>
                  <div className="rounded-2xl bg-green-50 border border-green-100 p-5 font-semibold text-green-900">Ready for trip check-ins. Live trusted-contact messaging can be added when account features are enabled.</div>
                </div>
              )}
              {activeTab === 'notes' && (
                <div className="bg-white rounded-[24px] p-8 shadow-sm border border-gray-100">
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Planning notes</h2>
                  <textarea className="w-full min-h-52 rounded-2xl bg-[#f5f6f8] p-5 outline-none focus:ring-2 focus:ring-blue-500" placeholder={`Things to remember for ${plan.destination}...`} />
                </div>
              )}
            </motion.div>
          </div>

          <PlanningSidePanel stats={stats} activeDashboardTile={activeDashboardTile} onDashboardTileClick={openDashboardSection} />
        </section>

        <section className="mt-12">
          <div className="flex justify-between items-end mb-6">
            <div>
              <p className="text-gray-500 font-medium mb-1">Destination ideas</p>
              <h2 className="text-3xl font-bold text-gray-900">Plan around the journey mood</h2>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {destinationIdeas.map((idea) => (
              <button key={idea.id} type="button" onClick={() => updatePlan({ destination: idea.name })} className={`text-left bg-white rounded-[24px] overflow-hidden shadow-sm border transition-transform hover:-translate-y-1 ${destination.id === idea.id ? 'border-blue-500' : 'border-gray-100'}`}>
                <img src={idea.image} alt="" className="w-full h-44 object-cover" loading="lazy" />
                <div className="p-5">
                  <h3 className="font-bold text-xl text-gray-900">{idea.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{idea.mood}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    {idea.highlights.map((highlight) => <span key={highlight} className="text-xs font-bold bg-gray-100 rounded-full px-3 py-1 text-gray-600">{highlight}</span>)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default TravelPlanning;
