import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookmarkCheck,
  FileSpreadsheet,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard },
  { to: '/sales', label: 'Ventas', icon: ShoppingBag },
  { to: '/layaways', label: 'Apartados', icon: BookmarkCheck },
  { to: '/invoices', label: 'Facturas', icon: FileSpreadsheet },
  { to: '/expenses', label: 'Gastos', icon: Receipt },
  { to: '/reports', label: 'Reportes y Ganancias', icon: BarChart3 },
  { to: '/products', label: 'Productos', icon: Package },
  { to: '/brands', label: 'Marcas', icon: Tag },
  { to: '/categories', label: 'Categorías', icon: FolderTree },
  { to: '/admins', label: 'Administradores', icon: ShieldCheck },
];

export const DashboardLayout = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const { isDarkMode, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const currentNav = NAV_ITEMS.find((item) =>
    item.to === '/' ? pathname === '/' : pathname.startsWith(item.to),
  );

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const renderLinks = (onClick?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
        const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            onClick={onClick}
            className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-all ${
              active
                ? 'bg-[#e74c3c] text-white shadow-md shadow-[#e74c3c]/25'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = () => (
    <div className="p-4 border-t border-white/10 space-y-2">
      {user && (
        <div className="px-3 py-2 rounded-xl bg-white/5 text-xs">
          <p className="font-bold text-white truncate">{user.displayName}</p>
          <p className="text-[11px] text-slate-400 truncate">
            {user.email || user.phone}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={toggleTheme}
        className="w-full flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
      >
        <span>{isDarkMode ? 'Modo Claro' : 'Modo Oscuro'}</span>
        {isDarkMode ? (
          <Sun className="w-4 h-4 text-amber-400" />
        ) : (
          <Moon className="w-4 h-4 text-slate-300" />
        )}
      </button>
      <button
        type="button"
        onClick={() => void handleLogout()}
        disabled={loggingOut}
        className="w-full flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-300 hover:text-red-200 transition-colors cursor-pointer disabled:opacity-50"
      >
        <span>{loggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}</span>
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--color-background)] text-[var(--color-text)]">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-gradient-to-b from-[#1a1a1a] to-[#242424] text-white sticky top-0 h-screen border-r border-white/5">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <Link to="/" className="font-display text-2xl font-extrabold tracking-wide">
            Cather<span className="text-[#e74c3c]">ino</span>
          </Link>
        </div>

        {renderLinks()}
        {renderSidebarFooter()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 h-full bg-[#1a1a1a] text-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <span className="font-display text-2xl font-extrabold">
                Cather<span className="text-[#e74c3c]">ino</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(() => setMobileMenuOpen(false))}
            {renderSidebarFooter()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 glass-panel border-b border-[var(--color-border)] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--color-border)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-base sm:text-lg font-bold leading-tight">
                {currentNav?.label ?? 'Catherino'}
              </h1>
              <p className="text-[11px] text-[var(--color-text-muted)] hidden sm:block">
                Control de Inventario, Facturación, Apartados y Finanzas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--color-border)] cursor-pointer"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#1a1a1a] text-white dark:bg-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              {user?.displayName ?? 'Almacén Catherino'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
