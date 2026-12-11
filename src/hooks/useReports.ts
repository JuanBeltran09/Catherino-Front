import { useQuery } from '@tanstack/react-query';
import { apiRequest, buildQueryString } from '../services/apiClient';
import type { DashboardData, DateRangePeriod, FinanceSummaryReport } from '../types';

export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiRequest<DashboardData>('/finance/reports/dashboard'),
  });

export const useFinanceSummary = (filters: {
  period: DateRangePeriod;
  date?: string;
  startDate?: string;
  endDate?: string;
}) =>
  useQuery({
    queryKey: ['reports', 'summary', filters],
    queryFn: () =>
      apiRequest<FinanceSummaryReport>(
        `/finance/reports/summary${buildQueryString({
          period: filters.period,
          date: filters.date,
          startDate: filters.startDate,
          endDate: filters.endDate,
        })}`,
      ),
  });
