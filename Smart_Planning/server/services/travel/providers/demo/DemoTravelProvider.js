import { resultDataByType } from '../../../../../src/data/demo/results.js';
import { stations, airports, cities, searchLocations } from '../../../../../src/data/demo/locations.js';
import { addDaysISO } from '../../../../utils/date.js';

const catalogs = { stations, airports, cities };

function cloneWithSearchDates(items, query) {
  const date = query.get('date') || query.get('departureDate') || query.get('checkIn');
  const fromCode = query.get('from');
  const fromName = query.get('fromName');
  const toCode = query.get('to');
  const toName = query.get('toName');
  const cityCode = query.get('city');
  const cityName = query.get('cityName');

  return items.map((item) => {
    const copy = structuredClone(item);
    if (date && copy.departure) copy.departure.date = date;
    if (date && copy.arrival && copy.arrival.date < date) copy.arrival.date = addDaysISO(date, 1);
    if (fromCode && copy.origin) copy.origin.code = fromCode;
    if (fromName && copy.origin) copy.origin.name = fromName;
    if (toCode && copy.destination) copy.destination.code = toCode;
    if (toName && copy.destination) copy.destination.name = toName;
    if (cityCode && copy.location) copy.location.code = cityCode;
    if (cityName && copy.location) copy.location.name = cityName;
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
