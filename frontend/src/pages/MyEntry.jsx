import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, LogOut, Pencil, Lock, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { resizeImage } from '../lib/image';
import { errorMessage, useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import {
  Button, Card, Countdown, EntryPhoto, Field, FullScreenLoader, LangToggle, LinkButton, Logo, NumberBadge, Page,
  Sheet, TextArea, TextInput, TopBar,
} from '../components/ui';
import CodeCard from '../components/CodeCard';

export default function MyEntry() {
  const { t } = useT();
  const { me, meLoading, status, signOut, setMe } = useApp();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  if (meLoading && !me) return <FullScreenLoader />;
  if (!me) return <Navigate to="/login" replace />;

  const phase = status?.phase;
  const canEdit = phase === 'registration' || phase === 'pre-contest';
  const entry = me.entry;

  const onPickPhoto = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const resized = await resizeImage(file);
      const res = await api.uploadMyPhoto(resized);
      setMe(res.user);
      toast.success(t('photoUploaded'));
    } catch (err) {
      toast.error(errorMessage(t, err));
    } finally {
      setUploading(false);
    }
  };

  const doSignOut = () => {
    if (window.confirm(t('signOutConfirm'))) {
      signOut();
      navigate('/');
    }
  };

  return (
    <Page>
      <TopBar
        start={<Logo size={40} />}
        end={(
          <>
            <LangToggle />
            <button type="button" onClick={doSignOut} className="h-10 w-10 grid place-items-center rounded-xl border-2 border-choco-900 bg-cream-50 shadow-sticker-sm active:translate-y-[2px] active:shadow-none" aria-label={t('signOut')}>
              <LogOut className="h-4 w-4 rtl:-scale-x-100" />
            </button>
          </>
        )}
      />

      <div className="flex flex-col gap-5 animate-rise">
        <div>
          <h1 className="display text-[34px]">{t('hello', { name: me.coupleName })}</h1>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-mint-100 border-2 border-mint-600 text-mint-600 px-3 py-1 text-sm font-bold">
            <CheckCircle2 className="h-4 w-4" /> {t('statusRegistered')}
          </p>
        </div>

        {phase === 'voting' && (
          <LinkButton to="/vote" size="lg" variant="glaze" block>🍩 {t('voteNow')}</LinkButton>
        )}
        {phase === 'results' && (
          <LinkButton to="/results" size="lg" block><Trophy className="h-5 w-5" /> {t('seeResults')}</LinkButton>
        )}

        {entry && (
          <div className="sticker overflow-hidden">
            <div className="relative aspect-[4/3]">
              <EntryPhoto url={entry.photoUrl} className="absolute inset-0 !border-0 !rounded-none" iconSize="h-12 w-12" />
              <NumberBadge n={entry.entryNumber} className="absolute top-3 start-3 h-10 min-w-10 text-base border-2 border-cream-50" />
              {canEdit && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="absolute bottom-3 end-3 inline-flex items-center gap-2 h-11 px-4 rounded-2xl border-2 border-choco-900 bg-cream-50 font-bold shadow-sticker active:translate-y-[3px] active:shadow-none disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" /> {uploading ? t('uploading') : entry.photoUrl ? t('changePhoto') : t('addPhoto')}
                </button>
              )}
            </div>
            <div className="p-5 border-t-2 border-choco-900">
              <p className="text-sm font-bold text-choco-500">{entry.named && entry.entryNumber ? t('entryNumber', { n: entry.entryNumber }) : '🍩'}</p>
              <h2 className="text-2xl font-black leading-tight mt-0.5">{entry.name}</h2>
              {entry.description && <p className="mt-2 text-choco-700">{entry.description}</p>}
              {!entry.named && canEdit && (
                <button type="button" onClick={() => setEditing(true)} className="mt-3 w-full text-start rounded-2xl bg-glaze-100 border-2 border-dashed border-glaze-500 p-3 text-sm font-semibold text-choco-700">
                  ✍️ {t('nameNudge')} <span className="font-extrabold underline underline-offset-2 text-glaze-600">{t('addName')}</span>
                </button>
              )}
              {!entry.photoUrl && canEdit && (
                <p className="mt-3 rounded-2xl bg-dough-100 border-2 border-dashed border-dough-500 p-3 text-sm font-semibold text-choco-700">
                  📸 {t('addPhotoNudge')}
                </p>
              )}
              {canEdit ? (
                <Button variant="secondary" size="md" block className="mt-4" onClick={() => setEditing(true)}>
                  <Pencil className="h-4 w-4" /> {t('editEntry')}
                </Button>
              ) : (
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-choco-500"><Lock className="h-4 w-4" /> {t('entryLocked')}</p>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; onPickPhoto(f); }}
            />
          </div>
        )}

        {(phase === 'registration' || phase === 'pre-contest') && status?.event?.date && (
          <Card className="bg-flame-100">
            <p className="text-center font-extrabold mb-3">{t('contestDay')} 🕎</p>
            <Countdown target={status.event.date} />
          </Card>
        )}

        <CodeCard code={me.loginCode} compact />
        <p className="text-center text-sm text-choco-500 font-medium -mt-2">{t('saveCodeHint')}</p>
      </div>

      <EditSheet open={editing} onClose={() => setEditing(false)} />
    </Page>
  );
}

function EditSheet({ open, onClose }) {
  const { t } = useT();
  const { me, setMe } = useApp();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Initialise the form each time the sheet opens
  if (open && !form) {
    setForm({
      partner1: me.partner1 || '',
      partner2: me.partner2 || '',
      sufganiaName: me.entry?.named ? me.entry.name : '',
      description: me.entry?.description || '',
    });
  }
  if (!open && form) setForm(null);
  if (!open || !form) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.partner1.trim() || !form.partner2.trim()) return setError(t('errNames'));
    setSaving(true);
    setError('');
    try {
      const res = await api.updateMe({
        partner1: form.partner1.trim(),
        partner2: form.partner2.trim(),
        sufganiaName: form.sufganiaName.trim(),
        description: form.description.trim(),
      });
      setMe(res.user);
      toast.success(t('saved'));
      onClose();
    } catch (err) {
      setError(errorMessage(t, err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('editEntry')}
      footer={<Button form="edit-entry" type="submit" size="lg" block loading={saving}>{saving ? t('saving') : t('save')}</Button>}
    >
      <form id="edit-entry" onSubmit={save} className="flex flex-col gap-4 pt-1">
        <div className="grid grid-cols-1 gap-3">
          <Field id="e-p1" label={t('partner1')}>
            <TextInput id="e-p1" value={form.partner1} onChange={set('partner1')} maxLength={40} className="h-12 text-base" />
          </Field>
          <Field id="e-p2" label={t('partner2')}>
            <TextInput id="e-p2" value={form.partner2} onChange={set('partner2')} maxLength={40} className="h-12 text-base" />
          </Field>
        </div>
        <Field id="e-name" label={t('sufganiaName')} optional>
          <TextInput id="e-name" value={form.sufganiaName} onChange={set('sufganiaName')} maxLength={60} />
        </Field>
        <Field id="e-desc" label={t('description')} optional>
          <TextArea id="e-desc" value={form.description} onChange={set('description')} maxLength={280} rows={3} />
        </Field>
        {error && <p role="alert" className="font-semibold text-glaze-600">{error}</p>}
      </form>
    </Sheet>
  );
}
