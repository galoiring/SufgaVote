import { ArrowRight, CalendarDays, ChefHat, ClipboardList, KeyRound, MapPin, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useT } from '../lib/i18n';
import { formatEventDate, formatEventTime } from '../lib/format';
import {
  Countdown, EntryPhoto, ErrorState, FullScreenLoader, LangToggle, LinkButton, NumberBadge, Page, TopBar,
} from '../components/ui';

export default function Home() {
  const { t, dir, locale } = useT();
  const { status, statusError, slowServer, refreshStatus, me, meLoading } = useApp();

  if (!status) {
    if (statusError) return <Page><div className="pt-24"><ErrorState error={statusError} onRetry={refreshStatus} /></div></Page>;
    return <FullScreenLoader label={slowServer ? t('serverWaking') : undefined} />;
  }

  const { event, registration, season } = status;
  const phase = status.phase === 'voting' && !status.votingOpen ? 'closed' : status.phase;
  const before = phase === 'registration' || phase === 'pre-contest';
  const countdown = before ? event?.date : phase === 'voting' ? status.votingEndsAt : null;
  const useEnglishTitle = dir === 'ltr' && /^תחרות הסופגניות(?: \d{4})?$/.test(event?.title);
  const title = useEnglishTitle ? t('heroTitle') : event?.title || t('heroTitle');
  const showGuide = before && !me;
  return (
    <Page wide>
      <TopBar start={<><img src="/logo192.png" alt="" className="h-9 w-9 rounded-xl border-2 border-choco-900" /><span className="font-black text-lg">SufgaVote</span></>} end={<LangToggle />} />
      <main className="mt-5 md:mt-9">
        <div className="sticker overflow-hidden animate-rise">
          <div className="bakery-check" aria-hidden="true" />
          <div className="grid md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
            <section className="bg-dough-100 px-5 py-6 md:p-8">
              <div className="flex items-center gap-4 md:gap-5">
                <img src="/logo.png" alt="DOU-NUTS!" width="96" height="96" className="size-[76px] md:size-28 shrink-0 rounded-2xl border-2 border-choco-900 shadow-sticker rotate-[-5deg]" />
                <h1 className="display text-[clamp(2rem,5vw,3.5rem)] break-words" dir="auto">{title}</h1>
              </div>
              {before && <p className="mt-5 leading-snug md:text-lg text-choco-700">{t('heroSubtitle')}</p>}
              <div className="mt-5 grid gap-2 text-sm font-bold">
                {event?.date && <p className="flex items-center gap-2"><CalendarDays className="size-4 shrink-0" /> {formatEventDate(event.date, locale)} · {formatEventTime(event.date, locale)}</p>}
                <p className="flex items-center gap-2"><MapPin className="size-4 shrink-0" /><bdi>{event?.location || t('locationTbd')}</bdi></p>
              </div>
              {event?.notes && <p className="mt-3 whitespace-pre-line text-choco-700" dir="auto">{event.notes}</p>}
            </section>
            <section className="flex flex-col justify-center gap-4 border-t-2 md:border-t-0 md:border-s-2 border-dashed border-choco-900/50 p-5 md:p-8">
              {meLoading && !me ? <p role="status">{t('loading')}</p> : <GuestActions phase={phase} registration={registration} me={me} />}
            </section>
          </div>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
          {showGuide && (
            <section className="sticker p-5 md:p-6">
              <h2 className="font-black text-xl mb-3">{t('howItWorks')}</h2>
              <div className="divide-y divide-choco-900/15">
                {[Ticket, ChefHat, ClipboardList].map((Icon, i) => (
                  <details key={i} className="home-step">
                    <summary className="flex cursor-pointer list-none gap-3 items-center py-2 font-bold">
                      <Icon className="size-5 text-choco-700" /><span className="flex-1">{t('step' + (i + 1) + 'Title')}</span><span className="step-plus" aria-hidden="true">+</span>
                    </summary>
                    <p className="ps-8 pb-3 text-sm text-choco-700">{t('step' + (i + 1) + 'Body')}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          {countdown && <div className="self-center md:justify-self-center"><Countdown target={countdown} label={t(before ? 'untilContest' : 'untilVotingEnds')} /></div>}
        </div>
      </main>
      <footer className="mt-8 text-center text-sm text-choco-500 font-medium">🍩 {t('contest')} {season}</footer>
    </Page>
  );
}

function GuestActions({ phase, registration, me }) {
  const { t } = useT();
  const arrow = <ArrowRight className="size-5 rtl:rotate-180" />;
  const before = phase === 'registration' || phase === 'pre-contest';
  let heading;
  let body;
  let action;
  if (phase === 'registration' && !me) {
    heading = t(registration.open ? 'heroTag' : registration.isFull ? 'registrationFull' : 'registrationClosed');
    if (registration.open) action = <LinkButton to="/register" size="lg" block>{t('registerCta')} {arrow}</LinkButton>;
  } else if (before && me) {
    heading = t('yourEntryTicket');
  } else if (phase === 'pre-contest') {
    heading = t('phasePreTitle');
    body = t('phasePreBody');
  } else if (phase === 'voting') {
    heading = t(me?.hasVoted ? 'votedTitle' : 'phaseVotingTitle');
    body = t(me?.hasVoted ? 'votedBody' : 'homeVoteBody');
    action = <LinkButton to={me ? '/vote' : '/login?next=/vote'} variant="dark" size="lg" block>{t(me?.hasVoted ? 'editSubmitted' : 'voteNow')} {arrow}</LinkButton>;
  } else if (phase === 'closed') {
    heading = t('phaseClosedTitle');
    body = t('phaseClosedBody');
  } else {
    heading = t('phaseResultsTitle');
    action = <LinkButton to="/results" size="lg" variant="dark" block>{t('seeResults')} {arrow}</LinkButton>;
  }
  return (
    <>
      <h2 className="font-black text-2xl md:text-3xl leading-tight">{heading}</h2>
      {body && <p className="text-choco-700">{body}</p>}
      {phase === 'registration' && <RegistrationCount registration={registration} />}
      {action}
      {me && (
        <Link to="/me" className="flex items-center gap-3 rounded-2xl border-2 border-choco-900 bg-glaze-100 p-3 hover:bg-glaze-300">
          <EntryPhoto url={me.entry?.photoUrl} className="size-12 shrink-0" iconSize="size-5" />
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold truncate" dir="auto">{me.coupleName}</p><p className="font-black truncate">{me.entry?.named ? me.entry.name : t('myEntryCta')}</p></div>
          <NumberBadge size="sm" n={me.entry?.entryNumber} />{arrow}
        </Link>
      )}
      {!me && before && <Link to="/login" className="inline-flex flex-wrap justify-center items-center gap-2 min-h-11 rounded-xl bg-cream-100 px-3 text-sm font-semibold"><KeyRound className="size-4" />{t('haveCode')} <span className="underline font-black">{t('signInWithCode')}</span></Link>}
    </>
  );
}

function RegistrationCount({ registration }) {
  const { t } = useT();
  const { count, maxParticipants } = registration;
  const left = maxParticipants ? maxParticipants - count : null;
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-choco-700">
      <Users className="size-5 shrink-0" />
      <span>{count === 0 ? t('registeredCountZero') : count === 1 ? t('registeredCountOne') : t('registeredCount', { n: count })}
        {left > 0 && left <= 5 && <> · {t('spotsLeft', { n: left })}</>}
      </span>
    </p>
  );
}
