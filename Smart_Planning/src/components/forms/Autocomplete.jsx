import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { searchLocations } from '../../data/demo/locations';

const collections = {
  stations: () => import('../../data/demo/locations').then((m) => m.stations),
  airports: () => import('../../data/demo/locations').then((m) => m.airports),
  cities: () => import('../../data/demo/locations').then((m) => m.cities),
};

const formatDisplay = (val) => (val?.name ? `${val.name}${val.code ? ` (${val.code})` : ''}` : '');

const Autocomplete = ({ id, label, kind, value, onChange, icon, placeholder }) => {
  const [query, setQuery] = useState(() => formatDisplay(value));
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setQuery(formatDisplay(value));
    setDirty(false);
  }, [value]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const collection = await collections[kind]();
      const localMatches = searchLocations(collection, dirty ? query : '');
      if (!cancelled) setItems(localMatches);
      if (kind === 'stations' && dirty && query.trim().length >= 2) {
        try {
          const res = await fetch(`/api/locations?kind=stations&q=${encodeURIComponent(query.trim())}`);
          const json = await res.json();
          if (!cancelled && Array.isArray(json?.results) && json.results.length) {
            setItems(json.results);
          }
        } catch {
          /* keep local station matches */
        }
      }
    }, dirty ? 140 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [kind, query, dirty]);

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
    setQuery(formatDisplay(item));
    setDirty(false);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative flex-1 min-w-[155px]">
      <label htmlFor={id} className="sr-only">{label}</label>
      <div
        onClick={() => {
          inputRef.current?.focus();
          setOpen(true);
        }}
        className="flex items-center bg-[#f5f6f8] rounded-full px-4 py-2.5 w-full hover:bg-gray-200 transition-colors h-[64px] focus-within:ring-2 focus-within:ring-blue-500 cursor-text"
      >
        <div className="mr-2.5 text-gray-500 shrink-0">{icon || <Search className="w-4 h-4" />}</div>
        <div className="flex flex-col flex-1 min-w-0">
          <span className="text-[10px] text-gray-500 font-bold uppercase mb-0.5">{label}</span>
          <input
            ref={inputRef}
            id={id}
            type="text"
            value={query}
            placeholder={placeholder || `Search ${label.toLowerCase()}...`}
            autoComplete="off"
            onFocus={(event) => {
              setOpen(true);
              setDirty(false);
              event.target.select();
            }}
            onChange={(event) => {
              const nextVal = event.target.value;
              setQuery(nextVal);
              setDirty(true);
              setActiveIndex(0);
              setOpen(true);
            }}
            onBlur={() => {
              if (dirty && query.trim()) {
                const match = options[0];
                if (match) {
                  selectItem(match);
                } else {
                  onChange({
                    code: query.trim().toUpperCase().slice(0, 6),
                    name: query.trim(),
                  });
                }
              }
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
            className="w-full bg-transparent outline-none font-bold text-gray-900 text-sm truncate placeholder:text-gray-400"
          />
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400 ml-1 shrink-0" />
      </div>
      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[78px] z-[90] bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden max-h-72 overflow-y-auto"
        >
          {options.length ? options.map((item, index) => (
            <button
              key={`${item.code}-${item.name}`}
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                selectItem(item);
              }}
              className={`w-full text-left px-4 py-3 hover:bg-blue-50 ${activeIndex === index ? 'bg-blue-50' : ''}`}
            >
              <span className="block font-bold text-sm text-gray-900">{item.name} ({item.code})</span>
              <span className="block text-xs text-gray-500">{[item.city, item.state].filter(Boolean).join(' · ')}</span>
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
