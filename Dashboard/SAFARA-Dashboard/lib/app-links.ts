const localSmartPlanningUrl = 'http://localhost:5174';
const localSafetyCenterUrl = 'http://localhost:5175';
const localTravelCommunityUrl = 'http://localhost:5177';
const smartPlanningBaseUrl = (
  process.env.NEXT_PUBLIC_SMART_PLANNING_URL?.trim() || localSmartPlanningUrl
).replace(/\/+$/, '');
const safetyCenterBaseUrl = (
  process.env.NEXT_PUBLIC_SAFETY_CENTER_URL?.trim() || localSafetyCenterUrl
).replace(/\/+$/, '');
const travelCommunityBaseUrl = (
  process.env.NEXT_PUBLIC_TRAVEL_COMMUNITY_URL?.trim() || localTravelCommunityUrl
).replace(/\/+$/, '');

export const appLinks = {
  smartPlanningHome: smartPlanningBaseUrl,
  smartPlanningPlanner: `${smartPlanningBaseUrl}/travel-planning`,
  safetyCenter: safetyCenterBaseUrl,
  travelCommunity: `${travelCommunityBaseUrl}/community`,
} as const;
