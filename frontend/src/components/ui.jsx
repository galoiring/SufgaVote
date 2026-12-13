import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Camera, Heart, ImageIcon, Loader2, RefreshCw, Sparkles, Star, X } from 'lucide-react';
import { useT } from '../lib/i18n';
import { photoSrc } from '../lib/api';
import { useCountdown } from '../lib/useCountdown';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

/* ---------- Buttons ---------- */

const VARIANTS = {
  primary: 'bg-flame-500 text-cream-50 hover:bg-flame-600',
  glaze: 'bg-glaze-500 text-cream-50 hover:bg-glaze-600',
  secondary: 'bg-cream-50 text-choco-900 hover:bg-cream-200',
  dark: 'bg-choco-900 text-cream-50 hover:bg-choco-800',
  mint: 'bg-mint-500 text-cream-50 hover:bg-mint-600',
  ghost: 'bg-transparent text-choco-900 border-transparent shadow-none hover:bg-choco-900/5',
};
const SIZES = {
  sm: 'h-10 px-4 text-sm rounded-xl gap-1.5',
  md: 'h-12 px-5 text-base rounded-2xl gap-2',
  lg: 'h-14 px-6 text-lg rounded-2xl gap-2',
  icon: 'h-11 w-11 rounded-xl',
};

export const buttonClass = ({ variant = 'primary', size = 'md', block = false, className } = {}) => cx(
  'inline-flex items-center justify-center font-bold select-none border-2 border-choco-900 transition-[transform,box-shadow,background-color] duration-100',
  variant !== 'ghost' && 'shadow-sticker active:translate-y-[3px] active:shadow-[0_1px_0_0_#2A140C]',
  'disabled:opacity-50 disabled:pointer-events-none',
  VARIANTS[variant], SIZES[size], block && 'w-full', className
);

export const Button = forwardRef(function Button(
  { variant, size, block, loading, className, children, disabled, ...props }, ref
) {
  return (
    <button ref={ref} className={buttonClass({ variant, size, block, className })} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

export function LinkButton({ to, variant, size, block, className, children, ...props }) {
  return (
    <Link to={to} className={buttonClass({ variant, size, block, className })} {...props}>
      {children}
    </Link>
  );
}

/* ---------- Layout ---------- */

export function Card({ className, children, ...props }) {
  return <div className={cx('sticker p-5', className)} {...props}>{children}</div>;
}

export function Page({ children, className, wide = false, festive = true }) {
  return (
    <div className={cx('min-h-[100dvh]', festive && 'sprinkles')}>
      <div className={cx('mx-auto w-full px-4 pb-10', wide ? 'max-w-5xl' : 'max-w-md', className)}>
        {children}
      </div>
    </div>
  );
}

export function TopBar({ start, end, title }) {
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-4 bg-cream-100/90 backdrop-blur-md px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-3 border-b-2 border-choco-900/10">
      <div className="flex items-center gap-3 min-h-11">
        <div className="flex items-center gap-2 min-w-0 flex-1">{start}</div>
        {title && <h1 className="text-lg font-extrabold truncate">{title}</h1>}
        <div className="flex items-center gap-2 justify-end flex-1">{end}</div>
      </div>
    </header>
  );
}

export function Logo({ size = 44, className }) {
  return (
    <Link to="/" className={cx('shrink-0 rounded-2xl border-2 border-choco-900 overflow-hidden bg-cream-200 shadow-sticker-sm block', className)} style={{ width: size, height: size }} aria-label="SufgaVote">
      <img src="/logo192.png" alt="" className="h-full w-full object-cover" width={size} height={size} />
    </Link>
  );
}

export function LangToggle({ className }) {
  const { t, toggle } = useT();
  return (
    <button
      type="button"
      onClick={toggle}
      className={cx('h-10 min-w-10 px-2.5 rounded-xl border-2 border-choco-900 bg-cream-50 font-extrabold text-sm shadow-sticker-sm active:translate-y-[2px] active:shadow-none', className)}
      aria-label="Switch language"
    >
      {t('langToggle')}
    </button>
  );
}

/* ---------- Feedback ---------- */

export function Spinner({ className }) {
  return (
    <div className={cx('relative h-14 w-14', className)} role="status" aria-label="loading">
      <div className="absolute inset-0 rounded-full border-[6px] border-dough-400 border-t-glaze-500 animate-spin" />
      <div className="absolute inset-[30%] rounded-full bg-cream-100 border-2 border-choco-900/20" />
    </div>
  );
}

export function FullScreenLoader({ label }) {
  const { t } = useT();
  return (
    <div className="min-h-[100dvh] grid place-items-center sprinkles">
      <div className="flex flex-col items-center gap-4 text-choco-700 font-semibold text-center px-6">
        <Spinner />
        <p>{label || t('loading')}</p>
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry, message }) {
  const { t } = useT();
  return (
    <Card className="text-center flex flex-col items-center gap-3">
      <div className="text-4xl" aria-hidden>🥲</div>
      <p className="font-semibold">{message || (error?.code === 'NETWORK' ? t('networkError') : t('genericError'))}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> {t('retry')}
        </Button>
      )}
    </Card>
  );
}

