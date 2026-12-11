import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type {
  DateRangePeriod,
  DirectPaymentMethod,
  Expense,
  RecurrenceFrequency,
  RecurringExpenseStatus,
} from '../types';

export const useExpenses = (filters: {
  period?: DateRangePeriod;
  date?: string;
  startDate?: string;
  endDate?: string;
} = { period: 'month' }) =>
  useQuery({
    queryKey: ['expenses', filters],
    queryFn: () =>
      apiRequest<Expense[]>(
        `/expenses${buildQueryString({
          period: filters.period,
          date: filters.date,
          startDate: filters.startDate,
          endDate: filters.endDate,
        })}`,
      ),
  });

export const useRecurringExpenses = (referenceDate?: string) =>
  useQuery({
    queryKey: ['expenses', 'recurring', { referenceDate }],
    queryFn: () =>
      apiRequest<RecurringExpenseStatus[]>(
        `/expenses/recurring${buildQueryString({ referenceDate })}`,
      ),
  });

export const useCreateExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      concept: string;
      category: string;
      amount: number;
      date?: string;
      paymentMethod: DirectPaymentMethod;
      nequiAccount?: string;
      notes?: string;
    }) =>
      apiRequest<Expense>('/expenses', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Gasto registrado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Gasto eliminado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useCreateRecurringTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      category: string;
      estimatedAmount: number;
      frequency: RecurrenceFrequency;
      dueDay?: number;
    }) =>
      apiRequest('/expenses/recurring', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Gasto recurrente creado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteRecurringTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/expenses/recurring/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Plantilla eliminada o desactivada.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const usePayRecurringExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      amount: number;
      paymentMethod: DirectPaymentMethod;
      nequiAccount?: string;
      periodKey?: string;
      date?: string;
      updateEstimatedAmount?: boolean;
      notes?: string;
    }) =>
      apiRequest<Expense>(`/expenses/recurring/${id}/pay`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Gasto recurrente marcado como Pagado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
