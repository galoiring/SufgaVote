import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Camera, Check, Copy, KeyRound, Link2, LogOut, MessageSquare, Monitor, Pencil, Plus, Printer,
  RefreshCw, Search, Shield, Shuffle, Trash2, Trophy, Users,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { tokens } from '../../lib/api';
import { resizeImage } from '../../lib/image';
import { errorMessage, useT } from '../../lib/i18n';
import { timeAgo } from '../../lib/format';
import { useApp } from '../../context/AppContext';
import {
  Button, CATEGORIES, Card, EntryPhoto, Field, FullScreenLoader, LangToggle, Logo, NumberBadge, Page,
  PhotoPicker, Sheet, TextArea, TextInput, TopBar, cx,
} from '../../components/ui';
import { loginUrlFor } from '../../lib/entryLink';
import { useAdminT } from './strings';

export const PHASES = ['registration', 'pre-contest', 'voting', 'closed', 'results'];
const PHASE_EMOJI = { registration: '📝', 'pre-contest': '🍳', voting: '🗳️', closed: '🔒', results: '🏆' };

export default function Admin() {
  const [authed, setAuthed] = useState(() => Boolean(tokens.admin));
  if (!authed) return <AdminLogin onDone={() => setAuthed(true)} />;
  return <Dashboard onSignOut={() => { tokens.admin = null; setAuthed(false); }} />;
}

function AdminLogin({ onDone }) {
  const { t } = useT();
  const at = useAdminT();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.adminLogin(password);
      tokens.admin = res.token;
      onDone();
    } catch (err) {
      setError(errorMessage(t, err));
      setLoading(false);
    }
  };

  return (
    <Page>
      <TopBar start={<Logo size={40} />} end={<LangToggle />} />
      <form onSubmit={submit} className="pt-10 flex flex-col gap-5">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-choco-900 text-cream-50 border-2 border-choco-900 shadow-sticker grid place-items-center">
            <Shield className="h-8 w-8" />
          </div>
          <h1 className="display text-4xl mt-5">{t('adminTitle')}</h1>
        </div>
        <Card className="flex flex-col gap-4">
          <Field id="pw" label={at('password')} error={error}>
            <TextInput id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" invalid={!!error} />
          </Field>
          <Button type="submit" variant="dark" size="lg" block loading={loading} disabled={!password}>{at('login')}</Button>
        </Card>
      </form>
    </Page>
  );
}

/* ================= Dashboard ================= */

function useAdminData(onUnauthorized) {
  const [settings, setSettings] = useState(null);
  const [entries, setEntries] = useState(null);
  const [results, setResults] = useState(null);
  const [activities, setActivities] = useState([]);

  const guard = useCallback((err) => {
    if (err.status === 401 || err.status === 403) onUnauthorized();
    else toast.error(err.code === 'NETWORK' ? 'Network error' : err.message);
  }, [onUnauthorized]);

  const reload = useCallback(async () => {
    try {
      const [s, e, r, a] = await Promise.all([
        api.admin.settings(), api.admin.entries(), api.admin.results(), api.admin.activities(),
      ]);
      setSettings(s.data);
      setEntries(e.data);
      setResults(r.data);
      setActivities(a.data);
    } catch (err) {
      guard(err);
    }
  }, [guard]);

  useEffect(() => {
    reload();
    const id = setInterval(() => { if (document.visibilityState === 'visible') reload(); }, 10000);
    return () => clearInterval(id);
  }, [reload]);

  return { settings, setSettings, entries, setEntries, results, activities, reload, guard };
}

