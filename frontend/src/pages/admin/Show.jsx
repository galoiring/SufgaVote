import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Maximize, Trophy } from 'lucide-react';
import api, { photoSrc, tokens } from '../../lib/api';
import { celebrate } from '../../lib/confetti';
import { useT } from '../../lib/i18n';
import { formatEventDate, formatEventTime } from '../../lib/format';
import { CATEGORIES, CATEGORY_STYLE, Countdown, cx } from '../../components/ui';
import { ShowSkeleton } from '../../components/Skeleton';

/**
 * Presenter mode for a TV / projector. Shows a live screen per phase, and once voting
 * is closed runs a step-by-step results reveal (click / space / → to advance).
 */
export default function Show() {
  const { t } = useT();
  const [settings, setSettings] = useState(null);
  const [results, setResults] = useState(null);
  const [awards, setAwards] = useState([]);
  const [revealStep, setRevealStep] = useState(-1);
  const [signedOut, setSignedOut] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, r, a] = await Promise.all([api.admin.settings(), api.admin.results(), api.admin.awards().catch(() => ({ data: [] }))]);
      setSettings(s.data);
      setResults(r.data);
      setAwards(a.data);
    } catch (err) {
      // An expired admin sign-in would otherwise leave the TV on the skeleton forever
      if (err?.status === 401 || err?.status === 403) {
        tokens.admin = null;
        setSignedOut(true);
      }
      /* other errors: keep last state */
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  const steps = useMemo(() => buildSteps(results, awards), [results, awards]);
  const canReveal = settings && ['closed', 'results'].includes(settings.phase) && steps.length > 0;

  useEffect(() => {
    if (!canReveal) return undefined;
    const onKey = (e) => {
      if ([' ', 'ArrowRight', 'ArrowLeft', 'Enter', 'PageDown'].includes(e.key)) e.preventDefault();
      const forward = e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown' || e.key === (document.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
      const backward = e.key === 'Backspace' || e.key === 'PageUp' || e.key === (document.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft');
      if (forward) setRevealStep((s) => Math.min(s + 1, steps.length - 1));
      if (backward) setRevealStep((s) => Math.max(s - 1, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canReveal, steps.length]);

  useEffect(() => {
    const step = steps[revealStep];
    if (step?.type === 'place' && step.place === 1) celebrate(4000);
    else if (step?.type === 'category' || step?.type === 'award') celebrate(900);
  }, [revealStep, steps]);

  if (signedOut || !tokens.admin) return <Navigate to="/admin" replace />;
  if (!settings || !results) return <ShowSkeleton />;

  const siteUrl = window.location.origin;
  const advance = () => canReveal && setRevealStep((s) => Math.min(s + 1, steps.length - 1));

  return (
    <div
      className="min-h-[100dvh] bg-choco-950 text-cream-50 overflow-hidden relative select-none"
      onClick={advance}
      style={{ backgroundImage: 'radial-gradient(60vw 40vw at 50% 110%, rgba(242,113,28,.35), transparent 70%), radial-gradient(40vw 30vw at 10% -10%, rgba(232,69,122,.25), transparent 70%)' }}
    >
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); document.documentElement.requestFullscreen?.(); }}
        className="absolute top-4 end-4 z-10 h-11 w-11 grid place-items-center rounded-xl bg-cream-50/10 hover:bg-cream-50/20 opacity-40 hover:opacity-100"
        aria-label="Fullscreen"
      >
        <Maximize className="h-5 w-5" />
      </button>

      {canReveal && revealStep >= 0 ? (
        <Reveal step={steps[revealStep]} index={revealStep} total={steps.length} />
      ) : (
        <PhaseScreen settings={settings} results={results} siteUrl={siteUrl} canReveal={canReveal} t={t} />
      )}
    </div>
  );
}

function buildSteps(results, awards = []) {
  if (!results?.rankings?.length) return [];
  const { rankings, categoryWinners } = results;
  const byId = Object.fromEntries(rankings.map((r) => [r.id, r]));
  const steps = [{ type: 'intro' }];
  CATEGORIES.forEach((c) => steps.push({ type: 'category', category: c, winners: (categoryWinners[c] || []).map((id) => byId[id]).filter(Boolean) }));
  // Fun awards come after the category winners; titles nobody voted for are skipped
  awards.filter((a) => a.winners.length).forEach((a) => steps.push({ type: 'award', key: a.key, winners: a.winners }));
  const rest = rankings.filter((r) => r.rank > 3);
  if (rest.length) steps.push({ type: 'rest', entries: rest });
  [3, 2, 1].forEach((place) => {
    const entries = rankings.filter((r) => r.rank === place);
    if (entries.length) steps.push({ type: 'place', place, entries });
  });
  steps.push({ type: 'podium', top: rankings.filter((r) => r.rank <= 3) });
  return steps;
}

function Big({ children, className }) {
  return <h1 className={cx('font-black tracking-tight leading-[0.95] text-center', className)}>{children}</h1>;
}

function PhaseScreen({ settings, results, siteUrl, canReveal, t }) {
  const { locale } = useT();
  const { phase, event } = settings;
  const { votedCouples, totalCouples } = results.statistics;
  const host = siteUrl.replace(/^https?:\/\//, '');

  if (phase === 'voting') {
    const pct = totalCouples ? (votedCouples / totalCouples) * 100 : 0;
    return (
      <div className="min-h-[100dvh] grid md:grid-cols-2 items-center gap-10 p-[6vw]">
        <div>
          <p className="text-[3vw] font-extrabold text-glaze-300">🍩 {t('phaseVotingTag')}</p>
          <Big className="text-[7vw] !text-start mt-2">{t('phaseVotingTitle')}</Big>
          <div className="mt-10">
            <div className="flex items-baseline gap-4" dir="ltr">
              <span className="text-[9vw] font-black tabular-nums leading-none">{votedCouples}</span>
              <span className="text-[4vw] font-bold text-cream-300">/ {totalCouples}</span>
            </div>
            <div className="mt-4 h-6 rounded-full bg-cream-50/15 overflow-hidden" dir="ltr">
              <div className="h-full rounded-full bg-gradient-to-r from-glaze-500 to-flame-500 transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {settings.votingEndsAt && <div className="mt-8"><Countdown target={settings.votingEndsAt} dark /></div>}
        </div>
        <QrBlock url={siteUrl} host={host} />
      </div>
    );
  }

  if (phase === 'closed' || phase === 'results') {
    return (
      <div className="min-h-[100dvh] grid place-items-center text-center p-10">
        <div>
          <div className="text-[12vw] animate-wiggle inline-block" aria-hidden>🏆</div>
          <Big className="text-[7vw]">{t('phaseClosedTitle')}</Big>
          <p className="text-[2.4vw] mt-4 text-cream-300 font-semibold">{t('phaseClosedBody')}</p>
          {canReveal && <p className="mt-10 text-[1.6vw] text-cream-300/60 font-semibold">▶ Space / click</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] grid md:grid-cols-2 items-center gap-10 p-[6vw]">
      <div className="text-start">
        <img src="/logo.png" alt="" className="w-[14vw] rounded-[2vw] border-4 border-cream-50/80 rotate-[-4deg]" />
        <Big className="text-[6.5vw] !text-start mt-6">{event?.title || t('heroTitle')}</Big>
        <p className="text-[2.2vw] mt-4 font-bold text-dough-300">{formatEventDate(event?.date, locale)} · {formatEventTime(event?.date, locale)}</p>
        {event?.date && <div className="mt-8 inline-block"><Countdown target={event.date} dark /></div>}
        <p className="mt-6 text-[2vw] font-semibold text-cream-300">{t('registeredCount', { n: totalCouples })}</p>
      </div>
      <QrBlock url={siteUrl} host={host} />
    </div>
  );
}

function QrBlock({ url, host }) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="bg-cream-50 p-[2vw] rounded-[2.5vw] border-4 border-choco-900 shadow-[0_1vw_0_0_#F2711C]">
        <QRCodeSVG value={url} size={512} level="M" fgColor="#2A140C" bgColor="#FFF9EF" style={{ width: '28vw', height: '28vw' }} />
      </div>
      <p className="text-[2.6vw] font-black" dir="ltr">{host}</p>
    </div>
  );
}

function Photo({ r, className }) {
  const src = photoSrc(r?.photoUrl);
  return (
    <div className={cx('overflow-hidden bg-choco-800 border-4 border-cream-50 grid place-items-center', className)}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <span className="text-[6vw]">🍩</span>}
    </div>
  );
}

