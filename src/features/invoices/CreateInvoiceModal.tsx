import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useBrands } from '../../hooks/useBrands';
import { useCategories } from '../../hooks/useCategories';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useCreateInvoice, useUpdateInvoice } from '../../hooks/useInvoices';
import { useProducts } from '../../hooks/useProducts';
import type { Brand, Category, InvoiceStatus, PurchaseInvoice } from '../../types';
import { formatCOP, toLocalDateInputValue } from '../../utils/formatters';
import QuickBrandModal from '../../components/quick-create/QuickBrandModal';
import QuickCategoryModal from '../../components/quick-create/QuickCategoryModal';
import Button from '../../components/ui/Button';
import CurrencyInput from '../../components/ui/CurrencyInput';
import { Input, Select } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import SearchableSelect from '../../components/ui/SearchableSelect';

const sizeQtySchema = z.object({
  size: z.string().trim().min(1, 'Talla requerida'),
  quantity: z.coerce.number().int().min(1, 'Cantidad >= 1'),
});

const invoiceItemSchema = z
  .object({
    mode: z.enum(['existing', 'new']),
    productId: z.string().optional(),
    newName: z.string().optional(),
    newCode: z.string().optional(),
    newCategoryId: z.string().optional(),
    newColor: z.string().optional(),
    unitCost: z.coerce.number().min(0, 'Costo inválido'),
    minSalePrice: z.coerce.number().min(0).optional(),
    salePrice: z.coerce.number().min(0).optional(),
    sizes: z.array(sizeQtySchema).min(1, 'Agrega al menos una talla'),
  })
  .superRefine((item, ctx) => {
    if (item.mode === 'existing' && !item.productId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Selecciona un producto existente',
        path: ['productId'],
      });
    }
    if (item.mode === 'new') {
      if (!item.newName?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Nombre requerido',
          path: ['newName'],
        });
      }
      if (!item.newCategoryId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Categoría requerida',
          path: ['newCategoryId'],
        });
      }
      if ((item.minSalePrice ?? 0) > (item.salePrice ?? 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'El precio mínimo no puede superar el de venta',
          path: ['minSalePrice'],
        });
      }
    }
  });

const invoiceSchema = z.object({
  invoiceNumber: z.string().trim().min(1, 'Número de factura obligatorio'),
  brandId: z.string().min(1, 'Selecciona la marca de la factura'),
  issueDate: z.string().min(1),
  dueDate: z.string().min(1, 'Fecha límite obligatoria'),
  status: z.enum(['PENDIENTE', 'PAGADA']),
  useManualTotal: z.boolean(),
  manualTotalAmount: z.coerce.number().min(0).optional(),
  notes: z.string().optional(),
  items: z.array(invoiceItemSchema).min(1, 'Agrega al menos un producto'),
});

type FormValues = z.infer<typeof invoiceSchema>;

const makeDefaultValues = (): FormValues => ({
  invoiceNumber: '',
  brandId: '',
  issueDate: toLocalDateInputValue(),
  dueDate: toLocalDateInputValue(),
  status: 'PENDIENTE',
  useManualTotal: false,
  manualTotalAmount: 0,
  notes: '',
  items: [
    {
      mode: 'new',
      productId: '',
      newName: '',
      newCode: '',
      newCategoryId: '',
      newColor: '',
      unitCost: 0,
      minSalePrice: 0,
      salePrice: 0,
      sizes: [{ size: 'M', quantity: 1 }],
    },
  ],
});

