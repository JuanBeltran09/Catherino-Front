import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type {
  DateRangePeriod,
  PaymentMethod,
  PaymentSplitInput,
  Sale,
} from '../types';

export interface SalesFilters {
  period?: DateRangePeriod;
  date?: string;
  startDate?: string;
  endDate?: string;
  paymentMethod?: PaymentMethod | '';
}

export interface CreateSalePayload {
  paymentMethod: PaymentMethod;
  nequiAccount?: string;
  payments?: PaymentSplitInput[];
  saleDate?: string;
  notes?: string;
  items: Array<{
    productVariantId: string;
    quantity: number;
    unitSalePrice: number;
  }>;
}

export const useSales = (filters: SalesFilters = { period: 'day' }) =>
  useQuery({
    queryKey: ['sales', filters],
    queryFn: () =>
      apiRequest<Sale[]>(
        `/sales${buildQueryString({
          period: filters.period,
          date: filters.date,
          startDate: filters.startDate,
          endDate: filters.endDate,
          paymentMethod: filters.paymentMethod || undefined,
        })}`,
      ),
  });

export const useNequiAccounts = () =>
  useQuery({
    queryKey: ['nequi-accounts'],
    queryFn: () => apiRequest<string[]>('/sales/nequi-accounts'),
    staleTime: 1000 * 60 * 10,
  });

export const useCreateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSalePayload) =>
      apiRequest<Sale>('/sales', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Venta registrada correctamente.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: CreateSalePayload & { id: string }) =>
      apiRequest<Sale>(`/sales/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Venta actualizada correctamente.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useCancelSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<Sale>(`/sales/${id}/cancel`, { method: 'PATCH' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Venta anulada y stock restaurado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