function Dashboard({ onSignOut }) {
  const at = useAdminT();
  const { refreshStatus } = useApp();
  const data = useAdminData(onSignOut);
  const [tab, setTab] = useState('overview');

  if (!data.settings || !data.entries) return <FullScreenLoader />;

  const tabs = [
    { id: 'overview', label: at('tabOverview'), Icon: Activity },
    { id: 'entries', label: at('tabEntries'), Icon: Users },
    { id: 'results', label: at('tabResults'), Icon: Trophy },
    { id: 'settings', label: at('tabSettings'), Icon: Pencil },
  ];

  return (
    <Page wide className="pb-28 md:pb-10">
      <TopBar
        start={<><Logo size={40} /><span className="font-black text-lg">{at('title')}</span></>}
        end={(
          <>
            <LangToggle />
            <button type="button" onClick={onSignOut} className="h-10 w-10 grid place-items-center rounded-xl border-2 border-choco-900 bg-cream-50 shadow-sticker-sm" aria-label={at('signOut')}>
              <LogOut className="h-4 w-4 rtl:-scale-x-100" />
            </button>
          </>
        )}
      />

      <PhaseControl settings={data.settings} onChanged={(s) => { data.setSettings(s); data.reload(); refreshStatus(); }} guard={data.guard} />

      {/* Tabs: bottom bar on phones, inline on larger screens */}
      <nav className="fixed md:static inset-x-0 bottom-0 z-30 md:z-auto md:mt-5 bg-cream-50 md:bg-transparent border-t-2 md:border-0 border-choco-900 safe-bottom md:pb-0">
        <div className="mx-auto max-w-5xl grid grid-cols-4 md:flex md:gap-2 px-2 md:px-0 pt-1.5 md:pt-0">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => { setTab(id); window.scrollTo({ top: 0 }); }}
              aria-current={tab === id ? 'page' : undefined}
              className={cx(
                'flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 rounded-xl py-1.5 md:h-11 md:px-4 text-xs md:text-sm font-bold md:border-2',
                tab === id ? 'text-flame-600 md:bg-choco-900 md:text-cream-50 md:border-choco-900' : 'text-choco-500 md:border-choco-900/20'
              )}
            >
              <Icon className="h-5 w-5 md:h-4 md:w-4" /> {label}
            </button>
          ))}
        </div>
      </nav>

      <div className="mt-5">
        {tab === 'overview' && <Overview {...data} />}
        {tab === 'entries' && <Entries {...data} />}
        {tab === 'results' && <ResultsTab results={data.results} />}
        {tab === 'settings' && <SettingsTab settings={data.settings} onSaved={(s) => { data.setSettings(s); refreshStatus(); }} guard={data.guard} />}
      </div>
    </Page>
  );
}

/* ---------- Phase control ---------- */

function PhaseControl({ settings, onChanged, guard }) {
  const at = useAdminT();
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const currentIndex = PHASES.indexOf(settings.phase);

  const move = async () => {
    setSaving(true);
    try {
      const res = await api.admin.updateSettings({ phase: target });
      onChanged(res.data);
      toast.success(`${PHASE_EMOJI[target]} ${at(`phase_${target}`)}`);
      setTarget(null);
    } catch (err) {
      guard(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-extrabold">{at('phase')}</h2>
        <span className="text-sm font-semibold text-choco-500">{at(`phaseDesc_${settings.phase}`)}</span>
      </div>
      <ol className="grid grid-cols-5 gap-1.5">
        {PHASES.map((p, i) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => p !== settings.phase && setTarget(p)}
              className={cx(
                'w-full flex flex-col items-center gap-1 rounded-2xl border-2 py-2.5 px-1 text-[11px] sm:text-sm font-bold transition-colors',
                p === settings.phase ? 'bg-flame-500 text-cream-50 border-choco-900 shadow-sticker-sm' : i < currentIndex ? 'bg-cream-200 border-choco-900/20 text-choco-500' : 'bg-cream-50 border-choco-900/20'
              )}
            >
              <span className="text-xl leading-none" aria-hidden>{PHASE_EMOJI[p]}</span>
              <span className="leading-tight text-center">{at(`phase_${p}`)}</span>
            </button>
          </li>
        ))}
      </ol>
      <Sheet
        open={!!target}
        onClose={() => setTarget(null)}
        title={target ? at('moveTo', { phase: at(`phase_${target}`) }) : ''}
        footer={(
          <div className="flex gap-2">
            <Button variant="secondary" size="lg" className="flex-1" onClick={() => setTarget(null)}>{at('cancel')}</Button>
            <Button size="lg" className="flex-1" loading={saving} onClick={move}>{at('confirmMove')}</Button>
          </div>
        )}
      >
        {target && (
          <p className="text-lg pb-2">
            <span className="text-3xl me-2" aria-hidden>{PHASE_EMOJI[target]}</span>{at(`phaseDesc_${target}`)}
          </p>
        )}
      </Sheet>
    </Card>
  );
}

