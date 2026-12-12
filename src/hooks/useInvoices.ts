import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type { InvoiceStatus, PurchaseInvoice } from '../types';

export interface CreateInvoicePayload {
  invoiceNumber: string;
  brandId: string;
  issueDate?: string;
  dueDate: string;
  status?: InvoiceStatus;
  totalAmount?: number;
  notes?: string;
  items: Array<{
    productId?: string;
    newProduct?: {
      code?: string;
      name: string;
      categoryId: string;
      color?: string;
      description?: string;
      minSalePrice: number;
      salePrice: number;
    };
    unitCost: number;
    minSalePrice?: number;
    salePrice?: number;
    sizes: Array<{ size: string; quantity: number }>;
  }>;
}

export const useInvoices = (filters: {
  brandId?: string;
  status?: InvoiceStatus | '';
} = {}) =>
  useQuery({
    queryKey: ['invoices', filters],
    queryFn: () =>
      apiRequest<PurchaseInvoice[]>(
        `/invoices${buildQueryString({
          brandId: filters.brandId,
          status: filters.status || undefined,
        })}`,
      ),
  });

export const useCreateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) =>
      apiRequest<PurchaseInvoice>('/invoices', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Factura ${inv.invoiceNumber} registrada y stock actualizado.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: CreateInvoicePayload & { id: string }) =>
      apiRequest<PurchaseInvoice>(`/invoices/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Factura ${inv.invoiceNumber} actualizada correctamente.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateInvoiceStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) =>
      apiRequest<PurchaseInvoice>(`/invoices/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Estado de factura actualizado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
