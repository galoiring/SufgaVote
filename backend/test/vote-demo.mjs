// Makes every couple except the first `skip` vote randomly. Local rehearsals only.
const API = process.env.API || 'http://localhost:3001/api';
const skip = Number(process.env.SKIP || 1);
const j = (r) => r.json();
const admin = await fetch(`${API}/auth/admin/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: process.env.ADMIN_PASSWORD || 'admin123' }) }).then(j);
const entries = (await fetch(`${API}/admin/entries`, { headers: { authorization: `Bearer ${admin.token}` } }).then(j)).data;
const notes = ['וואו!', 'הבצק מושלם', 'הכי יפה בשולחן', 'רוצים את המתכון', 'מילוי מדהים'];
for (const e of entries.filter((x) => !x.hasVoted).slice(skip)) {
  const { token } = await fetch(`${API}/auth/couple/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ loginCode: e.loginCode }) }).then(j);
  const ids = (await fetch(`${API}/voting`, { headers: { authorization: `Bearer ${token}` } }).then(j)).data.entries.map((x) => x.id);
  const shuffle = () => [...ids].sort(() => Math.random() - 0.5);
  const res = await fetch(`${API}/voting/ballot`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ rankings: { taste: shuffle(), creativity: shuffle(), presentation: shuffle() }, comments: { [ids[0]]: notes[Math.floor(Math.random() * notes.length)] } }),
  });
  console.log(res.status, e.coupleName);
}
