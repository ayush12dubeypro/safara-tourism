const localLandingUrl = 'http://localhost:5173';
const localSmartPlanningUrl = 'http://localhost:5174';
const localSafetyCenterUrl = 'http://localhost:5175';
const localTravelCommunityUrl = 'http://localhost:5177';
const landingBaseUrl = (
  process.env.NEXT_PUBLIC_LANDING_URL?.trim() || localLandingUrl
).replace(/\/+$/, '');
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
  landing: landingBaseUrl,
  smartPlanningHome: smartPlanningBaseUrl,
  smartPlanningPlanner: `${smartPlanningBaseUrl}/travel-planning`,
  safetyCenter: safetyCenterBaseUrl,
  travelCommunity: `${travelCommunityBaseUrl}/community`,
} as const;
