import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { usePagination } from '../../hooks/usePagination';
import { useProducts } from '../../hooks/useProducts';
import {
  useCancelSale,
  useCreateSale,
  useSales,
  useUpdateSale,
} from '../../hooks/useSales';
import type {
  DateRangePeriod,
  DirectPaymentMethod,
  PaymentMethod,
  PaymentSplitInput,
  Product,
  ProductVariant,
  Sale,
} from '../../types';
import {
  formatCOP,
  formatDateTime,
  toLocalDateInputValue,
} from '../../utils/formatters';
import PaymentMethodSelector from '../../components/PaymentMethodSelector';
import Button from '../../components/ui/Button';
import CurrencyInput from '../../components/ui/CurrencyInput';
import { Badge, Card } from '../../components/ui/Card';
import { ConfirmDialog, EmptyState, SkeletonGrid } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';
import SearchableSelect from '../../components/ui/SearchableSelect';

interface CartLine {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  unitSalePrice: number;
}

export const SalesPage = () => {
  const [period, setPeriod] = useState<DateRangePeriod>('day');
  const [refDate, setRefDate] = useState(toLocalDateInputValue());
  const [startDate, setStartDate] = useState(toLocalDateInputValue());
  const [endDate, setEndDate] = useState(toLocalDateInputValue());
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | ''>('');

  const { data: sales = [], isLoading } = useSales({
    period,
    date: period !== 'custom' ? refDate : undefined,
    startDate: period === 'custom' ? startDate : undefined,
    endDate: period === 'custom' ? endDate : undefined,
    paymentMethod: paymentFilter,
  });
  const { data: products = [] } = useProducts();
  const createSale = useCreateSale();
  const updateSale = useUpdateSale();
  const cancelSale = useCancelSale();

  // Modal Nueva / Editar Venta
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('EFECTIVO');
  const [nequiAccount, setNequiAccount] = useState('');
  const [mixedPayments, setMixedPayments] = useState<PaymentSplitInput[]>([]);
  const [saleDate, setSaleDate] = useState(toLocalDateInputValue());
  const [notes, setNotes] = useState('');
  const [nequiError, setNequiError] = useState('');

  const [saleToCancel, setSaleToCancel] = useState<string | null>(null);

  const availableProducts = useMemo(
    () => products.filter((p) => p.totalStock > 0),
    [products],
  );

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const availableVariants = (selectedProduct?.variants ?? []).filter(
    (v) => v.stock > 0,
  );
  const selectedVariant = availableVariants.find(
    (v) => v.id === selectedVariantId,
  );

  const handleSelectProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    const firstVar = prod?.variants.find((v) => v.stock > 0);
    if (prod && firstVar) {
      setSelectedVariantId(firstVar.id);
      setItemPrice(firstVar.effectiveSalePrice);
      setItemQty(1);
    } else {
      setSelectedVariantId('');
      setItemPrice(0);
    }
  };

  const handleSelectVariant = (varId: string) => {
    setSelectedVariantId(varId);
    const v = availableVariants.find((x) => x.id === varId);
    if (v) {
      setItemPrice(v.effectiveSalePrice);
    }
  };

  const addToCart = () => {
    if (!selectedProduct || !selectedVariant || itemQty < 1) return;
    setCart((prev) => {
      const idx = prev.findIndex(
        (line) => line.variant.id === selectedVariant.id,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(
            selectedVariant.stock,
            next[idx].quantity + itemQty,
          ),
          unitSalePrice: itemPrice,
        };
        return next;
      }
      return [
        ...prev,
        {
          product: selectedProduct,
          variant: selectedVariant,
          quantity: Math.min(selectedVariant.stock, itemQty),
          unitSalePrice: itemPrice,
        },
      ];
    });
  };

  const effectiveCart: CartLine[] = useMemo(() => {
    if (cart.length > 0) return cart;
    if (selectedProduct && selectedVariant && itemQty >= 1) {
      return [
        {
          product: selectedProduct,
          variant: selectedVariant,
          quantity: Math.min(selectedVariant.stock, itemQty),
          unitSalePrice: itemPrice,
        },
      ];
    }
    return [];
  }, [cart, selectedProduct, selectedVariant, itemQty, itemPrice]);

  const cartTotal = effectiveCart.reduce(
    (sum, l) => sum + l.unitSalePrice * l.quantity,
    0,
  );

  const resetSaleForm = () => {
    setEditingSale(null);
    setCart([]);
    setSelectedProductId('');
    setSelectedVariantId('');
    setPaymentMethod('EFECTIVO');
    setNequiAccount('');
    setMixedPayments([]);
    setSaleDate(toLocalDateInputValue());
    setNotes('');
    setNequiError('');
  };

  const openEditSale = (sale: Sale) => {
    setEditingSale(sale);
    setSelectedProductId('');
    setSelectedVariantId('');
    setCart(
      sale.items.map((item) => ({
        product: item.productVariant.product,
        variant: item.productVariant,
        quantity: item.quantity,
        unitSalePrice: item.unitSalePrice,
      })),
    );
    setPaymentMethod(sale.paymentMethod);
    setNequiAccount(sale.nequiAccount ?? '');
    setMixedPayments(
      sale.paymentMethod === 'MIXTO' && sale.payments && sale.payments.length > 0
        ? sale.payments.map((sp) => ({
            amount: sp.amount,
            paymentMethod: (sp.paymentMethod === 'MIXTO'
              ? 'EFECTIVO'
              : sp.paymentMethod) as DirectPaymentMethod,
            nequiAccount: sp.nequiAccount ?? '',
          }))
        : [],
    );
    setSaleDate(toLocalDateInputValue(new Date(sale.saleDate)));
    setNotes(sale.notes ?? '');
    setNequiError('');
    setSaleModalOpen(true);
  };

  const handleSubmitSale = async () => {
    if (effectiveCart.length === 0) return;

    if (paymentMethod === 'NEQUI' && !nequiAccount.trim()) {
      setNequiError('Indica a cuál Nequi ingresó el pago.');
      return;
    }

    if (paymentMethod === 'MIXTO') {
      if (mixedPayments.length < 2) {
        setNequiError('Agrega al menos dos partes para el pago mixto.');
        return;
      }
      const sum = mixedPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      if (Math.abs(sum - cartTotal) > 0.5) {
        setNequiError(
          `La suma del pago mixto (${formatCOP(sum)}) debe coincidir con el total (${formatCOP(cartTotal)}).`,
        );
        return;
      }
      if (
        mixedPayments.some(
          (p) => p.paymentMethod === 'NEQUI' && !p.nequiAccount?.trim(),
        )
      ) {
        setNequiError('Indica la cuenta Nequi en cada parte pagada por Nequi.');
        return;
      }
    }

    setNequiError('');

    const todayStr = toLocalDateInputValue();
    const resolvedSaleDate = editingSale
      ? saleDate === toLocalDateInputValue(new Date(editingSale.saleDate))
        ? editingSale.saleDate
        : new Date(`${saleDate}T12:00:00`).toISOString()
      : saleDate === todayStr
        ? new Date().toISOString()
        : new Date(`${saleDate}T12:00:00`).toISOString();

    const payload = {
      paymentMethod,
      nequiAccount:
        paymentMethod === 'NEQUI' ? nequiAccount.trim() : undefined,
      payments:
        paymentMethod === 'MIXTO'
          ? mixedPayments.map((p) => ({
              amount: Number(p.amount),
              paymentMethod: p.paymentMethod,
              nequiAccount:
                p.paymentMethod === 'NEQUI'
                  ? p.nequiAccount?.trim()
                  : undefined,
            }))
          : undefined,
      saleDate: resolvedSaleDate,
      notes: notes.trim() || undefined,
      items: effectiveCart.map((c) => ({
        productVariantId: c.variant.id,
        quantity: c.quantity,
        unitSalePrice: c.unitSalePrice,
      })),
    };

    try {
      if (editingSale) {
        await updateSale.mutateAsync({ id: editingSale.id, ...payload });
      } else {
        await createSale.mutateAsync(payload);
      }

      resetSaleForm();
      setSaleModalOpen(false);
    } catch {
      // Toast ya mostrado por onError
    }
  };

  const periodTotal = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const periodProfit = sales.reduce((sum, s) => sum + s.totalProfit, 0);
  const isSavingSale = createSale.isPending || updateSale.isPending;

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: paginatedSales,
  } = usePagination(sales, {
    defaultPageSize: 10,
    resetDeps: [period, refDate, startDate, endDate, paymentFilter],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Ventas del Día</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Registra ventas con precio flexible, control de Nequi y filtros por día, mes, año o rango.
          </p>
        </div>
        <Button
          onClick={() => {
            resetSaleForm();
            setSaleModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Registrar Venta
        </Button>
      </div>

      {/* Filtros temporales */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['day', 'Día'],
                ['month', 'Mes'],
                ['year', 'Año'],
                ['custom', 'Brecha de Tiempo'],
              ] as Array<[DateRangePeriod, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPeriod(val)}
                className={`px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  period === val
                    ? 'bg-[#e74c3c] text-white'
                    : 'bg-[var(--color-surface-muted)] border border-[var(--color-border)] hover:border-[#e74c3c]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {period !== 'custom' ? (
              <Input
                type="date"
                value={refDate}
                onChange={(e) => setRefDate(e.target.value)}
                className="w-44"
              />
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <span className="text-xs text-[var(--color-text-muted)]">a</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            )}

            <Select
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(e.target.value as PaymentMethod | '')
              }
              className="w-40"
            >
              <option value="">Todos los métodos</option>
              <option value="EFECTIVO">Efectivo</option>
              <option value="TARJETA">Tarjeta</option>
              <option value="NEQUI">Nequi</option>
              <option value="MIXTO">Mixto (Apartados)</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[var(--color-border)]">
          <div className="p-3 rounded-xl bg-[var(--color-surface-muted)]">
            <span className="text-xs text-[var(--color-text-muted)]">
              Ventas en el período
            </span>
            <p className="font-display text-xl font-extrabold">{sales.length}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--color-surface-muted)]">
            <span className="text-xs text-[var(--color-text-muted)]">
              Total Vendido
            </span>
            <p className="font-display text-xl font-extrabold">
              {formatCOP(periodTotal)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--color-surface-muted)]">
            <span className="text-xs text-[var(--color-text-muted)]">
              Ganancia Bruta (costo congelado)
            </span>
            <p className="font-display text-xl font-extrabold text-emerald-600">
              {formatCOP(periodProfit)}
            </p>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : sales.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6" />}
          title="No hay ventas en este período"
          description="Registra una venta directa o cambia el filtro de fecha para consultar otros días."
          action={
            <Button onClick={() => setSaleModalOpen(true)}>
              Registrar venta
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {paginatedSales.map((sale) => (
            <Card
              key={sale.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 card-virtual-item"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="crimson">{sale.paymentMethod}</Badge>
                  {sale.nequiAccount && (
                    <Badge tone="info">{sale.nequiAccount}</Badge>
                  )}
                  {sale.paymentMethod === 'MIXTO' &&
                    sale.payments &&
                    sale.payments.length > 0 &&
                    sale.payments.map((sp) => (
                      <Badge key={sp.id} tone="neutral">
                        {sp.paymentMethod}
                        {sp.nequiAccount ? ` (${sp.nequiAccount})` : ''}:{' '}
                        {formatCOP(sp.amount)}
                      </Badge>
                    ))}
                  {sale.nequiSettlement && (
                    <Badge
                      tone={
                        sale.nequiSettlement.status === 'SETTLED'
                          ? 'success'
                          : sale.nequiSettlement.status === 'PARTIAL'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {sale.nequiSettlement.status === 'SETTLED' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Retirado a efectivo
                        </>
                      ) : sale.nequiSettlement.status === 'PARTIAL' ? (
                        <>
                          <Clock className="w-3 h-3" /> Retirado{' '}
                          {formatCOP(sale.nequiSettlement.settledAmount)} /{' '}
                          {formatCOP(sale.nequiSettlement.totalNequiAmount)}
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Pendiente en Nequi
                        </>
                      )}
                    </Badge>
                  )}
                  {sale.layaway && (
                    <Badge tone="warning">
                      Retiro Apartado: {sale.layaway.customerName}
                    </Badge>
                  )}
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {formatDateTime(sale.saleDate)}
                  </span>
                </div>

                <div className="text-sm font-medium">
                  {sale.items.map((item) => (
                    <span key={item.id} className="mr-3 inline-block">
                      <strong>{item.quantity}x</strong>{' '}
                      {item.productVariant.product.name} (Talla{' '}
                      {item.productVariant.size}) —{' '}
                      {formatCOP(item.unitSalePrice)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                <div className="text-right">
                  <p className="font-display text-lg font-extrabold">
                    {formatCOP(sale.totalAmount)}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600">
                    Ganancia: {formatCOP(sale.totalProfit)}
                  </p>
                </div>

                {!sale.layawayId && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEditSale(sale)}
                      title="Editar venta"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSaleToCancel(sale.id)}
                      title="Anular venta"
                    >
                      <Ban className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel="ventas"
          />
        </div>
      )}

      {/* Modal Registrar / Editar Venta */}
      <Modal
        isOpen={saleModalOpen}
        onClose={() => setSaleModalOpen(false)}
        title={editingSale ? 'Editar Venta' : 'Registrar Nueva Venta'}
        subtitle={
          editingSale
            ? 'Modifica prendas, cantidades, precio o método de pago; el inventario se ajustará automáticamente.'
            : 'Puedes ajustar libremente el precio de venta por prenda.'
        }
        size="lg"
        isSubmitting={isSavingSale}
        submittingLabel={
          editingSale ? 'Guardando cambios de la venta...' : 'Registrando venta...'
        }
      >
        <div className="space-y-5">
          {editingSale?.nequiSettlement &&
            editingSale.nequiSettlement.settledAmount > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Ya se retiraron{' '}
                  <strong>
                    {formatCOP(editingSale.nequiSettlement.settledAmount)}
                  </strong>{' '}
                  de este Nequi a efectivo. Si reduces ese valor y el saldo de
                  esa cuenta Nequi queda en negativo, primero deshaz el retiro en
                  Reportes o conserva ese monto en Nequi usando pago{' '}
                  <strong>Mixto</strong>.
                </span>
              </div>
            )}

          {/* Selector de prenda con buscador integrado */}
          <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SearchableSelect
                label="Producto"
                placeholder="Buscar o seleccionar producto..."
                searchPlaceholder="Escribe nombre, código o marca..."
                options={availableProducts.map((p) => ({
                  value: p.id,
                  label: p.name,
                  sublabel: `${p.brand.name}${p.code ? ` • ${p.code}` : ''} • ${p.totalStock} disp.`,
                }))}
                value={selectedProductId}
                onChange={handleSelectProduct}
              />

              <Select
                label="Talla y Lote"
                value={selectedVariantId}
                onChange={(e) => handleSelectVariant(e.target.value)}
                disabled={!selectedProduct}
              >
                <option value="">Selecciona talla...</option>
                {availableVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    Talla {v.size} • Costo {formatCOP(v.purchasePrice)} ({v.stock}{' '}
                    disp.)
                  </option>
                ))}
              </Select>
            </div>

            {selectedVariant && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
                <Input
                  type="number"
                  min={1}
                  max={selectedVariant.stock}
                  label={`Cantidad (Máx ${selectedVariant.stock})`}
                  value={itemQty}
                  onChange={(e) => setItemQty(Number(e.target.value) || 1)}
                />
                <CurrencyInput
                  label={`Precio Vendido (Sug: ${formatCOP(selectedVariant.effectiveSalePrice)})`}
                  value={itemPrice}
                  onChange={setItemPrice}
                />
                <Button type="button" variant="charcoal" onClick={addToCart}>
                  <Plus className="w-4 h-4" />
                  Agregar a la venta
                </Button>
              </div>
            )}

            {selectedVariant &&
              itemPrice < selectedVariant.effectiveMinSalePrice && (
                <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Aviso: el precio ingresado es inferior al mínimo sugerido (
                    {formatCOP(selectedVariant.effectiveMinSalePrice)}).
                  </span>
                </div>
              )}
          </div>

          {/* Carrito de la venta (con edición rápida de cantidad y precio) */}
          {cart.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-[var(--color-text-muted)]">
                Prendas en esta venta
              </h4>
              {cart.map((line, idx) => (
                <div
                  key={line.variant.id}
                  className="p-3 rounded-xl border border-[var(--color-border)] space-y-2 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {line.product.name} — Talla {line.variant.size}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Costo: {formatCOP(line.variant.purchasePrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev.filter((x) => x.variant.id !== line.variant.id),
                        )
                      }
                      className="text-red-500 p-1 cursor-pointer"
                      title="Quitar prenda"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <Input
                      type="number"
                      min={1}
                      label="Cantidad"
                      value={line.quantity}
                      onChange={(e) => {
                        const qty = Math.max(1, Number(e.target.value) || 1);
                        setCart((prev) => {
                          const next = [...prev];
                          next[idx] = { ...next[idx], quantity: qty };
                          return next;
                        });
                      }}
                    />
                    <CurrencyInput
                      label="Precio Unitario"
                      value={line.unitSalePrice}
                      onChange={(val) => {
                        setCart((prev) => {
                          const next = [...prev];
                          next[idx] = { ...next[idx], unitSalePrice: val };
                          return next;
                        });
                      }}
                    />
                    <div className="text-right pb-2">
                      <span className="text-[11px] text-[var(--color-text-muted)] block">
                        Subtotal
                      </span>
                      <span className="font-bold">
                        {formatCOP(line.unitSalePrice * line.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <PaymentMethodSelector
            paymentMethod={paymentMethod}
            nequiAccount={nequiAccount}
            onChangeMethod={(m) => {
              setPaymentMethod(m);
              setNequiError('');
            }}
            onChangeNequiAccount={setNequiAccount}
            nequiError={nequiError}
            allowMixed
            totalAmount={cartTotal}
            mixedPayments={mixedPayments}
            onChangeMixedPayments={(splits) => {
              setMixedPayments(splits);
              setNequiError('');
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="date"
              label="Fecha de la Venta *"
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
            />
            <Input
              label="Notas (opcional)"
              placeholder="Observaciones de la venta..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[var(--color-border)]">
            <div>
              <span className="text-xs text-[var(--color-text-muted)] block">
                Total a Cobrar
              </span>
              <span className="font-display text-2xl font-extrabold text-[#e74c3c]">
                {formatCOP(cartTotal)}
              </span>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setSaleModalOpen(false)}
                disabled={isSavingSale}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSubmitSale}
                disabled={effectiveCart.length === 0}
                loading={isSavingSale}
                loadingText={
                  editingSale ? 'Guardando cambios...' : 'Registrando venta...'
                }
              >
                {editingSale ? 'Guardar Cambios' : 'Confirmar Venta'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(saleToCancel)}
        onClose={() => setSaleToCancel(null)}
        onConfirm={async () => {
          if (!saleToCancel) return;
          try {
            await cancelSale.mutateAsync(saleToCancel);
            setSaleToCancel(null);
          } catch {
            // Toast ya mostrado
          }
        }}
        title="Anular Venta"
        message="¿Anular esta venta? Las unidades vendidas regresarán automáticamente al stock disponible."
        confirmLabel="Anular y devolver stock"
        loading={cancelSale.isPending}
        loadingLabel="Anulando venta y devolviendo stock..."
      />
    </div>
  );
};

export default SalesPage;
