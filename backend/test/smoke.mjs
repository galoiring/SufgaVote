// End-to-end API smoke test. Run against a fresh server:
//   PORT=3101 npm run dev:memory   then   API=http://localhost:3101/api node test/smoke.mjs
import assert from 'node:assert/strict';

const API = process.env.API || 'http://localhost:3101/api';
const call = async (method, path, { token, body, form } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(API + path, { method, headers, body: payload });
  const json = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  return { status: res.status, json, res };
};

const status = await call('GET', '/status');
assert.equal(status.json.data.phase, 'registration');

const admin = await call('POST', '/auth/admin/login', { body: { password: 'admin123' } });
assert.equal(admin.status, 200);
const A = admin.json.token;
assert.equal((await call('POST', '/auth/admin/login', { body: { password: 'nope' } })).status, 401);

// Recovery requests use the event contact. Other event updates must preserve it.
const setEvent = (event) => call('PUT', '/admin/settings', { token: A, body: { event } });
assert.equal((await setEvent({ organizerWhatsApp: '+1 (202) 555-0142' })).status, 200);
assert.equal((await setEvent({ organizerWhatsApp: 'not a number' })).status, 400);
assert.equal((await setEvent({ title: status.json.data.event.title })).status, 200);
assert.equal((await call('GET', '/status')).json.data.event.organizerWhatsApp, '12025550142');
assert.equal((await setEvent({ organizerWhatsApp: '' })).status, 200);
assert.equal((await call('GET', '/status')).json.data.event.organizerWhatsApp, '');

// Self registration with a photo
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c626001000000ffff03000006000557bfabd40000000049454e44ae426082', 'hex');
const couples = [];
for (const [p1, p2, s] of [['דנה', 'יוני', 'ריבת חלב'], ['Sarah', 'Itzik', 'Pistachio Dream'], ['גל', 'רינת', 'קקאו']]) {
  const form = new FormData();
  form.append('partner1', p1); form.append('partner2', p2); form.append('sufganiaName', s);
  form.append('photo', new Blob([png], { type: 'image/png' }), 'x.png');
  const r = await call('POST', '/register', { form });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  couples.push(r.json);
}
assert.match(couples[0].user.loginCode, /^[A-Z0-9]{6}$/);
assert.equal(couples[0].user.entry.entryNumber, 1);
const photo = await fetch(API.replace('/api', '') + couples[0].user.entry.photoUrl);
assert.equal(photo.status, 200);
assert.equal(photo.headers.get('content-type'), 'image/png');

// Trash talk: send, receive (sender shown), sender sees what they sent, no self-roasts
{
  const [a, b] = couples;
  const tt = await call('GET', '/trash-talk', { token: a.token });
  assert.equal(tt.status, 200);
  const bId = tt.json.data.rivals.find((r) => r.coupleName === b.user.coupleName).id;
  assert.equal((await call('POST', '/trash-talk', { token: a.token, body: { toCoupleId: bId, text: 'Your jam is basically ketchup' } })).status, 201);
  assert.equal((await call('POST', '/trash-talk', { token: a.token, body: { toCoupleId: a.user.id, text: 'me' } })).status, 404);
  assert.equal((await call('POST', '/trash-talk', { token: a.token, body: { toCoupleId: bId, text: '' } })).status, 400);
  const inbox = await call('GET', '/trash-talk', { token: b.token });
  assert.equal(inbox.json.data.received[0].text, 'Your jam is basically ketchup');
  assert.equal(inbox.json.data.received[0].from, a.user.coupleName);
  const outbox = await call('GET', '/trash-talk', { token: a.token });
  assert.equal(outbox.json.data.sent[0].text, 'Your jam is basically ketchup');
  assert.equal(outbox.json.data.sent[0].to, b.user.coupleName);
  assert.equal((await call('GET', '/admin/trash-talk', { token: A })).json.data[0].from, a.user.coupleName);
}

