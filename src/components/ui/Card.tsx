import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export const Card = ({ children, className = '' }: CardProps) => (
  <div
    className={`rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-xs ${className}`}
  >
    {children}
  </div>
);

type BadgeTone = 'neutral' | 'crimson' | 'success' | 'warning' | 'danger' | 'info';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  crimson:
    'bg-[#fdecea] text-[#c0392b] dark:bg-red-950/60 dark:text-red-300',
  success:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  warning:
    'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  danger:
    'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  info: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
};

export const Badge = ({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);
