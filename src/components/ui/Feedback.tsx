import type { ReactNode } from 'react';
import Modal from './Modal';
import Button from './Button';

export const EmptyState = ({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) => (
  <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center flex flex-col items-center justify-center">
    <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[var(--color-text-muted)] mb-4">
      {icon}
    </div>
    <h3 className="font-display text-base font-bold mb-1">{title}</h3>
    <p className="text-sm text-[var(--color-text-muted)] max-w-md mb-5">
      {description}
    </p>
    {action}
  </div>
);

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  loading = false,
  loadingLabel = 'Procesando solicitud...',
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  loadingLabel?: string;
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    size="sm"
    isSubmitting={loading}
    submittingLabel={loadingLabel}
  >
    <p className="text-sm text-[var(--color-text-muted)] mb-6">{message}</p>
    <div className="flex justify-end gap-3">
      <Button variant="outline" onClick={onClose} disabled={loading}>
        Cancelar
      </Button>
      <Button
        variant="danger"
        onClick={onConfirm}
        loading={loading}
        loadingText="Procesando..."
      >
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

export const SkeletonGrid = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse"
      />
    ))}
  </div>
);