// Duplicate name
const dup = new FormData();
dup.append('partner1', 'דנה'); dup.append('partner2', 'יוני'); dup.append('sufganiaName', 'x');
assert.equal((await call('POST', '/register', { form: dup })).status, 409);
// Pre-registration: sufgania name is optional
const noName = new FormData();
noName.append('partner1', 'אור'); noName.append('partner2', 'טל');
const pre = await call('POST', '/register', { form: noName });
assert.equal(pre.status, 201, JSON.stringify(pre.json));
assert.equal(pre.json.user.entry.named, false);
assert.match(pre.json.user.entry.name, /#4/);
const named = await call('PUT', '/me', { token: pre.json.token, body: { sufganiaName: 'שוקולד לבן' } });
assert.equal(named.json.user.entry.name, 'שוקולד לבן');
assert.equal(named.json.user.entry.named, true);
await call('DELETE', `/admin/entries/${pre.json.user.id}`, { token: A });

// Missing fields
const bad = new FormData(); bad.append('partner1', 'a');
assert.equal((await call('POST', '/register', { form: bad })).status, 400);

// Login by code (lowercase, with spaces)
const login = await call('POST', '/auth/couple/login', { body: { loginCode: ` ${couples[1].user.loginCode.toLowerCase()} ` } });
assert.equal(login.status, 200);
assert.equal((await call('POST', '/auth/couple/login', { body: { loginCode: 'ZZZZZZ' } })).status, 401);

// Edit own entry
const T0 = couples[0].token;
const upd = await call('PUT', '/me', { token: T0, body: { sufganiaName: 'ריבת חלב ומלח', description: 'עם פצפוצים' } });
assert.equal(upd.status, 200);
assert.equal(upd.json.user.entry.name, 'ריבת חלב ומלח');

// Voting closed during registration
const vd = await call('GET', '/voting', { token: T0 });
assert.equal(vd.json.data.votingOpen, false);
assert.equal(vd.json.data.entries.length, 2, 'own entry excluded');
assert.equal(vd.json.data.entries[0].couple, undefined, 'blind voting');

// Open voting
assert.equal((await call('PUT', '/admin/settings', { token: A, body: { phase: 'voting' } })).status, 200);
assert.equal((await call('PUT', '/me', { token: T0, body: { sufganiaName: 'x' } })).status, 403, 'entries locked');
assert.equal((await call('POST', '/register', { form: dup })).status, 403, 'registration closed');

const ids = (await call('GET', '/voting', { token: T0 })).json.data.entries.map((e) => e.id);
const incomplete = await call('POST', '/voting/ballot', { token: T0, body: { rankings: { taste: ids, creativity: ids, presentation: [ids[0]] } } });
assert.equal(incomplete.status, 400);
assert.equal(incomplete.json.code, 'INCOMPLETE');

// Every couple votes
for (const c of couples) {
  const { entries } = (await call('GET', '/voting', { token: c.token })).json.data;
  const order = entries.map((e) => e.id);
  const r = await call('POST', '/voting/ballot', { token: c.token, body: {
    rankings: { taste: order, creativity: [...order].reverse(), presentation: order },
    comments: { [order[0]]: 'מעולה!' },
  } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.data.ballot.submitted, true);
}

// Fun awards: pick (not own entry), tally, hidden until results
{
  const [a, b, c] = couples;
  const aw = (await call('GET', '/awards', { token: a.token })).json.data;
  assert.equal(aw.open, true);
  assert.equal(aw.entries.length, 2, 'own entry excluded');
  const own = (await call('GET', '/me', { token: a.token })).json.data?.entry?.id ?? a.user.entry.id;
  assert.equal((await call('PUT', '/awards', { token: a.token, body: { picks: { explosive: own } } })).status, 400);
  assert.equal((await call('PUT', '/awards', { token: a.token, body: { picks: { nonsense: aw.entries[0].id } } })).status, 400);
  const target = aw.entries[0].id;
  for (const who of [a, b, c]) {
    const mine = (await call('GET', '/awards', { token: who.token })).json.data.entries.find((e) => e.id === target);
    if (mine) assert.equal((await call('PUT', '/awards', { token: who.token, body: { picks: { explosive: target } } })).status, 200);
  }
  const tally = (await call('GET', '/admin/awards', { token: A })).json.data.find((x) => x.key === 'explosive');
  assert.equal(tally.winners[0].id, target);
}

// Results hidden until published
assert.equal((await call('GET', '/results')).status, 403);
const adminResults = await call('GET', '/admin/results', { token: A });
assert.equal(adminResults.json.data.statistics.votedCouples, 3);
assert.equal(adminResults.json.data.rankings.length, 3);

// Voting deadline enforced server side
await call('PUT', '/admin/settings', { token: A, body: { votingEndsAt: new Date(Date.now() - 1000).toISOString() } });
const late = await call('POST', '/voting/ballot', { token: T0, body: { rankings: { taste: ids, creativity: ids, presentation: ids } } });
assert.equal(late.status, 403);

await call('PUT', '/admin/settings', { token: A, body: { phase: 'results' } });
const pub = await call('GET', '/results');
assert.equal(pub.status, 200);
const top = pub.json.data.rankings[0];
assert.ok(top.couple.coupleName, 'names revealed in results');
assert.ok(pub.json.data.rankings.every((r) => r.comments.every((c) => c.voterCoupleId === undefined)), 'comments anonymous');
assert.ok(top.scores.total <= 30);
assert.equal(pub.json.data.awards.find((x) => x.key === 'explosive').winners.length, 1);

// Delete cascades
const entries = (await call('GET', '/admin/entries', { token: A })).json.data;
assert.equal(entries.length, 3);
assert.equal((await call('DELETE', `/admin/entries/${entries[0].id}`, { token: A })).status, 200);
const after = await call('GET', '/admin/results', { token: A });
assert.equal(after.json.data.rankings.length, 2);
assert.equal((await call('GET', '/me', { token: couples.find((c) => c.user.id === entries[0].id).token })).status, 401);

console.log('✅ API smoke test passed');
console.log(JSON.stringify(pub.json.data.rankings.map((r) => [r.rank, r.name, r.scores.total, r.firstPlaces])));
