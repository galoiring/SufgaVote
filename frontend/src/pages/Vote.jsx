import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft, ArrowRight, Check, Copy, GripVertical, Info, MessageCircleHeart, Pencil, RotateCcw, Trophy, X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { celebrate } from '../lib/confetti';
import { errorMessage, useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import Awards from '../components/Awards';
import {
  Button, CATEGORIES, CATEGORY_STYLE, Card, CategoryBadge, Countdown, EntryPhoto, ErrorState,
  LangToggle, LinkButton, Logo, NumberBadge, Page, Sheet, TextArea, TopBar, cx,
} from '../components/ui';
import { VoteSkeleton } from '../components/Skeleton';

const emptyRankings = () => ({ taste: [], creativity: [], presentation: [] });
const draftKey = (coupleId) => `sv.ballot.${coupleId}`;

const readDraft = (coupleId) => {
  try { return JSON.parse(localStorage.getItem(draftKey(coupleId))) || null; } catch { return null; }
};
const writeDraft = (coupleId, draft) => {
  try { localStorage.setItem(draftKey(coupleId), JSON.stringify(draft)); } catch { /* ignore */ }
};
const clearDraft = (coupleId) => {
  try { localStorage.removeItem(draftKey(coupleId)); } catch { /* ignore */ }
};

/** Keeps only ids that are still on the ballot. */
const sanitize = (rankings, validIds) => Object.fromEntries(
  CATEGORIES.map((c) => [c, (rankings?.[c] || []).filter((id, i, arr) => validIds.has(id) && arr.indexOf(id) === i)])
);

export default function Vote() {
  const { t } = useT();
  const { me, meLoading, refreshStatus } = useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [rankings, setRankings] = useState(emptyRankings);
  const [comments, setComments] = useState({});
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState('loading'); // loading | ranking | done
  const [submitting, setSubmitting] = useState(false);
  const initialised = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await api.voting();
      setData(res.data);
      setError(null);
      return res.data;
    } catch (err) {
      setError(err);
      return null;
    }
  }, []);

  useEffect(() => { if (me) load(); }, [me, load]);

  // While voting isn't open, check every 10s so the screen flips live when the admin opens it
  useEffect(() => {
    if (!data || data.votingOpen) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') { load(); refreshStatus(); }
    }, 10000);
    return () => clearInterval(id);
  }, [data, load, refreshStatus]);

  // Initialise the ballot once data arrives
  useEffect(() => {
    if (!data || initialised.current || !me) return;
    initialised.current = true;
    const validIds = new Set(data.entries.map((e) => e.id));
    const { ballot } = data;
    if (ballot.submitted) {
      const clean = sanitize(ballot.rankings, validIds);
      setRankings(clean);
      setComments(ballot.comments || {});
      const complete = CATEGORIES.every((c) => clean[c].length === validIds.size);
      if (complete) {
        setMode('done');
      } else {
        toast(t('entriesUpdated'));
        setStep(CATEGORIES.findIndex((c) => clean[c].length !== validIds.size));
        setMode('ranking');
      }
      return;
    }
    const draft = readDraft(me.id);
    if (draft) {
      setRankings(sanitize(draft.rankings, validIds));
      setComments(draft.comments || {});
      setStep(Math.min(draft.step || 0, CATEGORIES.length));
    }
    setMode('ranking');
  }, [data, me, t]);

  // Persist the in-progress ballot so a refresh or a locked phone doesn't lose it
  useEffect(() => {
    if (me && mode === 'ranking') writeDraft(me.id, { rankings, comments, step });
  }, [me, mode, rankings, comments, step]);

  const entriesById = useMemo(
    () => Object.fromEntries((data?.entries || []).map((e) => [e.id, e])),
    [data]
  );

  if (meLoading && !me) return <VoteSkeleton />;
  if (!me) return <Navigate to="/login?next=/vote" replace />;
  if (error && !data) {
    return <Page><Header /><div className="pt-10"><ErrorState error={error} onRetry={load} /></div></Page>;
  }
  if (!data || mode === 'loading') return <VoteSkeleton />;

  if (!data.votingOpen) {
    return <NotOpen phase={data.phase} submitted={data.ballot.submitted} />;
  }
  if (data.entries.length === 0) {
    return <Page><Header /><Card className="mt-10 text-center font-bold">{t('nothingToVote')}</Card></Page>;
  }

  const submit = async () => {
    setSubmitting(true);
    try {
      const res = await api.submitBallot({ rankings, comments });
      clearDraft(me.id);
      setData((d) => ({ ...d, ballot: res.data.ballot }));
      setMode('done');
      window.scrollTo({ top: 0 });
      setTimeout(() => celebrate(1800), 100);
    } catch (err) {
      toast.error(errorMessage(t, err));
      if (err.code === 'VOTING_CLOSED' || err.code === 'INCOMPLETE') {
        initialised.current = false;
        load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'done') {
    return (
      <Done
        rankings={rankings}
        entriesById={entriesById}
        votingEndsAt={data.votingEndsAt}
        onChange={() => { setStep(0); setMode('ranking'); }}
      />
    );
  }

  const total = data.entries.length;
  const isReview = step === CATEGORIES.length;

  return (
    <Page className="pb-36">
      <Header />
      <Stepper step={step} rankings={rankings} total={total} onJump={setStep} />

      {isReview ? (
        <Review
          rankings={rankings}
          entriesById={entriesById}
          comments={comments}
          setComments={setComments}
          onEdit={setStep}
        />
      ) : (
        <CategoryStep
          key={CATEGORIES[step]}
          category={CATEGORIES[step]}
          entries={data.entries}
          entriesById={entriesById}
          ranking={rankings[CATEGORIES[step]]}
          previous={step > 0 ? { category: CATEGORIES[step - 1], ranking: rankings[CATEGORIES[step - 1]] } : null}
          onChange={(list) => setRankings((r) => ({ ...r, [CATEGORIES[step]]: list }))}
        />
      )}

      <BottomBar
        step={step}
        canNext={isReview || rankings[CATEGORIES[step]].length === total}
        progress={isReview ? null : `${rankings[CATEGORIES[step]].length}/${total}`}
        submitting={submitting}
        resubmit={data.ballot.submitted}
        onBack={() => { setStep((s) => Math.max(0, s - 1)); window.scrollTo({ top: 0 }); }}
        onNext={() => {
          if (isReview) return submit();
          setStep((s) => s + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </Page>
  );
}

function Header() {
  const { me } = useApp();
  return (
    <TopBar
      start={<><Logo size={40} /><span className="font-extrabold truncate">{me?.coupleName}</span></>}
      end={<LangToggle />}
    />
  );
}

/* ---------------- Stepper ---------------- */

function Stepper({ step, rankings, total, onJump }) {
  const { t } = useT();
  const steps = [...CATEGORIES, 'review'];
  return (
    <nav className="grid grid-cols-4 gap-1.5 mb-5" aria-label={t('stepOf', { n: step + 1, total: 4 })}>
      {steps.map((s, i) => {
        const complete = s !== 'review' && rankings[s].length === total;
        const active = i === step;
        const reachable = i <= step || steps.slice(0, i).every((p) => p === 'review' || rankings[p].length === total);
        return (
          <button
            key={s}
            type="button"
            disabled={!reachable}
            onClick={() => onJump(i)}
            aria-current={active ? 'step' : undefined}
            className={cx(
              'flex flex-col items-center gap-1 rounded-2xl border-2 py-2 px-1 text-xs font-bold transition-colors disabled:opacity-40',
              active ? 'border-choco-900 bg-cream-50 shadow-sticker-sm' : 'border-transparent'
            )}
          >
            <span className={cx('relative grid place-items-center h-8 w-8 rounded-full border-2 border-choco-900',
              complete ? 'bg-mint-500 text-cream-50' : active ? (s === 'review' ? 'bg-choco-900 text-cream-50' : `${CATEGORY_STYLE[s].bg} text-cream-50`) : 'bg-cream-50')}
            >
              {complete ? <Check className="h-4 w-4" strokeWidth={3} /> : s === 'review' ? <Trophy className="h-4 w-4" /> : i + 1}
            </span>
            <span className="truncate max-w-full">{s === 'review' ? t('review') : t(`cat_${s}`)}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ---------------- Category ranking ---------------- */

function CategoryStep({ category, entries, entriesById, ranking, previous, onChange }) {
  const { t } = useT();
  const [info, setInfo] = useState(null);
  const ranked = new Set(ranking);
  const pool = entries.filter((e) => !ranked.has(e.id));
  const total = entries.length;
  const done = pool.length === 0;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Each tap adds a row above the pool and pushes it down. Scroll by the same amount
  // so the next card to tap stays under the thumb (Safari has no scroll anchoring).
  const poolRef = useRef(null);
  const poolTopBefore = useRef(null);
  useLayoutEffect(() => {
    if (poolTopBefore.current == null) return;
    const before = poolTopBefore.current;
    poolTopBefore.current = null;
    if (!poolRef.current) return;
    const delta = poolRef.current.getBoundingClientRect().top - before;
    if (delta > 0) window.scrollBy({ top: delta, behavior: 'instant' });
  }, [ranking.length]);

  const add = (id) => {
    poolTopBefore.current = poolRef.current?.getBoundingClientRect().top ?? null;
    onChange([...ranking, id]);
    if (ranking.length + 1 === total && navigator.vibrate) navigator.vibrate(20);
  };
  const remove = (id) => onChange(ranking.filter((x) => x !== id));

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onChange(arrayMove(ranking, ranking.indexOf(active.id), ranking.indexOf(over.id)));
  };

  const canCopy = previous && previous.ranking.length === total && ranking.length === 0;

  return (
    <section className="animate-rise">
      <div className="flex items-center gap-3 mb-1">
        <CategoryBadge category={category} size="lg" />
        <div className="min-w-0">
          <h1 className="display text-3xl">{t(`cat_${category}`)}</h1>
          <p className="text-choco-700 font-semibold">{t(`catHint_${category}`)}</p>
        </div>
      </div>

      {/* Current ranking */}
      {ranking.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-extrabold">{t('yourRanking')}</h2>
            <button type="button" onClick={() => onChange([])} className="inline-flex items-center gap-1 text-sm font-semibold text-choco-500 px-2 h-9 rounded-lg hover:bg-choco-900/5">
              <RotateCcw className="h-3.5 w-3.5" /> {t('resetCategory')}
            </button>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis, restrictToParentElement]}>
            <SortableContext items={ranking} strategy={verticalListSortingStrategy}>
              <ol className="flex flex-col gap-2 relative">
                {ranking.map((id, index) => (
                  <RankedRow key={id} entry={entriesById[id]} index={index} onRemove={() => remove(id)} />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
          {done && (
            <p className="mt-3 text-center text-sm font-bold text-mint-600 flex items-center justify-center gap-1.5">
              <Check className="h-4 w-4" strokeWidth={3} /> {t('allRanked')}
            </p>
          )}
        </div>
      )}

      {/* Unranked pool */}
      {!done && (
        <div className="mt-5" ref={poolRef}>
          <div className={cx('sticker px-4 py-3 mb-3 font-bold text-center', CATEGORY_STYLE[category].soft)}>
            👆 {ranking.length === 0 ? t('tapToRank') : `${t('leftToRank')}: ${pool.length}`}
          </div>
          {canCopy && (
            <Button variant="secondary" size="sm" block className="mb-3" onClick={() => onChange([...previous.ranking])}>
              <Copy className="h-4 w-4" /> {t('copyFrom', { cat: t(`cat_${previous.category}`) })}
            </Button>
          )}
          <ul className="grid grid-cols-2 gap-3">
            {pool.map((entry) => (
              <li key={entry.id} className="relative animate-pop-in">
                <button
                  type="button"
                  onClick={() => add(entry.id)}
                  className="w-full text-start sticker overflow-hidden p-0 active:translate-y-[3px] active:shadow-sticker-sm transition-transform"
                >
                  <div className="relative aspect-square">
                    <EntryPhoto url={entry.photoUrl} className="absolute inset-0 !border-0 !rounded-none" />
                    <NumberBadge n={entry.entryNumber} className="absolute top-2 start-2 border-2 border-cream-50" />
                    <span className={cx('absolute bottom-2 end-2 h-9 px-3 rounded-full text-cream-50 border-2 border-choco-900 font-black text-sm grid place-items-center', CATEGORY_STYLE[category].bg)}>
                      {t('rankLabel', { n: ranking.length + 1 })}
                    </span>
                  </div>
                  <div className={cx('px-3 py-2.5 border-t-2 border-choco-900 font-bold leading-tight line-clamp-2 min-h-[3.25rem]', CATEGORY_STYLE[category].soft)}>{entry.name}</div>
                </button>
                {(entry.description || entry.photoUrl) && (
                  <button
                    type="button"
                    onClick={() => setInfo(entry)}
                    className="absolute top-2 end-2 h-9 w-9 grid place-items-center rounded-full bg-cream-50/90 border-2 border-choco-900"
                    aria-label={t('details')}
                  >
                    <Info className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <EntryInfoSheet entry={info} onClose={() => setInfo(null)} />
    </section>
  );
}

const MEDALS = ['bg-dough-400', 'bg-cream-300', 'bg-flame-300'];

function RankedRow({ entry, index, onRemove }) {
  const { t } = useT();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cx(
        'flex items-center gap-2.5 rounded-2xl border-2 border-choco-900 bg-cream-50 p-2 pe-1 animate-pop-in',
        isDragging ? 'shadow-sticker-lg z-10 scale-[1.02] relative' : 'shadow-sticker-sm'
      )}
    >
      <span className={cx('grid place-items-center h-11 w-11 shrink-0 rounded-xl border-2 border-choco-900 font-black text-lg', MEDALS[index] || 'bg-cream-100')}>
        {index + 1}
      </span>
      <EntryPhoto url={entry.photoUrl} className="h-12 w-12 shrink-0" rounded="rounded-xl" iconSize="h-4 w-4" />
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-tight line-clamp-2">{entry.name}</p>
        <p className="text-xs font-semibold text-choco-500">#{entry.entryNumber}</p>
      </div>
      <button type="button" onClick={onRemove} className="h-10 w-9 grid place-items-center rounded-lg text-choco-500 hover:bg-choco-900/5" aria-label={t('tapToRemove')}>
        <X className="h-4 w-4" />
      </button>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className="h-12 w-10 grid place-items-center rounded-lg text-choco-700 cursor-grab active:cursor-grabbing touch-none"
        aria-label={t('dragHint')}
      >
        <GripVertical className="h-6 w-6" />
      </button>
    </li>
  );
}

function EntryInfoSheet({ entry, onClose }) {
  return (
    <Sheet open={!!entry} onClose={onClose} title={entry ? `#${entry.entryNumber} · ${entry.name}` : ''}>
      {entry && (
        <div className="flex flex-col gap-3 pb-2">
          <EntryPhoto url={entry.photoUrl} className="aspect-square w-full" iconSize="h-12 w-12" />
          {entry.description && <p className="text-lg text-choco-700">{entry.description}</p>}
        </div>
      )}
    </Sheet>
  );
}

/* ---------------- Review ---------------- */

function Review({ rankings, entriesById, comments, setComments, onEdit }) {
  const { t } = useT();
  const [openNote, setOpenNote] = useState(null);
  const entries = Object.values(entriesById).sort((a, b) => (a.entryNumber ?? 0) - (b.entryNumber ?? 0));

  return (
    <section className="animate-rise flex flex-col gap-4">
      <h1 className="display text-3xl">{t('reviewTitle')}</h1>

      {CATEGORIES.map((c, i) => (
        <Card key={c} className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <CategoryBadge category={c} size="sm" />
            <h2 className="font-extrabold flex-1">{t(`cat_${c}`)}</h2>
            <button type="button" onClick={() => onEdit(i)} className="inline-flex items-center gap-1 text-sm font-bold h-9 px-2 rounded-lg hover:bg-choco-900/5">
              <Pencil className="h-3.5 w-3.5" /> {t('edit')}
            </button>
          </div>
          <ol className="flex flex-col gap-1.5">
            {rankings[c].map((id, idx) => (
              <li key={id} className="flex items-center gap-2 text-[15px]">
                <span className={cx('grid place-items-center h-7 w-7 shrink-0 rounded-lg border-2 border-choco-900 font-black text-xs', MEDALS[idx] || 'bg-cream-100')}>{idx + 1}</span>
                <span className="font-semibold truncate">{entriesById[id]?.name}</span>
              </li>
            ))}
          </ol>
        </Card>
      ))}

      <div className="mt-2">
        <h2 className="font-extrabold text-xl flex items-center gap-2"><MessageCircleHeart className="h-5 w-5 text-glaze-500" /> {t('notesTitle')}</h2>
        <p className="text-choco-700 mb-3">{t('reviewBody')}</p>
        <ul className="flex flex-col gap-2">
          {entries.map((e) => {
            const has = Boolean(comments[e.id]?.trim());
            const isOpen = openNote === e.id || has;
            return (
              <li key={e.id} className="sticker p-3">
                <button type="button" className="w-full flex items-center gap-3 text-start" onClick={() => setOpenNote(openNote === e.id ? null : e.id)}>
                  <EntryPhoto url={e.photoUrl} className="h-10 w-10 shrink-0" rounded="rounded-xl" iconSize="h-4 w-4" />
                  <span className="font-bold flex-1 truncate">{e.name}</span>
                  {has ? <Check className="h-5 w-5 text-mint-600" /> : <span className="text-2xl leading-none text-choco-300">+</span>}
                </button>
                {isOpen && (
                  <TextArea
                    className="mt-3 min-h-[72px] text-base"
                    value={comments[e.id] || ''}
                    onChange={(ev) => setComments((cm) => ({ ...cm, [e.id]: ev.target.value }))}
                    placeholder={t('leaveNote')}
                    maxLength={500}
                    rows={2}
                    autoFocus={openNote === e.id && !has}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- Bottom bar ---------------- */

function BottomBar({ step, canNext, progress, onBack, onNext, submitting, resubmit }) {
  const { t, dir } = useT();
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const Next = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const isReview = step === CATEGORIES.length;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-cream-100 via-cream-100/95 to-cream-100/0 pt-6">
      <div className="mx-auto max-w-md px-4 safe-bottom flex gap-2">
        {step > 0 && (
          <Button variant="secondary" size="lg" className="w-14 !px-0 shrink-0" onClick={onBack} aria-label={t('back')}>
            <Back className="h-5 w-5" />
          </Button>
        )}
        <Button
          size="lg"
          block
          variant={isReview ? 'glaze' : 'primary'}
          disabled={!canNext}
          loading={submitting}
          onClick={onNext}
        >
          {isReview
            ? (submitting ? t('submitting') : resubmit ? t('updateBallot') : t('submitBallot'))
            : canNext
              ? <>{t('next')} <Next className="h-5 w-5" /></>
              : <span className="flex items-center gap-2 whitespace-nowrap">{t('rankThemAll')} <span className="tabular-nums opacity-80" dir="ltr">{progress}</span></span>}
        </Button>
      </div>
    </div>
  );
}

/* ---------------- Done / not open ---------------- */

function Done({ rankings, entriesById, votingEndsAt, onChange }) {
  const { t } = useT();
  return (
    <Page>
      <Header />
      <div className="flex flex-col gap-5 text-center pt-4 animate-rise">
        <div className="mx-auto h-24 w-24 rounded-full bg-mint-500 border-2 border-choco-900 shadow-sticker-lg grid place-items-center animate-pop-in">
          <Check className="h-12 w-12 text-cream-50" strokeWidth={3.5} />
        </div>
        <h1 className="display text-4xl">{t('votedTitle')}</h1>
        <p className="text-lg text-choco-700">{t('votedBody')}</p>
        {votingEndsAt && <Countdown target={votingEndsAt} label={t('untilVotingEnds')} />}

        <div className="grid grid-cols-3 gap-2 text-start">
          {CATEGORIES.map((c) => {
            const top = entriesById[rankings[c][0]];
            return (
              <div key={c} className="sticker p-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-1.5"><CategoryBadge category={c} size="sm" /><span className="text-xs font-extrabold truncate">{t(`cat_${c}`)}</span></div>
                <EntryPhoto url={top?.photoUrl} className="aspect-square w-full" rounded="rounded-xl" iconSize="h-5 w-5" />
                <p className="text-xs font-bold leading-tight line-clamp-2">🥇 {top?.name}</p>
              </div>
            );
          })}
        </div>

        <Awards />

        <Button variant="secondary" size="lg" block onClick={onChange}>
          <Pencil className="h-4 w-4" /> {t('changeVote')}
        </Button>
      </div>
    </Page>
  );
}

function NotOpen({ phase, submitted }) {
  const { t } = useT();
  const navigate = useNavigate();
  useEffect(() => { if (phase === 'results') navigate('/results', { replace: true }); }, [phase, navigate]);
  const before = phase === 'registration' || phase === 'pre-contest';
  return (
    <Page>
      <Header />
      <Card className="mt-8 text-center flex flex-col items-center gap-3 animate-rise">
        <div className="text-6xl animate-wiggle" aria-hidden>{before ? '⏳' : submitted ? '🍩' : '🔒'}</div>
        <h1 className="display text-3xl">{before ? t('votingClosedTitle') : t('votingEndedTitle')}</h1>
        <p className="text-choco-700 text-lg">{before ? t('votingClosedBody') : t('votingEndedBody')}</p>
        <LinkButton to={before ? '/me' : '/'} variant="secondary" className="mt-2">{before ? t('myEntryCta') : t('back')}</LinkButton>
      </Card>
    </Page>
  );
}
