const trimTrailingSlashes = (value) => value.replace(/\/+$/, '');

const dashboardBaseUrl = trimTrailingSlashes(
  import.meta.env.VITE_DASHBOARD_URL?.trim() || 'http://localhost:5178',
);
const authApiBaseUrl = trimTrailingSlashes(
  import.meta.env.VITE_AUTH_API_URL?.trim() || 'http://localhost:5179',
);
const smartPlanningBaseUrl = trimTrailingSlashes(
  import.meta.env.VITE_SMART_PLANNING_URL?.trim() || 'http://localhost:5174',
);
const safetyCenterBaseUrl = trimTrailingSlashes(
  import.meta.env.VITE_SAFETY_CENTER_URL?.trim() || 'http://localhost:5175',
);
const travelCommunityBaseUrl = trimTrailingSlashes(
  import.meta.env.VITE_TRAVEL_COMMUNITY_URL?.trim() || 'http://localhost:5177',
);

export const appLinks = {
  authApi: authApiBaseUrl,
  dashboard: `${dashboardBaseUrl}/dashboard`,
  admin: `${dashboardBaseUrl}/admin`,
  profile: `${dashboardBaseUrl}/profile`,
  help: `${dashboardBaseUrl}/dashboard?view=help`,
  smartPlanning: smartPlanningBaseUrl,
  safetyCenter: safetyCenterBaseUrl,
  safetyMonitoring: `${safetyCenterBaseUrl}?tab=monitoring`,
  safetySos: `${safetyCenterBaseUrl}?tab=sos`,
  safetyContacts: `${safetyCenterBaseUrl}?tab=contacts`,
  safetyReport: `${safetyCenterBaseUrl}?tab=incident`,
  travelCommunity: `${travelCommunityBaseUrl}/community`,
};
