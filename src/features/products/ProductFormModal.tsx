import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useBrands } from '../../hooks/useBrands';
import { useCategories } from '../../hooks/useCategories';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useCreateProduct, useUpdateProduct } from '../../hooks/useProducts';
import type { Brand, Category, Product } from '../../types';
import QuickBrandModal from '../../components/quick-create/QuickBrandModal';
import QuickCategoryModal from '../../components/quick-create/QuickCategoryModal';
import Button from '../../components/ui/Button';
import CurrencyInput from '../../components/ui/CurrencyInput';
import { Input } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import SearchableSelect from '../../components/ui/SearchableSelect';

const variantSchema = z.object({
  size: z.string().trim().min(1, 'Talla requerida'),
  stock: z.coerce.number().int().min(0, 'Stock >= 0'),
  purchasePrice: z.coerce.number().min(0).optional(),
});

const productSchema = z
  .object({
    code: z.string().trim().optional(),
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    color: z.string().trim().optional(),
    description: z.string().trim().optional(),
    categoryId: z.string().min(1, 'Selecciona una categoría'),
    brandId: z.string().min(1, 'Selecciona una marca'),
    purchasePrice: z.coerce.number().min(0, 'Precio de compra inválido'),
    minSalePrice: z.coerce.number().min(0, 'Precio mínimo inválido'),
    salePrice: z.coerce.number().min(0, 'Precio de venta inválido'),
    variants: z.array(variantSchema).min(1, 'Agrega al menos una talla'),
  })
  .refine((d) => d.minSalePrice <= d.salePrice, {
    message: 'El precio mínimo no puede superar al precio de venta.',
    path: ['minSalePrice'],
  });

type FormValues = z.infer<typeof productSchema>;

const EMPTY_DEFAULTS: FormValues = {
  code: '',
  name: '',
  color: '',
  description: '',
  categoryId: '',
  brandId: '',
  purchasePrice: 0,
  minSalePrice: 0,
  salePrice: 0,
  variants: [{ size: 'M', stock: 1 }],
};

