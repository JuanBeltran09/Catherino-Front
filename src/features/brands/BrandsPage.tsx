import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import {
  useBrands,
  useCreateBrand,
  useDeleteBrand,
  useUpdateBrand,
} from '../../hooks/useBrands';
import type { Brand } from '../../types';
import Button from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { ConfirmDialog, EmptyState, SkeletonGrid } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';

const schema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio'),
  contactInfo: z.string().trim().optional(),
});
type FormValues = z.infer<typeof schema>;

export const BrandsPage = () => {
  const { data: brands = [], isLoading } = useBrands(true);
  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand();
  const deleteBrand = useDeleteBrand();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [toDelete, setToDelete] = useState<Brand | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', contactInfo: '' });
    setModalOpen(true);
  };

  const openEdit = (brand: Brand) => {
    setEditing(brand);
    reset({ name: brand.name, contactInfo: brand.contactInfo ?? '' });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    if (editing) {
      await updateBrand.mutateAsync({ id: editing.id, ...values });
    } else {
      await createBrand.mutateAsync(values);
    }
    setModalOpen(false);
  };

  const filtered = brands.filter(
    (b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      (b.contactInfo ?? '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Marcas y Proveedores</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Administra los proveedores de ropa (Naga, Concorde, Patprimo, etc.).
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Nueva Marca
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar marca o contacto..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[#e74c3c]/40"
          />
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-6 h-6" />}
          title="Sin marcas registradas"
          description="Crea tu primera marca o proveedor para asociar productos y facturas."
          action={<Button onClick={openCreate}>Crear primera marca</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((brand) => (
            <Card key={brand.id} className="p-5 flex flex-col justify-between gap-4 card-virtual-item">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold">{brand.name}</h3>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1">
                    {brand.contactInfo || 'Sin contacto registrado'}
                  </p>
                </div>
                <Badge tone={brand.active ? 'success' : 'neutral'}>
                  {brand.active ? 'Activa' : 'Inactiva'}
                </Badge>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)]">
                <span className="text-xs text-[var(--color-text-muted)]">
                  {brand._count?.products ?? 0} productos • {brand._count?.invoices ?? 0} facturas
                </span>
                <div className="flex items-center gap-1">
                  {!brand.active && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateBrand.mutate({ id: brand.id, active: true })}
                    >
                      Reactivar
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openEdit(brand)}
                    aria-label={`Editar ${brand.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setToDelete(brand)}
                    aria-label={`Eliminar ${brand.name}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Marca' : 'Nueva Marca'}
        size="sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Nombre *"
            placeholder="Ej: Patprimo"
            {...register('name')}
            error={errors.name?.message}
          />
          <Input
            label="Contacto / Teléfono / Ciudad"
            placeholder="Ej: WhatsApp 312 000 0000"
            {...register('contactInfo')}
            error={errors.contactInfo?.message}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createBrand.isPending || updateBrand.isPending}
            >
              {editing ? 'Guardar cambios' : 'Crear marca'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          await deleteBrand.mutateAsync(toDelete.id);
          setToDelete(null);
        }}
        title="Eliminar Marca"
        message={
          toDelete
            ? `¿Deseas eliminar "${toDelete.name}"? Si tiene productos o facturas asociadas, se desactivará para conservar el historial.`
            : ''
        }
        confirmLabel="Eliminar"
        loading={deleteBrand.isPending}
      />
    </div>
  );
};

export default BrandsPage;
