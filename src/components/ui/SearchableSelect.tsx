import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  allowClear?: boolean;
  emptyText?: string;
  className?: string;
}

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export const SearchableSelect = ({
  label,
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Buscar...',
  options,
  value,
  onChange,
  error,
  disabled = false,
  allowClear = false,
  emptyText = 'Sin coincidencias',
  className = '',
}: SearchableSelectProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return options;
    return options.filter(
      (o) =>
        normalizeText(o.label).includes(q) ||
        (o.sublabel ? normalizeText(o.sublabel).includes(q) : false),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[var(--color-text)] mb-1.5">
          {label}
        </span>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border bg-[var(--color-surface)] text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          error
            ? 'border-red-500'
            : open
              ? 'border-[#e74c3c] ring-2 ring-[#e74c3c]/30'
              : 'border-[var(--color-border)] hover:border-slate-400'
        }`}
      >
        <span
          className={`truncate ${
            selected
              ? 'text-[var(--color-text)] font-medium'
              : 'text-[var(--color-text-muted)]'
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {allowClear && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setOpen(false);
              }}
              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-[var(--color-text-muted)]"
              title="Limpiar selección"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-[var(--color-text-muted)] transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden">
          <div className="p-2 border-b border-[var(--color-border)]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[#e74c3c]"
              />
            </div>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1">
            {allowClear && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                    value === ''
                      ? 'font-bold text-[#e74c3c]'
                      : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  <span>{placeholder}</span>
                  {value === '' && <Check className="w-3.5 h-3.5" />}
                </button>
              </li>
            )}

            {filtered.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-xs text-[var(--color-text-muted)]">
                {emptyText}
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#fdecea]/60 dark:bg-red-950/30' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-xs truncate ${
                            isSelected
                              ? 'font-bold text-[#e74c3c]'
                              : 'font-medium text-[var(--color-text)]'
                          }`}
                        >
                          {opt.label}
                        </p>
                        {opt.sublabel && (
                          <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                            {opt.sublabel}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#e74c3c] shrink-0" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
};

export default SearchableSelect;
