import { useEffect, useId, useRef } from 'react';
import { Loader2, X, ChevronLeft, ChevronRight, Eye, EyeOff, Inbox } from 'lucide-react';
import { useState } from 'react';
import { initials, priorityStyle, statusStyle, STATUSES, PRIORITIES } from '../lib/format';

export const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors ' +
  'focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 disabled:opacity-60 ' +
  'dark:border-slate-600 dark:bg-slate-700/50 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-700';

export const cardCls =
  'rounded-2xl border border-slate-200 bg-white dark:border-slate-700/60 dark:bg-slate-800/70';

export const gradientBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white ' +
  'transition-all hover:shadow-lg hover:shadow-purple-500/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:shadow-none';

export const ghostBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors ' +
  'hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin ${className}`} />;

export const PageLoader = () => (
  <div className="flex h-full min-h-40 items-center justify-center text-purple-500"><Spinner className="h-7 w-7" /></div>
);

export function Button({ loading, children, className = gradientBtn, ...props }) {
  return (
    <button {...props} disabled={loading || props.disabled} className={className}>
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Avatar({ name, size = 'md', className = '' }) {
  const sizes = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-24 w-24 text-2xl' };
  return (
    <div title={name} className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-blue-600 font-bold text-white ${sizes[size]} ${className}`}>
      {initials(name)}
    </div>
  );
}

export const StatusBadge = ({ status }) => (
  <span className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-wide ${statusStyle[status] || ''}`}>
    {STATUSES.find((s) => s.value === status)?.label || status}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-wide ${priorityStyle[priority] || ''}`}>
    {PRIORITIES.find((p) => p.value === priority)?.label || priority}
  </span>
);

export function EmptyState({ icon: Icon = Inbox, title, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-500"><Icon className="h-7 w-7" /></div>
      <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
      {children && <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{children}</p>}
    </div>
  );
}

export function Field({ label, required, hint, error, children }) {
  const id = useId();
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {typeof children === 'function' ? children(id) : children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export function Select({ value, onChange, options, className = '', ...props }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} ${className}`} {...props}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function PasswordInput({ value, onChange, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} className={`${inputCls} pr-11`} {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} tabIndex={-1} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Modal({ title, onClose, children, size = 'max-w-xl', footer }) {
  const ref = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('input, textarea, select, button')?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className={`flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-700 dark:bg-slate-800 ${size}`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div className="scroll-thin overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-700">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger, loading, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} size="max-w-md"
      footer={<>
        <button onClick={onClose} className={ghostBtn}>Cancel</button>
        <Button loading={loading} onClick={onConfirm}
          className={danger ? 'inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60' : gradientBtn}>
          {confirmLabel}
        </Button>
      </>}>
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
    </Modal>
  );
}

export function Pagination({ page, pages, total, onChange }) {
  if (pages <= 1) return null;
  const btn = 'flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700';
  return (
    <div className="flex items-center justify-between gap-3 pt-2 text-sm text-slate-500 dark:text-slate-400">
      <span>{total} total · page {page} of {pages}</span>
      <div className="flex gap-2">
        <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        <button className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export const FormError = ({ children }) =>
  children ? <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">{children}</div> : null;

/** Small hook: debounce a fast-changing value (search boxes). */
export function useDebounced(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}
