import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Bloquea el cierre (backdrop, Escape, botón X y recarga) y muestra un indicador de progreso. */
  isSubmitting?: boolean;
  /** Texto mostrado en el indicador mientras se guarda/crea el registro. */
  submittingLabel?: string;
  children: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
};

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  isSubmitting = false,
  submittingLabel = 'Guardando, por favor espera...',
  children,
}: ModalProps) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSubmitting) {
          e.preventDefault();
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (!isOpen || !isSubmitting) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isOpen, isSubmitting]);

  const handleSafeClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleSafeClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-busy={isSubmitting}
            className={`w-full ${SIZE_CLASSES[size]} max-h-[92vh] flex flex-col rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-2xl overflow-hidden relative`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#1a1a1a] text-white px-6 py-4 flex items-center justify-between gap-4 shrink-0 relative">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold leading-tight truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={handleSafeClose}
                disabled={isSubmitting}
                aria-label="Cerrar modal"
                title={
                  isSubmitting
                    ? 'Espera a que finalice el guardado para cerrar'
                    : 'Cerrar'
                }
                className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-300 transition-colors shrink-0 ${
                  isSubmitting
                    ? 'opacity-35 cursor-not-allowed'
                    : 'hover:text-white hover:bg-white/10 cursor-pointer'
                }`}
              >
                <X className="w-5 h-5" />
              </button>

              {isSubmitting && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/15 overflow-hidden">
                  <div className="h-full w-1/2 bg-[#e74c3c] modal-progress-bar rounded-full" />
                </div>
              )}
            </div>

            <div className="p-6 overflow-y-auto relative">
              <div className={isSubmitting ? 'pointer-events-none opacity-60 select-none' : ''}>
                {children}
              </div>

              {isSubmitting && (
                <div
                  className="sticky bottom-0 left-0 right-0 mt-4 -mx-6 -mb-6 px-5 py-3.5 bg-[#1a1a1a]/95 text-white border-t border-white/10 flex items-center justify-center gap-3 shadow-lg z-20"
                  role="status"
                  aria-live="assertive"
                >
                  <Loader2 className="w-4 h-4 animate-spin text-[#e74c3c] shrink-0" />
                  <div className="text-xs leading-snug">
                    <p className="font-bold">{submittingLabel}</p>
                    <p className="text-[11px] text-slate-300">
                      No cierres ni salgas del formulario hasta que termine.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
