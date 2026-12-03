import { useT } from '../lib/i18n';
import { Card, LangToggle, Logo, Page, TopBar, cx } from './ui';

/**
 * Skeleton placeholders shaped like each page, shown while its data loads.
 * Every skeleton keeps the "Frying…" label (or a custom one) in a small chip.
 */

export function Bone({ className, style }) {
  return <div className={cx('skeleton rounded-xl', className)} style={style} aria-hidden />;
}

/** Small spinning donut + "Frying…" label that floats at the bottom of every skeleton. */
export function LoadingChip({ label, dark = false }) {
  const { t } = useT();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      <p
        role="status"
        className={cx(
          'flex items-center gap-2.5 rounded-full border-2 px-4 py-2 text-sm font-bold animate-fade',
          dark ? 'border-cream-50/30 bg-choco-900/90 text-cream-100' : 'border-choco-900 bg-cream-50 text-choco-700 shadow-sticker-sm'
        )}
      >
        <span className="relative h-5 w-5 shrink-0" aria-hidden>
          <span className="absolute inset-0 rounded-full border-[3px] border-dough-400 border-t-glaze-500 animate-spin" />
        </span>
        {label || t('loading')}
      </p>
    </div>
  );
}

function Shell({ children, label, wide, topBar }) {
  return (
    <Page wide={wide}>
      {topBar ?? <TopBar start={<Logo size={40} />} end={<LangToggle />} />}
      <div aria-busy="true" className="flex flex-col gap-5">{children}</div>
      <LoadingChip label={label} />
    </Page>
  );
}

/* ---------- Generic (route fallback) ---------- */

export function PageSkeleton({ label, wide }) {
  return (
    <Shell label={label} wide={wide}>
      <Bone className="h-9 w-2/3" />
      <Card className="flex flex-col gap-3"><Bone className="h-5 w-1/2" /><Bone className="h-4 w-full" /><Bone className="h-4 w-5/6" /></Card>
      <Card className="flex flex-col gap-3"><Bone className="h-5 w-1/3" /><Bone className="h-24 w-full rounded-2xl" /></Card>
    </Shell>
  );
}

/* ---------- Home ---------- */

export function HomeSkeleton({ label }) {
  return (
    <Shell label={label}>
      <section className="flex flex-col items-center text-center pt-2">
        <Bone className="h-24 w-24 rounded-3xl rotate-[-4deg]" />
        <Bone className="mt-4 h-10 w-4/5" />
        <Bone className="mt-3 h-4 w-3/4" />
        <div className="mt-4 flex gap-2">
          <Bone className="h-9 w-36 rounded-full" />
          <Bone className="h-9 w-28 rounded-full" />
        </div>
        <div className="mt-5 flex gap-2">
          {[0, 1, 2].map((i) => <Bone key={i} className="h-[62px] w-[68px] rounded-2xl" />)}
        </div>
      </section>
      <div className="flex flex-col gap-3">
        <Bone className="h-14 w-full rounded-2xl" />
        <Bone className="h-14 w-full rounded-2xl" />
      </div>
    </Shell>
  );
}

/* ---------- My entry ---------- */

export function MyEntrySkeleton() {
  return (
    <Shell>
      <div>
        <Bone className="h-9 w-3/4" />
        <div className="mt-4 grid grid-cols-5 gap-1.5">{Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-10" />)}</div>
      </div>
      <Card className="bg-flame-100 flex flex-col items-center gap-3">
        <Bone className="h-5 w-32" />
        <div className="flex gap-2">{[0, 1, 2].map((i) => <Bone key={i} className="h-[62px] w-[68px] rounded-2xl" />)}</div>
      </Card>
      <Bone className="h-48 w-full rounded-[1.25rem]" />
      <div className="sticker overflow-hidden">
        <Bone className="aspect-[4/3] w-full !rounded-none" />
        <div className="p-5 border-t-2 border-choco-900 flex flex-col gap-2">
          <Bone className="h-4 w-20" />
          <Bone className="h-7 w-2/3" />
          <Bone className="h-4 w-full" />
          <Bone className="mt-2 h-12 w-full rounded-2xl" />
        </div>
      </div>
    </Shell>
  );
}

/* ---------- Vote ---------- */

export function VoteSkeleton() {
  return (
    <Shell>
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 py-2">
            <Bone className="h-8 w-8 rounded-full" />
            <Bone className="h-3 w-12" />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Bone className="h-14 w-14 rounded-2xl" />
        <div className="flex-1 flex flex-col gap-2"><Bone className="h-7 w-1/2" /><Bone className="h-4 w-3/4" /></div>
      </div>
      <Bone className="h-12 w-full rounded-3xl" />
      <ul className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="sticker p-2 flex flex-col gap-2">
            <Bone className="aspect-square w-full rounded-2xl" />
            <Bone className="h-4 w-3/4" />
            <Bone className="h-3 w-1/2" />
          </li>
        ))}
      </ul>
    </Shell>
  );
}

/* ---------- Results ---------- */

