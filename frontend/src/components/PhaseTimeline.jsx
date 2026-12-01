import { Check } from 'lucide-react';
import { useT } from '../lib/i18n';
import { cx } from './ui';

const STEP_OF_PHASE = { registration: 1, 'pre-contest': 1, voting: 2, closed: 3, results: 4 };

/** Four-step "where are we" tracker: registered → contest day → voting → results. */
export default function PhaseTimeline({ phase }) {
  const { t } = useT();
  const current = STEP_OF_PHASE[phase] ?? 1;
  const steps = [t('tlRegistered'), t('tlContestDay'), t('tlVoting'), phase === 'closed' ? t('tlCounting') : t('tlResults')];

  return (
    <ol className="grid grid-cols-4" aria-label={t('tlLabel')}>
      {steps.map((label, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={label} className="relative flex flex-col items-center text-center" aria-current={now ? 'step' : undefined}>
            {i > 0 && (
              <span aria-hidden="true" className={cx('absolute top-4 end-1/2 h-1 w-full -translate-y-1/2 rtl:translate-x-0', done || now ? 'bg-choco-900' : 'bg-choco-900/15')} />
            )}
            <span className={cx(
              'relative z-[1] grid h-8 w-8 place-items-center rounded-full border-2 border-choco-900 text-sm font-black',
              done && 'bg-mint-500 text-cream-50',
              now && 'bg-flame-500 text-cream-50 shadow-sticker-sm tl-pulse',
              !done && !now && 'bg-cream-50 text-choco-500',
            )}>
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cx('mt-1.5 text-[11px] font-bold leading-tight', now ? 'text-choco-900' : 'text-choco-500')}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
