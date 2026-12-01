import { CalendarDays, ChevronLeft, ChevronRight, KeyRound, MapPin, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useT } from '../lib/i18n';
import { formatEventDate, formatEventTime } from '../lib/format';
import {
  Card, CATEGORIES, CategoryBadge, Countdown, EntryPhoto, ErrorState, FullScreenLoader,
  LangToggle, LinkButton, Page, TopBar, cx,
} from '../components/ui';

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
    return <FullScreenLoader label={slowServer ? t('serverWaking') : undefined} />;
  }

  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <Page>
      <TopBar
        start={<><img src="/logo192.png" alt="" className="h-9 w-9 rounded-xl border-2 border-choco-900" /><span className="font-black text-lg">SufgaVote</span></>}
        end={<LangToggle />}
      />

      <Hero status={status} />

      <div className="mt-5 flex flex-col gap-3 animate-rise" style={{ animationDelay: '120ms' }}>
        <PhaseActions status={status} me={me} Chevron={Chevron} />
      </div>

      {me?.entry && status.phase !== 'results' && (
        <Link to="/me" className="mt-5 sticker p-3 flex items-center gap-3 active:translate-y-[2px] transition-transform">
          <EntryPhoto url={me.entry.photoUrl} className="h-14 w-14 shrink-0" iconSize="h-5 w-5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-choco-500">{me.coupleName}</p>
            <p className="font-extrabold truncate">{me.entry.name}</p>
          </div>
          <Chevron className="h-5 w-5 text-choco-500" />
        </Link>
      )}

      {(status.phase === 'registration' || status.phase === 'pre-contest') && <HowItWorks />}

      <footer className="mt-10 text-center text-sm text-choco-500 font-medium">
        🍩 {t('contest')} {status.season}
      </footer>
    </Page>
  );
}

function Hero({ status }) {
  const { t, locale } = useT();
  const { event, phase } = status;
  const tag = phase === 'registration' ? t('heroTag') : phase === 'voting' ? t('phaseVotingTag') : null;

  return (
    <section className="relative pt-2 text-center animate-rise">
      <div className="relative mx-auto w-32 h-32 mb-3">
        <div className="absolute inset-3 rounded-full bg-flame-400/40 blur-2xl animate-flicker" aria-hidden />
        <img
          src="/logo.png"
          alt="DOU-NUTS!"
          width="128"
          height="128"
          className="relative w-32 h-32 rounded-[30px] border-2 border-choco-900 shadow-sticker-lg rotate-[-4deg]"
        />
      </div>

      {tag && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-glaze-500 text-cream-50 border-2 border-choco-900 px-3 py-1 text-sm font-extrabold shadow-sticker-sm rotate-[2deg]">
          <span className="h-2 w-2 rounded-full bg-cream-50 animate-pulse" /> {tag}
        </span>
      )}

      <h1 className="display text-[44px] mt-3">
        {event?.title || t('heroTitle')}
      </h1>

      {(phase === 'registration' || phase === 'pre-contest') && (
        <p className="mt-3 text-lg text-choco-700 leading-snug max-w-sm mx-auto">{t('heroSubtitle')}</p>
      )}

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Chip icon={CalendarDays}>
          {formatEventDate(event?.date, locale)} · {formatEventTime(event?.date, locale)}
        </Chip>
        <Chip icon={MapPin}>{event?.location || t('locationTbd')}</Chip>
      </div>

      {(phase === 'registration' || phase === 'pre-contest') && event?.date && (
        <div className="mt-5">
          <Countdown target={event.date} label={t('untilContest')} />
        </div>
      )}
      {phase === 'voting' && status.votingEndsAt && (
        <div className="mt-5">
          <Countdown target={status.votingEndsAt} label={t('untilVotingEnds')} />
        </div>
      )}
      {event?.notes && <p className="mt-4 text-choco-700">{event.notes}</p>}
    </section>
  );
}

function Chip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-choco-900 bg-cream-50 px-3 py-1.5 text-sm font-semibold">
      <Icon className="h-4 w-4 text-flame-600" aria-hidden /> {children}
    </span>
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
        {!me && <SignInLink />}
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

function SignInLink() {
  const { t } = useT();
  return (
    <p className="text-center text-choco-700">
      {t('haveCode')}{' '}
      <Link to="/login" className="font-bold underline underline-offset-4 decoration-2 decoration-flame-500">{t('signInWithCode')}</Link>
    </p>
  );
}

function HowItWorks() {
  const { t } = useT();
  const steps = [
    { emoji: '📝', title: t('step1Title'), body: t('step1Body'), color: 'bg-glaze-100' },
    { emoji: '👩‍🍳', title: t('step2Title'), body: t('step2Body'), color: 'bg-dough-100' },
    { emoji: '🗳️', title: t('step3Title'), body: t('step3Body'), color: 'bg-flame-100' },
  ];
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-black mb-4 text-center">{t('howItWorks')}</h2>
      <ol className="flex flex-col gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className={cx('sticker p-4 flex gap-4 items-start', s.color)}>
            <span className="relative text-3xl leading-none mt-1" aria-hidden>
              {s.emoji}
              <span className="absolute -bottom-2 -end-2 h-5 w-5 rounded-full bg-choco-900 text-cream-50 text-[11px] font-black grid place-items-center">{i + 1}</span>
            </span>
            <div>
              <h3 className="font-extrabold text-lg">{s.title}</h3>
              <p className="text-choco-700 leading-snug">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="text-xl font-black mt-8 mb-3 text-center">{t('categoriesTitle')}</h2>
      <div className="grid grid-cols-3 gap-2">
        {CATEGORIES.map((c) => (
          <div key={c} className="sticker p-3 flex flex-col items-center gap-2 text-center">
            <CategoryBadge category={c} size="lg" />
            <span className="font-extrabold">{t(`cat_${c}`)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
