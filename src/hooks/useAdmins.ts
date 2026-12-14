import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest } from '../services/apiClient';
import type { AdminInviteResponse, AdminUser } from '../types';

export const useAdmins = () =>
  useQuery({
    queryKey: ['admins'],
    queryFn: () => apiRequest<AdminUser[]>('/admins'),
  });

export const useCreateAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      displayName: string;
      email?: string;
      phone?: string;
    }) =>
      apiRequest<AdminInviteResponse>('/admins', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admins'] });
      toast.success(
        `Administrador "${res.admin.displayName}" creado. Comparte el código de activación.`,
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useReinviteAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<AdminInviteResponse>(`/admins/${id}/reinvite`, {
        method: 'POST',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admins'] });
      toast.success('Nuevo código de activación generado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useUpdateAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      displayName?: string;
      email?: string | null;
      phone?: string | null;
      isActive?: boolean;
    }) =>
      apiRequest<AdminUser>(`/admins/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admins'] });
      toast.success('Administrador actualizado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};

export const useDeleteAdmin = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/admins/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admins'] });
      toast.success('Administrador eliminado.');
    },
    onError: (err: Error) => toast.error(err.message),
  });
};
