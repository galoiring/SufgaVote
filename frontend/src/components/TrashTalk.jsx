import { useCallback, useEffect, useState } from 'react';
import { Flame, Send } from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { timeAgo } from '../lib/format';
import { errorMessage, useT } from '../lib/i18n';
import { Button, Card, Sheet, TextArea, cx } from './ui';

/** Playful taunts between couples: an inbox plus a "send a roast" sheet. */
export default function TrashTalk() {
  const { t, locale } = useT();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => api.trashTalk().then((r) => setData(r.data)).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  if (!data) return null;

  return (
    <Card className="bg-glaze-100">
      <h2 className="flex items-center gap-2 text-xl font-extrabold"><Flame className="h-5 w-5 text-flame-600" />{t('trashTitle')}</h2>
      <p className="mt-1 text-sm text-choco-700">{t('trashSubtitle')}</p>

      <h3 className="mt-4 text-sm font-bold text-choco-500">{t('trashInbox')}</h3>
      {data.received.length === 0 ? (
        <p className="mt-1 text-choco-700">{t('trashEmpty')}</p>
      ) : (
        <ul className="mt-2 flex max-h-56 flex-col gap-2 overflow-y-auto">
          {data.received.map((r) => (
            <li key={r.id} className="rounded-2xl border-2 border-choco-900 bg-cream-50 px-3 py-2">
              <p dir="auto" className="font-semibold leading-snug">{r.text}</p>
              <p className="mt-0.5 text-xs text-choco-500">{r.from || t('trashFromAnon')} · {timeAgo(r.createdAt, locale)}</p>
            </li>
          ))}
        </ul>
      )}

      {data.open ? (
        <Button className="mt-4" block variant="dark" onClick={() => setOpen(true)} disabled={!data.rivals.length || !data.remaining}>
          <Send className="h-4 w-4" /> {t('trashSend')}
        </Button>
      ) : (
        <p className="mt-4 text-sm font-semibold text-choco-700">{t('trashClosed')}</p>
      )}
      {data.open && !data.rivals.length && <p className="mt-2 text-sm text-choco-500">{t('trashNoRivals')}</p>}

      <SendSheet open={open} onClose={() => setOpen(false)} data={data} onSent={(remaining) => { setData((d) => ({ ...d, remaining })); setOpen(false); }} />
    </Card>
  );
}

function SendSheet({ open, onClose, data, onSent }) {
  const { t } = useT();
  const [to, setTo] = useState('');
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const ideas = [t('trashIdea1'), t('trashIdea2'), t('trashIdea3')];

  const send = async () => {
    setBusy(true);
    try {
      const res = await api.sendTrashTalk({ toCoupleId: to, text, anonymous });
      toast.success(t('trashSent'));
      setText('');
      onSent(res.data.remaining);
    } catch (err) {
      toast.error(errorMessage(t, err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('trashSend')}
      footer={<Button block size="lg" loading={busy} disabled={!to || !text.trim()} onClick={send}>{t('trashSendBtn')}</Button>}>
      <div className="flex flex-col gap-4">
        <div>
          <p className="mb-2 font-bold">{t('trashPick')}</p>
          <ul className="flex flex-wrap gap-2">
            {data.rivals.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setTo(r.id)} aria-pressed={to === r.id}
                  className={cx('min-h-11 rounded-full border-2 border-choco-900 px-3 text-sm font-semibold', to === r.id ? 'bg-flame-500 text-cream-50' : 'bg-cream-50')}>
                  {r.coupleName}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <label htmlFor="tt-text" className="mb-2 block font-bold">{t('trashWrite')}</label>
          <TextArea id="tt-text" value={text} maxLength={140} rows={3} onChange={(e) => setText(e.target.value)} />
          <ul className="mt-2 flex flex-wrap gap-2">
            {ideas.map((idea) => (
              <li key={idea}>
                <button type="button" onClick={() => setText(idea)} className="min-h-9 rounded-full bg-dough-100 px-3 text-xs font-semibold">{idea}</button>
              </li>
            ))}
          </ul>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="h-5 w-5 accent-flame-500" />
          {t('trashAnon')}
        </label>
        <p className="text-sm text-choco-500">{t('trashLeft', { n: data.remaining })}</p>
      </div>
    </Sheet>
  );
}
