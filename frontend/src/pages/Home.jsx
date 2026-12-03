import { CalendarDays, ChevronLeft, ChevronRight, KeyRound, MapPin, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useT } from '../lib/i18n';
import { formatEventDate, formatEventTime } from '../lib/format';
import {
  Card, Countdown, EntryPhoto, ErrorState,
  LangToggle, LinkButton, Page, TopBar, cx,
} from '../components/ui';
import { HomeSkeleton } from '../components/Skeleton';

export default function Home() {
  const { t, dir } = useT();
  const { status, statusError, slowServer, refreshStatus, me } = useApp();

  if (!status) {
    if (statusError) {
      return (
        <Page>
          <div className="pt-24"><ErrorState error={statusError} onRetry={refreshStatus} /></div>
        </Page>
      );
    }
    return <HomeSkeleton label={slowServer ? t('serverWaking') : undefined} />;
  }

  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <Page className="!pb-4">
      <TopBar
        start={<><img src="/logo192.png" alt="" className="h-9 w-9 rounded-xl border-2 border-choco-900" /><span className="font-black text-lg">SufgaVote</span></>}
        end={<>
          {me ? (
            <Link to="/me" className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-choco-900 bg-cream-50 px-3 text-sm font-bold"><KeyRound className="h-4 w-4" />{t('myEntryCta')}</Link>
          ) : (
            <Link to="/login" className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-choco-900 bg-cream-50 px-3 text-sm font-bold"><KeyRound className="h-4 w-4" />{t('signInWithCode')}</Link>
          )}
          <LangToggle />
        </>}
      />

      <Hero status={status} />

      <div className="mt-4 flex flex-col gap-3 animate-rise" style={{ animationDelay: '120ms' }}>
        <PhaseActions status={status} me={me} Chevron={Chevron} />
      </div>

      {me?.entry && ['pre-contest', 'voting', 'closed'].includes(status.phase) && (
        <Link to="/me" className="mt-5 sticker p-3 flex items-center gap-3 active:translate-y-[2px] transition-transform">
          <EntryPhoto url={me.entry.photoUrl} className="h-14 w-14 shrink-0" iconSize="h-5 w-5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-choco-500">{me.coupleName}</p>
            <p className="font-extrabold truncate">{me.entry.name}</p>
          </div>
          <Chevron className="h-5 w-5 text-choco-500" />
        </Link>
      )}

      <footer className="mt-4 text-center text-sm text-choco-500 font-medium">
        🍩 {t('contest')} {status.season}
      </footer>
    </Page>
  );
}

