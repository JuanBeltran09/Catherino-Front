import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type { Product } from '../types';

export interface ProductFilters {
  search?: string;
  brandId?: string;
  categoryId?: string;
  size?: string;
  lowStockOnly?: boolean;
  stockStatus?: 'in_stock' | 'out_of_stock' | 'all';
}

export interface ProductPayload {
  code?: string;
  name: string;
  description?: string;
  color?: string;
  purchasePrice: number;
  minSalePrice: number;
  salePrice: number;
  categoryId: string;
  brandId: string;
  variants: Array<{
    size: string;
    stock: number;
    purchasePrice?: number;
    sku?: string;
  }>;
}

export const useProducts = (filters: ProductFilters = {}) =>
  useQuery({
    queryKey: ['products', filters],
    queryFn: () =>
      apiRequest<Product[]>(
        `/products${buildQueryString({
          search: filters.search,
          brandId: filters.brandId,
          categoryId: filters.categoryId,
          size: filters.size,
          lowStockOnly: filters.lowStockOnly ? 'true' : undefined,
          stockStatus: filters.stockStatus,
        })}`,
      ),
  });

export const useCreateProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProductPayload) =>
      apiRequest<Product>('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (prod) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Producto "${prod.name}" registrado.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: Partial<ProductPayload> & { id: string; active?: boolean }) =>
      apiRequest<Product>(`/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Producto actualizado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateVariantStock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ variantId, stock }: { variantId: string; stock: number }) =>
      apiRequest(`/products/variants/${variantId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Stock actualizado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Producto eliminado o archivado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
