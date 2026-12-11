import { useId } from 'react';
import { Banknote, CreditCard, Smartphone } from 'lucide-react';
import { useNequiAccounts } from '../hooks/useSales';
import type { DirectPaymentMethod } from '../types';
import { Input } from './ui/FormControls';

const METHODS: Array<{
  value: DirectPaymentMethod;
  label: string;
  icon: typeof Banknote;
}> = [
  { value: 'EFECTIVO', label: 'Efectivo', icon: Banknote },
  { value: 'TARJETA', label: 'Tarjeta', icon: CreditCard },
  { value: 'NEQUI', label: 'Nequi', icon: Smartphone },
];

export const PaymentMethodSelector = ({
  paymentMethod,
  nequiAccount,
  onChangeMethod,
  onChangeNequiAccount,
  nequiError,
  label = 'Método de pago',
}: {
  paymentMethod: DirectPaymentMethod;
  nequiAccount: string;
  onChangeMethod: (method: DirectPaymentMethod) => void;
  onChangeNequiAccount: (account: string) => void;
  nequiError?: string;
  label?: string;
}) => {
  const { data: savedNequis = [] } = useNequiAccounts();
  const listId = useId();

  return (
    <div className="space-y-3">
      <div>
        <span className="block text-xs font-semibold text-[var(--color-text)] mb-1.5">
          {label}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {METHODS.map(({ value, label: mLabel, icon: Icon }) => {
            const active = paymentMethod === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onChangeMethod(value)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#e74c3c] text-white border-[#e74c3c] shadow-sm shadow-[#e74c3c]/25'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text)] hover:border-[#e74c3c]/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {mLabel}
              </button>
            );
          })}
        </div>
      </div>

      {paymentMethod === 'NEQUI' && (
        <div className="p-3.5 rounded-xl border border-[#e74c3c]/30 bg-[#fdecea]/40 dark:bg-red-950/20 space-y-2">
          <Input
            label="¿A cuál cuenta Nequi se envió? *"
            placeholder='Ej: "Nequi Sebas", "Nequi Flor"'
            value={nequiAccount}
            onChange={(e) => onChangeNequiAccount(e.target.value)}
            list={listId}
            error={nequiError}
          />
          <datalist id={listId}>
            {savedNequis.map((acc) => (
              <option key={acc} value={acc} />
            ))}
          </datalist>
          {savedNequis.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {savedNequis.map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => onChangeNequiAccount(acc)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    nequiAccount === acc
                      ? 'bg-[#e74c3c] text-white'
                      : 'bg-white dark:bg-slate-800 border border-[var(--color-border)] hover:border-[#e74c3c]'
                  }`}
                >
                  {acc}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentMethodSelector;
