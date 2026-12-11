import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCOP } from '../../utils/formatters';
import type { FinanceSummaryReport } from '../../types';

export const DashboardChart = ({
  trend,
}: {
  trend: FinanceSummaryReport['trend'];
}) => {
  if (trend.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-[var(--color-text-muted)]">
        Aún no hay movimientos registrados este mes.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
          <Tooltip
            formatter={(value: number) => formatCOP(value)}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-text)',
            }}
          />
          <Bar dataKey="accruedSales" name="Ventas" fill="#1a1a1a" radius={[4, 4, 0, 0]} />
          <Bar dataKey="grossProfit" name="Ganancia Bruta" fill="#e74c3c" radius={[4, 4, 0, 0]} />
          <Bar dataKey="cashIn" name="Caja Recibida" fill="#10b981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DashboardChart;
