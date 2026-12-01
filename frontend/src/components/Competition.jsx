import { useT } from '../lib/i18n';

/** Teaser of how many couples are in, without revealing who: you plus a row of mystery donuts. */
export default function Competition({ count, max, phase }) {
  const { t } = useT();
  if (!count || count < 2) return null;
  const rivals = count - 1;
  const shown = Math.min(rivals, 11);

  return (
    <section className="sticker p-5" aria-labelledby="comp-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="comp-title" className="text-lg font-black">{t('compTitle')}</h2>
        {phase === 'registration' && max ? (
          <span className="text-xs font-bold text-choco-500" dir="ltr">{count}/{max}</span>
        ) : null}
      </div>
      <p className="mt-1 text-sm font-semibold text-choco-700">{t('compBody', { n: count })}</p>
      <ul className="mt-3 flex flex-wrap items-center gap-1.5" aria-hidden="true">
        <li className="grid h-10 min-w-10 place-items-center rounded-full border-2 border-choco-900 bg-flame-500 px-2 text-xs font-black text-cream-50 shadow-sticker-sm">{t('compYou')}</li>
        {Array.from({ length: shown }, (_, i) => (
          <li key={i} className="grid h-10 w-10 place-items-center rounded-full border-2 border-choco-900 bg-dough-100 text-lg comp-pop" style={{ animationDelay: `${i * 50}ms` }}>🍩</li>
        ))}
        {rivals > shown && <li className="px-1 text-sm font-black text-choco-700">+{rivals - shown}</li>}
      </ul>
    </section>
  );
}
