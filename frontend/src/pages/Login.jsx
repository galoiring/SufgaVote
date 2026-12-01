import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound, MessageCircle } from 'lucide-react';
import api from '../lib/api';
import { errorMessage, useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import { codeFromInput } from '../lib/entryLink';
import { Button, Card, LangToggle, Page, TopBar, buttonClass } from '../components/ui';

const clean = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
// Accepts a typed code, or a pasted entry link (the code rides in the #fragment or ?code=)
const fromInput = (v) => codeFromInput(v) || clean(v);

export function destinationFor(phase) {
  if (phase === 'voting' || phase === 'closed') return '/vote';
  if (phase === 'results') return '/results';
  return '/me';
}

export default function Login() {
  const { t, dir } = useT();
  const { signIn, status, refreshStatus, me } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const linkCode = params.get('code') || new URLSearchParams(window.location.hash.slice(1)).get('pass') || '';
  const [code, setCode] = useState(() => clean(linkCode));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const autoSubmitted = useRef(false);

  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;

  const go = async () => {
    const next = params.get('next');
    const s = status || await refreshStatus();
    navigate(next || destinationFor(s?.phase), { replace: true });
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (code.length < 6) {
      setError(t('errBadCode'));
      inputRef.current?.focus();
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.coupleLogin(code);
      signIn(res.token, res.user);
      await go();
    } catch (err) {
      setError(errorMessage(t, err));
      setLoading(false);
      inputRef.current?.select();
    }
  };

  // Personal QR / WhatsApp links carry the code: sign in straight away
  useEffect(() => {
    if (!autoSubmitted.current && linkCode && code.length === 6) {
      autoSubmitted.current = true;
      submit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (me && !linkCode) go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  return (
    <Page>
      <TopBar
        start={<button type="button" onClick={() => navigate('/')} className="h-11 w-11 -ms-2 grid place-items-center rounded-xl hover:bg-choco-900/5" aria-label={t('back')}><Back className="h-6 w-6" /></button>}
        end={<LangToggle />}
      />
      <form onSubmit={submit} className="pt-6 flex flex-col gap-5 animate-rise" noValidate>
        <div className="text-center">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-dough-400 border-2 border-choco-900 shadow-sticker grid place-items-center rotate-[-6deg]">
            <KeyRound className="h-8 w-8" />
          </div>
          <h1 className="display text-4xl mt-5">{t('loginTitle')}</h1>
          <p className="text-choco-700 mt-2 text-lg">{t('loginSubtitle')}</p>
        </div>

        <Card className="flex flex-col gap-4">
          <label htmlFor="code" className="sr-only">{t('yourCode')}</label>
          <input
            id="code"
            ref={inputRef}
            value={code}
            onChange={(e) => { setCode(fromInput(e.target.value)); setError(''); }}
            autoFocus
            dir="ltr"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            placeholder="ABC123"
            aria-invalid={!!error || undefined}
            className="w-full h-20 rounded-2xl border-2 border-choco-900 bg-cream-100 text-center text-4xl font-black tracking-[0.3em] uppercase placeholder:text-choco-300/60 focus:outline-none focus:ring-4 focus:ring-flame-300/60 aria-[invalid=true]:border-glaze-600"
          />
          {error && <p role="alert" className="text-center font-semibold text-glaze-600">{error}</p>}
          <Button type="submit" size="lg" block loading={loading} disabled={code.length < 6}>
            {loading ? t('loggingIn') : t('loginButton')}
          </Button>
        </Card>

        <div className="text-center">
          <p className="text-sm text-choco-500 font-medium">{t('lostCode')}</p>
          <a
            href={`https://wa.me/${status?.event?.organizerWhatsApp || ''}?text=${encodeURIComponent(t('recoveryMessage'))}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass({ variant: 'secondary', block: true, className: 'mt-2' })}
          >
            <MessageCircle className="h-5 w-5 text-mint-600" /> {t('askOrganizer')}
          </a>
          <p className="mt-2 text-sm text-choco-500">{t(status?.event?.organizerWhatsApp ? 'recoveryHint' : 'chooseOrganizer')}</p>
        </div>
        {status?.registration?.open && (
          <p className="text-center text-choco-700">
            {t('notRegistered')} <Link to="/register" className="font-bold underline underline-offset-4">{t('registerCta')}</Link>
          </p>
        )}
      </form>
    </Page>
  );
}
