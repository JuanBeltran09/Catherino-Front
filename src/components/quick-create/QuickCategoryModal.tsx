import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, X } from 'lucide-react';
import { useCreateCategory } from '../../hooks/useCategories';
import type { Category } from '../../types';
import Button from '../ui/Button';
import { Input } from '../ui/FormControls';
import Modal from '../ui/Modal';

const schema = z.object({
  name: z.string().trim().min(1, 'El nombre de la categoría es obligatorio'),
});

type FormValues = z.infer<typeof schema>;

const PRESET_TEMPLATES: Record<string, string[]> = {
  Letras: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  Pantalón: ['28', '30', '32', '34', '36', '38', '40', '44'],
  Trajes: ['34', '36', '38', '40', '42', '44', '46'],
  Boxer: ['S', 'M', 'L', 'XL'],
};

export const QuickCategoryModal = ({
  isOpen,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (category: Category) => void;
}) => {
  const createCategory = useCreateCategory();
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [sizeInput, setSizeInput] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '' },
  });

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
      const created = await createCategory.mutateAsync({
        name: values.name,
        defaultSizes: sizes,
      });
      reset();
      onCreated(created);
      onClose();
    } catch {
      // Toast ya mostrado
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Nueva Categoría"
      subtitle="Define las tallas sugeridas para precargarlas automáticamente."
      size="md"
      isSubmitting={createCategory.isPending}
      submittingLabel="Creando categoría..."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          id="quick-cat-name"
          label="Nombre de la Categoría *"
          placeholder="Ej: Camisas Polo, Buzos, Sudaderas"
          {...register('name')}
          error={errors.name?.message}
          autoFocus
        />

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold">Tallas sugeridas</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(PRESET_TEMPLATES).map(([label, preset]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSizes(preset)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-[#e74c3c]/15 hover:text-[#e74c3c] transition-colors cursor-pointer"
                >
                  {label}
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
              placeholder="Agregar talla (ej: M, 32, Única)"
            />
            <Button type="button" variant="outline" onClick={addSize}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 min-h-[38px] p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
            {sizes.length === 0 ? (
              <span className="text-xs text-[var(--color-text-muted)]">
                Sin tallas agregadas aún.
              </span>
            ) : (
              sizes.map((s) => (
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
                    aria-label={`Quitar talla ${s}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={createCategory.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            loading={createCategory.isPending}
            loadingText="Creando categoría..."
          >
            Crear y Seleccionar
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default QuickCategoryModal;
