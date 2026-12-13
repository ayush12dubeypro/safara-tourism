import { resultDataByType } from '../../../../../src/data/demo/results.js';
import { stations, airports, cities, searchLocations } from '../../../../../src/data/demo/locations.js';
import { addDaysISO } from '../../../../utils/date.js';

const catalogs = { stations, airports, cities };

function cloneWithSearchDates(items, query) {
  const date = query.get('date') || query.get('departureDate') || query.get('checkIn');
  return items.map((item) => {
    const copy = structuredClone(item);
    if (date && copy.departure) copy.departure.date = date;
    if (date && copy.arrival && copy.arrival.date < date) copy.arrival.date = addDaysISO(date, 1);
    if (query.get('from') && copy.origin) copy.origin.code = query.get('from');
    if (query.get('to') && copy.destination) copy.destination.code = query.get('to');
    if (query.get('city') && copy.location) copy.location.code = query.get('city');
    return copy;
  });
}

export class DemoTravelProvider {
  search(type, query) {
    const items = resultDataByType[type] || [];
    return {
      mode: 'demo',
      demo: true,
      source: 'demo',
      results: cloneWithSearchDates(items, query),
      message: 'DEMO MODE - results are sample data and are not live.',
    };
  }

  locations(kind, query) {
    return { results: searchLocations(catalogs[kind] || [], query.get('q')) };
  }

  revalidate(selection) {
    const item = (resultDataByType[selection.type] || []).find((entry) => entry.id === selection.id);
    if (!item) {
      return { available: false, status: 'unavailable', message: 'Selection could not be found in the active provider.' };
    }
    return {
      available: true,
      status: 'revalidated',
      demo: true,
      item,
      message: 'Demo revalidation complete. This is not live availability.',
    };
  }
}
