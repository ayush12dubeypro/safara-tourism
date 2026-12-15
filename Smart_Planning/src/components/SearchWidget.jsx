import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Calendar, ArrowRightLeft, ArrowLeftRight, User, MapPin, Navigation, Train } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Autocomplete from './forms/Autocomplete';
import { airports, cities, findNearestLocation, stations } from '../data/demo/locations';
import { addDaysISO, formatDateShort, todayISO } from '../utils/date';
import { buildResultUrl, validateSearch } from '../utils/search';

const today = todayISO();

const defaultState = {
  Trains: { from: stations[0], to: stations[1], date: today, travelClass: '3A', quota: 'GN', adults: 1, children: 0 },
  Flights: { from: airports[0], to: airports[1], departureDate: today, returnDate: addDaysISO(today, 3), tripType: 'oneway', adults: 1, children: 0, cabin: 'Economy' },
  Bus: { from: cities[0], to: cities[2], date: today, adults: 1, children: 0 },
  Hotels: { city: cities[2], checkIn: today, checkOut: addDaysISO(today, 1), rooms: 1, adults: 2, children: 0 },
};

const FieldShell = ({ icon, label, children, widthClass = 'flex-1 min-w-[140px]' }) => (
  <div className={`${widthClass} flex items-center bg-[#f5f6f8] rounded-full px-3.5 py-2 w-full hover:bg-gray-200 transition-colors h-[64px] focus-within:ring-2 focus-within:ring-blue-500 overflow-hidden`}>
    <div className="mr-2 text-gray-500 shrink-0">{icon}</div>
    <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
      <span className="text-[10px] text-gray-500 font-bold uppercase mb-0.5 truncate">{label}</span>
      {children}
    </div>
  </div>
);

