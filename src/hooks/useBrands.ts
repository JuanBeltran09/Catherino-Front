import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type { Brand } from '../types';

export const useBrands = (includeInactive = false) =>
  useQuery({
    queryKey: ['brands', { includeInactive }],
    queryFn: () =>
      apiRequest<Brand[]>(
        `/brands${buildQueryString({ includeInactive: includeInactive ? 'true' : undefined })}`,
      ),
    staleTime: 1000 * 60 * 30,
  });

export const useCreateBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; contactInfo?: string }) =>
      apiRequest<Brand>('/brands', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (brand) => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      toast.success(`Marca "${brand.name}" creada.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      contactInfo?: string;
      active?: boolean;
    }) =>
      apiRequest<Brand>(`/brands/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success('Marca actualizada.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/brands/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      toast.success('Marca eliminada o desactivada.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
