import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Camera, Check, Circle, Flame, Heart, MessageSquare, Monitor, Pencil, Printer, Settings2, Trash2, UserPlus, Vote,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/api';
import { useT } from '../../lib/i18n';
import { timeAgo } from '../../lib/format';
import { Card, cx } from '../../components/ui';
import { useAdminT } from './strings';

const CATS = ['taste', 'creativity', 'presentation'];
const FEED_ICON = {
  vote: [Vote, 'bg-mint-100 text-mint-600'],
  couple_registered: [UserPlus, 'bg-glaze-100 text-glaze-600'],
  couple_created: [UserPlus, 'bg-glaze-100 text-glaze-600'],
  photo_uploaded: [Camera, 'bg-dough-100 text-dough-600'],
  entry_updated: [Pencil, 'bg-cream-200 text-choco-700'],
  comment: [MessageSquare, 'bg-cream-200 text-choco-700'],
  trash_talk: [Flame, 'bg-flame-100 text-flame-600'],
  award_picks: [Heart, 'bg-dough-100 text-dough-600'],
  phase_changed: [Settings2, 'bg-choco-900 text-cream-50'],
};

/** Ticks every second so "updated Ns ago" stays honest between polls. */
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return now;
}

function LiveDot({ updatedAt }) {
  const at = useAdminT();
  const now = useNow();
  const secs = updatedAt ? Math.max(0, Math.round((now - updatedAt) / 1000)) : null;
  const stale = secs != null && secs > 20;
  return (
    <p className="flex items-center gap-2 text-sm font-bold text-choco-500" role="status">
      <span className={cx('h-2.5 w-2.5 rounded-full', stale ? 'bg-glaze-600' : 'bg-mint-500 animate-pulse')} aria-hidden />
      {stale ? at('liveStale') : at('liveNow')}
      {secs != null && <span className="font-medium tabular-nums">· {at('updatedAgo', { n: secs })}</span>}
    </p>
  );
}

function Kpi({ label, value, total, tone, hint }) {
  const pct = total ? Math.min(1, value / total) : null;
  return (
    <div className={cx('sticker p-3', tone)}>
      <p className="text-xs font-bold text-choco-500">{label}</p>
      <p className="mt-0.5 text-3xl font-black leading-none tabular-nums" dir="ltr">
        {value}{total != null && <span className="text-base font-bold text-choco-500"> / {total}</span>}
      </p>
      {pct != null && (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-choco-900/10" dir="ltr">
          <div className="h-full rounded-full bg-mint-500 transition-all duration-700" style={{ width: `${pct * 100}%` }} />
        </div>
      )}
      {hint && <p className="mt-1 text-xs text-choco-500">{hint}</p>}
    </div>
  );
}

