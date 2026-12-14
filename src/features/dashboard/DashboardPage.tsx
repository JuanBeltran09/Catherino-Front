import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  BookmarkCheck,
  FileSpreadsheet,
  Package,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useDashboard } from '../../hooks/useReports';
import { formatCOP, formatDate, formatDateTime } from '../../utils/formatters';
import { Badge, Card } from '../../components/ui/Card';
import { SkeletonGrid } from '../../components/ui/Feedback';

const DashboardChart = lazy(() => import('./DashboardChart'));

export const DashboardPage = () => {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonGrid count={4} />
        <SkeletonGrid count={2} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-red-500 font-semibold">
          No se pudo conectar con Catherino-Back ({error?.message || 'Error de red'}).
        </p>
        <p className="text-xs text-[var(--color-text-muted)] mt-1">
          Verifica que el servidor NestJS esté corriendo y la base de datos conectada.
        </p>
      </Card>
    );
  }

  const kpis = [
    {
      title: 'Efectivo en el Día',
      value: formatCOP(data.today.cashOnHand),
      sub: `Ventas ef.: ${formatCOP(data.today.cashSales)} • Gastos ef.: -${formatCOP(data.today.cashExpenses)}`,
      icon: Banknote,
      accent: 'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300',
      link: '/reports',
    },
    {
      title: 'Ventas Devengadas Hoy',
      value: formatCOP(data.today.accruedSales),
      sub: `${data.today.salesCount} ventas • Utilidad: ${formatCOP(data.today.grossProfit)}`,
      icon: ShoppingBag,
      accent: 'text-[#e74c3c] bg-[#fdecea] dark:bg-red-950/50',
      link: '/sales',
    },
    {
      title: 'Flujo de Caja Hoy',
      value: formatCOP(data.today.cashIn),
      sub: `Neto hoy (menos gastos): ${formatCOP(data.today.netCashFlow)}`,
      icon: Wallet,
      accent: 'text-sky-600 bg-sky-100 dark:bg-sky-950/50',
      link: '/reports',
    },
    {
      title: 'Dinero en Apartados Activos',
      value: formatCOP(data.layawaysControl.heldAmount),
      sub: `${data.layawaysControl.activeCount} activos • Saldo por cobrar: ${formatCOP(data.layawaysControl.pendingBalance)}`,
      icon: BookmarkCheck,
      accent: 'text-amber-600 bg-amber-100 dark:bg-amber-950/50',
      link: '/layaways',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPIs Principales */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.title} to={kpi.link} className="block group">
              <Card className="p-5 h-full transition-all group-hover:border-[#e74c3c]/50 group-hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                      {kpi.title}
                    </p>
                    <p className="font-display text-2xl font-extrabold mt-1">
                      {kpi.value}
                    </p>
                  </div>
                  <div className={`p-2.5 rounded-xl ${kpi.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] mt-3">
                  {kpi.sub}
                </p>
              </Card>
            </Link>
          );
        })}
      </section>

      {/* Gráfico Mensual y Resumen Mes */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-bold">
                Movimiento del Mes
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                Ventas devengadas, ganancia bruta y dinero recibido en caja
              </p>
            </div>
            <Link
              to="/reports"
              className="text-xs font-semibold text-[#e74c3c] hover:underline inline-flex items-center gap-1"
            >
              Ver reporte completo <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="h-64 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            }
          >
            <DashboardChart trend={data.month.trend} />
          </Suspense>
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold mb-4">
              Balance Mensual
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Ventas del mes</span>
                <span className="font-bold">{formatCOP(data.month.accruedSales)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Ganancia bruta</span>
                <span className="font-bold text-emerald-600">
                  {formatCOP(data.month.grossProfit)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-text-muted)]">Gastos del mes</span>
                <span className="font-bold text-red-500">
                  -{formatCOP(data.month.expenses)}
                </span>
              </div>
              <div className="pt-3 border-t border-[var(--color-border)] flex justify-between items-center">
                <span className="font-semibold">Ganancia Neta</span>
                <span className="font-display text-lg font-extrabold text-[#e74c3c]">
                  {formatCOP(data.month.netProfit)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
            <p className="text-xs font-semibold mb-2">Top Productos del Mes</p>
            {data.month.topProducts.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                Sin ventas este mes.
              </p>
            ) : (
              <ul className="space-y-2">
                {data.month.topProducts.map((tp) => (
                  <li
                    key={tp.productId}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate pr-2 font-medium">{tp.name}</span>
                    <span className="shrink-0 font-bold text-[#e74c3c]">
                      {tp.unitsSold} und.
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </section>

      {/* Alertas de Stock y Facturas / Ventas Recientes */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#e74c3c]" />
              <h2 className="font-display text-lg font-bold">
                Alertas de Stock ({data.inventory.alertsCount})
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/products?vista=sin-stock"
                className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[#e74c3c] hover:underline"
              >
                Ver Sin Stock
              </Link>
              <Link
                to="/products"
                className="text-xs font-semibold text-[#e74c3c] hover:underline"
              >
                Ir al inventario
              </Link>
            </div>
          </div>

          {data.inventory.alerts.length === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--color-text-muted)]">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-60" />
              Todas las tallas tienen stock saludable (&gt;10 unidades).
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {data.inventory.alerts.map((al) => (
                <div
                  key={al.variantId}
                  className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-surface-muted)] border border-[var(--color-border)]"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {al.productName}{' '}
                      <span className="text-xs text-[var(--color-text-muted)]">
                        • Talla {al.size}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {al.brandName}
                    </p>
                  </div>
                  <Badge
                    tone={
                      al.level === 'OUT'
                        ? 'danger'
                        : al.level === 'CRITICAL'
                          ? 'crimson'
                          : 'warning'
                    }
                  >
                    {al.stock === 0 ? 'Agotado' : `${al.stock} und.`}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#e74c3c]" />
                <h2 className="font-display text-base font-bold">
                  Facturas Pendientes de Pago
                </h2>
              </div>
              <Link
                to="/invoices"
                className="text-xs font-semibold text-[#e74c3c] hover:underline"
              >
                Ver facturas
              </Link>
            </div>
            {data.pendingInvoices.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                No tienes facturas pendientes por pagar.
              </p>
            ) : (
              <div className="space-y-2">
                {data.pendingInvoices.slice(0, 4).map((inv) => {
                  const overdue = new Date(inv.dueDate) < new Date();
                  return (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[var(--color-surface-muted)]"
                    >
                      <div>
                        <span className="font-bold">{inv.invoiceNumber}</span> •{' '}
                        {inv.brand.name}
                        <p className="text-[11px] text-[var(--color-text-muted)]">
                          Vence: {formatDate(inv.dueDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatCOP(inv.totalAmount)}</p>
                        <Badge tone={overdue ? 'danger' : 'warning'}>
                          {overdue ? 'Vencida' : 'Pendiente'}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--color-border)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-bold">Últimas Ventas</h3>
              <Link
                to="/sales"
                className="text-xs font-semibold text-[#e74c3c] hover:underline"
              >
                Registrar venta
              </Link>
            </div>
            {data.recentSales.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                Aún no se han registrado ventas.
              </p>
            ) : (
              <div className="space-y-2">
                {data.recentSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between text-xs py-1.5"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="font-semibold truncate">{sale.itemsSummary}</p>
                      <p className="text-[11px] text-[var(--color-text-muted)]">
                        {formatDateTime(sale.saleDate)} • {sale.paymentMethod}
                        {sale.nequiAccount ? ` (${sale.nequiAccount})` : ''}
                      </p>
                    </div>
                    <span className="font-bold shrink-0">
                      {formatCOP(sale.totalAmount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
};

export default DashboardPage;
