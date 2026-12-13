import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Crosshair, Send, Target, X, Zap } from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { timeAgo } from '../lib/format';
import { errorMessage, useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import { cx } from './ui';
import { TrashTalkBodySkeleton } from './Skeleton';

const SEEN_KEY = 'sv.ttSeen.';
const readSeen = (id) => { try { return Number(localStorage.getItem(SEEN_KEY + id)) || 0; } catch { return 0; } };
const writeSeen = (id, ts) => { try { localStorage.setItem(SEEN_KEY + id, String(ts)); } catch { /* ignore */ } };
const POLL_MS = 30000;

/** Playful taunts between couples: an inbox plus a "send a roast" sheet, dressed like a Vice City mission. */
export default function TrashTalk() {
  const { t, locale } = useT();
  const { me } = useApp();
  const meId = me?.id;
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [passed, setPassed] = useState(null);
  const [newIds, setNewIds] = useState(() => new Set());
  const [expanded, setExpanded] = useState(false);
  const closePassed = useCallback(() => setPassed(null), []);
  const firstLoad = useRef(true);

  const load = useCallback(() => {
    setFailed(false);
    return api.trashTalk().then((r) => {
      const seen = readSeen(meId);
      const fresh = r.data.received.filter((m) => new Date(m.createdAt).getTime() > seen);
      if (fresh.length) {
        setNewIds((prev) => new Set([...prev, ...fresh.map((m) => m.id)]));
        writeSeen(meId, Math.max(...fresh.map((m) => new Date(m.createdAt).getTime())));
        if (!firstLoad.current) toast(t('trashIncoming'), { icon: '🔥' });
      }
      firstLoad.current = false;
      setData(r.data);
    }).catch(() => { if (firstLoad.current) setFailed(true); });
  }, [meId, t]);

  // Load now, then keep the inbox fresh while the page is visible
  useEffect(() => {
    load();
    const id = setInterval(() => { if (document.visibilityState === 'visible') load(); }, POLL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  const stars = Math.min(5, data?.received.length || 0);
  const newCount = data ? data.received.filter((m) => newIds.has(m.id)).length : 0;

  const inbox = data && (data.received.length === 0 ? (
    <p className="mt-2 font-semibold text-white/90">{t('trashEmpty')}</p>
  ) : (
    <ul className="mt-2 flex max-h-56 flex-col gap-2 overflow-y-auto">
      {data.received.map((r) => (
        <li key={r.id} className={cx('gta-chip rounded-xl px-3 py-2', newIds.has(r.id) && 'tt-new')}>
          {newIds.has(r.id) && <span className="float-end ms-2 rounded bg-[#ff2d87] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider">{t('trashNewTag')}</span>}
          <p dir="auto" className="font-bold leading-snug">{r.text}</p>
          <p className="mt-0.5 text-xs font-semibold text-dough-300">{r.from || t('trashFromAnon')} · {timeAgo(r.createdAt, locale)}</p>
        </li>
      ))}
    </ul>
  ));

  // Once the game is over, shrink to a strip that can be expanded to re-read the inbox
  if (data && !data.open) {
    return (
      <section className="gta-card gta-strip px-4 py-3" aria-labelledby="gta-title">
        <button type="button" className="flex w-full items-center gap-3 text-start" onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded} disabled={!data.received.length}>
          <h2 id="gta-title" className="gta-title flex-1 whitespace-nowrap text-xl">{t('trashTitle')}</h2>
          <span className="whitespace-nowrap text-xs font-bold text-white/85">
            {data.received.length ? t('trashClosedCount', { n: data.received.length }) : t('trashClosedShort')}
          </span>
          {data.received.length > 0 && <ChevronDown className={cx('h-5 w-5 shrink-0 transition-transform', expanded && 'rotate-180')} />}
        </button>
        {expanded && <div className="pb-1">{inbox}</div>}
      </section>
    );
  }

  return (
    <section className="gta-card p-5" aria-labelledby="gta-title">
      <p className="text-xs font-black uppercase tracking-[0.25em] text-dough-300">{t('trashMission')}</p>
      <h2 id="gta-title" className="gta-title mt-1 text-[34px]">{t('trashTitle')}</h2>
      <p className="mt-2 text-sm font-semibold text-white/90">{t('trashSubtitle')}</p>

      {!data ? (
        failed ? (
          <p className="mt-4 text-sm font-bold">
            {t('trashLoadFailed')} <button type="button" className="underline underline-offset-4" onClick={load}>{t('retry')}</button>
          </p>
        ) : <TrashTalkBodySkeleton />
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider">
              {t('trashInbox')}
              {newCount > 0 && <span className="whitespace-nowrap rounded-full bg-[#ff2d87] px-2 py-0.5 text-[11px] normal-case tracking-normal">{t('trashNewCount', { n: newCount })}</span>}
            </h3>
            <span className={cx('gta-chip shrink-0 rounded-full px-2 py-0.5 text-sm font-black tracking-widest text-dough-300', newCount > 0 && 'tt-siren')} dir="ltr" aria-label={`${t('trashWanted')} ${stars}/5`} title={t('trashWanted')}>
              {Array.from({ length: 5 }, (_, i) => (i < stars ? '★' : '☆')).join('')}
            </span>
          </div>
          {inbox}

          {data.sent?.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-black uppercase tracking-wider">{t('trashSentList')}</h3>
              <ul className="mt-2 flex max-h-40 flex-col gap-2 overflow-y-auto">
                {data.sent.map((r) => (
                  <li key={r.id} className="gta-chip rounded-xl px-3 py-2 opacity-90">
                    <p dir="auto" className="font-bold leading-snug">{r.text}</p>
                    <p className="mt-0.5 text-xs font-semibold text-dough-300">{t('trashSentTo', { name: r.to || '?' })} · {timeAgo(r.createdAt, locale)}</p>
                  </li>
                ))}
              </ul>
            </>
          )}

          <button type="button" className="gta-btn mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 px-4 text-lg"
            onClick={() => setOpen(true)} disabled={!data.rivals.length || !data.remaining}>
            <Send className="h-5 w-5 rtl:-scale-x-100" /> {t('trashSend')}
          </button>
          {!data.rivals.length && <p className="mt-2 text-sm font-semibold text-white/80">{t('trashNoRivals')}</p>}

          <SendSheet open={open} onClose={() => setOpen(false)} data={data} onSent={(remaining, sent) => { setData((d) => ({ ...d, remaining })); setOpen(false); setPassed(sent); load(); }} />
          {passed && <MissionPassed sent={passed} onDone={closePassed} />}
        </>
      )}
    </section>
  );
}

function SendSheet({ open, onClose, data, onSent }) {
  const { t } = useT();
  const [to, setTo] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const panelRef = useRef(null);
  const ideas = [t('trashIdea1'), t('trashIdea2'), t('trashIdea3')];
  const max = 140;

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

  const send = async () => {
    setBusy(true);
    try {
      const res = await api.sendTrashTalk({ toCoupleId: to, text, anonymous: false });
      const target = data.rivals.find((r) => r.id === to)?.coupleName || '';
      setText('');
      onSent(res.data.remaining, { target, text: text.trim() });
    } catch (err) {
      toast.error(errorMessage(t, err));
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="gta-sheet-title">
      <button type="button" aria-label="close" className="absolute inset-0 bg-[#0d0221]/70 backdrop-blur-[2px] animate-fade" onClick={onClose} />
      <div ref={panelRef} tabIndex={-1}
        className="gta-sheet relative flex max-h-[92dvh] w-full flex-col animate-sheet-up focus:outline-none sm:max-w-md">
        <div className="flex items-start gap-3 px-5 pt-5">
          <div className="flex-1">
            <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#ffe14a]">{t('trashMission')}</p>
            <h2 id="gta-sheet-title" className="gta-title mt-1 text-[30px]">{t('trashSend')}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-white/80 bg-[#0d0221]/60 text-white hover:bg-[#ff2d87]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 pb-4 pt-4">
          <div>
            <p className="gta-label mb-2.5"><Crosshair className="h-4 w-4" /> {t('trashPick')}</p>
            <ul className="flex flex-wrap gap-2">
              {data.rivals.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setTo(r.id)} aria-pressed={to === r.id}
                    className={cx('gta-target', to === r.id && 'is-on')}>
                    {to === r.id && <Target className="h-4 w-4" />}
                    {r.coupleName}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-2.5 flex items-end justify-between gap-2">
              <label htmlFor="tt-text" className="gta-label">{t('trashWriteShort')}</label>
              <span className={cx('text-xs font-black tabular-nums', text.length >= max - 10 ? 'text-[#ff2d87]' : 'text-white/70')} dir="ltr">{text.length}/{max}</span>
            </div>
            <textarea id="tt-text" dir="auto" value={text} maxLength={max} rows={3} onChange={(e) => setText(e.target.value)}
              placeholder={t('trashPlaceholder')} className="gta-input w-full resize-none" />
            <ul className="mt-2.5 flex flex-col gap-2">
              {ideas.map((idea) => (
                <li key={idea}>
                  <button type="button" onClick={() => setText(idea)}
                    className="gta-chip flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-start text-sm font-bold text-white hover:border-[#ffe14a]">
                    <Zap className="h-4 w-4 shrink-0 text-[#ffe14a]" /> <span dir="auto">{idea}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="safe-bottom border-t-2 border-white/20 px-5 pt-3">
          <div className="mb-2.5 flex items-center justify-between gap-2 text-xs font-black uppercase tracking-wider text-white/80">
            <span>{t('trashLeft', { n: data.remaining })}</span>
            <span className="flex gap-1" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={cx('h-2.5 w-2.5 rotate-45 border border-white', i < data.remaining ? 'bg-[#ffe14a]' : 'bg-transparent')} />
              ))}
            </span>
          </div>
          <button type="button" className="gta-btn inline-flex min-h-14 w-full items-center justify-center gap-2 px-4 text-xl"
            disabled={busy || !to || !text.trim()} onClick={send}>
            {busy ? '…' : <><Send className="h-5 w-5 rtl:-scale-x-100" /> {t('trashSendBtn')}</>}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Full-screen "mission passed" splash after a successful send. Tap or wait to dismiss. */
function MissionPassed({ sent, onDone }) {
  const { t } = useT();
  useEffect(() => {
    const timer = setTimeout(onDone, 3600);
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') onDone(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(timer); document.removeEventListener('keydown', onKey); };
  }, [onDone]);

  return createPortal(
    <button type="button" onClick={onDone} className="mp-overlay fixed inset-0 z-[60] flex flex-col items-center justify-center px-6 text-center text-white">
      <span className="sr-only" role="status">{t('trashSent')}</span>
      <span className="mp-bar" aria-hidden="true" />
      <span className="mp-title gta-title block text-[44px] sm:text-[64px]" aria-hidden="true">{t('missionPassed')}</span>
      <span className="mp-stars mt-4 flex gap-2 text-4xl text-[#ffe14a]" aria-hidden="true" dir="ltr">
        {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ animationDelay: `${0.45 + i * 0.09}s` }}>★</span>)}
      </span>
      <span className="mp-fade mt-6 block text-sm font-black uppercase tracking-[0.25em] text-[#ffe14a]">{t('missionTarget', { name: sent.target })}</span>
      <span dir="auto" className="mp-fade mt-2 block max-w-sm text-lg font-bold italic leading-snug text-white/90">“{sent.text}”</span>
      <span className="mp-fade mt-10 block text-xs font-bold uppercase tracking-widest text-white/50" style={{ animationDelay: '1.4s' }}>{t('missionTap')}</span>
    </button>,
    document.body
  );
}
