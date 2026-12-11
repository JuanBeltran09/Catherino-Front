import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useBrands } from '../../hooks/useBrands';
import { useCategories } from '../../hooks/useCategories';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useCreateInvoice } from '../../hooks/useInvoices';
import { useProducts } from '../../hooks/useProducts';
import type { Brand, Category, InvoiceStatus } from '../../types';
import { formatCOP, toLocalDateInputValue } from '../../utils/formatters';
import QuickBrandModal from '../../components/quick-create/QuickBrandModal';
import QuickCategoryModal from '../../components/quick-create/QuickCategoryModal';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';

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

export const CreateInvoiceModal = ({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) => {
  const { data: brands = [] } = useBrands();
  const { data: categories = [] } = useCategories();
  const { data: allProducts = [] } = useProducts();
  const createInvoice = useCreateInvoice();

  const { draft, hasDraft, saveDraft, clearDraft } = useFormDraft<FormValues>(
    'invoice-create',
    isOpen,
  );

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
    if (draft) {
      reset(draft);
    } else {
      reset(makeDefaultValues());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const sub = watch((values) => saveDraft(values as FormValues));
    return () => sub.unsubscribe();
  }, [isOpen, watch, saveDraft]);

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

  const handleExplicitCancel = () => {
    clearDraft();
    onClose();
  };

  const onSubmit = async (values: FormValues) => {
    await createInvoice.mutateAsync({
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
    });
    clearDraft();
    onClose();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Registrar Factura de Proveedor"
        subtitle="La marca de la factura se asignará automáticamente a los productos nuevos y sumará el stock por talla."
        size="xl"
      >
        {hasDraft && (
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
              <Select
                label="Marca / Empresa de la Factura *"
                {...register('brandId')}
                error={errors.brandId?.message}
              >
                <option value="">Selecciona marca...</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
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
            <div className="flex items-center justify-between">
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
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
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
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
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
                      <Select
                        label="Producto Existente *"
                        value={row.productId ?? ''}
                        onChange={(e) => {
                          const prodId = e.target.value;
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
                      >
                        <option value="">Selecciona producto...</option>
                        {brandProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.brand.name}) — Costo actual:{' '}
                            {formatCOP(p.purchasePrice)}
                          </option>
                        ))}
                      </Select>

                      {hasCostChangeWithStock && (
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
                        <Select
                          label="Categoría *"
                          value={row?.newCategoryId ?? ''}
                          onChange={(e) => {
                            const catId = e.target.value;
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
                        >
                          <option value="">Categoría...</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </Select>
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

                  {/* Precios */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      type="number"
                      label="Precio de Compra Unitario ($) *"
                      {...register(`items.${index}.unitCost`)}
                      error={rowErrors?.unitCost?.message}
                    />
                    <Input
                      type="number"
                      label="Precio Mínimo Venta ($)"
                      {...register(`items.${index}.minSalePrice`)}
                      error={rowErrors?.minSalePrice?.message}
                    />
                    <Input
                      type="number"
                      label="Precio Venta ($)"
                      {...register(`items.${index}.salePrice`)}
                      error={rowErrors?.salePrice?.message}
                    />
                  </div>

                  {/* Tallas y cantidades de este ítem */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        Tallas y Cantidades que llegan:
                      </span>
                      {rowCategory && rowCategory.defaultSizes.length > 0 && (
                        <div className="flex flex-wrap gap-1">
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
                                className={`px-2.5 py-1 rounded-md text-xs font-bold border cursor-pointer ${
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

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(row?.sizes || []).map((sq, sqIdx) => (
                        <div
                          key={`${field.id}-sz-${sqIdx}`}
                          className="flex items-center gap-1.5 p-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]"
                        >
                          <input
                            value={sq.size}
                            onChange={(e) => {
                              const next = [...(row?.sizes || [])];
                              next[sqIdx] = { ...sq, size: e.target.value };
                              updateSizes(next);
                            }}
                            className="w-14 px-1.5 py-1 rounded border border-[var(--color-border)] text-xs font-bold text-center bg-transparent"
                            placeholder="Talla"
                          />
                          <input
                            type="number"
                            min={1}
                            value={sq.quantity}
                            onChange={(e) => {
                              const next = [...(row?.sizes || [])];
                              next[sqIdx] = {
                                ...sq,
                                quantity: Number(e.target.value) || 1,
                              };
                              updateSizes(next);
                            }}
                            className="w-full px-2 py-1 rounded border border-[var(--color-border)] text-xs bg-transparent"
                            placeholder="Cant"
                          />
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
                              className="text-slate-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
                        className="px-3 py-2 rounded-xl border border-dashed border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-muted)] hover:border-[#e74c3c] hover:text-[#e74c3c] cursor-pointer"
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
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  {...register('useManualTotal')}
                  className="w-4 h-4 accent-[#e74c3c]"
                />
                Ajustar total final de factura
              </label>
              {useManualTotal && (
                <input
                  type="number"
                  {...register('manualTotalAmount')}
                  className="w-36 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-sm font-bold text-white"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleExplicitCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createInvoice.isPending}>
              {createInvoice.isPending
                ? 'Guardando factura...'
                : 'Guardar Factura y Sumar Stock'}
            </Button>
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
