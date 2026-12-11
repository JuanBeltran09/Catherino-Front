import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FinanceSummaryReport } from '../../types';
import { formatCOP } from '../../utils/formatters';

const PIE_COLORS = ['#1a1a1a', '#0ea5e9', '#e74c3c'];

export const ReportsCharts = ({ summary }: { summary: FinanceSummaryReport }) => {
  const paymentMix = [
    { name: 'Efectivo', value: summary.cashFlow.byPaymentMethod.EFECTIVO },
    { name: 'Tarjeta', value: summary.cashFlow.byPaymentMethod.TARJETA },
    { name: 'Nequi', value: summary.cashFlow.byPaymentMethod.NEQUI },
  ].filter((x) => x.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <h3 className="font-display text-base font-bold mb-1">
          Tendencia: Ventas Devengadas vs Ganancia Bruta vs Gastos
        </h3>
        <p className="text-xs text-[var(--color-text-muted)] mb-4">
          Evolución temporal dentro del rango seleccionado
        </p>

        {summary.trend.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-[var(--color-text-muted)]">
            Sin datos en este período.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.trend}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(v: number) => formatCOP(v)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-surface)',
                    color: 'var(--color-text)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="accruedSales"
                  name="Ventas"
                  stroke="#1a1a1a"
                  fill="#1a1a1a"
                  fillOpacity={0.12}
                />
                <Area
                  type="monotone"
                  dataKey="grossProfit"
                  name="Ganancia Bruta"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Gastos"
                  stroke="#e74c3c"
                  fill="#e74c3c"
                  fillOpacity={0.14}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
        <h3 className="font-display text-base font-bold mb-1">
          Entradas de Caja por Método
        </h3>
        <p className="text-xs text-[var(--color-text-muted)] mb-4">
          Dinero físico y transferencias reales recibidas
        </p>

        {paymentMix.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-[var(--color-text-muted)]">
            Sin entradas de caja en este período.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentMix}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {paymentMix.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCOP(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsCharts;
