import { useRef, useState } from 'react';
import { Check, Copy, Link2, MessageCircle, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { loginUrlFor } from '../lib/entryLink';
import { useT } from '../lib/i18n';
import { Button, Sheet, buttonClass } from './ui';

export default function EntryPass({ code }) {
  const { t } = useT();
  const [qrOpen, setQrOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const copyField = useRef(null);
  const link = loginUrlFor(code);
  const whatsapp = 'https://wa.me/?text=' + encodeURIComponent(t('whatsappText', { url: link }));

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setManualCopy(true);
      requestAnimationFrame(() => { copyField.current?.focus(); copyField.current?.select(); });
    }
  };

  return (
    <section className="sticker p-5 sm:p-6 text-start">
      <h2 className="flex items-center gap-2 text-xl font-extrabold"><Link2 className="size-5 text-glaze-600" />{t('entryPass')}</h2>
      <p className="mt-2 text-sm leading-relaxed text-choco-700">{t('passHint')}</p>
      <a href={whatsapp} target="_blank" rel="noreferrer" className={buttonClass({ block: true, variant: 'dark', className: 'mt-4' })}>
        <MessageCircle className="size-5" />{t('shareWhatsapp')}
      </a>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={copyLink}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {t(copied ? 'copied' : 'copyLink')}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => setQrOpen(true)}>
          <QrCode className="size-4" />{t('showQr')}
        </Button>
      </div>
      {manualCopy && <label className="mt-3 block text-sm font-medium">{t('copyManually')}
        <input ref={copyField} readOnly dir="ltr" value={link} onFocus={(e) => e.target.select()} className="mt-1 w-full rounded-lg border p-2" />
      </label>}
      <details className="mt-4 border-t border-cream-200 pt-3 text-sm text-choco-500">
        <summary className="cursor-pointer font-semibold">{t('backupCode')}</summary>
        <bdi dir="ltr" className="mt-2 block select-all font-mono text-lg tracking-widest text-choco-900">{code}</bdi>
      </details>
      <Sheet open={qrOpen} onClose={() => setQrOpen(false)} title={t('scanPartner')}>
        <p className="mb-4 text-choco-700">{t('qrHint')}</p>
        <QRCodeSVG value={link} size={220} marginSize={4} level="M" className="mx-auto block max-w-full h-auto" />
      </Sheet>
    </section>
  );
}
