import { Suspense, lazy, useState } from 'react';
import {
  BookmarkCheck,
  Info,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useFinanceSummary } from '../../hooks/useReports';
import type { DateRangePeriod } from '../../types';
import { formatCOP, toLocalDateInputValue } from '../../utils/formatters';
import { Badge, Card } from '../../components/ui/Card';
import { SkeletonGrid } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormControls';

const ReportsCharts = lazy(() => import('./ReportsCharts'));

export const ReportsPage = () => {
  const [period, setPeriod] = useState<DateRangePeriod>('month');
  const [refDate, setRefDate] = useState(toLocalDateInputValue());
  const [startDate, setStartDate] = useState(toLocalDateInputValue());
  const [endDate, setEndDate] = useState(toLocalDateInputValue());

  const { data: summary, isLoading } = useFinanceSummary({
    period,
    date: period !== 'custom' ? refDate : undefined,
    startDate: period === 'custom' ? startDate : undefined,
    endDate: period === 'custom' ? endDate : undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Reportes, Ganancias y Flujo de Caja
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Utilidad real calculada con el costo histórico de cada prenda vendida, separada del dinero en caja y apartados.
          </p>
        </div>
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

      {/* Nota contable clara sobre apartados */}
      <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 flex items-start gap-3 text-xs text-sky-900 dark:text-sky-200">
        <Info className="w-5 h-5 shrink-0 text-sky-600 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">
            ¿Por qué se separan Ventas/Ganancias del Flujo de Caja?
          </p>
          <p>
            En <strong>Flujo de Caja Real</strong>, cada abono de un apartado suma exactamente en la fecha en que el cliente entregó el dinero (Efectivo, Tarjeta o cuenta Nequi). En <strong>Ventas y Ganancias</strong>, la venta completa se reconoce el día en que el cliente retira la prenda. Por ejemplo, si un apartado de $100.000 recibió $40.000 de abono hace días y $60.000 hoy al retirarlo, hoy entran <strong>$60.000 a Caja</strong> (sin duplicar los $40.000 previos), mientras en <strong>Ventas/Ganancias</strong> hoy se reconoce la venta de <strong>$100.000</strong>.
          </p>
        </div>
      </div>

      {isLoading || !summary ? (
        <SkeletonGrid count={4} />
      ) : (
        <>
          {/* Dos bloques principales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bloque 1: Ventas Devengadas y Ganancias */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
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

            {/* Bloque 2: Flujo de Caja Real y Cuentas Nequi */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Flujo de Caja Real (Dinero Recibido)
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Entradas y salidas reales en efectivo, tarjeta y cuentas Nequi
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-sm pt-2">
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-muted)]">
                    Entradas por ventas directas
                  </span>
                  <span className="font-semibold">
                    {formatCOP(summary.cashFlow.directSalesCashIn)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--color-text-muted)]">
                    Entradas por abonos de apartados (en estas fechas)
                  </span>
                  <span className="font-semibold">
                    {formatCOP(summary.cashFlow.layawayPaymentsCashIn)}
                  </span>
                </div>
                <div className="flex justify-between font-bold pt-2 border-t border-[var(--color-border)]">
                  <span>Total Dinero Ingresado</span>
                  <span className="text-emerald-600">
                    {formatCOP(summary.cashFlow.totalCashIn)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--color-text-muted)]">
                    Salidas por gastos + devoluciones de apartados
                  </span>
                  <span className="text-red-500 font-semibold">
                    -{formatCOP(summary.cashFlow.totalCashOut)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-[var(--color-border)]">
                  <span className="font-display font-bold text-base">
                    Flujo Neto de Caja
                  </span>
                  <span className="font-display text-2xl font-extrabold">
                    {formatCOP(summary.cashFlow.netCashFlow)}
                  </span>
                </div>
              </div>

              {/* Desglose por método y cuenta Nequi */}
              <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
                <p className="text-xs font-bold uppercase text-[var(--color-text-muted)]">
                  Ingresos por Método de Pago
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs">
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
                      Total Nequi
                    </span>
                    <span className="font-bold text-[#e74c3c]">
                      {formatCOP(summary.cashFlow.byPaymentMethod.NEQUI)}
                    </span>
                  </div>
                </div>

                {summary.cashFlow.byNequiAccount.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-[#e74c3c]" />
                      Detalle por Cuenta Nequi:
                    </p>
                    {summary.cashFlow.byNequiAccount.map((nq) => (
                      <div
                        key={nq.account}
                        className="flex items-center justify-between text-xs p-2 rounded-lg bg-[var(--color-surface-muted)]"
                      >
                        <span className="font-semibold">{nq.account}</span>
                        <div className="text-right">
                          <span className="font-bold">{formatCOP(nq.total)}</span>
                          <span className="text-[11px] text-[var(--color-text-muted)] ml-2">
                            (Ventas: {formatCOP(nq.directSales)} • Abonos:{' '}
                            {formatCOP(nq.layawayPayments)})
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Bloque 3: Control actual de apartados */}
          <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600">
                <BookmarkCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold">
                  Estado Actual de Apartados Activos
                </h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {summary.layawaysControl.activeCount} apartados activos •{' '}
                  {summary.layawaysControl.reservedItemsCount} prendas reservadas
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <div>
                <span className="text-xs text-[var(--color-text-muted)] block">
                  Dinero en Apartados
                </span>
                <span className="font-display font-extrabold text-[#e74c3c]">
                  {formatCOP(summary.layawaysControl.heldAmount)}
                </span>
              </div>
              <div>
                <span className="text-xs text-[var(--color-text-muted)] block">
                  Saldo por Cobrar
                </span>
                <span className="font-display font-extrabold">
                  {formatCOP(summary.layawaysControl.pendingBalance)}
                </span>
              </div>
            </div>
          </Card>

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
                    {summary.topProducts.map((tp) => (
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
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default ReportsPage;
