import { type ChangeEvent } from 'react';
import { formatCOPDigits, parseCOPInput } from '../../utils/formatters';

interface CurrencyInputProps {
  id?: string;
  label?: string;
  error?: string;
  hint?: string;
  value: number | string | null | undefined;
  onChange: (value: number) => void;
  placeholder?: string;
  disabled?: boolean;
  max?: number;
  className?: string;
  inputClassName?: string;
}

export const CurrencyInput = ({
  id,
  label,
  error,
  hint,
  value,
  onChange,
  placeholder = '0',
  disabled = false,
  max,
  className = '',
  inputClassName = '',
}: CurrencyInputProps) => {
  const numericVal = Number(value ?? 0);
  const displayValue =
    !Number.isNaN(numericVal) && numericVal > 0
      ? formatCOPDigits(String(Math.round(numericVal)))
      : '';

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    let parsed = parseCOPInput(e.target.value);
    if (max !== undefined && parsed > max) {
      parsed = max;
    }
    onChange(parsed);
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[var(--color-text)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <span
          className="absolute left-3.5 text-sm font-bold text-[var(--color-text-muted)] pointer-events-none select-none"
          aria-hidden="true"
        >
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          className={`w-full pl-8 pr-3.5 py-2.5 min-h-[44px] rounded-xl border bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#e74c3c]/40 focus:border-[#e74c3c] transition-colors ${
            error ? 'border-red-500' : 'border-[var(--color-border)]'
          } ${inputClassName}`}
        />
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      {!error && hint && (
        <p className="text-xs text-[var(--color-text-muted)] mt-1">{hint}</p>
      )}
    </div>
  );
};

export default CurrencyInput;
