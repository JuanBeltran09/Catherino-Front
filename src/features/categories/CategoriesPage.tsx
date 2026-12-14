import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FolderTree, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '../../hooks/useCategories';
import { usePagination } from '../../hooks/usePagination';
import type { Category } from '../../types';
import Button from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import {
  ConfirmDialog,
  EmptyState,
  SkeletonGrid,
} from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';

const schema = z.object({
  name: z.string().trim().min(1, 'El nombre de la categoría es obligatorio'),
});
type FormValues = z.infer<typeof schema>;

const SIZE_PRESETS: Record<string, string[]> = {
  Camisas: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  Trajes: ['34', '36', '38', '40', '42', '44', '46'],
  Pantalones: ['28', '30', '32', '34', '36', '38', '40', '44'],
  Chaquetas: ['S', 'M', 'L', 'XL', 'XXL', '34', '36', '38', '40', '42'],
  Boxer: ['S', 'M', 'L', 'XL'],
  Interiores: ['30', '32', '34', '36', '38'],
};

export const CategoriesPage = () => {
  const { data: categories = [], isLoading } = useCategories(true);
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [sizes, setSizes] = useState<string[]>([]);
  const [sizeInput, setSizeInput] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const openCreate = () => {
    setEditing(null);
    reset({ name: '' });
    setSizes(['S', 'M', 'L', 'XL']);
    setSizeInput('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    reset({ name: cat.name });
    setSizes(cat.defaultSizes);
    setSizeInput('');
    setModalOpen(true);
  };

  const addSize = () => {
    const clean = sizeInput.trim();
    if (!clean) return;
    if (!sizes.includes(clean)) {
      setSizes((prev) => [...prev, clean]);
    }
    setSizeInput('');
  };

  const onSubmit = async (values: FormValues) => {
    try {
      if (editing) {
        await updateCategory.mutateAsync({
          id: editing.id,
          name: values.name,
          defaultSizes: sizes,
        });
      } else {
        await createCategory.mutateAsync({
          name: values.name,
          defaultSizes: sizes,
        });
      }
      setModalOpen(false);
    } catch {
      // Toast ya mostrado
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.defaultSizes.some((s) => s.toLowerCase().includes(q)),
    );
  }, [categories, search]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePagination(filtered, {
    defaultPageSize: 12,
    resetDeps: [search],
  });

  const isSaving = createCategory.isPending || updateCategory.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Categorías y Tallas
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Configura cada categoría con sus tallas sugeridas para agilizar la carga de prendas.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Nueva Categoría
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categoría o talla..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[#e74c3c]/40"
          />
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="w-6 h-6" />}
          title="Sin categorías"
          description="Crea categorías como Camisas, Pantalones, Trajes o Boxer con sus tallas estándar."
          action={<Button onClick={openCreate}>Crear categoría</Button>}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedItems.map((cat) => (
              <Card
                key={cat.id}
                className="p-5 flex flex-col justify-between gap-4 card-virtual-item"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-display text-lg font-bold">
                        {cat.name}
                      </h3>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {cat._count?.products ?? 0} productos asociados
                      </span>
                    </div>
                    <Badge tone={cat.active ? 'success' : 'neutral'}>
                      {cat.active ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {cat.defaultSizes.length === 0 ? (
                      <span className="text-xs text-[var(--color-text-muted)]">
                        Sin tallas predeterminadas
                      </span>
                    ) : (
                      cat.defaultSizes.map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-[var(--color-border)]"
                        >
                          {s}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-1 pt-3 border-t border-[var(--color-border)]">
                  {!cat.active && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateCategory.mutate({ id: cat.id, active: true })
                      }
                    >
                      Reactivar
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openEdit(cat)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setToDelete(cat)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[12, 24, 48]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel="categorías"
          />
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Categoría' : 'Nueva Categoría'}
        size="md"
        isSubmitting={isSaving}
        submittingLabel={
          editing ? 'Actualizando categoría...' : 'Creando categoría...'
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Nombre de la Categoría *"
            placeholder="Ej: Camisas Polo"
            {...register('name')}
            error={errors.name?.message}
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold">
                Tallas predeterminadas
              </span>
              <div className="flex flex-wrap gap-1">
                {Object.entries(SIZE_PRESETS).map(([presetName, list]) => (
                  <button
                    key={presetName}
                    type="button"
                    onClick={() => setSizes(list)}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-[#e74c3c]/15 hover:text-[#e74c3c] cursor-pointer"
                  >
                    {presetName}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 mb-3">
              <Input
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSize();
                  }
                }}
                placeholder="Añadir talla (ej: XL, 36, Única)"
              />
              <Button type="button" variant="outline" onClick={addSize}>
                Añadir
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] min-h-[46px]">
              {sizes.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1a1a1a] text-white dark:bg-slate-700"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() =>
                      setSizes((prev) => prev.filter((x) => x !== s))
                    }
                    className="hover:text-[#e74c3c] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={isSaving}
              loadingText={editing ? 'Guardando...' : 'Creando categoría...'}
            >
              {editing ? 'Guardar cambios' : 'Crear categoría'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteCategory.mutateAsync(toDelete.id);
            setToDelete(null);
          } catch {
            // Toast ya mostrado
          }
        }}
        title="Eliminar Categoría"
        message={
          toDelete
            ? `¿Eliminar "${toDelete.name}"? Si tiene productos asociados, se marcará como inactiva.`
            : ''
        }
        confirmLabel="Eliminar"
        loading={deleteCategory.isPending}
        loadingLabel="Eliminando categoría..."
      />
    </div>
  );
};

export default CategoriesPage;
