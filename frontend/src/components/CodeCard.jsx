import { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { useT } from '../lib/i18n';
import { Button, cx } from './ui';

export const loginUrlFor = (code) => `${window.location.origin}/login?code=${encodeURIComponent(code)}`;

export default function CodeCard({ code, className, compact = false }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard blocked */ }
  };

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(t('whatsappText', { code, url: loginUrlFor(code) }))}`;

  return (
    <div className={cx('sticker p-5 bg-cream-50 text-center', className)}>
      <p className="text-sm font-bold text-choco-500">{t('yourCode')}</p>
      <button
        type="button"
        onClick={copy}
        dir="ltr"
        className={cx('mt-1 font-black tracking-[0.18em] tabular-nums select-all', compact ? 'text-4xl' : 'text-5xl')}
        aria-label={`${t('copy')} ${code}`}
      >
        {code}
      </button>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" onClick={copy}>
          {copied ? <Check className="h-4 w-4 text-mint-600" /> : <Copy className="h-4 w-4" />}
          {copied ? t('copied') : t('copy')}
        </Button>
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1.5 h-10 px-3 text-sm rounded-xl font-bold border-2 border-choco-900 bg-mint-500 text-cream-50 shadow-sticker active:translate-y-[3px] active:shadow-none"
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
      </div>
    </div>
  );
}
