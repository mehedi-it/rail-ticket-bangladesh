import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export interface SelectOption {
  value: string;
  labelBn: string;
  labelEn: string;
  subLabel?: string;
}

interface SearchableSelectProps {
  id: string;
  label: string;
  placeholder: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  lang: 'bn' | 'en';
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  label,
  placeholder,
  options,
  value,
  onChange,
  lang,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  const filtered = options.filter((o) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      o.labelBn.toLowerCase().includes(q) ||
      o.labelEn.toLowerCase().includes(q) ||
      o.value.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[activeIndex]) {
        onChange(filtered[activeIndex].value);
        setOpen(false);
        setQuery('');
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-sm font-bold text-gray-800 mb-1.5">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-haspopup="listbox"
        onClick={() => {
          setOpen((v) => !v);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        className="w-full flex items-center justify-between px-3.5 py-2.5 text-left bg-white border border-gray-300 rounded-md text-base text-gray-900 hover:border-[#006A4E] focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
      >
        <span className={selected ? 'text-gray-900 font-medium truncate' : 'text-gray-400 truncate'}>
          {selected
            ? lang === 'bn'
              ? `${selected.labelBn} (${selected.labelEn})`
              : `${selected.labelEn}`
            : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-gray-500 shrink-0 ml-2" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute z-40 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 flex items-center gap-2 bg-slate-50">
            <Search className="w-4 h-4 text-gray-400" aria-hidden="true" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={lang === 'bn' ? 'খুঁজুন (বাংলা / English)...' : 'Search (Bangla / English)...'}
              className="w-full text-sm bg-transparent focus:outline-none text-gray-900"
              aria-label={`Search ${label}`}
            />
          </div>
          <ul
            id={`${id}-listbox`}
            role="listbox"
            className="max-h-56 overflow-y-auto divide-y divide-gray-50"
          >
            {filtered.length === 0 ? (
              <li className="px-3.5 py-3 text-sm text-gray-500 text-center">
                {lang === 'bn' ? 'কোনো ফলাফল পাওয়া যায়নি' : 'No matching option'}
              </li>
            ) : (
              filtered.map((opt, idx) => (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery('');
                  }}
                  className={`px-3.5 py-2.5 cursor-pointer text-sm flex items-center justify-between ${
                    idx === activeIndex ? 'bg-[#ECFDF5] text-[#006A4E]' : 'hover:bg-gray-50 text-gray-800'
                  } ${opt.value === value ? 'font-bold' : ''}`}
                >
                  <span>{lang === 'bn' ? opt.labelBn : opt.labelEn}</span>
                  <span className="text-xs text-gray-500">{lang === 'bn' ? opt.labelEn : opt.labelBn}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