function Reveal({ step, index, total }) {
  const { t } = useT();
  const footer = <div className="absolute bottom-4 inset-x-0 text-center text-cream-300/40 text-sm font-semibold tabular-nums" dir="ltr">{index + 1} / {total}</div>;

  if (step.type === 'intro') {
    return (
      <div key="intro" className="min-h-[100dvh] grid place-items-center text-center p-10 animate-rise">
        <div>
          <Trophy className="h-[14vw] w-[14vw] mx-auto text-dough-400 fill-dough-500 animate-wiggle" />
          <Big className="text-[8vw] mt-6">{t('resultsTitle')}</Big>
        </div>
        {footer}
      </div>
    );
  }

  if (step.type === 'category') {
    const { Icon, bg } = CATEGORY_STYLE[step.category];
    return (
      <div key={`c-${step.category}`} className="min-h-[100dvh] flex flex-col items-center justify-center gap-[3vh] p-10 text-center">
        <span className={cx('grid place-items-center h-[12vh] w-[12vh] rounded-[2.5vh] border-4 border-cream-50 animate-pop-in', bg)}><Icon className="h-1/2 w-1/2 fill-current" /></span>
        <p className="text-[5vh] font-black text-cream-300 animate-rise">{t('categoryWinners')} · {t(`cat_${step.category}`)}</p>
        <div className="flex gap-[4vw] justify-center">
          {step.winners.map((w) => (
            <div key={w.id} className="flex flex-col items-center animate-pop-in" style={{ animationDelay: '500ms' }}>
              <Photo r={w} className="h-[40vh] w-[40vh] rounded-[4vh]" />
              <Big className="text-[7vh] mt-[2vh]">{w.name}</Big>
              <p className="text-[3.6vh] font-bold text-dough-300 mt-1">{w.couple?.coupleName}</p>
            </div>
          ))}
        </div>
        {footer}
      </div>
    );
  }

  if (step.type === 'award') {
    return (
      <div key={`a-${step.key}`} className="min-h-[100dvh] flex flex-col items-center justify-center gap-[3vh] p-10 text-center">
        <p className="text-[3.4vh] font-black text-dough-300 animate-rise">{t('awardsResultsTitle')}</p>
        <Big className="text-[8vh] animate-pop-in">{t(`award_${step.key}`)}</Big>
        <div className="flex gap-[4vw] justify-center">
          {step.winners.map((w) => (
            <div key={w.id} className="flex flex-col items-center animate-pop-in" style={{ animationDelay: '600ms' }}>
              <Photo r={w} className="h-[34vh] w-[34vh] rounded-[4vh]" />
              <Big className="text-[6vh] mt-[2vh]" >{w.name}</Big>
              <p className="text-[3.4vh] font-bold text-dough-300 mt-1">{w.couple?.coupleName}</p>
              <p className="text-[2.4vh] font-semibold text-cream-300/70 mt-1">{w.votes === 1 ? t('awardsVote') : t('awardsVotes', { n: w.votes })}</p>
            </div>
          ))}
        </div>
        {footer}
      </div>
    );
  }

  if (step.type === 'rest') {
    return (
      <div key="rest" className="min-h-[100dvh] flex flex-col justify-center p-[6vw]">
        <Big className="text-[4vw] mb-[3vw] text-cream-300">{t('fullRanking')}</Big>
        <ol className={cx('grid gap-[1.2vw] mx-auto w-full max-w-[80vw]', step.entries.length > 6 && 'grid-cols-2')}>
          {[...step.entries].reverse().map((r, i) => (
            <li key={r.id} className="flex items-center gap-[1.5vw] rounded-[1.5vw] bg-cream-50/10 px-[2vw] py-[1vw] animate-rise" style={{ animationDelay: `${i * 120}ms` }}>
              <span className="text-[3vw] font-black w-[5vw] tabular-nums">{r.rank}</span>
              <span className="text-[2.6vw] font-extrabold flex-1 truncate">{r.name}</span>
              <span className="text-[1.8vw] font-semibold text-cream-300 truncate">{r.couple?.coupleName}</span>
            </li>
          ))}
        </ol>
        {footer}
      </div>
    );
  }

  if (step.type === 'place') {
    const medal = { 1: '🥇', 2: '🥈', 3: '🥉' }[step.place];
    return (
      <div key={`p-${step.place}`} className="min-h-[100dvh] flex flex-col items-center justify-center gap-[1vh] p-8 text-center">
        <p className="text-[13vh] leading-none animate-pop-in">{medal}</p>
        <div className="flex gap-[4vw] justify-center">
          {step.entries.map((r) => (
            <div key={r.id} className="flex flex-col items-center animate-rise" style={{ animationDelay: '400ms' }}>
              <Photo r={r} className={cx('rounded-full', step.place === 1 ? 'h-[42vh] w-[42vh]' : 'h-[36vh] w-[36vh]')} />
              <Big className={cx('mt-[2vh]', step.place === 1 ? 'text-[9vh]' : 'text-[7vh]')}>{r.name}</Big>
              <p className="text-[3.8vh] font-bold text-dough-300 mt-1">{r.couple?.coupleName}</p>
              <p className="text-[3vh] font-black text-cream-300 mt-1 tabular-nums" dir="ltr">{r.scores.total.toFixed(1)} / 30</p>
            </div>
          ))}
        </div>
        {footer}
      </div>
    );
  }

  // podium
  const order = [2, 1, 3].map((p) => step.top.find((r) => r.rank === p));
  const heights = ['h-[16vw]', 'h-[22vw]', 'h-[11vw]'];
  return (
    <div key="podium" className="min-h-[100dvh] flex flex-col justify-end items-center p-[4vw] pb-0">
      <Big className="text-[5vw] mb-auto mt-[3vw]">🏆 {t('phaseResultsTitle')}</Big>
      <div className="grid grid-cols-3 gap-[2vw] items-end w-full max-w-[80vw]" dir="ltr">
        {order.map((r, i) => (
          <div key={i} className="flex flex-col items-center text-center animate-rise" style={{ animationDelay: `${[300, 600, 0][i]}ms` }}>
            {r && (
              <>
                <Photo r={r} className="h-[12vw] w-[12vw] rounded-full" />
                <p className="text-[2.4vw] font-black mt-[1vw] leading-tight" dir="auto">{r.name}</p>
                <p className="text-[1.5vw] font-bold text-dough-300" dir="auto">{r.couple?.coupleName}</p>
              </>
            )}
            <div className={cx('mt-[1vw] w-full rounded-t-[2vw] border-4 border-b-0 border-cream-50 grid place-items-center text-[6vw] font-black', heights[i], ['bg-cream-300 text-choco-900', 'bg-dough-400 text-choco-900', 'bg-flame-500'][i])}>
              {r?.rank}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
