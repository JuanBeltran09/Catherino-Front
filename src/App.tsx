import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import ErrorBoundary from './components/ErrorBoundary';
import DashboardLayout from './components/layouts/DashboardLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage from './features/auth/AuthPage';

const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));
const ProductsPage = lazy(() => import('./features/products/ProductsPage'));
const CategoriesPage = lazy(() => import('./features/categories/CategoriesPage'));
const BrandsPage = lazy(() => import('./features/brands/BrandsPage'));
const InvoicesPage = lazy(() => import('./features/invoices/InvoicesPage'));
const SalesPage = lazy(() => import('./features/sales/SalesPage'));
const LayawaysPage = lazy(() => import('./features/layaways/LayawaysPage'));
const ExpensesPage = lazy(() => import('./features/expenses/ExpensesPage'));
const ReportsPage = lazy(() => import('./features/reports/ReportsPage'));
const AdminsPage = lazy(() => import('./features/admins/AdminsPage'));

const PageLoader = () => (
  <div className="flex flex-col items-center justify-center min-h-[55vh] gap-3">
    <div className="w-10 h-10 border-4 border-slate-200 border-t-[#e74c3c] rounded-full animate-spin" />
    <span className="text-xs font-semibold text-[var(--color-text-muted)]">
      Cargando módulo...
    </span>
  </div>
);

function AppRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#141414] gap-3 text-white">
        <div className="w-10 h-10 border-4 border-white/15 border-t-[#e74c3c] rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-300">
          Verificando sesión segura...
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <DashboardLayout>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/brands" element={<BrandsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/layaways" element={<LayawaysPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/admins" element={<AdminsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <Toaster richColors position="top-right" closeButton />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
