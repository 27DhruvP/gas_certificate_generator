import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Plus } from 'lucide-react';

interface ApplianceDropdownInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
}

export const ApplianceDropdownInput: React.FC<ApplianceDropdownInputProps> = ({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = '',
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [showAllOptions, setShowAllOptions] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter options based on typed input unless user explicitly clicked the arrow to see all
  const trimmed = value.trim().toLowerCase();
  const filteredOptions = showAllOptions || !trimmed
    ? options
    : options.filter((opt) => opt.toLowerCase().includes(trimmed));

  // Check if current value already exactly matches an existing option
  const exactMatch = options.some((opt) => opt.toLowerCase() === trimmed);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowAllOptions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelect = (selectedOption: string) => {
    onChange(selectedOption);
    setIsOpen(false);
    setShowAllOptions(false);
  };

  const handleToggleArrow = () => {
    if (!isOpen) {
      setShowAllOptions(true);
      setIsOpen(true);
    } else {
      setIsOpen(false);
      setShowAllOptions(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // If there's an exact match or first filtered option, user can press enter
      setIsOpen(false);
      setShowAllOptions(false);
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setShowAllOptions(false);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <label
        htmlFor={id}
        className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider"
      >
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setShowAllOptions(false);
            setIsOpen(true);
          }}
          onFocus={() => {
            setShowAllOptions(false);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full pl-3 pr-8 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium transition"
        />

        {/* Single clean dropdown toggle arrow button */}
        <button
          type="button"
          tabIndex={-1}
          onClick={handleToggleArrow}
          className="absolute inset-y-0 right-0 px-2 flex items-center text-slate-400 hover:text-slate-800 transition cursor-pointer"
          title={`Show ${label} options`}
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-amber-600' : ''
            }`}
          />
        </button>
      </div>

      {/* Single Floating Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-40 min-w-full w-max max-w-[min(90vw,440px)] mt-1 bg-white border border-slate-300 rounded-xl shadow-2xl max-h-64 overflow-y-auto divide-y divide-slate-100 left-0 animate-in fade-in-50 duration-100 ring-1 ring-black/5">
          {filteredOptions.length > 0 ? (
            <>
              {filteredOptions.map((opt) => {
                const isSelected = value.toLowerCase() === opt.toLowerCase();
                return (
                  <button
                    key={opt}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(opt);
                    }}
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-3.5 py-2 text-xs transition flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50 font-bold text-amber-950'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="text-left font-medium leading-snug whitespace-normal break-words">{opt}</span>
                    {isSelected && <Check className="w-4 h-4 text-amber-600 flex-shrink-0 ml-1" />}
                  </button>
                );
              })}

              {/* If user typed a custom value that isn't an exact match, give a quick confirm chip */}
              {trimmed.length > 0 && !exactMatch && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setIsOpen(false);
                    setShowAllOptions(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs bg-slate-50 hover:bg-slate-100 text-slate-700 transition flex items-center justify-between gap-2 cursor-pointer font-medium border-t border-slate-200"
                >
                  <span className="text-left leading-snug whitespace-normal break-words">Use custom: <strong>"{value}"</strong></span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 ml-1 flex-shrink-0">
                    Custom
                  </span>
                </button>
              )}
            </>
          ) : (
            <div className="p-2.5">
              <div className="px-2.5 py-2 bg-slate-50 rounded-md border border-slate-200 text-xs text-slate-700 flex items-center justify-between gap-2">
                <span className="text-left leading-snug whitespace-normal break-words">Custom entry: <strong>"{value}"</strong></span>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 ml-1 flex-shrink-0">
                  Custom
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5 px-1">
                Press Enter or click away to keep your custom entry.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