function invoiceToFormValues(invoice: PurchaseInvoice): FormValues {
  const grouped = new Map<
    string,
    {
      productId: string;
      unitCost: number;
      minSalePrice: number;
      salePrice: number;
      sizes: Array<{ size: string; quantity: number }>;
    }
  >();

  let itemsSum = 0;
  for (const item of invoice.items) {
    itemsSum += item.subtotal;
    const prod = item.productVariant.product;
    const key = `${prod.id}::${item.unitCost}`;
    const existing = grouped.get(key);
    if (existing) {
      const sz = existing.sizes.find((s) => s.size === item.productVariant.size);
      if (sz) {
        sz.quantity += item.quantity;
      } else {
        existing.sizes.push({
          size: item.productVariant.size,
          quantity: item.quantity,
        });
      }
    } else {
      grouped.set(key, {
        productId: prod.id,
        unitCost: item.unitCost,
        minSalePrice:
          item.productVariant.minSalePrice ?? prod.minSalePrice ?? 0,
        salePrice: item.productVariant.salePrice ?? prod.salePrice ?? 0,
        sizes: [{ size: item.productVariant.size, quantity: item.quantity }],
      });
    }
  }

  const mappedItems: FormValues['items'] = Array.from(grouped.values()).map(
    (g) => ({
      mode: 'existing',
      productId: g.productId,
      newName: '',
      newCode: '',
      newCategoryId: '',
      newColor: '',
      unitCost: g.unitCost,
      minSalePrice: g.minSalePrice,
      salePrice: g.salePrice,
      sizes: g.sizes,
    }),
  );

  const differsFromSum = Math.abs(invoice.totalAmount - itemsSum) > 0.5;

  return {
    invoiceNumber: invoice.invoiceNumber,
    brandId: invoice.brandId,
    issueDate: toLocalDateInputValue(new Date(invoice.issueDate)),
    dueDate: toLocalDateInputValue(new Date(invoice.dueDate)),
    status: invoice.status,
    useManualTotal: differsFromSum,
    manualTotalAmount: invoice.totalAmount,
    notes: invoice.notes ?? '',
    items:
      mappedItems.length > 0 ? mappedItems : makeDefaultValues().items,
  };
}

