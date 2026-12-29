import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CreatorSaurusMark } from '../brand/CreatorSaurusMark';

export type BadgeTone = 'neutral' | 'info' | 'warning' | 'danger' | 'success' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-slate-100/90 text-slate-700 border-slate-200/90 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700/80',
  slate:
    'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100',
  info:
    'bg-sky-50 text-sky-700 border-sky-200/90 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
  warning:
    'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
  danger:
    'bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
  success:
    'bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
};

export const StatusLabel: React.FC<{
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium leading-4 tracking-[0.01em] border rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);

export function getDealStageTone(stage: string): BadgeTone {
  switch (stage) {
    case 'Confirmed':
    case 'Completed':
      return 'success';
    case 'In Progress':
      return 'info';
    case 'Agreement Pending':
    case 'Negotiating':
      return 'warning';
    case 'Contacted':
    case 'New Opportunity':
      return 'neutral';
    case 'Closed':
    default:
      return 'neutral';
  }
}

export function getDeliverableStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'Approved':
    case 'Published':
    case 'Completed':
      return 'success';
    case 'Submitted':
    case 'Under Review':
      return 'info';
    case 'Changes Requested':
      return 'danger';
    case 'In Progress':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function getInvoiceStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'Paid':
      return 'success';
    case 'Overdue':
      return 'danger';
    case 'Partially Paid':
      return 'warning';
    case 'Sent':
      return 'info';
    case 'Cancelled':
    case 'Draft':
    default:
      return 'neutral';
  }
}

export function getAgreementVerificationTone(status: string): BadgeTone {
  switch (status) {
    case 'Verified':
      return 'success';
    case 'Unverified Draft':
      return 'warning';
    default:
      return 'neutral';
  }
}

function useOverlayFocusReturn(open: boolean, onClose: () => void) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 10);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      const returnTarget = lastFocusedRef.current;
      if (returnTarget && typeof returnTarget.focus === 'function' && document.contains(returnTarget)) {
        window.setTimeout(() => returnTarget.focus({ preventScroll: true }), 0);
      }
    };
  }, [open, onClose]);

  return closeBtnRef;
}

/**
 * Responsive container:
 * - >= 640px: Right-side slide-over drawer (`max-w-xl`)
 * - < 640px: Thumb-zone bottom sheet (`max-h-[90vh]`, rounded top corners, pinned sticky footer)
 */
export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  widthClass?: string;
}> = ({
  open,
  onClose,
  title,
  subtitle,
  headerExtra,
  footer,
  children,
  widthClass = 'max-w-xl',
}) => {
  const headingId = useId();
  const closeBtnRef = useOverlayFocusReturn(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div
        className="fixed inset-0 bg-slate-950/35 dark:bg-slate-950/70 backdrop-blur-[1px] animate-backdrop-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`relative z-10 w-full ${widthClass} max-h-[90vh] sm:max-h-none sm:h-full bg-white dark:bg-[#111827] rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl shadow-slate-950/20 dark:shadow-black/60 flex flex-col overflow-hidden animate-sheet-up sm:animate-drawer-in`}
      >
        {/* Mobile bottom-sheet grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 bg-white dark:bg-[#111827]" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 sm:px-6 pt-2.5 sm:pt-4 pb-3.5 sm:pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-start justify-between gap-3 shrink-0 bg-white dark:bg-[#111827]">
          <div className="min-w-0">
            <h2
              id={headingId}
              className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
            {headerExtra && <div className="mt-2.5">{headerExtra}</div>}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all duration-150 active:scale-[0.97] shrink-0 min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/60"
            aria-label="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 sm:py-5 bg-white dark:bg-[#111827]">
          {children}
        </div>

        {footer && (
          <div className="px-5 sm:px-6 pt-3 pb-safe sm:py-3.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs shrink-0 flex items-center justify-between gap-3">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, footer, children, maxWidthClass = 'max-w-lg' }) => {
  const headingId = useId();
  const closeBtnRef = useOverlayFocusReturn(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div
        className="fixed inset-0 bg-slate-950/35 dark:bg-slate-950/70 backdrop-blur-[1px] animate-backdrop-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full ${maxWidthClass} bg-white dark:bg-[#111827] border-t sm:border border-[#E2E8F0] dark:border-[#1E293B] rounded-t-2xl sm:rounded-2xl shadow-2xl shadow-slate-950/20 dark:shadow-black/60 max-h-[90vh] flex flex-col overflow-hidden animate-sheet-up sm:animate-modal-in`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 bg-white dark:bg-[#111827]" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>
        <div className="px-5 sm:px-6 pt-2.5 sm:pt-4 pb-3.5 sm:pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-start justify-between gap-4 shrink-0 bg-white dark:bg-[#111827]">
          <div className="min-w-0">
            <h2
              id={headingId}
              className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all duration-150 active:scale-[0.97] shrink-0 min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/60"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 sm:py-5 flex-1 bg-white dark:bg-[#111827]">
          {children}
        </div>
        {footer && (
          <div className="px-5 sm:px-6 pt-3 pb-safe sm:py-3.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs shrink-0 flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export interface FlipTabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

/**
 * Shared FLIP-gliding segmented tab bar (GPU transform only, 180ms cubic-bezier(0.22, 1, 0.36, 1)).
 */
export function FlipTabBar<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  className = '',
}: {
  items: FlipTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      const activeBtn = btnRefs.current[activeId];
      if (!container || !activeBtn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      setIndicator({
        x: bRect.left - cRect.left + container.scrollLeft,
        w: bRect.width,
        ready: true,
      });
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeId, items]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center p-1 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-x-auto no-scrollbar max-w-full ${className}`}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
          style={{
            width: `${indicator.w}px`,
            transform: `translateX(${indicator.x}px)`,
            transition: 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1), width 190ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      )}
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative z-10 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[32px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/50 ${
              active
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  active
                    ? 'text-[#EA580C] dark:text-[#FB923C] font-semibold'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton-shimmer rounded-xl ${className}`} aria-hidden="true" />
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  showDinoWatermark?: boolean;
}> = ({ title, description, actionLabel, onAction, showDinoWatermark = true }) => (
  <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl px-6 py-12 text-center bg-white dark:bg-[#111827]">
    {showDinoWatermark && (
      <div className="flex justify-center mb-3" aria-hidden="true">
        <CreatorSaurusMark size={40} variant="watermark" />
      </div>
    )}
    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-xl hover:bg-[#C2410C] active:scale-[0.97] transition-all duration-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#111827] min-h-[44px] sm:min-h-[36px]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const FieldLabel: React.FC<{ children: React.ReactNode; htmlFor?: string }> = ({
  children,
  htmlFor,
}) => (
  <label
    htmlFor={htmlFor}
    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
  >
    {children}
  </label>
);

export const inputClass =
  'w-full px-3 py-2.5 sm:py-2 text-[13px] text-slate-900 dark:text-slate-100 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] transition-colors duration-150';

export const selectClass =
  'w-full px-3 py-2.5 sm:py-2 text-[13px] text-slate-900 dark:text-slate-100 bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-xl hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] transition-colors duration-150';
