import { useId } from 'react';
import {
  Banknote,
  CreditCard,
  Layers,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useNequiAccounts } from '../hooks/useSales';
import type {
  DirectPaymentMethod,
  PaymentMethod,
  PaymentSplitInput,
} from '../types';
import { formatCOP } from '../utils/formatters';
import CurrencyInput from './ui/CurrencyInput';
import { Input, Select } from './ui/FormControls';

const DIRECT_METHODS: Array<{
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
  allowMixed = false,
  totalAmount = 0,
  mixedPayments = [],
  onChangeMixedPayments,
}: {
  paymentMethod: PaymentMethod;
  nequiAccount: string;
  onChangeMethod: (method: PaymentMethod) => void;
  onChangeNequiAccount: (account: string) => void;
  nequiError?: string;
  label?: string;
  allowMixed?: boolean;
  totalAmount?: number;
  mixedPayments?: PaymentSplitInput[];
  onChangeMixedPayments?: (splits: PaymentSplitInput[]) => void;
}) => {
  const { data: savedNequis = [] } = useNequiAccounts();
  const listId = useId();

  const methods: Array<{
    value: PaymentMethod;
    label: string;
    icon: typeof Banknote;
  }> = allowMixed
    ? [...DIRECT_METHODS, { value: 'MIXTO', label: 'Mixto', icon: Layers }]
    : DIRECT_METHODS;

  const handleSelectMethod = (method: PaymentMethod) => {
    onChangeMethod(method);
    if (
      method === 'MIXTO' &&
      onChangeMixedPayments &&
      mixedPayments.length < 2
    ) {
      const half = totalAmount > 0 ? Math.floor(totalAmount / 2) : 0;
      const rest = totalAmount > 0 ? totalAmount - half : 0;
      onChangeMixedPayments([
        { paymentMethod: 'EFECTIVO', amount: half, nequiAccount: '' },
        { paymentMethod: 'NEQUI', amount: rest, nequiAccount: '' },
      ]);
    }
  };

  const mixedSum = mixedPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const remaining = totalAmount - mixedSum;

  const updateSplit = (idx: number, patch: Partial<PaymentSplitInput>) => {
    if (!onChangeMixedPayments) return;
    const next = [...mixedPayments];
    next[idx] = { ...next[idx], ...patch };
    onChangeMixedPayments(next);
  };

  const addSplit = () => {
    if (!onChangeMixedPayments) return;
    onChangeMixedPayments([
      ...mixedPayments,
      {
        paymentMethod: 'TARJETA',
        amount: remaining > 0 ? remaining : 0,
        nequiAccount: '',
      },
    ]);
  };

  const removeSplit = (idx: number) => {
    if (!onChangeMixedPayments || mixedPayments.length <= 2) return;
    onChangeMixedPayments(mixedPayments.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div>
        <span className="block text-xs font-semibold text-[var(--color-text)] mb-1.5">
          {label}
        </span>
        <div
          className={`grid gap-2 ${
            allowMixed ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {methods.map(({ value, label: mLabel, icon: Icon }) => {
            const active = paymentMethod === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => handleSelectMethod(value)}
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

      <datalist id={listId}>
        {savedNequis.map((acc) => (
          <option key={acc} value={acc} />
        ))}
      </datalist>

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

      {paymentMethod === 'MIXTO' && onChangeMixedPayments && (
        <div className="p-3.5 rounded-xl border border-[#e74c3c]/30 bg-[var(--color-surface-muted)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold">División del Pago Mixto</span>
            <span
              className={`font-semibold ${
                Math.abs(remaining) < 1
                  ? 'text-emerald-600'
                  : 'text-[#e74c3c]'
              }`}
            >
              {Math.abs(remaining) < 1
                ? 'Total cubierto ✓'
                : remaining > 0
                  ? `Faltan ${formatCOP(remaining)}`
                  : `Excede por ${formatCOP(Math.abs(remaining))}`}
            </span>
          </div>

          <div className="space-y-2.5">
            {mixedPayments.map((split, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-5">
                    <Select
                      label={`Método #${idx + 1}`}
                      value={split.paymentMethod}
                      onChange={(e) =>
                        updateSplit(idx, {
                          paymentMethod: e.target.value as DirectPaymentMethod,
                        })
                      }
                    >
                      <option value="EFECTIVO">Efectivo</option>
                      <option value="TARJETA">Tarjeta</option>
                      <option value="NEQUI">Nequi</option>
                    </Select>
                  </div>

                  <div className="sm:col-span-6">
                    <CurrencyInput
                      label="Monto"
                      value={split.amount}
                      onChange={(val) => updateSplit(idx, { amount: val })}
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    {mixedPayments.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeSplit(idx)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 cursor-pointer"
                        title="Quitar parte"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {split.paymentMethod === 'NEQUI' && (
                  <div className="space-y-1.5">
                    <Input
                      label="Cuenta Nequi *"
                      placeholder='Ej: "Nequi Sebas"'
                      value={split.nequiAccount ?? ''}
                      onChange={(e) =>
                        updateSplit(idx, { nequiAccount: e.target.value })
                      }
                      list={listId}
                    />
                    {savedNequis.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {savedNequis.map((acc) => (
                          <button
                            key={acc}
                            type="button"
                            onClick={() =>
                              updateSplit(idx, { nequiAccount: acc })
                            }
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer ${
                              split.nequiAccount === acc
                                ? 'bg-[#e74c3c] text-white'
                                : 'bg-[var(--color-surface-muted)] border border-[var(--color-border)]'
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
            ))}
          </div>

          <button
            type="button"
            onClick={addSplit}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e74c3c] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Agregar otro método
          </button>

          {nequiError && <p className="text-xs text-red-500">{nequiError}</p>}
        </div>
      )}
    </div>
  );
};

export default PaymentMethodSelector;
