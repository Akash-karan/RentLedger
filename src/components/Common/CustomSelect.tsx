import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  className = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full h-10 px-3.5 flex items-center justify-between text-left text-sm rounded-xl border transition-all ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-900/40 text-slate-400 dark:text-zinc-500 border-slate-200 dark:border-zinc-800'
            : 'border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-zinc-400 cursor-pointer overflow-hidden'
        }`}
      >
        <span className="truncate pr-2 font-medium text-xs sm:text-sm max-w-full">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Options Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 w-full bg-white dark:bg-[#18181b] border border-slate-200 dark:border-zinc-800 rounded-xl shadow-2xl z-[9999] max-h-60 overflow-y-auto p-1.5 animate-fadeIn">
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-slate-400 dark:text-zinc-500 font-medium text-center">
              No options available
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  title={opt.label}
                  className={`w-full min-w-0 px-3 py-2 text-left text-xs rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-zinc-800 font-bold text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/60 font-medium'
                  }`}
                >
                  <span className="truncate block max-w-full pr-2">
                    {opt.label}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-slate-900 dark:text-zinc-100 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
