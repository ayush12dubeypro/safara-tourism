import { addDaysISO } from '../../../utils/date.js';
import { estimatePlannedCosts } from './budget.js';

const activityBank = {
  relaxed: [
    { title: 'Late breakfast', category: 'food', weight: 1 },
    { title: 'Scenic walk', category: 'activities', weight: 0.7 },
    { title: 'Sunset pause', category: 'local_transport', weight: 0.6 },
  ],
  balanced: [
    { title: 'Morning landmark', category: 'activities', weight: 1 },
    { title: 'Local market', category: 'shopping', weight: 0.8 },
    { title: 'Transit buffer', category: 'local_transport', weight: 0.5 },
    { title: 'Signature dinner', category: 'food', weight: 1 },
  ],
  packed: [
    { title: 'Early landmark', category: 'activities', weight: 1 },
    { title: 'Museum or fort', category: 'tickets', weight: 0.9 },
    { title: 'Food trail', category: 'food', weight: 1 },
    { title: 'Evening viewpoint', category: 'local_transport', weight: 0.6 },
    { title: 'Night market', category: 'shopping', weight: 0.8 },
  ],
  safety: [
    { title: 'Route check-in', category: 'local_transport', weight: 0.5 },
    { title: 'Daylight sightseeing', category: 'activities', weight: 0.9 },
    { title: 'Verified transport', category: 'local_transport', weight: 0.8 },
    { title: 'Document review', category: 'misc', weight: 0.3 },
  ],
};

export function getTripDays(startDate, endDate) {
  const days = [];
  let current = startDate;
  while (current <= endDate && days.length < 21) {
    days.push(current);
    current = addDaysISO(current, 1);
  }
  return days.length ? days : [startDate];
}

function costPoolForDay(plannedCosts, dayCount) {
  const variableCategories = ['food', 'activities', 'shopping', 'local_transport', 'tickets', 'misc'];
  const variableTotal = variableCategories.reduce((total, key) => total + Number(plannedCosts[key] || 0), 0);
  return Math.max(0, Math.round(variableTotal / Math.max(1, dayCount)));
}

export function buildItinerary(plan) {
  const { destination, startDate, endDate, mode } = plan;
  const activities = activityBank[mode] || activityBank.balanced;
  const dates = getTripDays(startDate, endDate);
  const plannedCosts = estimatePlannedCosts(plan);
  const dailyPool = costPoolForDay(plannedCosts, dates.length);
  const totalWeight = activities.reduce((total, activity) => total + activity.weight, 0);
  const times = ['09:30', '12:30', '15:30', '18:00', '20:00'];

  return dates.map((date, index) => {
    const dayActivities = activities.map((activity, activityIndex) => ({
      id: `${date}-${activityIndex}`,
      time: times[activityIndex],
      title: activity.title,
      note: activityIndex === 2 ? 'Keep travel time flexible.' : 'Budget-aware stop in your plan.',
      estimatedCost: Math.max(100, Math.round((dailyPool * activity.weight) / totalWeight)),
      category: activity.category,
      done: false,
    }));
    return {
      id: `${destination}-${date}`,
      day: index + 1,
      date,
      title: index === 0 ? `Arrive in ${destination}` : `Explore ${destination}`,
      suggestedDailyBudget: dailyPool,
      dailyEstimatedCost: dayActivities.reduce((total, activity) => total + activity.estimatedCost, 0),
      activities: dayActivities,
    };
  });
}

export function countActivities(days) {
  return days.reduce((total, day) => total + day.activities.length, 0);
}

export function plannedCostsFromItinerary(plan, days) {
  const base = estimatePlannedCosts(plan);
  const itineraryTotals = days.reduce((totals, day) => {
    for (const activity of day.activities) {
      totals[activity.category] = (totals[activity.category] || 0) + Number(activity.estimatedCost || 0);
    }
    return totals;
  }, {});
  return {
    ...base,
    ...itineraryTotals,
  };
}