export const CreateInvoiceModal = ({
  isOpen,
  onClose,
  invoice,
}: {
  isOpen: boolean;
  onClose: () => void;
  invoice?: PurchaseInvoice | null;
}) => {
  const isEditing = Boolean(invoice);
  const { data: brands = [] } = useBrands();
  const { data: categories = [] } = useCategories();
  const { data: allProducts = [] } = useProducts();
  const createInvoice = useCreateInvoice();
  const updateInvoice = useUpdateInvoice();

  const { hasDraft, loadDraft, saveDraft, clearDraft } =
    useFormDraft<FormValues>('invoice-create', isOpen && !isEditing);

  const [quickBrandOpen, setQuickBrandOpen] = useState(false);
  const [quickCategoryForRow, setQuickCategoryForRow] = useState<number | null>(
    null,
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: makeDefaultValues(),
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (invoice) {
      reset(invoiceToFormValues(invoice));
    } else {
      const saved = loadDraft();
      reset(saved ?? makeDefaultValues());
    }
  }, [isOpen, invoice, loadDraft, reset]);

  useEffect(() => {
    if (!isOpen || isEditing) return;
    const sub = watch((values) => saveDraft(values as FormValues));
    return () => sub.unsubscribe();
  }, [isOpen, isEditing, watch, saveDraft]);

  const selectedBrandId = watch('brandId');
  const watchedItems = watch('items');
  const useManualTotal = watch('useManualTotal');

  const brandProducts = selectedBrandId
    ? allProducts.filter((p) => p.brandId === selectedBrandId)
    : allProducts;

  const computedTotal = watchedItems.reduce((sum, item) => {
    const qty = (item.sizes || []).reduce(
      (qSum, s) => qSum + (Number(s.quantity) || 0),
      0,
    );
    return sum + (Number(item.unitCost) || 0) * qty;
  }, 0);

  const handleResetDraft = () => {
    clearDraft();
    reset(makeDefaultValues());
  };

  const onSubmit = async (values: FormValues) => {
    const payload = {
      invoiceNumber: values.invoiceNumber,
      brandId: values.brandId,
      issueDate: new Date(`${values.issueDate}T12:00:00`).toISOString(),
      dueDate: new Date(`${values.dueDate}T12:00:00`).toISOString(),
      status: values.status as InvoiceStatus,
      totalAmount: values.useManualTotal
        ? Number(values.manualTotalAmount ?? computedTotal)
        : computedTotal,
      notes: values.notes?.trim() || undefined,
      items: values.items.map((item) => {
        if (item.mode === 'existing') {
          return {
            productId: item.productId,
            unitCost: Number(item.unitCost),
            minSalePrice:
              item.minSalePrice !== undefined && item.minSalePrice > 0
                ? Number(item.minSalePrice)
                : undefined,
            salePrice:
              item.salePrice !== undefined && item.salePrice > 0
                ? Number(item.salePrice)
                : undefined,
            sizes: item.sizes.map((s) => ({
              size: s.size.trim(),
              quantity: Number(s.quantity),
            })),
          };
        }
        return {
          newProduct: {
            code: item.newCode?.trim() || undefined,
            name: item.newName!.trim(),
            categoryId: item.newCategoryId!,
            color: item.newColor?.trim() || undefined,
            minSalePrice: Number(item.minSalePrice ?? 0),
            salePrice: Number(item.salePrice ?? 0),
          },
          unitCost: Number(item.unitCost),
          sizes: item.sizes.map((s) => ({
            size: s.size.trim(),
            quantity: Number(s.quantity),
          })),
        };
      }),
    };

    try {
      if (invoice) {
        await updateInvoice.mutateAsync({ id: invoice.id, ...payload });
      } else {
        await createInvoice.mutateAsync(payload);
        clearDraft();
      }
      onClose();
    } catch {
      // El toast de error ya se muestra en onError; mantenemos el modal y el borrador intactos
    }
  };

  const isSaving = createInvoice.isPending || updateInvoice.isPending;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={
          isEditing
            ? `Editar Factura ${invoice?.invoiceNumber ?? ''}`
            : 'Registrar Factura de Proveedor'
        }
        subtitle={
          isEditing
            ? 'Al guardar se recalcularán automáticamente las diferencias de stock y costos.'
            : 'La marca de la factura se asignará automáticamente a los productos nuevos y sumará el stock por talla.'
        }
        size="xl"
        isSubmitting={isSaving}
        submittingLabel={
          isEditing
            ? 'Guardando cambios de la factura...'
            : 'Registrando factura y sumando stock...'
        }
      >
        {!isEditing && hasDraft && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-amber-800 dark:text-amber-200">
              Borrador de factura restaurado.
            </span>
            <button
              type="button"
              onClick={() => {
                clearDraft();
                reset(makeDefaultValues());
              }}
              className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Limpiar
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Datos cabecera de factura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2 flex items-end gap-2">
              <Controller
                control={control}
                name="brandId"
                render={({ field }) => (
                  <SearchableSelect
                    label="Marca / Empresa de la Factura *"
                    placeholder="Selecciona marca..."
                    searchPlaceholder="Buscar marca..."
                    options={brands.map((b) => ({ value: b.id, label: b.name }))}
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
                title="Crear marca nueva"
                className="shrink-0"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <Input
              label="N° de Factura *"
              placeholder="Ej: FAC-1024"
              {...register('invoiceNumber')}
              error={errors.invoiceNumber?.message}
            />

            <Input
              type="date"
              label="Fecha Registro *"
              {...register('issueDate')}
              error={errors.issueDate?.message}
            />

            <Input
              type="date"
              label="Fecha Límite Pago *"
              {...register('dueDate')}
              error={errors.dueDate?.message}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select label="Estado de la Factura" {...register('status')}>
              <option value="PENDIENTE">Pendiente de Pago</option>
              <option value="PAGADA">Pagada</option>
            </Select>

            <div className="sm:col-span-2">
              <Input
                label="Notas (opcional)"
                placeholder="Observaciones de entrega, flete o descuento..."
                {...register('notes')}
              />
            </div>
          </div>

          {/* Lista de prendas de la factura */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold">
                Prendas en la Factura ({fields.length})
              </h4>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  append({
                    mode: 'new',
                    productId: '',
                    newName: '',
                    newCode: '',
                    newCategoryId: '',
                    newColor: '',
                    unitCost: 0,
                    minSalePrice: 0,
                    salePrice: 0,
                    sizes: [{ size: 'M', quantity: 1 }],
                  })
                }
              >
                <Plus className="w-4 h-4" />
                Agregar otra prenda
              </Button>
            </div>

            {fields.map((field, index) => {
              const row = watchedItems[index];
              const rowErrors = errors.items?.[index];
              const selectedExisting =
                row?.mode === 'existing'
                  ? allProducts.find((p) => p.id === row.productId)
                  : undefined;

              const rowCategory =
                row?.mode === 'new'
                  ? categories.find((c) => c.id === row.newCategoryId)
                  : selectedExisting?.category;

              const hasCostChangeWithStock =
                selectedExisting &&
                selectedExisting.variants.some(
                  (v) =>
                    v.stock > 0 &&
                    Math.abs(v.purchasePrice - Number(row?.unitCost || 0)) > 0.01,
                );

              const updateSizes = (
                nextSizes: Array<{ size: string; quantity: number }>,
              ) => {
                setValue(`items.${index}.sizes`, nextSizes, {
                  shouldValidate: true,
                });
              };

              return (
                <div
                  key={field.id}
                  className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
                      <button
                        type="button"
                        onClick={() => setValue(`items.${index}.mode`, 'new')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          row?.mode === 'new'
                            ? 'bg-[#e74c3c] text-white'
                            : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        Producto Nuevo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setValue(`items.${index}.mode`, 'existing')
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          row?.mode === 'existing'
                            ? 'bg-[#e74c3c] text-white'
                            : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        Producto Existente
                      </button>
                    </div>

                    {fields.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                        Quitar prenda
                      </Button>
                    )}
                  </div>

                  {row?.mode === 'existing' ? (
                    <div className="space-y-3">
                      <SearchableSelect
                        label="Producto Existente *"
                        placeholder="Selecciona producto..."
                        searchPlaceholder="Buscar producto por nombre o código..."
                        options={brandProducts.map((p) => ({
                          value: p.id,
                          label: p.name,
                          sublabel: `${p.brand.name}${p.code ? ` • ${p.code}` : ''} • Costo: ${formatCOP(p.purchasePrice)}`,
                        }))}
                        value={row.productId ?? ''}
                        onChange={(prodId) => {
                          setValue(`items.${index}.productId`, prodId, {
                            shouldValidate: true,
                          });
                          const prod = allProducts.find((p) => p.id === prodId);
                          if (prod) {
                            setValue(`items.${index}.unitCost`, prod.purchasePrice);
                            setValue(
                              `items.${index}.minSalePrice`,
                              prod.minSalePrice,
                            );
                            setValue(`items.${index}.salePrice`, prod.salePrice);
                            if (prod.category.defaultSizes.length > 0) {
                              updateSizes([
                                {
                                  size: prod.category.defaultSizes[0],
                                  quantity: 1,
                                },
                              ]);
                            }
                          }
                        }}
                        error={rowErrors?.productId?.message}
                      />

                      {hasCostChangeWithStock && !isEditing && (
                        <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            Este producto tiene stock previo a otro costo. Se creará
                            automáticamente un <strong>nuevo lote/variante</strong>{' '}
                            a {formatCOP(row.unitCost)} sin alterar el precio de
                            compra del inventario anterior.
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <Input
                        label="Nombre de Prenda *"
                        placeholder="Ej: Camisa Polo"
                        {...register(`items.${index}.newName`)}
                        error={rowErrors?.newName?.message}
                      />
                      <div className="flex items-end gap-1.5">
                        <SearchableSelect
                          label="Categoría *"
                          placeholder="Categoría..."
                          searchPlaceholder="Buscar categoría..."
                          options={categories.map((c) => ({
                            value: c.id,
                            label: c.name,
                          }))}
                          value={row?.newCategoryId ?? ''}
                          onChange={(catId) => {
                            setValue(`items.${index}.newCategoryId`, catId, {
                              shouldValidate: true,
                            });
                            const cat = categories.find((c) => c.id === catId);
                            if (cat && cat.defaultSizes.length > 0) {
                              updateSizes([
                                { size: cat.defaultSizes[0], quantity: 1 },
                              ]);
                            }
                          }}
                          error={rowErrors?.newCategoryId?.message}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setQuickCategoryForRow(index)}
                          title="Crear categoría nueva"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                      <Input
                        label="Código (opcional)"
                        placeholder="CAM-01"
                        {...register(`items.${index}.newCode`)}
                      />
                      <Input
                        label="Color (opcional)"
                        placeholder="Negro"
                        {...register(`items.${index}.newColor`)}
                      />
                    </div>
                  )}

                  {/* Precios en formato COP */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Controller
                      control={control}
                      name={`items.${index}.unitCost`}
                      render={({ field: f }) => (
                        <CurrencyInput
                          label="Precio de Compra Unitario *"
                          value={f.value}
                          onChange={f.onChange}
                          error={rowErrors?.unitCost?.message}
                        />
                      )}
                    />
                    <Controller
                      control={control}
                      name={`items.${index}.minSalePrice`}
                      render={({ field: f }) => (
                        <CurrencyInput
                          label="Precio Mínimo Venta"
                          value={f.value}
                          onChange={f.onChange}
                          error={rowErrors?.minSalePrice?.message}
                        />
                      )}
                    />
                    <Controller
                      control={control}
                      name={`items.${index}.salePrice`}
                      render={({ field: f }) => (
                        <CurrencyInput
                          label="Precio Venta"
                          value={f.value}
                          onChange={f.onChange}
                          error={rowErrors?.salePrice?.message}
                        />
                      )}
                    />
                  </div>

                  {/* Tallas y cantidades (layout responsivo para móvil) */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        Tallas y Cantidades que llegan:
                      </span>
                      {rowCategory && rowCategory.defaultSizes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rowCategory.defaultSizes.map((s) => {
                            const exists = (row?.sizes || []).some(
                              (x) => x.size === s,
                            );
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() => {
                                  const curr = row?.sizes || [];
                                  if (exists) {
                                    if (curr.length > 1) {
                                      updateSizes(
                                        curr.filter((x) => x.size !== s),
                                      );
                                    }
                                  } else {
                                    updateSizes([
                                      ...curr,
                                      { size: s, quantity: 1 },
                                    ]);
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                  exists
                                    ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]'
                                    : 'bg-[var(--color-surface)] border-[var(--color-border)]'
                                }`}
                              >
                                {s}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {(row?.sizes || []).map((sq, sqIdx) => (
                        <div
                          key={`${field.id}-sz-${sqIdx}`}
                          className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]"
                        >
                          <div className="w-20 shrink-0">
                            <span className="block text-[10px] font-semibold text-[var(--color-text-muted)] mb-0.5">
                              Talla
                            </span>
                            <input
                              value={sq.size}
                              onChange={(e) => {
                                const next = [...(row?.sizes || [])];
                                next[sqIdx] = { ...sq, size: e.target.value };
                                updateSizes(next);
                              }}
                              className="w-full px-2 py-2 rounded-lg border border-[var(--color-border)] text-sm font-bold text-center bg-transparent"
                              placeholder="M"
                            />
                          </div>

                          <div className="flex-1 min-w-[84px]">
                            <span className="block text-[10px] font-semibold text-[var(--color-text-muted)] mb-0.5">
                              Cantidad
                            </span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              value={sq.quantity === 0 ? '' : sq.quantity}
                              onChange={(e) => {
                                const next = [...(row?.sizes || [])];
                                const raw = e.target.value;
                                next[sqIdx] = {
                                  ...sq,
                                  quantity:
                                    raw === '' ? 0 : Math.max(0, Number(raw)),
                                };
                                updateSizes(next);
                              }}
                              onBlur={() => {
                                if (!sq.quantity || sq.quantity < 1) {
                                  const next = [...(row?.sizes || [])];
                                  next[sqIdx] = { ...sq, quantity: 1 };
                                  updateSizes(next);
                                }
                              }}
                              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] text-sm font-semibold text-[var(--color-text)] bg-transparent"
                              placeholder="1"
                            />
                          </div>

                          {(row?.sizes || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSizes(
                                  (row?.sizes || []).filter(
                                    (_, i) => i !== sqIdx,
                                  ),
                                )
                              }
                              aria-label="Quitar talla"
                              className="mt-4 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          updateSizes([
                            ...(row?.sizes || []),
                            { size: '', quantity: 1 },
                          ])
                        }
                        className="px-4 py-3 min-h-[54px] rounded-xl border border-dashed border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-muted)] hover:border-[#e74c3c] hover:text-[#e74c3c] cursor-pointer"
                      >
                        + Otra talla
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Total de Factura */}
          <div className="p-4 rounded-2xl bg-[#1a1a1a] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-300">Total Calculado por Ítems</p>
              <p className="font-display text-2xl font-extrabold">
                {formatCOP(computedTotal)}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  {...register('useManualTotal')}
                  className="w-4 h-4 accent-[#e74c3c]"
                />
                Ajustar total final de factura
              </label>
              {useManualTotal && (
                <div className="w-44">
                  <Controller
                    control={control}
                    name="manualTotalAmount"
                    render={({ field: f }) => (
                      <CurrencyInput
                        value={f.value}
                        onChange={f.onChange}
                        inputClassName="!bg-white/10 !border-white/25 !text-white placeholder:!text-white/50"
                      />
                    )}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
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
                loadingText={
                  isEditing ? 'Guardando cambios...' : 'Guardando factura...'
                }
              >
                {isEditing
                  ? 'Guardar Cambios de Factura'
                  : 'Guardar Factura y Sumar Stock'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <QuickBrandModal
        isOpen={quickBrandOpen}
        onClose={() => setQuickBrandOpen(false)}
        onCreated={(b: Brand) =>
          setValue('brandId', b.id, { shouldValidate: true })
        }
      />

      <QuickCategoryModal
        isOpen={quickCategoryForRow !== null}
        onClose={() => setQuickCategoryForRow(null)}
        onCreated={(c: Category) => {
          if (quickCategoryForRow === null) return;
          setValue(`items.${quickCategoryForRow}.newCategoryId`, c.id, {
            shouldValidate: true,
          });
          if (c.defaultSizes.length > 0) {
            setValue(`items.${quickCategoryForRow}.sizes`, [
              { size: c.defaultSizes[0], quantity: 1 },
            ]);
          }
        }}
      />
    </>
  );
};

export default CreateInvoiceModal;
