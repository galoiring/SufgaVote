import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import api from '../lib/api';
import { errorMessage, useT } from '../lib/i18n';
import { Card } from './ui';

/** Silly side awards: one pick per title, saved as you choose. Hidden once voting is closed. */
export default function Awards() {
  const { t } = useT();
  const [data, setData] = useState(null);

  useEffect(() => { api.awards().then((r) => setData(r.data)).catch(() => {}); }, []);
  if (!data?.open || data.entries.length === 0) return null;

  const choose = async (award, id) => {
    const previous = data.picks;
    setData((d) => ({ ...d, picks: { ...d.picks, [award]: id || undefined } }));
    try {
      await api.saveAwards({ [award]: id || null });
      toast.success(t('awardsSaved'), { duration: 1200 });
    } catch (err) {
      setData((d) => ({ ...d, picks: previous }));
      toast.error(errorMessage(t, err));
    }
  };

  return (
    <Card className="text-start bg-dough-100">
      <h2 className="text-xl font-extrabold">{t('awardsTitle')}</h2>
      <p className="mt-1 text-sm text-choco-700">{t('awardsSub')}</p>
      <ul className="mt-4 flex flex-col gap-3">
        {data.awards.map((key) => (
          <li key={key}>
            <label htmlFor={`aw-${key}`} className="mb-1 block font-bold">{t(`award_${key}`)}</label>
            <select
              id={`aw-${key}`}
              value={data.picks[key] || ''}
              onChange={(e) => choose(key, e.target.value)}
              className="h-12 w-full rounded-2xl border-2 border-choco-900 bg-cream-50 px-3 font-semibold"
            >
              <option value="">{t('awardsPick')}</option>
              {data.entries.map((e) => (
                <option key={e.id} value={e.id}>{e.entryNumber != null ? `#${String(e.entryNumber).padStart(2, '0')} · ` : ''}{e.name}</option>
              ))}
            </select>
          </li>
        ))}
      </ul>
    </Card>
  );
}
