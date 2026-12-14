import { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  useAddLayawayPayment,
  useCancelLayaway,
  useCompleteLayaway,
  useCreateLayaway,
  useLayaways,
  useLayawaysSummary,
} from '../../hooks/useLayaways';
import { usePagination } from '../../hooks/usePagination';
import { useProducts } from '../../hooks/useProducts';
import type {
  DirectPaymentMethod,
  Layaway,
  LayawayStatus,
  PaymentMethod,
  PaymentSplitInput,
  Product,
  ProductVariant,
} from '../../types';
import { formatCOP, formatDate, formatDateTime } from '../../utils/formatters';
import PaymentMethodSelector from '../../components/PaymentMethodSelector';
import Button from '../../components/ui/Button';
import CurrencyInput from '../../components/ui/CurrencyInput';
import { Badge, Card } from '../../components/ui/Card';
import { EmptyState, SkeletonGrid } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';
import SearchableSelect from '../../components/ui/SearchableSelect';

interface LayawayCartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  agreedUnitPrice: number;
}

export const LayawaysPage = () => {
  const [statusFilter, setStatusFilter] = useState<LayawayStatus | ''>('ACTIVO');
  const [search, setSearch] = useState('');

  const { data: layaways = [], isLoading } = useLayaways({
    status: statusFilter,
    search,
  });
  const { data: summary } = useLayawaysSummary();
  const { data: products = [] } = useProducts();

  const createLayaway = useCreateLayaway();
  const addPayment = useAddLayawayPayment();
  const completeLayaway = useCompleteLayaway();
  const cancelLayaway = useCancelLayaway();

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: paginatedLayaways,
  } = usePagination(layaways, {
    defaultPageSize: 10,
    resetDeps: [statusFilter, search],
  });

  // Modal Nuevo Apartado
  const [createOpen, setCreateOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [selectedProdId, setSelectedProdId] = useState('');
  const [selectedVarId, setSelectedVarId] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);
  const [cart, setCart] = useState<LayawayCartItem[]>([]);
  const [initialPayment, setInitialPayment] = useState(0);
  const [initMethod, setInitMethod] = useState<PaymentMethod>('EFECTIVO');
  const [initNequi, setInitNequi] = useState('');
  const [initMixed, setInitMixed] = useState<PaymentSplitInput[]>([]);
  const [initNequiErr, setInitNequiErr] = useState('');

  // Modal Abonar
  const [paymentTarget, setPaymentTarget] = useState<Layaway | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('EFECTIVO');
  const [payNequi, setPayNequi] = useState('');
  const [payMixed, setPayMixed] = useState<PaymentSplitInput[]>([]);
  const [payNequiErr, setPayNequiErr] = useState('');

  // Modal Retirar
  const [completeTarget, setCompleteTarget] = useState<Layaway | null>(null);
  const [finalMethod, setFinalMethod] = useState<PaymentMethod>('EFECTIVO');
  const [finalNequi, setFinalNequi] = useState('');
  const [finalMixed, setFinalMixed] = useState<PaymentSplitInput[]>([]);
  const [finalNequiErr, setFinalNequiErr] = useState('');

  // Modal Cancelar
  const [cancelTarget, setCancelTarget] = useState<Layaway | null>(null);
  const [refunded, setRefunded] = useState(true);
  const [refundMethod, setRefundMethod] =
    useState<DirectPaymentMethod>('EFECTIVO');
  const [refundNequi, setRefundNequi] = useState('');
  const [refundNequiErr, setRefundNequiErr] = useState('');

  const availableProducts = useMemo(
    () => products.filter((p) => p.totalStock > 0),
    [products],
  );
  const selectedProd = products.find((p) => p.id === selectedProdId);
  const availableVariants = (selectedProd?.variants ?? []).filter(
    (v) => v.stock > 0,
  );
  const selectedVar = availableVariants.find((v) => v.id === selectedVarId);

  const effectiveCart: LayawayCartItem[] = useMemo(() => {
    if (cart.length > 0) return cart;
    if (selectedProd && selectedVar && itemQty >= 1) {
      return [
        {
          product: selectedProd,
          variant: selectedVar,
          quantity: Math.min(selectedVar.stock, itemQty),
          agreedUnitPrice: itemPrice,
        },
      ];
    }
    return [];
  }, [cart, selectedProd, selectedVar, itemQty, itemPrice]);

  const cartTotal = effectiveCart.reduce(
    (sum, item) => sum + item.agreedUnitPrice * item.quantity,
    0,
  );

  const handleSelectProduct = (prodId: string) => {
    setSelectedProdId(prodId);
    const prod = products.find((p) => p.id === prodId);
    const firstVar = prod?.variants.find((v) => v.stock > 0);
    if (prod && firstVar) {
      setSelectedVarId(firstVar.id);
      setItemPrice(firstVar.effectiveSalePrice);
      setItemQty(1);
    } else {
      setSelectedVarId('');
      setItemPrice(0);
    }
  };

  const addItem = () => {
    if (!selectedProd || !selectedVar || itemQty < 1) return;
    setCart((prev) => [
      ...prev.filter((x) => x.variant.id !== selectedVar.id),
      {
        product: selectedProd,
        variant: selectedVar,
        quantity: Math.min(selectedVar.stock, itemQty),
        agreedUnitPrice: itemPrice,
      },
    ]);
  };

  const validateMixedSplits = (
    splits: PaymentSplitInput[],
    expectedTotal: number,
  ): string | null => {
    if (splits.length < 2) {
      return 'Agrega al menos dos partes para el pago mixto.';
    }
    const sum = splits.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    if (Math.abs(sum - expectedTotal) > 0.5) {
      return `La suma del pago mixto (${formatCOP(sum)}) debe coincidir con ${formatCOP(expectedTotal)}.`;
    }
    if (
      splits.some(
        (p) => p.paymentMethod === 'NEQUI' && !p.nequiAccount?.trim(),
      )
    ) {
      return 'Indica la cuenta Nequi en cada parte pagada por Nequi.';
    }
    return null;
  };

  const handleCreateLayaway = async () => {
    if (!customerName.trim() || effectiveCart.length === 0) return;
    if (initialPayment > cartTotal) return;
    if (initialPayment > 0 && initMethod === 'NEQUI' && !initNequi.trim()) {
      setInitNequiErr('Especifica la cuenta Nequi del abono inicial.');
      return;
    }
    if (initialPayment > 0 && initMethod === 'MIXTO') {
      const err = validateMixedSplits(initMixed, initialPayment);
      if (err) {
        setInitNequiErr(err);
        return;
      }
    }
    setInitNequiErr('');

    try {
      await createLayaway.mutateAsync({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        initialPayment,
        paymentMethod: initialPayment > 0 ? initMethod : undefined,
        nequiAccount:
          initialPayment > 0 && initMethod === 'NEQUI'
            ? initNequi.trim()
            : undefined,
        initialPayments:
          initialPayment > 0 && initMethod === 'MIXTO'
            ? initMixed.map((p) => ({
                amount: Number(p.amount),
                paymentMethod: p.paymentMethod,
                nequiAccount:
                  p.paymentMethod === 'NEQUI'
                    ? p.nequiAccount?.trim()
                    : undefined,
              }))
            : undefined,
        expiresAt: expiresAt
          ? new Date(`${expiresAt}T18:00:00`).toISOString()
          : undefined,
        items: effectiveCart.map((c) => ({
          productVariantId: c.variant.id,
          quantity: c.quantity,
          agreedUnitPrice: c.agreedUnitPrice,
        })),
      });

      setCustomerName('');
      setCustomerPhone('');
      setExpiresAt('');
      setSelectedProdId('');
      setSelectedVarId('');
      setCart([]);
      setInitialPayment(0);
      setInitNequi('');
      setInitMixed([]);
      setCreateOpen(false);
    } catch {
      // Toast ya mostrado
    }
  };

  const handleAddPayment = async () => {
    if (!paymentTarget || payAmount <= 0) return;
    if (payMethod === 'NEQUI' && !payNequi.trim()) {
      setPayNequiErr('Indica la cuenta Nequi.');
      return;
    }
    if (payMethod === 'MIXTO') {
      const err = validateMixedSplits(payMixed, payAmount);
      if (err) {
        setPayNequiErr(err);
        return;
      }
    }
    setPayNequiErr('');

    try {
      await addPayment.mutateAsync({
        id: paymentTarget.id,
        amount: payAmount,
        paymentMethod: payMethod,
        nequiAccount: payMethod === 'NEQUI' ? payNequi.trim() : undefined,
        payments:
          payMethod === 'MIXTO'
            ? payMixed.map((p) => ({
                amount: Number(p.amount),
                paymentMethod: p.paymentMethod,
                nequiAccount:
                  p.paymentMethod === 'NEQUI'
                    ? p.nequiAccount?.trim()
                    : undefined,
              }))
            : undefined,
      });
      setPaymentTarget(null);
      setPayMixed([]);
    } catch {
      // Toast ya mostrado
    }
  };

  const handleComplete = async () => {
    if (!completeTarget) return;
    const balance = completeTarget.pendingBalance;
    if (balance > 0 && finalMethod === 'NEQUI' && !finalNequi.trim()) {
      setFinalNequiErr('Indica la cuenta Nequi del saldo final.');
      return;
    }
    if (balance > 0 && finalMethod === 'MIXTO') {
      const err = validateMixedSplits(finalMixed, balance);
      if (err) {
        setFinalNequiErr(err);
        return;
      }
    }
    setFinalNequiErr('');

    try {
      await completeLayaway.mutateAsync({
        id: completeTarget.id,
        finalPayment:
          balance > 0
            ? {
                amount: balance,
                paymentMethod: finalMethod,
                nequiAccount:
                  finalMethod === 'NEQUI' ? finalNequi.trim() : undefined,
                payments:
                  finalMethod === 'MIXTO'
                    ? finalMixed.map((p) => ({
                        amount: Number(p.amount),
                        paymentMethod: p.paymentMethod,
                        nequiAccount:
                          p.paymentMethod === 'NEQUI'
                            ? p.nequiAccount?.trim()
                            : undefined,
                      }))
                    : undefined,
              }
            : undefined,
      });
      setCompleteTarget(null);
      setFinalMixed([]);
    } catch {
      // Toast ya mostrado
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    if (
      refunded &&
      cancelTarget.paidAmount > 0 &&
      refundMethod === 'NEQUI' &&
      !refundNequi.trim()
    ) {
      setRefundNequiErr('Indica la cuenta Nequi del reembolso.');
      return;
    }
    setRefundNequiErr('');

    try {
      await cancelLayaway.mutateAsync({
        id: cancelTarget.id,
        refunded,
        refundMethod:
          refunded && cancelTarget.paidAmount > 0 ? refundMethod : undefined,
        refundNequiAccount:
          refunded && cancelTarget.paidAmount > 0 && refundMethod === 'NEQUI'
            ? refundNequi.trim()
            : undefined,
      });
      setCancelTarget(null);
    } catch {
      // Toast ya mostrado
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Sistema de Apartados
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Reserva prendas descontando inventario disponible, registra abonos y convierte a venta al retirar.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          Nuevo Apartado
        </Button>
      </div>

      {/* KPIs de Apartados */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Dinero Recaudado en Apartados Activos
          </p>
          <p className="font-display text-2xl font-extrabold text-[#e74c3c] mt-1">
            {formatCOP(summary?.totalHeldAmount ?? 0)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-2">
            Efectivo: {formatCOP(summary?.heldByPaymentMethod.EFECTIVO ?? 0)} • Nequi:{' '}
            {formatCOP(summary?.heldByPaymentMethod.NEQUI ?? 0)} • Tarjeta:{' '}
            {formatCOP(summary?.heldByPaymentMethod.TARJETA ?? 0)}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Saldo Pendiente por Cobrar
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">
            {formatCOP(summary?.totalPendingBalance ?? 0)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-2">
            {summary?.activeCount ?? 0} apartados activos esperando retiro
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Prendas Reservadas en Bodega
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">
            {summary?.totalReservedItems ?? 0}
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-2">
            Las ventas se contabilizan únicamente cuando el cliente retira
          </p>
        </Card>
      </section>

      {/* Filtros */}
      <Card className="p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ACTIVO', 'Activos'],
              ['RETIRADO', 'Retirados'],
              ['CANCELADO', 'Cancelados'],
              ['', 'Todos'],
            ] as Array<[LayawayStatus | '', string]>
          ).map(([val, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                statusFilter === val
                  ? 'bg-[#e74c3c] text-white'
                  : 'bg-[var(--color-surface-muted)] border border-[var(--color-border)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente o teléfono..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[#e74c3c]/40"
          />
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : layaways.length === 0 ? (
        <EmptyState
          icon={<BookmarkCheck className="w-6 h-6" />}
          title="No hay apartados en esta vista"
          description="Cuando un cliente aparte prendas con un abono inicial, podrás controlar sus pagos y reserva aquí."
          action={<Button onClick={() => setCreateOpen(true)}>Crear apartado</Button>}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {paginatedLayaways.map((lay) => {
            const pct =
              lay.totalAmount > 0
                ? Math.min(100, Math.round((lay.paidAmount / lay.totalAmount) * 100))
                : 0;

            return (
              <Card key={lay.id} className="p-5 space-y-4 card-virtual-item">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg font-bold">
                        {lay.customerName}
                      </h3>
                      <Badge
                        tone={
                          lay.status === 'ACTIVO'
                            ? 'warning'
                            : lay.status === 'RETIRADO'
                              ? 'success'
                              : 'danger'
                        }
                      >
                        {lay.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      {lay.customerPhone || 'Sin teléfono'} • Creado:{' '}
                      {formatDate(lay.createdAt)}
                      {lay.expiresAt ? ` • Límite: ${formatDate(lay.expiresAt)}` : ''}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-[var(--color-text-muted)]">Total</p>
                    <p className="font-display text-lg font-extrabold">
                      {formatCOP(lay.totalAmount)}
                    </p>
                  </div>
                </div>

                {/* Progreso de abonos */}
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span>
                      Abonado: <strong>{formatCOP(lay.paidAmount)}</strong> ({pct}%)
                    </span>
                    <span className="text-[#e74c3c] font-bold">
                      Saldo: {formatCOP(lay.pendingBalance)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#e74c3c] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Prendas reservadas */}
                <div className="p-3 rounded-xl bg-[var(--color-surface-muted)] space-y-1 text-xs">
                  <p className="font-semibold text-[var(--color-text-muted)]">
                    Prendas:
                  </p>
                  {lay.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.quantity}x {item.productVariant.product.name} (Talla{' '}
                        {item.productVariant.size})
                      </span>
                      <span className="font-semibold">
                        {formatCOP(item.agreedUnitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Historial de abonos */}
                {lay.payments.length > 0 && (
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-[var(--color-text-muted)]">
                      Abonos registrados:
                    </p>
                    {lay.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span>
                          {formatDateTime(p.paidAt)} • {p.paymentMethod}
                          {p.nequiAccount ? ` (${p.nequiAccount})` : ''}
                        </span>
                        <span className="font-bold text-emerald-600">
                          +{formatCOP(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {lay.status === 'ACTIVO' && (
                  <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setCancelTarget(lay);
                        setRefunded(lay.paidAmount > 0);
                        setRefundMethod('EFECTIVO');
                        setRefundNequi('');
                      }}
                    >
                      <XCircle className="w-4 h-4 text-red-500" />
                      Cancelar
                    </Button>

                    {lay.pendingBalance > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPaymentTarget(lay);
                          setPayAmount(lay.pendingBalance);
                          setPayMethod('EFECTIVO');
                          setPayNequi('');
                        }}
                      >
                        <Wallet className="w-4 h-4" />
                        Registrar Abono
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => {
                        setCompleteTarget(lay);
                        setFinalMethod('EFECTIVO');
                        setFinalNequi('');
                      }}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Retirar y Vender
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 40]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel="apartados"
          />
        </div>
      )}

      {/* Modal Nuevo Apartado */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo Apartado"
        subtitle="Descuenta stock disponible inmediatamente hacia prendas apartadas."
        size="lg"
        isSubmitting={createLayaway.isPending}
        submittingLabel="Creando apartado y reservando prendas..."
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Nombre del Cliente *"
              placeholder="Ej: Laura Martínez"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <Input
              label="Teléfono / WhatsApp"
              placeholder="310 000 0000"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
            <Input
              type="date"
              label="Fecha límite retiro (opcional)"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>

          <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SearchableSelect
                label="Prenda"
                placeholder="Buscar o seleccionar producto..."
                searchPlaceholder="Escribe nombre, código o marca..."
                options={availableProducts.map((p) => ({
                  value: p.id,
                  label: p.name,
                  sublabel: `${p.brand.name}${p.code ? ` • ${p.code}` : ''} • ${p.totalStock} disp.`,
                }))}
                value={selectedProdId}
                onChange={handleSelectProduct}
              />

              <Select
                label="Talla y Lote"
                value={selectedVarId}
                onChange={(e) => {
                  setSelectedVarId(e.target.value);
                  const v = availableVariants.find((x) => x.id === e.target.value);
                  if (v) setItemPrice(v.effectiveSalePrice);
                }}
                disabled={!selectedProd}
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

            {selectedVar && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <Input
                  type="number"
                  min={1}
                  max={selectedVar.stock}
                  label="Cantidad"
                  value={itemQty}
                  onChange={(e) => setItemQty(Number(e.target.value) || 1)}
                />
                <CurrencyInput
                  label="Precio Acordado"
                  value={itemPrice}
                  onChange={setItemPrice}
                />
                <Button type="button" variant="charcoal" onClick={addItem}>
                  <Plus className="w-4 h-4" />
                  Agregar Prenda
                </Button>
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="space-y-2">
              {cart.map((c) => (
                <div
                  key={c.variant.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] text-sm"
                >
                  <span>
                    {c.quantity}x {c.product.name} (Talla {c.variant.size})
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">
                      {formatCOP(c.agreedUnitPrice * c.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCart((prev) =>
                          prev.filter((x) => x.variant.id !== c.variant.id),
                        )
                      }
                      className="text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <CurrencyInput
              label={`Abono Inicial (Total: ${formatCOP(cartTotal)})`}
              value={initialPayment}
              onChange={setInitialPayment}
              error={
                cartTotal > 0 && initialPayment > cartTotal
                  ? `El abono no puede superar el total (${formatCOP(cartTotal)}).`
                  : undefined
              }
            />
            {initialPayment > 0 && (
              <PaymentMethodSelector
                label="Método del Abono Inicial"
                paymentMethod={initMethod}
                nequiAccount={initNequi}
                onChangeMethod={(m) => {
                  setInitMethod(m);
                  setInitNequiErr('');
                }}
                onChangeNequiAccount={setInitNequi}
                nequiError={initNequiErr}
                allowMixed
                totalAmount={initialPayment}
                mixedPayments={initMixed}
                onChangeMixedPayments={(splits) => {
                  setInitMixed(splits);
                  setInitNequiErr('');
                }}
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={createLayaway.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateLayaway}
              disabled={
                !customerName.trim() ||
                effectiveCart.length === 0 ||
                initialPayment > cartTotal
              }
              loading={createLayaway.isPending}
              loadingText="Creando apartado..."
            >
              Confirmar Apartado
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Abono */}
      <Modal
        isOpen={Boolean(paymentTarget)}
        onClose={() => setPaymentTarget(null)}
        title={`Registrar Abono — ${paymentTarget?.customerName ?? ''}`}
        subtitle={
          paymentTarget
            ? `Saldo pendiente actual: ${formatCOP(paymentTarget.pendingBalance)}`
            : undefined
        }
        size="sm"
        isSubmitting={addPayment.isPending}
        submittingLabel="Registrando abono..."
      >
        <div className="space-y-4">
          <CurrencyInput
            label="Monto del Abono"
            value={payAmount}
            onChange={setPayAmount}
            error={
              paymentTarget && payAmount > paymentTarget.pendingBalance
                ? `El abono supera el saldo pendiente (${formatCOP(paymentTarget.pendingBalance)}).`
                : undefined
            }
          />
          <PaymentMethodSelector
            paymentMethod={payMethod}
            nequiAccount={payNequi}
            onChangeMethod={(m) => {
              setPayMethod(m);
              setPayNequiErr('');
            }}
            onChangeNequiAccount={setPayNequi}
            nequiError={payNequiErr}
            allowMixed
            totalAmount={payAmount}
            mixedPayments={payMixed}
            onChangeMixedPayments={(splits) => {
              setPayMixed(splits);
              setPayNequiErr('');
            }}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setPaymentTarget(null)}
              disabled={addPayment.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleAddPayment}
              disabled={
                payAmount <= 0 ||
                Boolean(
                  paymentTarget && payAmount > paymentTarget.pendingBalance,
                )
              }
              loading={addPayment.isPending}
              loadingText="Guardando abono..."
            >
              Guardar Abono
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Retirar y Convertir a Venta */}
      <Modal
        isOpen={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title={`Retirar Apartado — ${completeTarget?.customerName ?? ''}`}
        size="sm"
        isSubmitting={completeLayaway.isPending}
        submittingLabel="Procesando retiro y generando venta..."
      >
        {completeTarget && (
          <div className="space-y-4">
            {completeTarget.pendingBalance > 0 ? (
              <>
                <p className="text-sm">
                  Para retirar las prendas se registrará el pago del saldo restante por{' '}
                  <strong className="text-[#e74c3c]">
                    {formatCOP(completeTarget.pendingBalance)}
                  </strong>{' '}
                  y se generará la venta completa de{' '}
                  <strong>{formatCOP(completeTarget.totalAmount)}</strong>.
                </p>
                <PaymentMethodSelector
                  label="Método del Pago Final"
                  paymentMethod={finalMethod}
                  nequiAccount={finalNequi}
                  onChangeMethod={(m) => {
                    setFinalMethod(m);
                    setFinalNequiErr('');
                  }}
                  onChangeNequiAccount={setFinalNequi}
                  nequiError={finalNequiErr}
                  allowMixed
                  totalAmount={completeTarget.pendingBalance}
                  mixedPayments={finalMixed}
                  onChangeMixedPayments={(splits) => {
                    setFinalMixed(splits);
                    setFinalNequiErr('');
                  }}
                />
              </>
            ) : (
              <p className="text-sm">
                El apartado ya está pagado al 100% ({formatCOP(completeTarget.totalAmount)}).
                Al confirmar se entregará la prenda y se registrará la venta.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setCompleteTarget(null)}
                disabled={completeLayaway.isPending}
              >
                Cancelar
              </Button>
              <Button
                variant="success"
                onClick={handleComplete}
                loading={completeLayaway.isPending}
                loadingText="Procesando retiro..."
              >
                Confirmar Retiro y Venta
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cancelar Apartado */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancelar Apartado — ${cancelTarget?.customerName ?? ''}`}
        size="sm"
        isSubmitting={cancelLayaway.isPending}
        submittingLabel="Cancelando apartado y devolviendo stock..."
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-muted)]">
              Las prendas volverán automáticamente al inventario disponible.
            </p>

            {cancelTarget.paidAmount > 0 && (
              <div className="space-y-3 p-3.5 rounded-xl bg-[var(--color-surface-muted)] border border-[var(--color-border)]">
                <p className="text-xs font-bold">
                  El cliente había abonado {formatCOP(cancelTarget.paidAmount)}:
                </p>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="radio"
                    checked={refunded}
                    onChange={() => setRefunded(true)}
                  />
                  Se devolvió el dinero al cliente (salida de caja)
                </label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="radio"
                    checked={!refunded}
                    onChange={() => setRefunded(false)}
                  />
                  El dinero queda retenido (sin devolución)
                </label>

                {refunded && (
                  <PaymentMethodSelector
                    label="¿Cómo se devolvió?"
                    paymentMethod={refundMethod}
                    nequiAccount={refundNequi}
                    onChangeMethod={(m) =>
                      setRefundMethod(m as DirectPaymentMethod)
                    }
                    onChangeNequiAccount={setRefundNequi}
                    nequiError={refundNequiErr}
                  />
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setCancelTarget(null)}
                disabled={cancelLayaway.isPending}
              >
                Volver
              </Button>
              <Button
                variant="danger"
                onClick={handleCancel}
                loading={cancelLayaway.isPending}
                loadingText="Cancelando..."
              >
                Confirmar Cancelación
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LayawaysPage;