/* ---------- Forms ---------- */

export function Field({ label, hint, error, optional, children, id }) {
  const { t } = useT();
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="font-bold text-[15px] flex items-baseline gap-2">
          {label}
          {optional && <span className="text-xs font-medium text-choco-500">({t('optional')})</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-semibold text-glaze-600" role="alert">{error}</p>
      ) : hint ? (
        <p className="text-sm text-choco-500">{hint}</p>
      ) : null}
    </div>
  );
}

const inputBase = 'scroll-mt-28 w-full rounded-2xl border-2 border-choco-900 bg-cream-50 px-4 text-choco-900 placeholder:text-choco-500/75 shadow-[inset_0_2px_0_rgba(42,20,12,.06)] focus:outline-none focus:ring-4 focus:ring-flame-300/60 aria-[invalid=true]:border-glaze-600 aria-[invalid=true]:ring-glaze-300/50 transition-shadow';

export const TextInput = forwardRef(function TextInput({ className, invalid, ...props }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} aria-describedby={invalid && props.id ? `${props.id}-error` : undefined} className={cx(inputBase, 'h-14 text-lg', className)} {...props} />;
});

export const TextArea = forwardRef(function TextArea({ className, invalid, ...props }, ref) {
  return <textarea ref={ref} aria-invalid={invalid || undefined} aria-describedby={invalid && props.id ? `${props.id}-error` : undefined} className={cx(inputBase, 'py-3 min-h-[96px] resize-none', className)} {...props} />;
});

/* ---------- Bottom sheet / dialog ---------- */

