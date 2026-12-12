import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type {
  CashTransfer,
  DashboardData,
  DateRangePeriod,
  FinanceSummaryReport,
  NequiAccountBalance,
} from '../types';

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiRequest<DashboardData>('/finance/reports/dashboard'),
  });

export const useFinanceSummary = (filters: {
  period: DateRangePeriod;
  date?: string;
  startDate?: string;
  endDate?: string;
}) =>
  useQuery({
    queryKey: ['reports', 'summary', filters],
    queryFn: () =>
      apiRequest<FinanceSummaryReport>(
        `/finance/reports/summary${buildQueryString({
          period: filters.period,
          date: filters.date,
          startDate: filters.startDate,
          endDate: filters.endDate,
        })}`,
      ),
  });

export const useNequiBalances = () =>
  useQuery({
    queryKey: ['reports', 'nequi-balances'],
    queryFn: () =>
      apiRequest<NequiAccountBalance[]>('/finance/reports/nequi-balances'),
  });

export const useCreateCashTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      amount: number;
      fromNequiAccount: string;
      date?: string;
      notes?: string;
    }) =>
      apiRequest<CashTransfer>('/finance/transfers', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      toast.success('Retiro de Nequi a Efectivo registrado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteCashTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/finance/transfers/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Retiro eliminado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
