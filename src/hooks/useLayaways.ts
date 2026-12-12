import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type {
  DirectPaymentMethod,
  Layaway,
  LayawayStatus,
  LayawaySummary,
  PaymentMethod,
  PaymentSplitInput,
} from '../types';

export const useLayaways = (filters: {
  status?: LayawayStatus | '';
  search?: string;
} = {}) =>
  useQuery({
    queryKey: ['layaways', filters],
    queryFn: () =>
      apiRequest<Layaway[]>(
        `/layaways${buildQueryString({
          status: filters.status || undefined,
          search: filters.search,
        })}`,
      ),
  });

export const useLayawaysSummary = () =>
  useQuery({
    queryKey: ['layaways', 'summary'],
    queryFn: () => apiRequest<LayawaySummary>('/layaways/summary'),
  });

export const useCreateLayaway = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      customerName: string;
      customerPhone?: string;
      initialPayment?: number;
      paymentMethod?: PaymentMethod;
      nequiAccount?: string;
      initialPayments?: PaymentSplitInput[];
      expiresAt?: string;
      notes?: string;
      items: Array<{
        productVariantId: string;
        quantity: number;
        agreedUnitPrice: number;
      }>;
    }) =>
      apiRequest<Layaway>('/layaways', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['layaways'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Apartado creado y stock reservado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useAddLayawayPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      amount: number;
      paymentMethod: PaymentMethod;
      nequiAccount?: string;
      payments?: PaymentSplitInput[];
      notes?: string;
    }) =>
      apiRequest<Layaway>(`/layaways/${id}/payments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['layaways'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Abono registrado en el apartado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useCompleteLayaway = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      finalPayment,
    }: {
      id: string;
      finalPayment?: {
        amount: number;
        paymentMethod: PaymentMethod;
        nequiAccount?: string;
        payments?: PaymentSplitInput[];
      };
    }) =>
      apiRequest<Layaway>(`/layaways/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ finalPayment }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['layaways'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['nequi-accounts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Apartado retirado y venta registrada con éxito.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useCancelLayaway = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      refunded: boolean;
      refundMethod?: DirectPaymentMethod;
      refundNequiAccount?: string;
      notes?: string;
    }) =>
      apiRequest<Layaway>(`/layaways/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['layaways'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Apartado cancelado y prendas devueltas al inventario.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