/* ---------- Overview ---------- */

function Overview({ entries, results, activities, settings }) {
  const at = useAdminT();
  const { locale, t } = useT();
  const total = entries.length;
  const withPhoto = entries.filter((e) => e.entry?.photoUrl).length;
  const voted = entries.filter((e) => e.hasVoted).length;
  const notVoted = entries.filter((e) => !e.hasVoted);
  const showVoting = ['voting', 'closed', 'results'].includes(settings.phase);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="grid grid-cols-3 gap-2 md:col-span-2">
        <Stat label={at('registered')} value={total} color="bg-glaze-100" />
        <Stat label={at('withPhoto')} value={`${withPhoto}/${total}`} color="bg-dough-100" />
        <Stat label={at('voted')} value={`${voted}/${total}`} color="bg-mint-100" progress={total ? voted / total : 0} />
      </div>

      {showVoting && (
        <Card className="p-4">
          <h3 className="font-extrabold mb-3">{at('notVotedYet')} ({notVoted.length})</h3>
          {notVoted.length === 0 ? (
            <p className="font-bold text-mint-600">{at('everyoneVoted')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {notVoted.map((e) => (
                <li key={e.id} className="rounded-full border-2 border-choco-900 bg-cream-100 px-3 py-1 text-sm font-semibold">{e.coupleName}</li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {showVoting && results && (
        <Card className="p-4">
          <h3 className="font-extrabold mb-3">{at('liveResults')}</h3>
          {results.statistics.votedCouples === 0 ? <p className="text-choco-500">{t('waitingForBallot')}</p> : (
            <ol className="flex flex-col gap-1.5">
              {results.rankings.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center gap-2">
                  <span className="w-6 text-center font-black">{r.rank}</span>
                  <span className="flex-1 truncate font-semibold">{r.name}</span>
                  <span className="font-black tabular-nums">{r.scores.total.toFixed(1)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      <Card className="p-4">
        <h3 className="font-extrabold mb-3">{at('tools')}</h3>
        <div className="grid gap-2">
          <Link to="/admin/cards" className="h-12 rounded-2xl border-2 border-choco-900 bg-cream-50 shadow-sticker-sm flex items-center gap-3 px-4 font-bold"><Printer className="h-5 w-5" /> {at('printCards')}</Link>
          <Link to="/show" className="h-12 rounded-2xl border-2 border-choco-900 bg-choco-900 text-cream-50 shadow-sticker-sm flex items-center gap-3 px-4 font-bold"><Monitor className="h-5 w-5" /> {at('presenter')}</Link>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-extrabold mb-3">{at('activity')}</h3>
        {activities.length === 0 ? <p className="text-choco-500">{at('noActivity')}</p> : (
          <ul className="flex flex-col gap-2 max-h-80 overflow-y-auto">
            {activities.map((a) => (
              <li key={a._id} className="flex gap-2 text-sm">
                <span className="text-choco-500 shrink-0 w-20 tabular-nums">{timeAgo(a.createdAt, locale)}</span>
                <span><b>{a.actor}</b> <span dir="auto">{a.details}</span></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, color, progress }) {
  return (
    <div className={cx('sticker p-3', color)}>
      <p className="text-xs font-bold text-choco-500">{label}</p>
      <p className="text-2xl font-black tabular-nums mt-0.5" dir="ltr">{value}</p>
      {progress != null && (
        <div className="mt-2 h-2 rounded-full bg-choco-900/10 overflow-hidden" dir="ltr">
          <div className="h-full bg-mint-500 rounded-full transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </div>
  );
}

/* ---------- Entries ---------- */

function Entries({ entries, setEntries, settings, reload, guard }) {
  const at = useAdminT();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // entry object or 'new'
  const [busy, setBusy] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => [e.coupleName, e.entry?.name, e.loginCode].some((v) => v?.toLowerCase().includes(q)));
  }, [entries, query]);

  const replace = (updated) => setEntries((list) => list.map((e) => (e.id === updated.id ? updated : e)));

  const run = async (id, fn) => {
    setBusy(id);
    try { await fn(); } catch (err) { guard(err); } finally { setBusy(null); }
  };

  const uploadPhoto = (entry) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      run(entry.id, async () => {
        const res = await api.admin.uploadPhoto(entry.id, await resizeImage(file));
        replace(res.data);
      });
    };
    input.click();
  };

  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); toast.success(msg); } catch { /* ignore */ }
  };

  const locked = !['registration', 'pre-contest'].includes(settings.phase);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 -translate-y-1/2 start-3.5 h-5 w-5 text-choco-300" />
          <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={at('search')} className="h-12 text-base ps-11" />
        </div>
        <Button size="md" onClick={() => setEditing('new')}><Plus className="h-5 w-5" /><span className="hidden sm:inline">{at('addEntry')}</span></Button>
      </div>

      {!locked && entries.length > 1 && (
        <button
          type="button"
          onClick={() => window.confirm(at('shuffleConfirm')) && run('shuffle', async () => { await api.admin.shuffleNumbers(); await reload(); toast.success(at('shuffled')); })}
          className="self-start inline-flex items-center gap-1.5 text-sm font-bold h-9 px-3 rounded-xl border-2 border-choco-900/20 hover:bg-choco-900/5"
        >
          <Shuffle className="h-4 w-4" /> {at('shuffle')}
        </button>
      )}

      {entries.length === 0 && <Card className="text-center text-choco-500 font-semibold">{at('noEntries')}</Card>}

      <ul className="grid gap-3 md:grid-cols-2">
        {filtered.map((e) => (
          <li key={e.id} className={cx('sticker p-3 flex gap-3', busy === e.id && 'opacity-60 pointer-events-none')}>
            <button type="button" onClick={() => uploadPhoto(e)} className="relative shrink-0" aria-label="photo">
              <EntryPhoto url={e.entry?.photoUrl} className="h-20 w-20" iconSize="h-6 w-6" />
              <span className="absolute -bottom-1.5 -end-1.5 h-7 w-7 rounded-full bg-cream-50 border-2 border-choco-900 grid place-items-center"><Camera className="h-3.5 w-3.5" /></span>
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <NumberBadge n={e.entry?.entryNumber} className="h-6 min-w-6 text-xs" />
                <p className="font-extrabold truncate flex-1">{e.entry?.name || '—'}</p>
              </div>
              <p className="text-sm font-semibold text-choco-700 truncate mt-0.5">{e.coupleName}</p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <button type="button" onClick={() => copy(loginUrlFor(e.loginCode), at('linkCopied'))} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-glaze-100 px-2 text-sm font-bold text-glaze-600">
                  <Link2 className="size-4" /> {at('copyLink')}
                </button>
                <button type="button" onClick={() => copy(e.loginCode, at('copied'))} className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-cream-200 font-mono font-bold text-sm tracking-wider" dir="ltr" title={at('copyCode')}>
                  <KeyRound className="h-3.5 w-3.5" /> {e.loginCode}
                </button>
                {e.hasVoted && <span className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-mint-100 text-mint-600 text-xs font-bold"><Check className="h-3.5 w-3.5" /> {at('votedBadge')}</span>}
                {e.entry && !e.entry.named && <span className="h-7 px-2 rounded-lg bg-glaze-100 text-glaze-600 text-xs font-bold grid place-items-center">{at('noName')}</span>}
                {!e.entry?.photoUrl && <span className="h-7 px-2 rounded-lg bg-dough-100 text-dough-600 text-xs font-bold grid place-items-center">{at('noPhoto')}</span>}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <IconBtn label={at('edit')} onClick={() => setEditing(e)}><Pencil className="h-4 w-4" /></IconBtn>
              <IconBtn label={at('regenerate')} onClick={() => window.confirm(at('regenerateConfirm', { name: e.coupleName })) && run(e.id, async () => replace((await api.admin.regenerateCode(e.id)).data))}><RefreshCw className="h-4 w-4" /></IconBtn>
              <IconBtn label={at('delete')} danger onClick={() => window.confirm(at('deleteConfirm', { name: e.coupleName })) && run(e.id, async () => { await api.admin.deleteEntry(e.id); setEntries((l) => l.filter((x) => x.id !== e.id)); toast.success(at('deleted')); })}><Trash2 className="h-4 w-4" /></IconBtn>
            </div>
          </li>
        ))}
      </ul>

      <EntrySheet
        entry={editing}
        onClose={() => setEditing(null)}
        onSaved={(saved, isNew) => {
          if (isNew) setEntries((l) => [...l, saved]); else replace(saved);
          setEditing(null);
        }}
      />
    </div>
  );
}

function IconBtn({ label, onClick, danger, children }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label}
      className={cx('h-9 w-9 grid place-items-center rounded-xl border-2 border-choco-900/15 hover:border-choco-900', danger ? 'text-glaze-600' : 'text-choco-700')}>
      {children}
    </button>
  );
}

function EntrySheet({ entry, onClose, onSaved }) {
  const { t } = useT();
  const at = useAdminT();
  const isNew = entry === 'new';
  const [form, setForm] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!entry) { setForm(null); setPhoto(null); setError(''); return; }
    setForm(isNew
      ? { partner1: '', partner2: '', sufganiaName: '', description: '', entryNumber: '' }
      : {
        partner1: entry.partner1 || '', partner2: entry.partner2 || '', coupleName: entry.coupleName,
        sufganiaName: entry.entry?.named ? entry.entry.name : '', description: entry.entry?.description || '',
        entryNumber: entry.entry?.entryNumber ?? '',
      });
  }, [entry, isNew]);

  if (!entry || !form) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isNew) {
        if (!form.partner1.trim() || !form.partner2.trim()) { setSaving(false); return setError(t('errNames')); }
        const res = await api.admin.createEntry(
          { partner1: form.partner1.trim(), partner2: form.partner2.trim(), sufganiaName: form.sufganiaName.trim(), description: form.description.trim() },
          photo ? await resizeImage(photo) : null
        );
        onSaved(res.data, true);
      } else {
        const partnersChanged = form.partner1 !== (entry.partner1 || '') || form.partner2 !== (entry.partner2 || '');
        const res = await api.admin.updateEntry(entry.id, {
          partner1: form.partner1.trim(),
          partner2: form.partner2.trim(),
          coupleName: !partnersChanged && form.coupleName.trim() !== entry.coupleName ? form.coupleName.trim() : undefined,
          sufganiaName: form.sufganiaName.trim(),
          description: form.description.trim(),
          entryNumber: form.entryNumber === '' ? undefined : Number(form.entryNumber),
        });
        let saved = res.data;
        if (photo) saved = (await api.admin.uploadPhoto(entry.id, await resizeImage(photo))).data;
        onSaved(saved, false);
      }
      toast.success(at('saved'));
    } catch (err) {
      setError(errorMessage(t, err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title={isNew ? at('addEntry') : at('editEntry')}
      footer={<Button form="admin-entry" type="submit" size="lg" block loading={saving}>{at('save')}</Button>}>
      <form id="admin-entry" onSubmit={save} className="flex flex-col gap-4 pt-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field id="a-p1" label={t('partner1')}>
            <TextInput id="a-p1" value={form.partner1} onChange={set('partner1')} className="h-12 text-base" maxLength={40} />
          </Field>
          <Field id="a-p2" label={t('partner2')}>
            <TextInput id="a-p2" value={form.partner2} onChange={set('partner2')} className="h-12 text-base" maxLength={40} />
          </Field>
        </div>
        {!isNew && (
          <Field id="a-cn" label={at('coupleName')}>
            <TextInput id="a-cn" value={form.coupleName} onChange={set('coupleName')} className="h-12 text-base" maxLength={80} />
          </Field>
        )}
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field id="a-sn" label={t('sufganiaName')}>
            <TextInput id="a-sn" value={form.sufganiaName} onChange={set('sufganiaName')} className="h-12 text-base" maxLength={60} />
          </Field>
          {!isNew && (
            <Field id="a-num" label="#">
              <TextInput id="a-num" type="number" inputMode="numeric" min={1} value={form.entryNumber} onChange={set('entryNumber')} className="h-12 text-base w-20 text-center" />
            </Field>
          )}
        </div>
        <Field id="a-desc" label={t('description')} optional>
          <TextArea id="a-desc" value={form.description} onChange={set('description')} rows={2} maxLength={280} />
        </Field>
        <Field label={t('photo')} optional>
          <PhotoPicker value={photo} currentUrl={isNew ? null : entry.entry?.photoUrl} onChange={setPhoto} />
        </Field>
        {error && <p role="alert" className="font-semibold text-glaze-600">{error}</p>}
      </form>
    </Sheet>
  );
}

/* ---------- Results ---------- */

function ResultsTab({ results }) {
  const at = useAdminT();
  const { t, locale } = useT();
  const [comments, setComments] = useState(null);

  useEffect(() => {
    api.admin.comments().then((r) => setComments(r.data)).catch(() => setComments([]));
  }, []);

  if (!results) return <FullScreenLoader />;
  return (
    <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b-2 border-choco-900/10 flex items-center justify-between">
          <h3 className="font-extrabold">{at('liveResults')}</h3>
          <span className="text-sm font-semibold text-choco-500" dir="ltr">{results.statistics.votedCouples}/{results.statistics.totalCouples}</span>
        </div>
        {results.statistics.votedCouples === 0 ? <p className="p-4 text-choco-500">{t('waitingForBallot')}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-choco-500 text-xs">
                <tr className="text-start">
                  <th className="p-2 text-start">#</th>
                  <th className="p-2 text-start" />
                  {CATEGORIES.map((c) => <th key={c} className="p-2">{t(`cat_${c}`)}</th>)}
                  <th className="p-2">Σ</th>
                </tr>
              </thead>
              <tbody>
                {results.rankings.map((r) => (
                  <tr key={r.id} className="border-t border-choco-900/10">
                    <td className="p-2 font-black">{r.rank}</td>
                    <td className="p-2 min-w-[140px]">
                      <p className="font-bold leading-tight">{r.name}</p>
                      <p className="text-xs text-choco-500">{r.couple?.coupleName} · {r.voters} {at('voters')}</p>
                    </td>
                    {CATEGORIES.map((c) => <td key={c} className="p-2 text-center tabular-nums">{r.scores[c].toFixed(1)}</td>)}
                    <td className="p-2 text-center font-black tabular-nums">{r.scores.total.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card className="p-4">
        <h3 className="font-extrabold mb-3 flex items-center gap-2"><MessageSquare className="h-4 w-4" /> {at('comments')}</h3>
        {!comments ? null : comments.length === 0 ? <p className="text-choco-500">{at('noComments')}</p> : (
          <ul className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
            {comments.map((c) => (
              <li key={c.id} className="rounded-xl bg-cream-100 p-2.5 text-sm">
                <p dir="auto">“{c.text}”</p>
                <p className="text-xs text-choco-500 mt-1">#{c.entryNumber} {c.entryName} · {c.voter} · {timeAgo(c.updatedAt, locale)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/* ---------- Settings ---------- */

const toLocalInput = (d) => {
  if (!d) return '';
  const date = new Date(d);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function SettingsTab({ settings, onSaved, guard }) {
  const at = useAdminT();
  const [form, setForm] = useState(() => ({
    title: settings.event?.title || '',
    date: toLocalInput(settings.event?.date),
    location: settings.event?.location || '',
    notes: settings.event?.notes || '',
    organizerWhatsApp: settings.event?.organizerWhatsApp ? `+${settings.event.organizerWhatsApp}` : '',
    maxParticipants: settings.maxParticipants ?? '',
    votingEndsAt: toLocalInput(settings.votingEndsAt),
  }));
  const [phoneError, setPhoneError] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setPhoneError(false);
    setSaving(true);
    try {
      const res = await api.admin.updateSettings({
        event: {
          title: form.title.trim(),
          date: form.date ? new Date(form.date).toISOString() : null,
          location: form.location.trim(),
          notes: form.notes.trim(),
          organizerWhatsApp: form.organizerWhatsApp.trim(),
        },
        maxParticipants: form.maxParticipants === '' ? null : Number(form.maxParticipants),
        votingEndsAt: form.votingEndsAt ? new Date(form.votingEndsAt).toISOString() : null,
      });
      onSaved(res.data);
      toast.success(at('saved'));
    } catch (err) {
      if (err.code === 'INVALID_WHATSAPP') setPhoneError(true);
      else guard(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
      <Card className="flex flex-col gap-4">
        <h3 className="font-extrabold">{at('event')}</h3>
        <Field id="s-title" label={at('eventTitle')}><TextInput id="s-title" value={form.title} onChange={set('title')} maxLength={80} className="h-12 text-base" /></Field>
        <Field id="s-date" label={at('eventDate')}><TextInput id="s-date" type="datetime-local" value={form.date} onChange={set('date')} className="h-12 text-base" /></Field>
        <Field id="s-loc" label={at('eventLocation')}><TextInput id="s-loc" value={form.location} onChange={set('location')} maxLength={120} className="h-12 text-base" /></Field>
        <Field id="s-whatsapp" label={at('organizerWhatsApp')} optional hint={at('organizerWhatsAppHint')} error={phoneError && at('invalidWhatsApp')}>
          <TextInput id="s-whatsapp" type="tel" dir="ltr" value={form.organizerWhatsApp} maxLength={40}
            onChange={(e) => { setPhoneError(false); set('organizerWhatsApp')(e); }}
            invalid={phoneError} className="h-12 text-base" />
        </Field>
        <Field id="s-notes" label={at('eventNotes')} optional><TextArea id="s-notes" value={form.notes} onChange={set('notes')} maxLength={300} rows={2} /></Field>
      </Card>
      <Card className="flex flex-col gap-4 self-start">
        <h3 className="font-extrabold">{at('limits')}</h3>
        <Field id="s-max" label={at('maxParticipants')} hint={at('maxParticipantsHint')}><TextInput id="s-max" type="number" inputMode="numeric" min={1} value={form.maxParticipants} onChange={set('maxParticipants')} className="h-12 text-base" /></Field>
        <Field id="s-end" label={at('votingEndsAt')} hint={at('votingEndsAtHint')}><TextInput id="s-end" type="datetime-local" value={form.votingEndsAt} onChange={set('votingEndsAt')} className="h-12 text-base" /></Field>
        <Button type="submit" size="lg" block loading={saving}>{at('save')}</Button>
      </Card>
    </form>
  );
}
