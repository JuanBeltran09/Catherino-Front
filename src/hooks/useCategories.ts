import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type { Category } from '../types';

export const useCategories = (includeInactive = false) =>
  useQuery({
    queryKey: ['categories', { includeInactive }],
    queryFn: () =>
      apiRequest<Category[]>(
        `/categories${buildQueryString({ includeInactive: includeInactive ? 'true' : undefined })}`,
      ),
    staleTime: 1000 * 60 * 30,
  });

export const useCreateCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; defaultSizes: string[] }) =>
      apiRequest<Category>('/categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (cat) => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success(`Categoría "${cat.name}" creada.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      defaultSizes?: string[];
      active?: boolean;
    }) =>
      apiRequest<Category>(`/categories/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success('Categoría actualizada.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Categoría eliminada o desactivada.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
