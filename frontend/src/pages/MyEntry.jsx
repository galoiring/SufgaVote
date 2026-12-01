import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, ChevronRight, Circle, LogOut, Pencil, Lock, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { resizeImage } from '../lib/image';
import { errorMessage, useT } from '../lib/i18n';
import { useApp } from '../context/AppContext';
import {
  Button, Card, Countdown, EntryPhoto, Field, FullScreenLoader, LangToggle, LinkButton, Logo, NumberBadge, Page,
  Sheet, TextArea, TextInput, TopBar, cx,
} from '../components/ui';
import EntryPass from '../components/EntryPass';
import TrashTalk from '../components/TrashTalk';
import Awards from '../components/Awards';
import PhaseTimeline from '../components/PhaseTimeline';
import Competition from '../components/Competition';

export default function MyEntry() {
  const { t } = useT();
  const { me, meLoading, status, signOut, setMe } = useApp();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const fileRef = useRef(null);

  if (meLoading && !me) return <FullScreenLoader />;
  if (!me) return <Navigate to="/login" replace />;

  const phase = status?.phase;
  const canEdit = phase === 'registration' || phase === 'pre-contest';
  const entry = me.entry;
  const checklist = entry ? [
    { key: 'name', done: entry.named, label: t('readyName'), onClick: () => setEditing(true) },
    { key: 'photo', done: Boolean(entry.photoUrl), label: t('readyPhoto'), onClick: () => fileRef.current?.click() },
    { key: 'desc', done: Boolean(entry.description), label: t('readyDesc'), onClick: () => setEditing(true) },
  ] : [];
  const readyCount = checklist.filter((c) => c.done).length;
  const entryIncomplete = canEdit && readyCount < checklist.length;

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
    setConfirmOut(false);
    signOut();
    navigate('/');
  };

  const entryCard = entry && (
    <div className="sticker overflow-hidden">
      <div className="relative aspect-[4/3]">
        <EntryPhoto url={entry.photoUrl} className="absolute inset-0 !border-0 !rounded-none" iconSize="h-12 w-12" />
        <NumberBadge n={entry.entryNumber} className="absolute top-3 start-3" />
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

        {canEdit && (
          <div className="mt-4 rounded-2xl border-2 border-choco-900 bg-cream-100 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold">
                {readyCount === checklist.length ? t('readyAll') : t('readyProgress', { n: readyCount, total: checklist.length })}
              </p>
              <span className="text-xs font-black tabular-nums text-choco-500" dir="ltr">{readyCount}/{checklist.length}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full border-2 border-choco-900 bg-cream-50" aria-hidden="true">
              <div className={cx('h-full transition-[width] duration-500', readyCount === checklist.length ? 'bg-mint-500' : 'bg-flame-500')}
                style={{ width: `${(readyCount / checklist.length) * 100}%` }} />
            </div>
            {readyCount < checklist.length && (
              <ul className="mt-3 flex flex-col gap-1.5">
                {checklist.map((c) => (
                  <li key={c.key}>
                    {c.done ? (
                      <p className="flex min-h-10 items-center gap-2 px-1 text-sm font-semibold text-choco-500 line-through decoration-2">
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-mint-600" /> {c.label}
                      </p>
                    ) : (
                      <button type="button" onClick={c.onClick} disabled={c.key === 'photo' && uploading}
                        className="flex min-h-10 w-full items-center gap-2 rounded-xl px-1 text-start text-sm font-bold hover:bg-choco-900/5">
                        <Circle className="h-5 w-5 shrink-0 text-flame-500" /> <span className="flex-1">{c.label}</span>
                        <ChevronRight className="h-4 w-4 text-choco-500 rtl:-scale-x-100" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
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
  );

  const competition = phase !== 'results' && (
    <Competition count={status?.registration?.count} max={status?.registration?.maxParticipants} phase={phase} />
  );

  // What matters most comes first, depending on where the contest is
  let sections;
  if (phase === 'voting') {
    sections = [
      <LinkButton key="vote" to="/vote" size="lg" variant="glaze" block>🍩 {t('voteNow')}</LinkButton>,
      <Awards key="awards" />, entryCard, competition, <TrashTalk key="tt" />,
    ];
  } else if (phase === 'closed') {
    sections = [
      <Card key="counting" className="bg-dough-100 text-center"><p className="text-lg font-black">{t('phaseClosedTitle')} ⏳</p><p className="mt-1 text-sm font-semibold text-choco-700">{t('phaseClosedBody')}</p></Card>,
      <Awards key="awards" />, entryCard, <TrashTalk key="tt" />,
    ];
  } else if (phase === 'results') {
    sections = [
      <LinkButton key="results" to="/results" size="lg" block><Trophy className="h-5 w-5" /> {t('seeResults')}</LinkButton>,
      <Awards key="awards" />, entryCard, <TrashTalk key="tt" />,
    ];
  } else {
    sections = [
      status?.event?.date && (
        <Card key="countdown" className="bg-flame-100">
          <p className="text-center font-extrabold mb-3">{t('contestDay')} 🕎</p>
          <Countdown target={status.event.date} />
        </Card>
      ),
      entryIncomplete && entryCard,
      <TrashTalk key="tt" />, competition, <Awards key="awards" />,
      !entryIncomplete && entryCard,
    ];
  }

  return (
    <Page>
      <TopBar
        start={<Logo size={40} />}
        end={(
          <>
            <LangToggle />
            <button type="button" onClick={() => setConfirmOut(true)} className="h-10 w-10 grid place-items-center rounded-xl border-2 border-choco-900 bg-cream-50 shadow-sticker-sm active:translate-y-[2px] active:shadow-none" aria-label={t('signOut')}>
              <LogOut className="h-4 w-4 rtl:-scale-x-100" />
            </button>
          </>
        )}
      />

      <div className="flex flex-col gap-5">
        <div className="animate-rise">
          <h1 className="display text-[34px]">{t('hello', { name: me.coupleName })}</h1>
          <div className="mt-4"><PhaseTimeline phase={phase} /></div>
        </div>

        {[...sections, <EntryPass key="pass" code={me.loginCode} compact />].filter(Boolean).map((node, i) => (
          <div key={node.key ?? `s${i}`} className="animate-rise empty:hidden" style={{ animationDelay: `${(i + 1) * 70}ms` }}>
            {node}
          </div>
        ))}
      </div>

      <EditSheet open={editing} onClose={() => setEditing(false)} />
      <Sheet open={confirmOut} onClose={() => setConfirmOut(false)} title={t('signOut')}
        footer={(
          <div className="flex gap-3">
            <Button variant="secondary" size="lg" block onClick={() => setConfirmOut(false)}>{t('cancel')}</Button>
            <Button size="lg" block onClick={doSignOut}><LogOut className="h-4 w-4 rtl:-scale-x-100" /> {t('signOut')}</Button>
          </div>
        )}>
        <p className="font-semibold text-choco-700">{t('signOutConfirm')}</p>
        <p className="mt-3 rounded-2xl border-2 border-dashed border-choco-900/30 bg-cream-100 p-3 text-sm font-semibold">
          {t('signOutCode')} <bdi dir="ltr" className="font-black tracking-widest">{me.loginCode}</bdi>
        </p>
      </Sheet>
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