export function ResultsSkeleton() {
  const { t } = useT();
  return (
    <Shell topBar={<TopBar start={<Logo size={40} />} title={t('resultsTitle')} end={<LangToggle />} />}>
      <div className="flex flex-col items-center gap-3">
        <Bone className="h-10 w-3/4" />
        <Bone className="h-5 w-1/2" />
      </div>
      <div className="grid grid-cols-3 gap-2 items-end">
        {[['h-20 w-20', 'h-24'], ['h-24 w-24', 'h-32'], ['h-20 w-20', 'h-16']].map(([avatar, h], i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <Bone className={cx('rounded-full', avatar)} />
            <Bone className="h-3 w-16" />
            <Bone className={cx('w-full rounded-t-2xl rounded-b-none', h)} />
          </div>
        ))}
      </div>
      <Bone className="h-6 w-40" />
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="sticker p-2.5 flex flex-col gap-2">
            <Bone className="h-4 w-3/4" /><Bone className="aspect-square w-full" /><Bone className="h-3 w-full" />
          </div>
        ))}
      </div>
      <Bone className="h-6 w-32" />
      <div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <RowBone key={i} />)}</div>
    </Shell>
  );
}

function RowBone() {
  return (
    <div className="sticker p-3 flex items-center gap-3">
      <Bone className="h-8 w-8 rounded-full" />
      <Bone className="h-12 w-12 rounded-xl" />
      <div className="flex-1 flex flex-col gap-1.5"><Bone className="h-4 w-2/3" /><Bone className="h-3 w-1/3" /></div>
      <Bone className="h-6 w-10" />
    </div>
  );
}

/* ---------- Register ---------- */

export function RegisterSkeleton() {
  return (
    <Shell>
      <Bone className="h-4 w-3/4" />
      <Card className="flex flex-col gap-3 !p-4">
        {[0, 1].map((i) => <div key={i} className="flex flex-col gap-1.5"><Bone className="h-4 w-24" /><Bone className="h-12 w-full rounded-2xl" /></div>)}
      </Card>
      <Card className="flex flex-col gap-1.5 !p-4 bg-glaze-100">
        <Bone className="h-4 w-28" /><Bone className="h-16 w-full rounded-2xl" />
      </Card>
      <Bone className="h-14 w-full rounded-2xl" />
    </Shell>
  );
}

/* ---------- Admin ---------- */

export function AdminSkeleton() {
  return (
    <Shell wide>
      <Card className="p-4 flex flex-col gap-3">
        <div className="flex justify-between"><Bone className="h-5 w-24" /><Bone className="h-4 w-40" /></div>
        <div className="grid grid-cols-5 gap-1.5">{Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-16" />)}</div>
      </Card>
      <div className="hidden md:flex gap-2">{Array.from({ length: 4 }, (_, i) => <Bone key={i} className="h-11 w-32" />)}</div>
      <AdminPanelsSkeleton />
    </Shell>
  );
}

/** Inline (no page chrome) placeholder for an admin tab whose data is still loading. */
export function AdminPanelsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="sticker p-3 flex flex-col gap-2"><Bone className="h-3 w-16" /><Bone className="h-8 w-14" /><Bone className="h-2 w-full rounded-full" /></div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
        <Card className="p-4 flex flex-col gap-3">{Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-8 w-full" />)}</Card>
        <Card className="p-4 flex flex-col gap-3">{Array.from({ length: 3 }, (_, i) => <Bone key={i} className="h-12 w-full" />)}</Card>
      </div>
    </div>
  );
}

/* ---------- Printable cards ---------- */

export function CardsSkeleton() {
  return (
    <div className="min-h-screen bg-cream-200" aria-busy="true">
      <div className="sticky top-0 z-10 bg-cream-100 border-b-2 border-choco-900 px-4 py-3 flex items-center gap-3">
        <Bone className="h-10 w-10" /><Bone className="h-5 flex-1 max-w-48" /><Bone className="h-10 w-24" />
      </div>
      <div className="mx-auto max-w-[190mm] p-4 grid grid-cols-2 gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="bg-cream-50 border-[3px] border-choco-900 rounded-[22px] p-5 h-[86mm] flex flex-col items-center justify-between">
            <Bone className="h-14 w-14 rounded-full" /><Bone className="h-7 w-3/4" />
            <div className="flex w-full items-center justify-center gap-3"><Bone className="h-16 w-16 shrink-0" /><Bone className="h-10 w-full max-w-28" /></div>
          </div>
        ))}
      </div>
      <LoadingChip />
    </div>
  );
}

/* ---------- Presenter screen ---------- */

export function ShowSkeleton() {
  return (
    <div className="min-h-[100dvh] bg-choco-950 grid md:grid-cols-2 items-center gap-10 p-[6vw]" aria-busy="true">
      <div className="flex flex-col gap-5">
        <Bone className="skeleton-dark h-[3vw] w-1/3" />
        <Bone className="skeleton-dark h-[7vw] w-5/6" />
        <Bone className="skeleton-dark h-[9vw] w-1/3" />
        <Bone className="skeleton-dark h-6 w-full rounded-full" />
      </div>
      <Bone className="skeleton-dark aspect-square w-2/3 justify-self-center rounded-3xl" />
      <LoadingChip dark />
    </div>
  );
}

/* ---------- Trash talk card (inline) ---------- */

export function TrashTalkBodySkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-2" aria-busy="true">
      <div className="flex items-center justify-between"><Bone className="skeleton-dark h-4 w-24" /><Bone className="skeleton-dark h-6 w-24 rounded-full" /></div>
      <Bone className="skeleton-dark h-14 w-full" />
      <Bone className="skeleton-dark h-14 w-full" />
      <Bone className="skeleton-dark mt-3 h-14 w-full rounded-[.9rem]" />
    </div>
  );
}
