import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { searchLocations } from '../../data/demo/locations';

const collections = {
  stations: () => import('../../data/demo/locations').then((m) => m.stations),
  airports: () => import('../../data/demo/locations').then((m) => m.airports),
  cities: () => import('../../data/demo/locations').then((m) => m.cities),
};

const Autocomplete = ({ id, label, kind, value, onChange, icon, placeholder }) => {
  const [query, setQuery] = useState(value?.name || '');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(value?.name ? `${value.name}${value.code ? ` (${value.code})` : ''}` : '');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const collection = await collections[kind]();
      if (!cancelled) setItems(searchLocations(collection, query));
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [kind, query]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const listboxId = `${id}-listbox`;
  const options = useMemo(() => items, [items]);

  const selectItem = (item) => {
    onChange(item);
    setQuery(`${item.name}${item.code ? ` (${item.code})` : ''}`);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative flex-1 min-w-[190px]">
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className="flex items-center bg-[#f5f6f8] rounded-full px-5 py-3 w-full hover:bg-gray-200 transition-colors h-[72px] focus-within:ring-2 focus-within:ring-blue-500">
        <div className="mr-3 text-gray-500">{icon || <Search className="w-5 h-5" />}</div>
        <div className="flex flex-col flex-1 min-w-0">
          <span className="text-[10px] text-gray-500 font-bold uppercase mb-0.5">{label}</span>
          <input
            id={id}
            value={query}
            placeholder={placeholder}
            autoComplete="off"
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setOpen(false);
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((index) => Math.min(index + 1, options.length - 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, 0));
              }
              if (event.key === 'Enter' && open && options[activeIndex]) {
                event.preventDefault();
                selectItem(options[activeIndex]);
              }
            }}
            aria-controls={listboxId}
            aria-expanded={open}
            className="bg-transparent outline-none font-bold text-gray-900 text-sm truncate placeholder:text-gray-400"
          />
        </div>
      </div>
      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[78px] z-50 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden max-h-72 overflow-y-auto"
        >
          {options.length ? options.map((item, index) => (
            <button
              key={`${item.code}-${item.name}`}
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectItem(item)}
              className={`w-full text-left px-4 py-3 hover:bg-blue-50 ${activeIndex === index ? 'bg-blue-50' : ''}`}
            >
              <span className="block font-bold text-sm text-gray-900">{item.name}</span>
              <span className="block text-xs text-gray-500">{[item.code, item.city, item.state].filter(Boolean).join(' · ')}</span>
            </button>
          )) : (
            <div className="px-4 py-4 text-sm text-gray-500">No matching locations</div>
          )}
        </div>
      )}
    </div>
  );
};

export default Autocomplete;