function Hero({ status }) {
  const { t, locale, dir } = useT();
  const { event, phase } = status;
  const tag = phase === 'registration' ? t('heroTag') : phase === 'voting' ? t('phaseVotingTag') : null;

  return (
    <section className="relative pt-2 text-center animate-rise">
      <div className="relative mx-auto w-24 h-24 mb-2">
        <div className="absolute inset-3 rounded-full bg-flame-400/40 blur-2xl animate-flicker" aria-hidden />
        <img
          src="/logo.png"
          alt="DOU-NUTS!"
          width="96"
          height="96"
          className="relative w-24 h-24 rounded-3xl border-2 border-choco-900 shadow-sticker-lg rotate-[-4deg]"
        />
      </div>

      {tag && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-glaze-500 text-cream-50 border-2 border-choco-900 px-3 py-1 text-sm font-extrabold shadow-sticker-sm rotate-[2deg]">
          <span className="h-2 w-2 rounded-full bg-cream-50 animate-pulse" /> {tag}
        </span>
      )}

      <h1 className="display text-[38px] mt-2">
        {dir === 'rtl' ? (event?.title || t('heroTitle')) : `${t('heroTitle')} ${status.season || ''}`.trim()}
      </h1>

      {(phase === 'registration' || phase === 'pre-contest') && (
        <p className="mt-2 text-base text-choco-700 leading-snug max-w-sm mx-auto">{t('heroSubtitle')}</p>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Chip icon={CalendarDays}>
          {formatEventDate(event?.date, locale)} · {formatEventTime(event?.date, locale)}
        </Chip>
        {event?.location ? (
          <Chip icon={MapPin} href={wazeUrl(event.location)} label={t('navigateWaze')}>{event.location}</Chip>
        ) : (
          <Chip icon={MapPin}>{t('locationTbd')}</Chip>
        )}
      </div>

      {(phase === 'registration' || phase === 'pre-contest') && event?.date && (
        <div className="mt-4">
          <Countdown target={event.date} label={t('untilContest')} />
        </div>
      )}
      {phase === 'voting' && status.votingEndsAt && (
        <div className="mt-4">
          <Countdown target={status.votingEndsAt} label={t('untilVotingEnds')} />
        </div>
      )}
      {event?.notes && <p className="mt-4 text-choco-700">{event.notes}</p>}
    </section>
  );
}

const wazeUrl = (address) => `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;

function Chip({ icon: Icon, children, href, label }) {
  const cls = 'inline-flex items-center gap-1.5 rounded-full border-2 border-choco-900 bg-cream-50 px-3 py-1.5 text-sm font-semibold';
  const inner = <><Icon className="h-4 w-4 text-flame-600" aria-hidden /> {children}</>;
  if (!href) return <span className={cls}>{inner}</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={`${label}: ${children}`} className={`${cls} underline underline-offset-4 active:translate-y-[2px]`}>
      {inner}
    </a>
  );
}

function PhaseActions({ status, me, Chevron }) {
  const { t } = useT();
  const { phase, registration } = status;

  if (phase === 'registration') {
    return (
      <>
        {me ? (
          <LinkButton to="/me" size="lg" block>{t('myEntryCta')} <Chevron className="h-5 w-5" /></LinkButton>
        ) : registration.open ? (
          <LinkButton to="/register" size="lg" block>{t('registerCta')} <Chevron className="h-5 w-5" /></LinkButton>
        ) : (
          <Card className="text-center font-bold">{registration.isFull ? t('registrationFull') : t('registrationClosed')}</Card>
        )}
        <RegistrationCount registration={registration} />
      </>
    );
  }

  if (phase === 'pre-contest') {
    return (
      <>
        <Card className="text-center">
          <p className="text-xl font-extrabold">{t('phasePreTitle')}</p>
          <p className="mt-1 text-choco-700">{t('phasePreBody')}</p>
        </Card>
        {me ? (
          <LinkButton to="/me" size="lg" block>{t('myEntryCta')} <Chevron className="h-5 w-5" /></LinkButton>
        ) : (
          <LinkButton to="/login" size="lg" variant="secondary" block><KeyRound className="h-5 w-5" /> {t('signInWithCode')}</LinkButton>
        )}
      </>
    );
  }

  if (phase === 'voting') {
    return (
      <>
        <Card className="text-center bg-glaze-100">
          <p className="text-2xl font-black">{t('phaseVotingTitle')}</p>
          <p className="mt-1 text-choco-700">{t('phaseVotingBody')}</p>
        </Card>
        <LinkButton to={me ? '/vote' : '/login?next=/vote'} size="lg" variant="glaze" block>
          🍩 {t('voteNow')} <Chevron className="h-5 w-5" />
        </LinkButton>
      </>
    );
  }

  if (phase === 'closed') {
    return (
      <Card className="text-center">
        <div className="text-5xl mb-2 animate-wiggle inline-block" aria-hidden>🧮</div>
        <p className="text-2xl font-black">{t('phaseClosedTitle')}</p>
        <p className="mt-1 text-choco-700">{t('phaseClosedBody')}</p>
      </Card>
    );
  }

  return (
    <>
      <Card className="text-center bg-dough-100">
        <Trophy className="h-12 w-12 mx-auto text-dough-600 fill-dough-400" aria-hidden />
        <p className="text-2xl font-black mt-2">{t('phaseResultsTitle')}</p>
      </Card>
      <LinkButton to="/results" size="lg" block>{t('seeResults')} <Chevron className="h-5 w-5" /></LinkButton>
    </>
  );
}

function RegistrationCount({ registration }) {
  const { t } = useT();
  const { count, maxParticipants } = registration;
  const label = count === 0 ? t('registeredCountZero') : count === 1 ? t('registeredCountOne') : t('registeredCount', { n: count });
  const left = maxParticipants ? Math.max(0, maxParticipants - count) : null;
  return (
    <div className="flex items-center justify-center gap-2 text-choco-700 font-semibold">
      <span className="flex -space-x-2 rtl:space-x-reverse" aria-hidden>
        {['bg-glaze-400', 'bg-dough-400', 'bg-flame-400'].slice(0, Math.max(1, Math.min(3, count))).map((c) => (
          <span key={c} className={cx('h-6 w-6 rounded-full border-2 border-choco-900', c)} />
        ))}
      </span>
      <span>
        <Users className="inline h-4 w-4 -mt-0.5 me-1" aria-hidden />
        {label}
        {left != null && left > 0 && left <= 5 && <span className="text-glaze-600"> · {t('spotsLeft', { n: left })}</span>}
      </span>
    </div>
  );
}
