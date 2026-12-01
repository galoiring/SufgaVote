import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, ArrowRight, Printer } from 'lucide-react';
import api, { tokens } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { Button, FullScreenLoader } from '../../components/ui';
import { useAdminT } from './strings';

/** Printable table cards: one per sufgania, with its number and a QR code to the voting site. */
export default function Cards() {
  const { t, dir } = useT();
  const at = useAdminT();
  const [entries, setEntries] = useState(null);
  const siteUrl = window.location.origin;

  useEffect(() => {
    if (!tokens.admin) return;
    api.admin.entries().then((r) => setEntries(
      r.data.filter((e) => e.entry).sort((a, b) => (a.entry.entryNumber ?? 999) - (b.entry.entryNumber ?? 999))
    )).catch(() => setEntries([]));
  }, []);

  if (!tokens.admin) return <Navigate to="/admin" replace />;
  if (!entries) return <FullScreenLoader />;
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;

  return (
    <div className="min-h-screen bg-cream-200 print:bg-white">
      <div className="no-print sticky top-0 z-10 bg-cream-100 border-b-2 border-choco-900 px-4 py-3 flex items-center gap-3">
        <Link to="/admin" className="h-10 w-10 grid place-items-center rounded-xl hover:bg-choco-900/5" aria-label={t('back')}><Back className="h-5 w-5" /></Link>
        <h1 className="font-extrabold flex-1">{at('printCards')} ({entries.length})</h1>
        <Button size="sm" variant="dark" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
      </div>

      <style>{'@page { size: A4; margin: 10mm; }'}</style>
      <div className="mx-auto max-w-[190mm] p-4 print:p-0 grid grid-cols-2 gap-4 print:gap-[6mm]">
        {entries.map((e) => (
          <div key={e.id} className="break-inside-avoid bg-cream-50 border-[3px] border-choco-900 rounded-[22px] p-5 h-[86mm] flex flex-col items-center text-center justify-between">
            <div className="h-24 w-24 rounded-full bg-flame-500 border-[3px] border-choco-900 grid place-items-center text-cream-50 text-5xl font-black tabular-nums" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
              {e.entry.entryNumber}
            </div>
            <p className="text-2xl font-black leading-tight line-clamp-2">{e.entry.name}</p>
            <div className="flex items-center gap-3">
              <QRCodeSVG value={siteUrl} size={72} level="M" bgColor="transparent" fgColor="#2A140C" />
              <p className="text-sm font-bold text-start leading-snug">
                🍩 {t('phaseVotingTitle')}<br />
                <span className="text-choco-500 font-semibold" dir="ltr">{siteUrl.replace(/^https?:\/\//, '')}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
