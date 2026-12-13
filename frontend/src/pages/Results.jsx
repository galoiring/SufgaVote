import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, MessageCircleHeart } from 'lucide-react';
import api from '../lib/api';
import { celebrate } from '../lib/confetti';
import { useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import {
  CATEGORIES, Card, CategoryBadge, EntryPhoto, ErrorState, LangToggle, LinkButton, Logo,
  Page, TopBar, cx,
} from '../components/ui';
import { ResultsSkeleton } from '../components/Skeleton';

const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);

export default function Results() {
  const { t } = useT();
  const { me } = useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const celebrated = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await api.results();
      setData(res.data);
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Not published yet: check again every 10s so the page fills in at the big moment
  useEffect(() => {
    if (data || error?.code !== 'NOT_PUBLISHED') return undefined;
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [data, error, load]);

  useEffect(() => {
    if (data && !celebrated.current) {
      celebrated.current = true;
      setTimeout(() => celebrate(2200), 300);
    }
  }, [data]);

  const header = <TopBar start={<Logo size={40} />} title={t('resultsTitle')} end={<LangToggle />} />;

  if (!data && !error) return <ResultsSkeleton />;
  if (!data) {
    return (
      <Page>
        {header}
        {error.code === 'NOT_PUBLISHED' ? (
          <Card className="mt-8 text-center flex flex-col items-center gap-3">
            <div className="text-6xl animate-wiggle" aria-hidden>🤫</div>
            <p className="text-2xl font-black">{t('resultsNotYet')}</p>
            <LinkButton to="/" variant="secondary">{t('back')}</LinkButton>
          </Card>
        ) : (
          <div className="mt-8"><ErrorState error={error} onRetry={load} /></div>
        )}
      </Page>
    );
  }

  const { rankings, categoryWinners, awards = [] } = data;
  const byId = Object.fromEntries(rankings.map((r) => [r.id, r]));
  const myId = me?.entry?.id;

  return (
    <Page>
      {header}
      <div className="text-center animate-rise">
        <h1 className="display text-4xl">🏆 {t('phaseResultsTitle')}</h1>
        <p className="mt-2 text-choco-700 text-lg">{t('resultsSubtitle')}</p>
      </div>

      <Podium top={rankings.slice(0, 3)} myId={myId} />

      <h2 className="text-xl font-black mt-8 mb-3">{t('categoryWinners')}</h2>
      <div className="grid grid-cols-3 gap-2">
        {CATEGORIES.map((c) => {
          const winners = (categoryWinners[c] || []).map((id) => byId[id]).filter(Boolean);
          return (
            <div key={c} className="sticker p-2.5 flex flex-col gap-2">
              <div className="flex items-center gap-1.5"><CategoryBadge category={c} size="sm" /><span className="text-xs font-extrabold truncate">{t(`cat_${c}`)}</span></div>
              <EntryPhoto url={winners[0]?.photoUrl} className="aspect-square w-full" rounded="rounded-xl" iconSize="h-5 w-5" />
              <p className="text-xs font-bold leading-tight line-clamp-2">{winners.map((w) => w.name).join(' / ') || '—'}</p>
              <p className="text-[11px] text-choco-500 font-semibold leading-tight line-clamp-1">{winners.map((w) => w.couple?.coupleName).join(' / ')}</p>
            </div>
          );
        })}
      </div>

      {awards.some((a) => a.winners.length) && (
        <>
          <h2 className="text-xl font-black mt-8 mb-3">{t('awardsResultsTitle')}</h2>
          <ul className="flex flex-col gap-2">
            {awards.filter((a) => a.winners.length).map((a) => (
              <li key={a.key} className="sticker p-3">
                <p className="font-extrabold">{t(`award_${a.key}`)}</p>
                <p className="mt-1 font-semibold" dir="auto">
                  {a.winners.map((w) => `${w.name}${w.couple ? ` · ${w.couple.coupleName}` : ''}`).join(' / ')}
                </p>
                <p className="text-xs text-choco-500">{a.winners[0].votes === 1 ? t('awardsVote') : t('awardsVotes', { n: a.winners[0].votes })}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="text-xl font-black mt-8 mb-3">{t('fullRanking')}</h2>
      <ol className="flex flex-col gap-2">
        {rankings.map((r) => <ResultRow key={r.id} r={r} mine={r.id === myId} />)}
      </ol>
    </Page>
  );
}

function Podium({ top, myId }) {
  const { t } = useT();
  // Visual order: 2nd, 1st, 3rd
  const order = [top[1], top[0], top[2]];
  const heights = ['h-24', 'h-32', 'h-16'];
  const colors = ['bg-cream-300', 'bg-dough-400', 'bg-flame-300'];
  const medals = ['🥈', '🥇', '🥉'];
  return (
    <div className="mt-6 grid grid-cols-3 gap-2 items-end" dir="ltr">
      {order.map((r, i) => (
        <div key={r?.id || i} className="flex flex-col items-center text-center animate-rise" style={{ animationDelay: `${[300, 600, 0][i]}ms` }}>
          {r && (
            <>
              <div className="relative">
                <EntryPhoto url={r.photoUrl} className={cx('rounded-full', i === 1 ? 'h-24 w-24' : 'h-20 w-20')} rounded="rounded-full" iconSize="h-6 w-6" />
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-2xl" aria-hidden>{medals[i]}</span>
              </div>
              <p className="mt-3 font-extrabold leading-tight text-sm line-clamp-2" dir="auto">{r.name}</p>
              <p className="text-xs text-choco-500 font-semibold line-clamp-1" dir="auto">{r.couple?.coupleName}</p>
              {r.id === myId && <span className="mt-1 text-[11px] font-black text-glaze-600" dir="auto">{t('you')}</span>}
            </>
          )}
          <div className={cx('mt-2 w-full rounded-t-2xl border-2 border-b-0 border-choco-900 grid place-items-center font-black text-3xl', heights[i], colors[i])}>
            {r ? r.rank : ''}
          </div>
        </div>
      ))}
    </div>
  );
}

function ResultRow({ r, mine }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <li className={cx('sticker overflow-hidden', mine && 'ring-4 ring-glaze-300')}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-3 p-3 text-start" aria-expanded={open}>
        <span className={cx('grid place-items-center h-10 w-10 shrink-0 rounded-xl border-2 border-choco-900 font-black',
          r.rank === 1 ? 'bg-dough-400' : r.rank === 2 ? 'bg-cream-300' : r.rank === 3 ? 'bg-flame-300' : 'bg-cream-100')}>
          {r.rank}
        </span>
        <EntryPhoto url={r.photoUrl} className="h-12 w-12 shrink-0" rounded="rounded-xl" iconSize="h-4 w-4" />
        <div className="min-w-0 flex-1">
          <p className="font-extrabold leading-tight truncate">{r.name} {mine && <span className="text-glaze-600 text-xs">· {t('you')}</span>}</p>
          <p className="text-xs text-choco-500 font-semibold truncate">{t('by', { name: r.couple?.coupleName })}</p>
        </div>
        <div className="text-end shrink-0">
          <p className="font-black text-lg tabular-nums leading-none">{fmt(r.scores.total)}</p>
          <p className="text-[11px] text-choco-500 font-semibold">{t('outOf30')}</p>
        </div>
        <ChevronDown className={cx('h-4 w-4 text-choco-500 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="px-3 pb-3 border-t-2 border-choco-900/10 pt-3 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map((c) => (
              <div key={c} className="rounded-xl bg-cream-100 border-2 border-choco-900/15 p-2 text-center">
                <p className="text-[11px] font-bold text-choco-500">{t(`cat_${c}`)}</p>
                <p className="font-black tabular-nums">{fmt(r.scores[c])}</p>
                <div className="mt-1 h-1.5 rounded-full bg-choco-900/10 overflow-hidden" dir="ltr">
                  <div className="h-full bg-flame-500 rounded-full" style={{ width: `${r.scores[c] * 10}%` }} />
                </div>
              </div>
            ))}
          </div>
          {r.comments.length > 0 && (
            <div>
              <p className="text-sm font-extrabold flex items-center gap-1.5 mb-2"><MessageCircleHeart className="h-4 w-4 text-glaze-500" /> {t('nicewords')}</p>
              <ul className="flex flex-col gap-1.5">
                {r.comments.map((c, i) => (
                  <li key={i} className="rounded-xl bg-glaze-100 px-3 py-2 text-[15px]" dir="auto">“{c.text}”</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