const SearchWidget = ({ activeMode }) => {
  const navigate = useNavigate();
  const [state, setState] = useState(defaultState);
  const [errors, setErrors] = useState({});
  const [gpsCityLabel, setGpsCityLabel] = useState('');
  const manualOriginRef = useRef(false);

  const values = state[activeMode];
  const serviceType = activeMode === 'Bus' ? 'buses' : activeMode.toLowerCase();
  const mapIcon = <MapPin className="w-5 h-5" />;

  const applyGpsOrigin = (force = false) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (manualOriginRef.current && !force) return;
        const { latitude, longitude } = pos.coords;
        const nearStation = findNearestLocation(stations, latitude, longitude);
        const nearAirport = findNearestLocation(airports, latitude, longitude);
        const nearCity = findNearestLocation(cities, latitude, longitude);
        setState((current) => ({
          ...current,
          Trains: {
            ...current.Trains,
            from: nearStation || current.Trains.from,
            to: nearStation?.code === current.Trains.to?.code ? (stations.find((s) => s.code !== nearStation.code) || current.Trains.to) : current.Trains.to,
          },
          Flights: {
            ...current.Flights,
            from: nearAirport || current.Flights.from,
            to: nearAirport?.code === current.Flights.to?.code ? (airports.find((a) => a.code !== nearAirport.code) || current.Flights.to) : current.Flights.to,
          },
          Bus: {
            ...current.Bus,
            from: nearCity || current.Bus.from,
          },
        }));
        if (nearCity?.name) setGpsCityLabel(nearCity.name);
      },
      () => {},
      { timeout: 5000 },
    );
  };

  useEffect(() => {
    applyGpsOrigin(false);
  }, []);

  const update = (patch) => {
    if ('from' in patch) manualOriginRef.current = true;
    setState((current) => ({ ...current, [activeMode]: { ...current[activeMode], ...patch } }));
    setErrors({});
  };

  const queryValues = useMemo(() => {
    if (activeMode === 'Hotels') {
      return {
        city: values.city?.code,
        cityName: values.city?.name,
        checkIn: values.checkIn,
        checkOut: values.checkOut,
        rooms: values.rooms,
        adults: values.adults,
        children: values.children,
      };
    }
    return {
      from: values.from?.code,
      fromName: values.from?.name,
      to: values.to?.code,
      toName: values.to?.name,
      date: values.date || values.departureDate,
      departureDate: values.departureDate,
      travelClass: values.travelClass || values.cabin,
      quota: values.quota,
      tripType: values.tripType,
      returnDate: values.returnDate,
      adults: Number(values.adults || values.travellers || 1),
      children: Number(values.children || 0),
      travellers: Number(values.adults || values.travellers || 1) + Number(values.children || 0),
    };
  }, [activeMode, values]);

  const handleSearch = (compareFirst = false) => {
    const validation = validateSearch(serviceType, queryValues);
    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }
    const nextQuery = compareFirst ? { ...queryValues, compare: '1' } : queryValues;
    navigate(buildResultUrl(activeMode, nextQuery));
  };

  const swapButton = (
    <button
      type="button"
      onClick={() => update({ from: values.to, to: values.from })}
      className="bg-[#0055FF] text-white rounded-full p-2 z-10 md:-mx-4 border-[3px] border-white shadow-sm hover:scale-110 transition-transform focus:outline-none focus:ring-2 focus:ring-blue-500"
      aria-label="Swap origin and destination"
    >
      <ArrowRightLeft className="w-4 h-4" />
    </button>
  );

  const searchButton = (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full lg:w-auto">
      <button type="button" onClick={() => handleSearch(false)} className="bg-[#0055FF] hover:bg-blue-700 text-white rounded-full px-6 h-[64px] font-semibold flex items-center justify-center gap-2 transition-colors shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500">
        <Search className="w-4 h-4" />
        <span className="text-sm">Search</span>
      </button>
      <button type="button" onClick={() => handleSearch(true)} className="bg-slate-900 hover:bg-slate-800 text-white rounded-full px-5 h-[64px] font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-md focus:outline-none focus:ring-2 focus:ring-slate-500" title="Compare partner prices with mini logos and pay on SAFARA">
        <ArrowLeftRight className="w-4 h-4" />
        <span className="text-sm">Compare</span>
      </button>
    </div>
  );

  const dateInput = (id, label, value, onChange, min = today) => (
    <FieldShell icon={<Calendar className="w-5 h-5" />} label={label}>
      <input
        id={id}
        type="date"
        min={min}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="bg-transparent font-bold text-gray-900 text-sm outline-none"
        aria-label={label}
      />
      <span className="text-[11px] text-gray-500 mt-0.5">{value ? formatDateShort(value) : 'Select date'}</span>
    </FieldShell>
  );

  const renderTrainFields = () => (
    <>
      <Autocomplete id="train-from" label="From" kind="stations" value={values.from} onChange={(from) => update({ from })} icon={<Train className="w-5 h-5" />} />
      {swapButton}
      <Autocomplete id="train-to" label="To" kind="stations" value={values.to} onChange={(to) => update({ to })} icon={<Train className="w-5 h-5" />} />
      {dateInput('train-date', 'Departure date', values.date, (date) => update({ date }))}
      <FieldShell icon={<User className="w-4 h-4" />} label="Pax, Class & IRCTC Quota" widthClass="w-full lg:w-[265px] shrink-0">
        <div className="flex items-center justify-between gap-1 min-w-0 w-full">
          <select
            aria-label="Adult passengers"
            value={values.adults || 1}
            onChange={(event) => update({ adults: Number(event.target.value) })}
            className="bg-transparent font-bold text-[11px] outline-none min-w-0 cursor-pointer"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} Ad</option>
            ))}
          </select>
          <select
            aria-label="Child passengers (IRCTC berth fare)"
            value={values.children || 0}
            onChange={(event) => update({ children: Number(event.target.value) })}
            className="bg-transparent font-bold text-[11px] outline-none min-w-0 cursor-pointer"
            title="Official IRCTC rule: 5-11 yrs with full berth = 100% IRCTC fare; under 5 yrs without seat = Free"
          >
            {[0, 1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>{n} Ch</option>
            ))}
          </select>
          <select aria-label="Train class" value={values.travelClass} onChange={(event) => update({ travelClass: event.target.value })} className="bg-transparent font-bold text-[11px] outline-none min-w-0 cursor-pointer">
            {['SL', '3A', '2A', '1A', 'CC', 'EC'].map((item) => <option key={item}>{item}</option>)}
          </select>
          <select aria-label="Train quota" value={values.quota} onChange={(event) => update({ quota: event.target.value })} className="bg-transparent font-bold text-[11px] outline-none min-w-0 max-w-[74px] truncate cursor-pointer">
            <option value="GN">General</option>
            <option value="TQ">Tatkal</option>
            <option value="LD">Ladies</option>
            <option value="SS">Sr. Citizen</option>
          </select>
        </div>
      </FieldShell>
      {searchButton}
    </>
  );

  const renderFlightFields = () => (
    <>
      <Autocomplete id="flight-from" label="From" kind="airports" value={values.from} onChange={(from) => update({ from })} icon={mapIcon} />
      {swapButton}
      <Autocomplete id="flight-to" label="To" kind="airports" value={values.to} onChange={(to) => update({ to })} icon={mapIcon} />
      {dateInput('flight-date', 'Departure date', values.departureDate, (departureDate) => update({ departureDate }), today)}
      <FieldShell icon={<User className="w-5 h-5" />} label="Adult / Child & cabin">
        <div className="flex items-center gap-1.5">
          <select aria-label="Adult flight travellers" value={values.adults || 1} onChange={(event) => update({ adults: Number(event.target.value) })} className="bg-transparent font-bold text-xs outline-none">
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} Ad</option>)}
          </select>
          <select aria-label="Child flight travellers" value={values.children || 0} onChange={(event) => update({ children: Number(event.target.value) })} className="bg-transparent font-bold text-xs outline-none">
            {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} Ch</option>)}
          </select>
          <select value={values.cabin} onChange={(event) => update({ cabin: event.target.value })} className="bg-transparent font-bold text-xs outline-none">
            <option>Economy</option>
            <option>Premium Economy</option>
            <option>Business</option>
          </select>
        </div>
      </FieldShell>
      {searchButton}
    </>
  );

  const renderBusFields = () => (
    <>
      <Autocomplete id="bus-from" label="From" kind="cities" value={values.from} onChange={(from) => update({ from })} icon={mapIcon} />
      {swapButton}
      <Autocomplete id="bus-to" label="To" kind="cities" value={values.to} onChange={(to) => update({ to })} icon={mapIcon} />
      {dateInput('bus-date', 'Date of journey', values.date, (date) => update({ date }))}
      <FieldShell icon={<User className="w-4 h-4" />} label="Adult & Child" widthClass="w-full lg:w-[155px] shrink-0">
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Adult bus passengers"
            value={values.adults || 1}
            onChange={(event) => update({ adults: Number(event.target.value) })}
            className="bg-transparent font-bold text-xs outline-none"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} Ad</option>
            ))}
          </select>
          <select
            aria-label="Child bus passengers"
            value={values.children || 0}
            onChange={(event) => update({ children: Number(event.target.value) })}
            className="bg-transparent font-bold text-xs outline-none"
          >
            {[0, 1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>{n} Ch</option>
            ))}
          </select>
        </div>
      </FieldShell>
      {searchButton}
    </>
  );

  const renderHotelFields = () => (
    <>
      <Autocomplete id="hotel-city" label="City, property or location" kind="cities" value={values.city} onChange={(city) => update({ city })} icon={mapIcon} />
      {dateInput('hotel-checkin', 'Check-in', values.checkIn, (checkIn) => update({ checkIn, checkOut: values.checkOut <= checkIn ? addDaysISO(checkIn, 1) : values.checkOut }))}
      {dateInput('hotel-checkout', 'Check-out', values.checkOut, (checkOut) => update({ checkOut }), addDaysISO(values.checkIn, 1))}
      <FieldShell icon={<User className="w-5 h-5" />} label="Guests & rooms">
        <div className="flex gap-2 text-sm font-bold">
          <input type="number" min="1" max="6" value={values.rooms} onChange={(event) => update({ rooms: event.target.value })} className="w-10 bg-transparent outline-none" aria-label="Rooms" /> rooms
          <input type="number" min="1" max="12" value={values.adults} onChange={(event) => update({ adults: event.target.value })} className="w-10 bg-transparent outline-none" aria-label="Adults" /> adults
        </div>
      </FieldShell>
      {searchButton}
    </>
  );

  const getFields = () => {
    switch (activeMode) {
      case 'Flights': return renderFlightFields();
      case 'Bus': return renderBusFields();
      case 'Hotels': return renderHotelFields();
      default: return renderTrainFields();
    }
  };

  return (
    <div className="w-full flex flex-col items-center relative">
      <motion.div className="w-full bg-white rounded-[40px] shadow-lg relative z-[60] p-1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <AnimatePresence mode="wait">
          <motion.div key={activeMode} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.3 }} className="flex flex-col lg:flex-row lg:flex-wrap xl:flex-nowrap items-stretch lg:items-center w-full gap-2 p-2">
            {getFields()}
          </motion.div>
        </AnimatePresence>
      </motion.div>
      {Object.keys(errors).length > 0 && (
        <div className="mt-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm font-semibold">
          {Object.values(errors)[0]}
        </div>
      )}
      <motion.div className="bg-[#ccf2d9] rounded-b-[24px] px-8 py-3.5 flex flex-wrap items-center justify-center gap-5 md:gap-8 text-[11px] font-bold text-green-900 -mt-6 pt-8 w-[96%] z-0" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }}>
        <button type="button" onClick={() => applyGpsOrigin(true)} className="inline-flex items-center gap-1 rounded-full bg-emerald-700/15 px-3 py-1 hover:bg-emerald-700/25 transition-colors">
          <Navigation className="w-3 h-3" />
          <span>{gpsCityLabel ? `GPS Origin: ${gpsCityLabel}` : 'Use Current GPS Location'}</span>
        </button>
        <span>SAFARA Direct Comparison</span>
        <span>On-Site UPI &amp; Razorpay</span>
        <span>Demo data labelled</span>
      </motion.div>
    </div>
  );
};

export default SearchWidget;
