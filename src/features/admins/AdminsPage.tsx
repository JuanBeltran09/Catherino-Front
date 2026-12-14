import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  useAdmins,
  useCreateAdmin,
  useDeleteAdmin,
  useReinviteAdmin,
  useUpdateAdmin,
} from '../../hooks/useAdmins';
import { usePagination } from '../../hooks/usePagination';
import type { AdminInviteResponse, AdminUser } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import {
  ConfirmDialog,
  EmptyState,
  SkeletonGrid,
} from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormControls';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';

export const AdminsPage = () => {
  const { user: currentAdmin } = useAuth();
  const { data: admins = [], isLoading } = useAdmins();
  const createAdmin = useCreateAdmin();
  const reinviteAdmin = useReinviteAdmin();
  const updateAdmin = useUpdateAdmin();
  const deleteAdmin = useDeleteAdmin();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [toDelete, setToDelete] = useState<AdminUser | null>(null);
  const [inviteData, setInviteData] = useState<AdminInviteResponse | null>(
    null,
  );
  const [copiedCode, setCopiedCode] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formErr, setFormErr] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return admins;
    return admins.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        (a.email ?? '').toLowerCase().includes(q) ||
        (a.phone ?? '').includes(q),
    );
  }, [admins, search]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePagination(filtered, {
    defaultPageSize: 10,
    resetDeps: [search],
  });

  const stats = useMemo(() => {
    const total = admins.length;
    const mfaActive = admins.filter((a) => a.mfaEnabled && a.isActive).length;
    const pending = admins.filter((a) => !a.mfaEnabled && a.isActive).length;
    const inactive = admins.filter((a) => !a.isActive).length;
    return { total, mfaActive, pending, inactive };
  }, [admins]);

  const openCreate = () => {
    setEditing(null);
    setDisplayName('');
    setEmail('');
    setPhone('');
    setIsActive(true);
    setFormErr('');
    setFormOpen(true);
  };

  const openEdit = (admin: AdminUser) => {
    setEditing(admin);
    setDisplayName(admin.displayName);
    setEmail(admin.email ?? '');
    setPhone(admin.phone ?? '');
    setIsActive(admin.isActive);
    setFormErr('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormErr('');
    if (!displayName.trim()) {
      setFormErr('El nombre es obligatorio.');
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setFormErr('Ingresa al menos un correo electrónico o un teléfono.');
      return;
    }

    try {
      if (editing) {
        await updateAdmin.mutateAsync({
          id: editing.id,
          displayName: displayName.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
          isActive,
        });
        setFormOpen(false);
      } else {
        const res = await createAdmin.mutateAsync({
          displayName: displayName.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
        });
        setFormOpen(false);
        setCopiedCode(false);
        setInviteData(res);
      }
    } catch {
      // Toast ya mostrado por onError
    }
  };

  const handleReinvite = async (admin: AdminUser) => {
    try {
      const res = await reinviteAdmin.mutateAsync(admin.id);
      setCopiedCode(false);
      setInviteData(res);
    } catch {
      // Toast ya mostrado
    }
  };

  const handleCopyInvite = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignorado si no hay acceso al portapapeles
    }
  };

  const isSaving = createAdmin.isPending || updateAdmin.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Administradores</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Gestiona cuentas con acceso al panel y genera códigos de activación para vincular Authenticator (2FA).
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Nuevo Administrador
        </Button>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Total cuentas
          </p>
          <p className="font-display text-2xl font-extrabold mt-1">
            {stats.total}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            2FA Activo
          </p>
          <p className="font-display text-2xl font-extrabold text-emerald-600 mt-1">
            {stats.mfaActive}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Pendientes de activar
          </p>
          <p className="font-display text-2xl font-extrabold text-amber-600 mt-1">
            {stats.pending}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Inactivos
          </p>
          <p className="font-display text-2xl font-extrabold text-[var(--color-text-muted)] mt-1">
            {stats.inactive}
          </p>
        </Card>
      </section>

      <Card className="p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, correo o teléfono..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[#e74c3c]/40"
          />
        </div>
      </Card>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UserCog className="w-6 h-6" />}
          title="Sin administradores coincidentes"
          description="Crea una cuenta administrativa y comparte el código de activación de 6 dígitos."
          action={<Button onClick={openCreate}>Crear administrador</Button>}
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {paginatedItems.map((admin) => {
              const isSelf = admin.id === currentAdmin?.id;
              return (
                <Card
                  key={admin.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold">
                        {admin.displayName}
                      </h3>
                      {isSelf && <Badge tone="crimson">Tú</Badge>}
                      <Badge tone={admin.isActive ? 'success' : 'neutral'}>
                        {admin.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                      <Badge tone={admin.mfaEnabled ? 'info' : 'warning'}>
                        <ShieldCheck className="w-3 h-3" />
                        {admin.mfaEnabled
                          ? 'Authenticator vinculado'
                          : 'Pendiente de 2FA'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted)]">
                      {admin.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5" />
                          {admin.email}
                        </span>
                      )}
                      {admin.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" />
                          {admin.phone}
                        </span>
                      )}
                      <span>
                        Último acceso:{' '}
                        {admin.lastLoginAt
                          ? formatDateTime(admin.lastLoginAt)
                          : 'Nunca'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isSelf && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleReinvite(admin)}
                        loading={reinviteAdmin.isPending}
                        title="Generar nuevo código de activación y reiniciar 2FA"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Reinvitar / Reset 2FA
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(admin)}
                      aria-label={`Editar ${admin.displayName}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    {!isSelf && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setToDelete(admin)}
                        aria-label={`Eliminar ${admin.displayName}`}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            pageSizeOptions={[10, 25, 50]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            itemLabel="administradores"
          />
        </div>
      )}

      {/* Modal Crear / Editar Admin */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar Administrador' : 'Nuevo Administrador'}
        subtitle={
          editing
            ? 'Actualiza los datos de contacto o el estado de acceso.'
            : 'Se generará un código de activación de 6 dígitos válido por 48 horas.'
        }
        size="sm"
        isSubmitting={isSaving}
        submittingLabel={
          editing ? 'Actualizando administrador...' : 'Creando administrador...'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nombre *"
            placeholder="Ej: María Catherino"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
          <Input
            type="email"
            label="Correo electrónico"
            placeholder="admin@catherino.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Teléfono celular (10 dígitos)"
            placeholder="3001234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          {editing && editing.id !== currentAdmin?.id && (
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-[#e74c3c]"
              />
              Cuenta administrativa activa
            </label>
          )}

          {formErr && <p className="text-xs text-red-500">{formErr}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={isSaving}
              loadingText={editing ? 'Guardando...' : 'Creando...'}
            >
              {editing ? 'Guardar cambios' : 'Crear y Generar Código'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Código de Activación */}
      <Modal
        isOpen={Boolean(inviteData)}
        onClose={() => setInviteData(null)}
        title="Código de Activación Generado"
        subtitle="Compártelo de forma segura con el nuevo administrador."
        size="sm"
      >
        {inviteData && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-center space-y-2">
              <div className="mx-auto w-10 h-10 rounded-xl bg-[#fdecea] dark:bg-red-950/50 text-[#e74c3c] flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                Identificador:{' '}
                <strong className="text-[var(--color-text)]">
                  {inviteData.admin.email || inviteData.admin.phone}
                </strong>
              </p>
              <p className="font-mono text-3xl font-extrabold tracking-[0.25em] text-[#e74c3c]">
                {inviteData.activationCode}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Vence el {formatDateTime(inviteData.expiresAt)}
              </p>
            </div>

            <p className="text-xs text-[var(--color-text-muted)]">
              En la pantalla de inicio de sesión, el usuario debe pulsar{' '}
              <strong>"Activar acceso y vincular Authenticator"</strong>, ingresar
              su correo/teléfono, este código, definir su contraseña y escanear el QR.
            </p>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => void handleCopyInvite(inviteData.activationCode)}
              >
                {copiedCode ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copiedCode ? 'Copiado' : 'Copiar código'}
              </Button>
              <Button onClick={() => setInviteData(null)}>Listo</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteAdmin.mutateAsync(toDelete.id);
            setToDelete(null);
          } catch {
            // Toast ya mostrado
          }
        }}
        title="Eliminar Administrador"
        message={
          toDelete
            ? `¿Eliminar permanentemente la cuenta de "${toDelete.displayName}"?`
            : ''
        }
        confirmLabel="Eliminar"
        loading={deleteAdmin.isPending}
        loadingLabel="Eliminando administrador..."
      />
    </div>
  );
};

export default AdminsPage;
