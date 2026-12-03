import { SUFGANIA_NAME_ENABLED } from '../lib/features';
import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { burst } from '../lib/confetti';
import { errorMessage, useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import {
  Button, Card, Field, LangToggle, LinkButton, Page, TextArea, TextInput, TopBar,
} from '../components/ui';
import { RegisterSkeleton } from '../components/Skeleton';
import EntryPass from '../components/EntryPass';

export default function Register() {
  const { t, dir } = useT();
  const { status, me, signIn, refreshStatus } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ partner1: '', partner2: '', sufganiaName: '', description: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const refs = { partner1: useRef(), partner2: useRef(), sufganiaName: useRef() };

  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;

  if (done) return <Success user={done} />;
  if (!status) return <RegisterSkeleton />;
  if (me) return <Navigate to="/me" replace />;

  const closed = !status.registration.open;

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.partner1.trim()) e.partner1 = t('errNames');
    if (!form.partner2.trim()) e.partner2 = t('errNames');
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) refs[first].current?.focus();
    return !first;
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await api.register({
        partner1: form.partner1.trim(),
        partner2: form.partner2.trim(),
        ...(SUFGANIA_NAME_ENABLED ? { sufganiaName: form.sufganiaName.trim() } : {}),
        description: form.description.trim(),
      });
      signIn(res.token, res.user);
      refreshStatus();
      setDone(res.user);
      window.scrollTo({ top: 0 });
      setTimeout(() => burst(), 150);
    } catch (err) {
      const msg = errorMessage(t, err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page className="!pb-4">
      <TopBar
        start={<button type="button" onClick={() => navigate('/')} className="h-11 w-11 -ms-2 grid place-items-center rounded-xl hover:bg-choco-900/5" aria-label={t('back')}><Back className="h-6 w-6" /></button>}
        title={t('registerTitle')}
        end={<LangToggle />}
      />

      {closed ? (
        <Card className="text-center mt-8">
          <p className="text-xl font-extrabold">{status.registration.isFull ? t('registrationFull') : t('registrationClosed')}</p>
          <LinkButton to="/login" variant="secondary" className="mt-4">{t('signInWithCode')}</LinkButton>
        </Card>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-3 animate-rise">
          <p className="text-choco-700 -mt-1">{t('registerSubtitle')}</p>

          <Card className="flex flex-col gap-3 !p-4">
            <Field id="partner1" label={t('partner1')} error={errors.partner1}>
              <TextInput id="partner1" ref={refs.partner1} value={form.partner1} onChange={set('partner1')} placeholder={t('partnerPlaceholder1')} autoComplete="given-name" maxLength={40} invalid={!!errors.partner1} className="!h-12" enterKeyHint="next" />
            </Field>
            <Field id="partner2" label={t('partner2')} error={errors.partner2}>
              <TextInput id="partner2" ref={refs.partner2} value={form.partner2} onChange={set('partner2')} placeholder={t('partnerPlaceholder2')} autoComplete="off" maxLength={40} invalid={!!errors.partner2} className="!h-12" enterKeyHint="next" />
            </Field>
          </Card>

          <Card className="flex flex-col gap-3 !p-4 bg-glaze-100">
            {SUFGANIA_NAME_ENABLED && (
            <Field id="sufganiaName" label={`🍩 ${t('sufganiaName')}`} hint={t('sufganiaHint')} optional>
              <TextInput id="sufganiaName" ref={refs.sufganiaName} value={form.sufganiaName} onChange={set('sufganiaName')} placeholder={t('sufganiaPlaceholder')} maxLength={60} className="!h-12" />
            </Field>
            )}
            <Field id="description" label={t('description')} optional>
              <TextArea id="description" value={form.description} onChange={set('description')} placeholder={t('descriptionPlaceholder')} maxLength={280} rows={2} className="!min-h-[64px]" />
            </Field>
          </Card>

          {formError && <p role="alert" className="rounded-2xl border-2 border-glaze-600 bg-glaze-100 p-3 font-semibold text-glaze-600">{formError}</p>}

          <div className="sticky bottom-0 -mx-4 px-4 pt-3 safe-bottom bg-gradient-to-t from-cream-100 via-cream-100 to-cream-100/0">
            <Button type="submit" size="lg" block loading={submitting}>
              {submitting ? t('registering') : t('submitRegistration')}
            </Button>
            <p className="text-center text-sm mt-2 text-choco-700">
              {t('haveCode')} <Link to="/login" className="font-bold underline underline-offset-4">{t('signInWithCode')}</Link>
            </p>
          </div>
        </form>
      )}
    </Page>
  );
}

function Success({ user }) {
  const { t } = useT();
  return (
    <Page>
      <div className="pt-[max(2rem,env(safe-area-inset-top))] flex flex-col gap-5 text-center animate-rise">
        <div className="text-7xl animate-pop-in" aria-hidden>🎉</div>
        <h1 className="display text-4xl">{t('successTitle')}</h1>
        <p className="text-lg text-choco-700">{t('successBody', { name: user.coupleName })}</p>
        <EntryPass code={user.loginCode} />
        <LinkButton to="/me" size="lg" block>{t('continueToEntry')}</LinkButton>
      </div>
    </Page>
  );
}
