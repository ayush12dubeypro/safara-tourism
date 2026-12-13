export class HandoffTravelProvider {
  search(type) {
    return {
      mode: 'handoff',
      demo: false,
      live: false,
      source: 'handoff',
      results: [],
      message: `Live ${type} inventory requires an authorized provider API. SAFARA will not scrape or fake current availability.`,
    };
  }

  revalidate() {
    return {
      available: false,
      status: 'provider_required',
      message: 'Revalidation requires an authorized provider API.',
    };
  }
}