export const ProductFormModal = ({
  isOpen,
  onClose,
  product,
}: {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
}) => {
  const isEditing = Boolean(product);
  const { data: brands = [] } = useBrands();
  const { data: categories = [] } = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const { hasDraft, loadDraft, saveDraft, clearDraft } =
    useFormDraft<FormValues>('product-create', isOpen && !isEditing);

  const [quickBrandOpen, setQuickBrandOpen] = useState(false);
  const [quickCategoryOpen, setQuickCategoryOpen] = useState(false);
  const [customSize, setCustomSize] = useState('');

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: EMPTY_DEFAULTS,
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'variants',
  });

  // Inicializar al abrir
  useEffect(() => {
    if (!isOpen) return;
    if (product) {
      reset({
        code: product.code ?? '',
        name: product.name,
        color: product.color ?? '',
        description: product.description ?? '',
        categoryId: product.categoryId,
        brandId: product.brandId,
        purchasePrice: product.purchasePrice,
        minSalePrice: product.minSalePrice,
        salePrice: product.salePrice,
        variants:
          product.variants.length > 0
            ? product.variants.map((v) => ({
                size: v.size,
                stock: v.stock,
                purchasePrice: v.purchasePrice,
              }))
            : [{ size: 'Única', stock: 0 }],
      });
    } else {
      const saved = loadDraft();
      reset(saved ?? EMPTY_DEFAULTS);
    }
  }, [isOpen, product, loadDraft, reset]);

  // Guardar borrador automático en sessionStorage únicamente en creación
  useEffect(() => {
    if (!isOpen || isEditing) return;
    const subscription = watch((values) => {
      saveDraft(values as FormValues);
    });
    return () => subscription.unsubscribe();
  }, [isOpen, isEditing, watch, saveDraft]);

  const selectedCategoryId = watch('categoryId');
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const watchedVariants = watch('variants');

  const toggleSuggestedSize = (size: string) => {
    const idx = watchedVariants.findIndex((v) => v.size === size);
    if (idx >= 0) {
      if (watchedVariants.length > 1) {
        remove(idx);
      }
    } else {
      append({ size, stock: 1 });
    }
  };

  const applyAllSuggestedSizes = () => {
    if (!selectedCategory || selectedCategory.defaultSizes.length === 0) return;
    const existingBySize = new Map(
      watchedVariants.map((v) => [v.size, v.stock]),
    );
    replace(
      selectedCategory.defaultSizes.map((s) => ({
        size: s,
        stock: existingBySize.get(s) ?? 1,
      })),
    );
  };

  const handleCategoryChange = (catId: string) => {
    setValue('categoryId', catId, { shouldValidate: true });
    if (!isEditing) {
      const cat = categories.find((c) => c.id === catId);
      if (cat && cat.defaultSizes.length > 0) {
        replace(cat.defaultSizes.map((s) => ({ size: s, stock: 0 })));
      }
    }
  };

  const handleAddCustomSize = () => {
    const clean = customSize.trim();
    if (!clean) return;
    if (!watchedVariants.some((v) => v.size === clean)) {
      append({ size: clean, stock: 1 });
    }
    setCustomSize('');
  };

  const handleResetDraft = () => {
    clearDraft();
    reset(EMPTY_DEFAULTS);
  };

  const onSubmit = async (values: FormValues) => {
    const payload = {
      ...values,
      code: values.code || undefined,
      color: values.color || undefined,
      description: values.description || undefined,
      variants: values.variants.map((v) => ({
        size: v.size,
        stock: v.stock,
        purchasePrice: v.purchasePrice ?? values.purchasePrice,
      })),
    };

    try {
      if (product) {
        await updateProduct.mutateAsync({ id: product.id, ...payload });
      } else {
        await createProduct.mutateAsync(payload);
        clearDraft();
      }
      onClose();
    } catch {
      // El toast de error ya se muestra en onError; mantenemos el borrador intacto
    }
  };

  const isSaving = createProduct.isPending || updateProduct.isPending;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isEditing ? `Editar: ${product?.name}` : 'Nuevo Producto'}
        subtitle="Administra precios, marca, categoría y tallas disponibles."
        size="lg"
        isSubmitting={isSaving}
        submittingLabel={
          isEditing
            ? 'Guardando cambios del producto...'
            : 'Creando producto...'
        }
      >
        {!isEditing && hasDraft && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-amber-800 dark:text-amber-200">
              Borrador restaurado automáticamente de tu sesión actual.
            </span>
            <button
              type="button"
              onClick={() => {
                clearDraft();
                reset(EMPTY_DEFAULTS);
              }}
              className="inline-flex items-center gap-1 font-semibold text-amber-900 dark:text-amber-100 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Limpiar
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Código / Referencia (opcional)"
              placeholder="Ej: CAM-001"
              {...register('code')}
              error={errors.code?.message}
            />
            <div className="sm:col-span-2">
              <Input
                label="Nombre de la Prenda *"
                placeholder="Ej: Camisa Oxford Manga Larga"
                {...register('name')}
                error={errors.name?.message}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-end gap-2">
                <SearchableSelect
                  label="Categoría *"
                  placeholder="Selecciona una categoría..."
                  searchPlaceholder="Buscar categoría..."
                  options={categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                    sublabel: c.defaultSizes.join(', '),
                  }))}
                  value={selectedCategoryId}
                  onChange={handleCategoryChange}
                  error={errors.categoryId?.message}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setQuickCategoryOpen(true)}
                  title="Crear categoría sin perder el formulario"
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <div className="flex items-end gap-2">
                <Controller
                  control={control}
                  name="brandId"
                  render={({ field }) => (
                    <SearchableSelect
                      label="Marca / Proveedor *"
                      placeholder="Selecciona una marca..."
                      searchPlaceholder="Buscar marca..."
                      options={brands.map((b) => ({
                        value: b.id,
                        label: b.name,
                      }))}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.brandId?.message}
                    />
                  )}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setQuickBrandOpen(true)}
                  title="Crear marca sin perder el formulario"
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Input
              label="Color (opcional)"
              placeholder="Ej: Blanco / Azul"
              {...register('color')}
            />
            <Controller
              control={control}
              name="purchasePrice"
              render={({ field }) => (
                <CurrencyInput
                  label="Precio de Compra *"
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.purchasePrice?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="minSalePrice"
              render={({ field }) => (
                <CurrencyInput
                  label="Precio Mínimo *"
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.minSalePrice?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="salePrice"
              render={({ field }) => (
                <CurrencyInput
                  label="Precio de Venta *"
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.salePrice?.message}
                />
              )}
            />
          </div>

          <Input
            label="Descripción (opcional)"
            placeholder="Tela, corte o notas internas..."
            {...register('description')}
          />

          {/* Selector Multi-Talla */}
          <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold">Tallas y Stock Inicial</h4>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Marca varias tallas de la categoría y asigna la cantidad de cada una en un solo paso.
                </p>
              </div>
              {selectedCategory && selectedCategory.defaultSizes.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={applyAllSuggestedSizes}
                >
                  Cargar todas ({selectedCategory.defaultSizes.length})
                </Button>
              )}
            </div>

            {selectedCategory && selectedCategory.defaultSizes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedCategory.defaultSizes.map((size) => {
                  const active = watchedVariants.some((v) => v.size === size);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => toggleSuggestedSize(size)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#e74c3c] text-white border-[#e74c3c]'
                          : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[#e74c3c]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex gap-2 max-w-xs">
              <Input
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSize();
                  }
                }}
                placeholder="Otra talla personalizada..."
              />
              <Button type="button" variant="outline" onClick={handleAddCustomSize}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {errors.variants?.message && (
              <p className="text-xs text-red-500">{errors.variants.message}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]"
                >
                  <input
                    {...register(`variants.${index}.size`)}
                    className="w-16 px-2 py-1.5 rounded-lg border border-[var(--color-border)] bg-transparent text-xs font-bold text-center"
                    placeholder="Talla"
                  />
                  <div className="flex-1">
                    <input
                      type="number"
                      min={0}
                      {...register(`variants.${index}.stock`)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-transparent text-xs"
                      placeholder="Cant."
                    />
                  </div>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label="Quitar talla"
                      className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {!isEditing ? (
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[#e74c3c] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {hasDraft ? 'Borrar borrador actual' : 'Volver a rellenar'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} disabled={isSaving}>
                Cerrar
              </Button>
              <Button
                type="submit"
                loading={isSaving}
                loadingText={isEditing ? 'Guardando...' : 'Creando producto...'}
              >
                {isEditing ? 'Guardar cambios' : 'Crear Producto'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <QuickBrandModal
        isOpen={quickBrandOpen}
        onClose={() => setQuickBrandOpen(false)}
        onCreated={(brand: Brand) =>
          setValue('brandId', brand.id, { shouldValidate: true })
        }
      />

      <QuickCategoryModal
        isOpen={quickCategoryOpen}
        onClose={() => setQuickCategoryOpen(false)}
        onCreated={(category: Category) => {
          setValue('categoryId', category.id, { shouldValidate: true });
          if (!isEditing && category.defaultSizes.length > 0) {
            replace(category.defaultSizes.map((s) => ({ size: s, stock: 0 })));
          }
        }}
      />
    </>
  );
};

export default ProductFormModal;