export function Sheet({ open, onClose, title, children, footer }) {
  const titleId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" aria-label="close" className="absolute inset-0 bg-choco-950/50 animate-fade" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative w-full sm:max-w-md max-h-[92dvh] flex flex-col bg-cream-50 border-2 border-choco-900 rounded-t-[28px] sm:rounded-[28px] shadow-sticker-lg animate-sheet-up focus:outline-none"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-choco-900/20 sm:hidden" />
        <div className="flex items-center gap-3 px-5 pt-3 pb-2">
          <h2 id={titleId} className="flex-1 text-xl font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} className="h-10 w-10 grid place-items-center rounded-xl hover:bg-choco-900/5" aria-label="close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="px-5 pt-3 safe-bottom border-t-2 border-choco-900/10">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/* ---------- Countdown ---------- */

export function Countdown({ target, label, compact = false, dark = false }) {
  const { t } = useT();
  const c = useCountdown(target);
  if (!c || c.done) return null;
  const parts = [
    c.days > 0 && [c.days, t('days')],
    [c.hours, t('hours')],
    [c.minutes, t('minutes')],
    c.days === 0 && [c.seconds, t('seconds')],
  ].filter(Boolean);
  if (compact) {
    return (
      <span className="tabular-nums font-bold" dir="ltr">
        {c.days > 0 ? `${c.days}d ` : ''}{String(c.hours).padStart(2, '0')}:{String(c.minutes).padStart(2, '0')}{c.days === 0 ? `:${String(c.seconds).padStart(2, '0')}` : ''}
      </span>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-2 justify-center" dir="ltr">
        {parts.map(([v, l]) => (
          <div key={l} className={cx('min-w-[68px] rounded-2xl border-2 px-2 py-2 text-center', dark ? 'border-cream-50/30 bg-cream-50/10' : 'border-choco-900 bg-cream-50 shadow-sticker-sm')}>
            <div className="text-3xl font-black tabular-nums leading-none">{String(v).padStart(2, '0')}</div>
            <div className={cx('text-xs font-semibold mt-1', dark ? 'text-cream-200' : 'text-choco-500')}>{l}</div>
          </div>
        ))}
      </div>
      {label && <p className={cx('text-sm font-semibold', dark ? 'text-cream-200' : 'text-choco-500')}>{label}</p>}
    </div>
  );
}

/* ---------- Photos ---------- */

export function EntryPhoto({ url, alt = '', className, rounded = 'rounded-2xl', iconSize = 'h-7 w-7' }) {
  const [failed, setFailed] = useState(false);
  const src = photoSrc(url);
  useEffect(() => setFailed(false), [src]);
  return (
    <div className={cx(!/\babsolute\b/.test(className || '') && 'relative', 'overflow-hidden bg-dough-100 border-2 border-choco-900', rounded, className)}>
      {src && !failed ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-choco-300">
          <ImageIcon className={iconSize} aria-hidden />
        </div>
      )}
    </div>
  );
}

/**
 * Photo picker with preview. `value` is a File or null, `currentUrl` an existing photo.
 */
export function PhotoPicker({ value, currentUrl, onChange, busy }) {
  const { t } = useT();
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!value) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const shown = preview || photoSrc(currentUrl);

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative h-28 w-28 shrink-0 rounded-3xl border-2 border-dashed border-choco-900 bg-cream-50 overflow-hidden grid place-items-center active:scale-95 transition-transform"
        aria-label={shown ? t('changePhoto') : t('addPhoto')}
      >
        {shown ? (
          <img src={shown} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <Camera className="h-9 w-9 text-choco-500" aria-hidden />
        )}
        {busy && (
          <div className="absolute inset-0 bg-cream-50/70 grid place-items-center">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        )}
      </button>
      <div className="flex flex-col gap-2 items-start">
        <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()} disabled={busy}>
          <Camera className="h-4 w-4" /> {shown ? t('changePhoto') : t('addPhoto')}
        </Button>
        {value && !busy && (
          <button type="button" className="text-sm font-semibold text-choco-500 underline underline-offset-2 px-1" onClick={() => onChange(null)}>
            {t('removePhoto')}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onChange(file);
        }}
      />
    </div>
  );
}

/* ---------- Categories ---------- */

export const CATEGORIES = ['taste', 'creativity', 'presentation'];

export const CATEGORY_STYLE = {
  taste: { Icon: Heart, bg: 'bg-glaze-500', soft: 'bg-glaze-100', text: 'text-glaze-600', emoji: '😋' },
  creativity: { Icon: Sparkles, bg: 'bg-dough-500', soft: 'bg-dough-100', text: 'text-dough-600', emoji: '✨' },
  presentation: { Icon: Star, bg: 'bg-flame-500', soft: 'bg-flame-100', text: 'text-flame-600', emoji: '🎨' },
};

export function CategoryBadge({ category, size = 'md' }) {
  const { Icon, bg } = CATEGORY_STYLE[category];
  const s = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  const i = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-3.5 w-3.5' : 'h-[18px] w-[18px]';
  return (
    <span className={cx('grid place-items-center rounded-xl border-2 border-choco-900 text-cream-50 shrink-0', bg, s)}>
      <Icon className={cx(i, 'fill-current')} aria-hidden />
    </span>
  );
}

export function formatEntryNumber(n) {
  return n == null ? '' : `#${String(n).padStart(2, '0')}`;
}

export function NumberBadge({ n, size = 'md', className }) {
  if (n == null) return null;
  const sizes = {
    sm: 'text-xs px-2 py-1',
    md: 'text-lg px-3 py-1',
    print: 'text-5xl px-6 py-3',
    screen: 'text-[2vw] px-[1vw] py-[.3vw]',
  };
  return (
    // Only the number is LTR: the badge itself follows the page direction so start/end positioning works in Hebrew
    <span className={cx('inline-flex items-center justify-center shrink-0 rounded-full border-2 border-cream-50 bg-choco-900 text-cream-50 font-black leading-none tabular-nums [print-color-adjust:exact]', sizes[size], className)}>
      <bdi dir="ltr">{formatEntryNumber(n)}</bdi>
    </span>
  );
}