/** Events bucketed over time: votes during the contest, sign-ups before it. */
function Pulse({ activities, voting }) {
  const at = useAdminT();
  const types = voting ? ['vote'] : ['couple_registered', 'couple_created'];
  const bucketMs = voting ? 5 * 60_000 : 3600_000;
  const now = useNow();
  const end = Math.ceil(now / bucketMs) * bucketMs;
  const buckets = Array.from({ length: 12 }, (_, i) => ({ t: end - (12 - i) * bucketMs, n: 0 }));
  for (const a of activities) {
    if (!types.includes(a.type)) continue;
    const t = new Date(a.createdAt).getTime();
    const b = buckets.find((x) => t >= x.t && t < x.t + bucketMs);
    if (b) b.n += 1;
  }
  const max = Math.max(1, ...buckets.map((b) => b.n));
  const total = buckets.reduce((s, b) => s + b.n, 0);
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="font-extrabold">{at(voting ? 'pulseVotes' : 'pulseSignups')}</h3>
        <span className="text-xs font-semibold text-choco-500">{at(voting ? 'per5min' : 'perHour')}</span>
      </div>
      <div className="mt-3 flex h-20 items-end gap-1" dir="ltr" role="img" aria-label={`${total}`}>
        {buckets.map((b) => (
          <div key={b.t} className="flex h-full flex-1 flex-col justify-end">
            <div className={cx('rounded-t-md transition-all duration-700', b.n ? 'bg-flame-500' : 'bg-choco-900/10')} style={{ height: `${b.n ? Math.max(12, (b.n / max) * 100) : 6}%` }} />
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-choco-500">{total ? at('pulseTotal', { n: total }) : at('pulseQuiet')}</p>
    </Card>
  );
}

function Leaderboard({ results }) {
  const at = useAdminT();
  const { t } = useT();
  if (!results || results.statistics.votedCouples === 0) {
    return <Card className="p-4"><h3 className="font-extrabold">{at('liveResults')}</h3><p className="mt-2 text-choco-500">{t('waitingForBallot')}</p></Card>;
  }
  const top = results.rankings.slice(0, 5);
  const best = Math.max(0.1, ...top.map((r) => r.scores.total));
  const leaders = CATS.map((c) => [c, [...results.rankings].sort((a, b) => b.scores[c] - a.scores[c])[0]]);
  return (
    <Card className="p-4">
      <h3 className="font-extrabold">{at('liveResults')}</h3>
      <ol className="mt-3 flex flex-col gap-2">
        {top.map((r) => (
          <li key={r.id}>
            <div className="flex items-center gap-2 text-sm">
              <span className="w-5 text-center font-black">{r.rank}</span>
              <span className="flex-1 truncate font-semibold">{r.name}</span>
              <span className="font-black tabular-nums">{r.scores.total.toFixed(1)}</span>
            </div>
            <div className="ms-7 mt-1 h-2 overflow-hidden rounded-full bg-choco-900/10" dir="ltr">
              <div className="h-full rounded-full bg-glaze-500 transition-all duration-700" style={{ width: `${(r.scores.total / best) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
      <ul className="mt-4 grid gap-1.5 border-t border-choco-900/10 pt-3 text-sm">
        {leaders.map(([c, r]) => (
          <li key={c} className="flex items-center gap-2"><Heart className="h-3.5 w-3.5 text-glaze-600" aria-hidden />
            <span className="text-choco-500">{t(`cat_${c}`)}</span>
            <b className="ms-auto truncate" dir="auto">{r.name}</b>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Prep({ entries, settings, maxParticipants }) {
  const at = useAdminT();
  const unnamed = entries.filter((e) => e.entry && !e.entry.named);
  const items = [
    { ok: entries.length > 0, label: at('prepCouples', { n: entries.length }) },
    { ok: unnamed.length === 0 && entries.length > 0, label: unnamed.length ? at('prepNames', { n: unnamed.length }) : at('prepNamesOk'), detail: unnamed.map((e) => e.coupleName) },
    { ok: !!(settings.event?.date && settings.event?.location), label: at('prepEvent') },
    { ok: !!settings.event?.organizerWhatsApp, label: at('prepWhatsApp') },
    { ok: !!settings.votingEndsAt, label: at('prepDeadline') },
  ];
  const done = items.filter((i) => i.ok).length;
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="font-extrabold">{at('prepList')}</h3>
        <span className="text-sm font-bold tabular-nums text-choco-500" dir="ltr">{done}/{items.length}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.label} className="flex items-start gap-2 text-sm">
            {i.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint-600" strokeWidth={3} /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-choco-300" />}
            <span>
              <span className={i.ok ? 'text-choco-500' : 'font-semibold'}>{i.label}</span>
              {i.detail?.length > 0 && <span className="block text-xs text-choco-500" dir="auto">{i.detail.join(' · ')}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-xl bg-dough-100 px-3 py-2 text-xs font-semibold text-choco-700">{at('photosOnDay')}</p>
    </Card>
  );
}

// The API stores trash talk as `trash-talked <target>: "<text>"`. Split it so the line can be laid
// out as sender → target with each part isolated: mixed Hebrew/English text otherwise gets reordered.
const TRASH_TALK_RE = /^trash-talked (.+?): "([\s\S]*)"(?: \(anonymously\))?$/;

function FeedText({ activity }) {
  const tt = activity.type === 'trash_talk' && TRASH_TALK_RE.exec(activity.details || '');
  if (tt) {
    return (
      <>
        <span className="flex flex-wrap items-center gap-1.5">
          <b><bdi>{activity.actor}</bdi></b>
          <ArrowRight className="h-4 w-4 shrink-0 text-flame-600 rtl:-scale-x-100" aria-label="→" />
          <b><bdi>{tt[1]}</bdi></b>
        </span>
        <span dir="auto" className="mt-0.5 block break-words text-choco-700">“{tt[2]}”</span>
      </>
    );
  }
  return <><b><bdi>{activity.actor}</bdi></b> <span dir="auto" className="break-words">{activity.details}</span></>;
}

function Feed({ activities }) {
  const at = useAdminT();
  const { locale } = useT();
  const seen = useRef(null);
  const fresh = new Set();
  if (seen.current) for (const a of activities) if (!seen.current.has(a._id)) fresh.add(a._id);
  useEffect(() => { seen.current = new Set(activities.map((a) => a._id)); });
  return (
    <Card className="p-4 md:col-span-2">
      <h3 className="font-extrabold">{at('activity')}</h3>
      {activities.length === 0 ? <p className="mt-2 text-choco-500">{at('noActivity')}</p> : (
        <ul className="mt-3 flex max-h-96 flex-col gap-2 overflow-y-auto">
          {activities.slice(0, 40).map((a) => {
            const [Icon, tone] = FEED_ICON[a.type] || FEED_ICON.entry_updated;
            return (
              <li key={a._id} className={cx('flex items-start gap-3 rounded-xl px-2 py-1.5 text-sm transition-colors duration-1000', fresh.has(a._id) && 'bg-dough-100')}>
                <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', tone)}><Icon className="h-4 w-4" aria-hidden /></span>
                <span className="min-w-0 flex-1"><FeedText activity={a} /></span>
                <span className="shrink-0 text-xs text-choco-500 tabular-nums">{timeAgo(a.createdAt, locale)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* Optional widgets below swallow errors on purpose: a failing side panel must never sign the admin out. */
function AwardsTally({ updatedAt }) {
  const at = useAdminT();
  const { t } = useT();
  const [rows, setRows] = useState([]);
  useEffect(() => { api.admin.awards().then((r) => setRows(r.data)).catch(() => {}); }, [updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card className="p-4 md:col-span-2">
      <h3 className="font-extrabold">{t('awardsTitle')}</h3>
      <ul className="mt-3 grid gap-2 md:grid-cols-2">
        {rows.map((a) => (
          <li key={a.key} className="rounded-xl border-2 border-choco-900/10 px-3 py-2 text-sm">
            <p className="font-bold">{t(`award_${a.key}`)}</p>
            {a.ranked.length === 0 ? <p className="text-choco-500">{at('awardsNone')}</p> : (
              <p dir="auto">{a.ranked.slice(0, 3).map((r) => `${r.name} (${r.votes})`).join(' · ')}</p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TrashFeed({ guard, updatedAt }) {
  const at = useAdminT();
  const { locale } = useT();
  const [rows, setRows] = useState([]);
  useEffect(() => { api.admin.trashTalk().then((r) => setRows(r.data)).catch(() => {}); }, [updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = async (id) => {
    try { await api.admin.deleteTrashTalk(id); setRows((r) => r.filter((x) => x.id !== id)); toast.success(at('deleted')); } catch (e) { guard(e); }
  };
  return (
    <Card className="p-4 md:col-span-2">
      <h3 className="flex items-center gap-2 font-extrabold"><Flame className="h-4 w-4 text-flame-600" />{at('trashFeed')} <span className="text-sm font-bold text-choco-500">({rows.length})</span></h3>
      {rows.length === 0 ? <p className="mt-2 text-choco-500">{at('trashNone')}</p> : (
        <ul className="mt-3 flex max-h-72 flex-col gap-2 overflow-y-auto">
          {rows.map((r) => (
            <li key={r.id} className="flex items-start gap-2 rounded-xl border-2 border-choco-900/10 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p dir="auto" className="font-semibold">{r.text}</p>
                <p className="text-xs text-choco-500" dir="auto">{r.from}{r.anonymous ? ` (${at('anonymous')})` : ''} → {r.to} · {timeAgo(r.createdAt, locale)}</p>
              </div>
              <button type="button" onClick={() => remove(r.id)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-glaze-100" aria-label={at('delete')}><Trash2 className="h-4 w-4 text-glaze-600" /></button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Live({ entries, results, activities, settings, updatedAt, guard }) {
  const at = useAdminT();
  const total = entries.length;
  const named = entries.filter((e) => e.entry?.named).length;
  const photos = entries.filter((e) => e.entry?.photoUrl).length;
  const voted = entries.filter((e) => e.hasVoted).length;
  const notVoted = entries.filter((e) => !e.hasVoted);
  const phase = settings.phase;
  const voting = ['voting', 'closed', 'results'].includes(phase);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2"><LiveDot updatedAt={updatedAt} /></div>

      <div className="grid grid-cols-2 gap-2 md:col-span-2 md:grid-cols-4">
        <Kpi label={at('registered')} value={total} total={settings.maxParticipants || null} tone="bg-glaze-100" />
        <Kpi label={at('namedKpi')} value={named} total={total} tone="bg-dough-100" />
        {/* Photos arrive on contest day, so this is informational and never flagged as missing */}
        <Kpi label={at('withPhoto')} value={photos} total={phase === 'registration' ? null : total} tone="bg-cream-100" hint={phase === 'registration' ? at('onContestDay') : undefined} />
        <Kpi label={at('voted')} value={voted} total={total} tone="bg-mint-100" />
      </div>

      <Pulse activities={activities} voting={phase === 'voting' || phase === 'closed'} />
      {voting ? <Leaderboard results={results} /> : <Prep entries={entries} settings={settings} />}

      {phase === 'voting' && (
        <Card className="p-4 md:col-span-2">
          <h3 className="font-extrabold">{at('notVotedYet')} ({notVoted.length})</h3>
          {notVoted.length === 0 ? <p className="mt-2 font-bold text-mint-600">{at('everyoneVoted')}</p> : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {notVoted.map((e) => <li key={e.id} className="rounded-full border-2 border-choco-900 bg-cream-100 px-3 py-1 text-sm font-semibold">{e.coupleName}</li>)}
            </ul>
          )}
        </Card>
      )}

      {(phase === 'voting' || phase === 'closed') && <AwardsTally updatedAt={updatedAt} />}

      <Feed activities={activities} />
      <TrashFeed guard={guard} updatedAt={updatedAt} />

      <Card className="p-4 md:col-span-2">
        <h3 className="mb-3 font-extrabold">{at('tools')}</h3>
        <div className="grid gap-2 md:grid-cols-2">
          <Link to="/admin/cards" className="flex h-12 items-center gap-3 rounded-2xl border-2 border-choco-900 bg-cream-50 px-4 font-bold shadow-sticker-sm"><Printer className="h-5 w-5" /> {at('printCards')}</Link>
          <Link to="/show" className="flex h-12 items-center gap-3 rounded-2xl border-2 border-choco-900 bg-choco-900 px-4 font-bold text-cream-50 shadow-sticker-sm"><Monitor className="h-5 w-5" /> {at('presenter')}</Link>
        </div>
      </Card>
    </div>
  );
}
