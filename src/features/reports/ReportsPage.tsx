import { Suspense, lazy, useId, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Smartphone,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { usePagination } from '../../hooks/usePagination';
import {
  useCreateCashTransfer,
  useDeleteCashTransfer,
  useFinanceSummary,
  useNequiBalances,
} from '../../hooks/useReports';
import { useNequiAccounts } from '../../hooks/useSales';
import type { DateRangePeriod, DirectPaymentMethod } from '../../types';
import {
  formatCOP,
  formatDate,
  toLocalDateInputValue,
} from '../../utils/formatters';
import Button from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import CurrencyInput from '../../components/ui/CurrencyInput';
import { SkeletonGrid } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';

const ReportsCharts = lazy(() => import('./ReportsCharts'));

type CashFlowFilter = 'ALL' | DirectPaymentMethod;

export const ReportsPage = () => {
  const [period, setPeriod] = useState<DateRangePeriod>('day');
  const [refDate, setRefDate] = useState(toLocalDateInputValue());
  const [startDate, setStartDate] = useState(toLocalDateInputValue());
  const [endDate, setEndDate] = useState(toLocalDateInputValue());
  const [cashFilter, setCashFilter] = useState<CashFlowFilter>('ALL');

  const [transferOpen, setTransferOpen] = useState(false);
  const [fromNequi, setFromNequi] = useState('');
  const [transferAmount, setTransferAmount] = useState(0);
  const [transferDate, setTransferDate] = useState(toLocalDateInputValue());
  const [transferNotes, setTransferNotes] = useState('');
  const [transferErr, setTransferErr] = useState('');
  const nequiListId = useId();

  const { data: savedNequis = [] } = useNequiAccounts();
  const { data: nequiBalances = [] } = useNequiBalances();
  const createTransfer = useCreateCashTransfer();
  const deleteTransfer = useDeleteCashTransfer();

  const selectedNequiBalance = nequiBalances.find(
    (b) => b.account.toLowerCase() === fromNequi.trim().toLowerCase(),
  );
  const maxWithdrawable = selectedNequiBalance
    ? Math.max(0, selectedNequiBalance.pendingBalance)
    : 0;
  const exceedsBalance =
    Boolean(fromNequi.trim()) && transferAmount > maxWithdrawable;

  const openTransferWithAccount = (account = '', suggestedAmount = 0) => {
    setFromNequi(account);
    setTransferAmount(Math.max(0, suggestedAmount));
    setTransferDate(toLocalDateInputValue());
    setTransferNotes('');
    setTransferErr('');
    setTransferOpen(true);
  };

  const handleCreateTransfer = async () => {
    if (!fromNequi.trim()) {
      setTransferErr('Indica de cuál cuenta Nequi retiraste el dinero.');
      return;
    }
    if (maxWithdrawable <= 0) {
      setTransferErr('Esta cuenta Nequi no tiene saldo disponible para retirar.');
      return;
    }
    if (transferAmount <= 0) {
      setTransferErr('El monto a retirar debe ser mayor a cero.');
      return;
    }
    if (transferAmount > maxWithdrawable) {
      setTransferErr(
        `No puedes retirar más del saldo disponible (${formatCOP(maxWithdrawable)}).`,
      );
      return;
    }
    setTransferErr('');
    try {
      await createTransfer.mutateAsync({
        amount: transferAmount,
        fromNequiAccount: fromNequi.trim(),
        date: new Date(`${transferDate}T12:00:00`).toISOString(),
        notes: transferNotes.trim() || undefined,
      });
      setFromNequi('');
      setTransferAmount(0);
      setTransferNotes('');
      setTransferOpen(false);
    } catch {
      // Toast ya mostrado
    }
  };

  const { data: summary, isLoading } = useFinanceSummary({
    period,
    date: period !== 'custom' ? refDate : undefined,
    startDate: period === 'custom' ? startDate : undefined,
    endDate: period === 'custom' ? endDate : undefined,
  });

  const filteredCashIn = summary
    ? cashFilter === 'ALL'
      ? summary.cashFlow.totalCashIn
      : summary.cashFlow.byPaymentMethod[cashFilter]
    : 0;

  const filteredCashOut = summary
    ? cashFilter === 'ALL'
      ? summary.cashFlow.totalCashOut
      : summary.cashFlow.expensesByPaymentMethod[cashFilter]
    : 0;

  const filteredCashNet = filteredCashIn - filteredCashOut;

  const transfersPagination = usePagination(summary?.cashFlow.transfers ?? [], {
    defaultPageSize: 5,
    resetDeps: [period, refDate, startDate, endDate],
  });

  const nequiBalancesPagination = usePagination(nequiBalances, {
    defaultPageSize: 6,
    resetDeps: [nequiBalances.length],
  });

  const topProductsPagination = usePagination(summary?.topProducts ?? [], {
    defaultPageSize: 10,
    resetDeps: [period, refDate, startDate, endDate],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Reportes, Ganancias y Flujo de Caja
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Utilidad real con costo histórico congelado, flujo de caja y desglose por cuenta Nequi.
          </p>
        </div>
        <Button
          variant="charcoal"
          onClick={() => openTransferWithAccount('', 0)}
        >
          <ArrowLeftRight className="w-4 h-4" />
          Retiro Nequi → Efectivo
        </Button>
      </div>

      {/* Selector Temporal */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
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
              className={`px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                period === val
                  ? 'bg-[#e74c3c] text-white'
                  : 'bg-[var(--color-surface-muted)] border border-[var(--color-border)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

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
      </Card>

      {isLoading || !summary ? (
        <SkeletonGrid count={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bloque 1: Ventas Devengadas y Ganancias */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#fdecea] dark:bg-red-950/50 text-[#e74c3c]">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Ventas Devengadas y Ganancias
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {summary.accrued.salesCount} ventas cerradas • Margen bruto{' '}
                    {summary.accrued.grossMarginPct}%
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-sm pt-2">
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-muted)]">
                    Ventas directas
                  </span>
                  <span className="font-semibold">
                    {formatCOP(summary.accrued.directSalesAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-muted)]">
                    Apartados retirados en el período
                  </span>
                  <span className="font-semibold">
                    {formatCOP(summary.accrued.withdrawnLayawaysAmount)}
                  </span>
                </div>
                <div className="flex justify-between font-bold pt-2 border-t border-[var(--color-border)]">
                  <span>Total Ventas Reconocidas</span>
                  <span>{formatCOP(summary.accrued.totalSalesAmount)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--color-text-muted)]">
                    Costo de mercancía vendida (congelado)
                  </span>
                  <span className="text-red-500 font-semibold">
                    -{formatCOP(summary.accrued.totalCostOfGoodsSold)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Ganancia Bruta</span>
                  <span className="font-bold text-emerald-600">
                    {formatCOP(summary.accrued.grossProfit)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--color-text-muted)]">
                    Gastos del período (directos + recurrentes pagados)
                  </span>
                  <span className="text-red-500 font-semibold">
                    -{formatCOP(summary.accrued.totalExpenses)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-[var(--color-border)]">
                  <span className="font-display font-bold text-base">
                    Ganancia Neta Real
                  </span>
                  <span
                    className={`font-display text-2xl font-extrabold ${
                      summary.accrued.netProfit >= 0
                        ? 'text-emerald-600'
                        : 'text-red-500'
                    }`}
                  >
                    {formatCOP(summary.accrued.netProfit)}
                  </span>
                </div>
              </div>
            </Card>

            {/* Bloque 2: Flujo de Caja Real (Ventas + Apartados retirados - Gastos) */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Flujo de Caja Real
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Ventas y apartados retirados menos gastos del período
                  </p>
                </div>
              </div>

              {/* Selector de método de pago */}
              <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--color-surface-muted)] border border-[var(--color-border)]">
                {(
                  [
                    ['ALL', 'Todos'],
                    ['EFECTIVO', 'Efectivo'],
                    ['TARJETA', 'Tarjeta'],
                    ['NEQUI', 'Nequi'],
                  ] as Array<[CashFlowFilter, string]>
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCashFilter(val)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      cashFilter === val
                        ? 'bg-[#e74c3c] text-white shadow-xs'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-muted)]">
                    Entradas{' '}
                    {cashFilter === 'ALL'
                      ? 'totales (ventas y retiros)'
                      : `(${cashFilter})`}
                  </span>
                  <span className="font-bold text-emerald-600">
                    {formatCOP(filteredCashIn)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--color-text-muted)]">
                    Salidas por gastos{' '}
                    {cashFilter === 'ALL' ? 'del período' : `(${cashFilter})`}
                  </span>
                  <span className="text-red-500 font-semibold">
                    -{formatCOP(filteredCashOut)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-[var(--color-border)]">
                  <span className="font-display font-bold text-base">
                    {cashFilter === 'ALL'
                      ? 'Flujo Neto de Caja'
                      : `Neto ${cashFilter}`}
                  </span>
                  <span className="font-display text-2xl font-extrabold">
                    {formatCOP(filteredCashNet)}
                  </span>
                </div>
              </div>

              {cashFilter === 'ALL' && (
                <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-[var(--color-border)]">
                  <div className="p-2.5 rounded-xl bg-[var(--color-surface-muted)]">
                    <span className="text-[var(--color-text-muted)] block">
                      Efectivo
                    </span>
                    <span className="font-bold">
                      {formatCOP(summary.cashFlow.byPaymentMethod.EFECTIVO)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--color-surface-muted)]">
                    <span className="text-[var(--color-text-muted)] block">
                      Tarjeta
                    </span>
                    <span className="font-bold">
                      {formatCOP(summary.cashFlow.byPaymentMethod.TARJETA)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--color-surface-muted)]">
                    <span className="text-[var(--color-text-muted)] block">
                      Nequi
                    </span>
                    <span className="font-bold text-[#e74c3c]">
                      {formatCOP(summary.cashFlow.byPaymentMethod.NEQUI)}
                    </span>
                  </div>
                </div>
              )}

              {(cashFilter === 'NEQUI' ||
                (cashFilter === 'ALL' &&
                  summary.cashFlow.byNequiAccount.length > 0)) && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                  <p className="text-xs font-semibold flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#e74c3c]" />
                    Desglose por Cuenta Nequi:
                  </p>
                  {summary.cashFlow.byNequiAccount.length === 0 ? (
                    <p className="text-xs text-[var(--color-text-muted)]">
                      No hay entradas por Nequi en este período.
                    </p>
                  ) : (
                    summary.cashFlow.byNequiAccount.map((nq) => (
                      <div
                        key={nq.account}
                        className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[var(--color-surface-muted)]"
                      >
                        <span className="font-semibold">{nq.account}</span>
                        <span className="font-bold text-[#e74c3c]">
                          {formatCOP(nq.total)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {summary.cashFlow.transfers &&
                summary.cashFlow.transfers.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600" />
                      Retiros Nequi → Efectivo ({formatCOP(summary.cashFlow.totalTransferredToCash ?? 0)}):
                    </p>
                    {transfersPagination.paginatedItems.map((tr) => (
                      <div
                        key={tr.id}
                        className="flex items-center justify-between text-xs p-2 rounded-lg bg-[var(--color-surface-muted)]"
                      >
                        <div>
                          <span className="font-semibold">
                            {tr.fromNequiAccount || 'Nequi'} → Efectivo
                          </span>
                          <span className="text-[11px] text-[var(--color-text-muted)] ml-2">
                            {formatDate(tr.date)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-emerald-600">
                            {formatCOP(tr.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteTransfer.mutate(tr.id)}
                            className="text-slate-400 hover:text-red-500 p-1 cursor-pointer"
                            title="Deshacer retiro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {transfersPagination.totalPages > 1 && (
                      <div className="pt-2">
                        <PaginationBar
                          currentPage={transfersPagination.currentPage}
                          totalPages={transfersPagination.totalPages}
                          totalItems={transfersPagination.totalItems}
                          pageSize={transfersPagination.pageSize}
                          pageSizeOptions={[5, 10, 25]}
                          onPageChange={transfersPagination.setCurrentPage}
                          onPageSizeChange={transfersPagination.setPageSize}
                          itemLabel="retiros"
                        />
                      </div>
                    )}
                  </div>
                )}
            </Card>
          </div>

          {/* Saldos Acumulados Históricos por Cuenta Nequi */}
          {nequiBalances.length > 0 && (
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#fdecea] dark:bg-red-950/50 text-[#e74c3c]">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold">
                      Saldos Acumulados por Cuenta Nequi (Histórico)
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Cuánto tiene cada cuenta pendiente por entregar a efectivo (sumando todos los días menos retiros y gastos en Nequi)
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {nequiBalancesPagination.paginatedItems.map((bal) => {
                  const isSettled = bal.pendingBalance <= 0;
                  return (
                    <div
                      key={bal.account}
                      className="p-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold">
                            {bal.account}
                          </p>
                          <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                            Recibido: {formatCOP(bal.totalReceived)} • Retirado:{' '}
                            {formatCOP(bal.totalTransferredToCash)}
                            {bal.totalExpenses > 0
                              ? ` • Gastos: ${formatCOP(bal.totalExpenses)}`
                              : ''}
                          </p>
                        </div>
                        <Badge tone={isSettled ? 'success' : 'warning'}>
                          {isSettled ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Al día
                            </>
                          ) : (
                            'Por retirar'
                          )}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)]">
                        <div>
                          <span className="text-[11px] text-[var(--color-text-muted)] block">
                            Saldo acumulado
                          </span>
                          <span
                            className={`font-display text-lg font-extrabold ${
                              isSettled ? 'text-emerald-600' : 'text-[#e74c3c]'
                            }`}
                          >
                            {formatCOP(Math.max(0, bal.pendingBalance))}
                          </span>
                        </div>
                        {!isSettled && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              openTransferWithAccount(
                                bal.account,
                                bal.pendingBalance,
                              )
                            }
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            Retirar
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {nequiBalancesPagination.totalPages > 1 && (
                <PaginationBar
                  currentPage={nequiBalancesPagination.currentPage}
                  totalPages={nequiBalancesPagination.totalPages}
                  totalItems={nequiBalancesPagination.totalItems}
                  pageSize={nequiBalancesPagination.pageSize}
                  pageSizeOptions={[6, 12, 24]}
                  onPageChange={nequiBalancesPagination.setCurrentPage}
                  onPageSizeChange={nequiBalancesPagination.setPageSize}
                  itemLabel="cuentas Nequi"
                />
              )}
            </Card>
          )}

          {/* Gráficos Recharts con React.lazy */}
          <Suspense
            fallback={
              <div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            }
          >
            <ReportsCharts summary={summary} />
          </Suspense>

          {/* Tabla Top Productos */}
          {summary.topProducts.length > 0 && (
            <Card className="p-6">
              <h3 className="font-display text-base font-bold mb-4">
                Top Productos Rentables del Período
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-[var(--color-text-muted)] border-b border-[var(--color-border)]">
                    <tr>
                      <th className="py-2 pr-4">Producto</th>
                      <th className="py-2 px-4">Marca</th>
                      <th className="py-2 px-4 text-right">Unidades</th>
                      <th className="py-2 px-4 text-right">Ingresos</th>
                      <th className="py-2 pl-4 text-right">Ganancia Bruta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {topProductsPagination.paginatedItems.map((tp) => (
                      <tr key={tp.productId}>
                        <td className="py-2.5 pr-4 font-semibold">{tp.name}</td>
                        <td className="py-2.5 px-4">
                          <Badge tone="neutral">{tp.brandName}</Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold">
                          {tp.unitsSold}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {formatCOP(tp.revenue)}
                        </td>
                        <td className="py-2.5 pl-4 text-right font-bold text-emerald-600">
                          {formatCOP(tp.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <PaginationBar
                  currentPage={topProductsPagination.currentPage}
                  totalPages={topProductsPagination.totalPages}
                  totalItems={topProductsPagination.totalItems}
                  pageSize={topProductsPagination.pageSize}
                  pageSizeOptions={[10, 25, 50]}
                  onPageChange={topProductsPagination.setCurrentPage}
                  onPageSizeChange={topProductsPagination.setPageSize}
                  itemLabel="productos"
                />
              </div>
            </Card>
          )}
        </>
      )}
      {/* Modal Retiro Nequi -> Efectivo */}
      <Modal
        isOpen={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Retiro Nequi → Efectivo"
        subtitle="Mueve saldo de una cuenta Nequi hacia Efectivo sin alterar tus ventas ni ganancias."
        size="sm"
        isSubmitting={createTransfer.isPending}
        submittingLabel="Registrando retiro Nequi → Efectivo..."
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Input
              label="Cuenta Nequi de origen *"
              placeholder='Ej: "Nequi Sebas", "Nequi Flor"'
              value={fromNequi}
              onChange={(e) => setFromNequi(e.target.value)}
              list={nequiListId}
            />
            <datalist id={nequiListId}>
              {savedNequis.map((acc) => (
                <option key={acc} value={acc} />
              ))}
            </datalist>
            {savedNequis.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {savedNequis.map((acc) => {
                  const bal = nequiBalances.find(
                    (b) => b.account.toLowerCase() === acc.toLowerCase(),
                  );
                  return (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => {
                        setFromNequi(acc);
                        setTransferErr('');
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
                        fromNequi === acc
                          ? 'bg-[#e74c3c] text-white'
                          : 'bg-[var(--color-surface-muted)] border border-[var(--color-border)] hover:border-[#e74c3c]'
                      }`}
                    >
                      {acc}
                      {bal ? ` (${formatCOP(Math.max(0, bal.pendingBalance))})` : ''}
                    </button>
                  );
                })}
              </div>
            )}
            {selectedNequiBalance && (
              <div className="p-2.5 rounded-xl bg-[var(--color-surface-muted)] border border-[var(--color-border)] flex items-center justify-between text-xs">
                <span className="text-[var(--color-text-muted)]">
                  Saldo acumulado pendiente en {selectedNequiBalance.account}:
                </span>
                <span
                  className={`font-bold ${
                    selectedNequiBalance.pendingBalance <= 0
                      ? 'text-emerald-600'
                      : 'text-[#e74c3c]'
                  }`}
                >
                  {selectedNequiBalance.pendingBalance <= 0
                    ? '$0 (Al día)'
                    : formatCOP(selectedNequiBalance.pendingBalance)}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--color-text)]">
                Monto retirado a Efectivo *
              </span>
              <button
                type="button"
                disabled={maxWithdrawable <= 0}
                onClick={() => {
                  setTransferAmount(maxWithdrawable);
                  setTransferErr('');
                }}
                className="text-xs font-semibold text-[#e74c3c] hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
              >
                Retirar todo ({formatCOP(maxWithdrawable)})
              </button>
            </div>
            <CurrencyInput
              value={transferAmount}
              onChange={(val) => {
                setTransferAmount(val);
                setTransferErr('');
              }}
              error={
                exceedsBalance
                  ? maxWithdrawable <= 0
                    ? 'Esta cuenta no tiene saldo disponible para retirar.'
                    : `No puedes retirar más del saldo disponible (${formatCOP(maxWithdrawable)}).`
                  : undefined
              }
            />
          </div>

          <Input
            type="date"
            label="Fecha del retiro"
            value={transferDate}
            onChange={(e) => setTransferDate(e.target.value)}
          />

          <Input
            label="Notas (opcional)"
            placeholder="Ej: Retiro corresponsal bancario"
            value={transferNotes}
            onChange={(e) => setTransferNotes(e.target.value)}
          />

          {transferErr && <p className="text-xs text-red-500">{transferErr}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setTransferOpen(false)}
              disabled={createTransfer.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateTransfer}
              disabled={
                !fromNequi.trim() ||
                maxWithdrawable <= 0 ||
                transferAmount <= 0 ||
                exceedsBalance
              }
              loading={createTransfer.isPending}
              loadingText="Registrando retiro..."
            >
              Registrar Retiro
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ReportsPage;
