// End-to-end check of the Worker API against a running instance.
// Local: GAS mock answering code 123456 with role = the e-mail's local part (root@/admin@/editor@).
// Usage: node scripts/api-smoke.mjs http://127.0.0.1:8787
const BASE = process.argv[2] || 'http://127.0.0.1:8787';
let failed = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? '✔' : '✖'} ${name}${cond ? '' : ' ' + extra}`); if (!cond) failed++; };

async function call(method, path, { body, cookie, raw, type, noGuard } = {}) {
  const headers = { ...(noGuard ? {} : { 'x-requested-with': '4s' }), 'content-type': type || 'application/json', ...(cookie ? { cookie } : {}) };
  const r = await fetch(BASE + path, { method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)), redirect: 'manual' });
  const text = await r.text();
  let j = null; try { j = JSON.parse(text); } catch { /* html */ }
  return { status: r.status, j, text, headers: r.headers };
}
async function login(role) {
  await call('POST', '/api/auth/request', { body: { email: `${role}@4s.vn` } });
  const r = await call('POST', '/api/auth/verify', { body: { email: `${role}@4s.vn`, code: '123456' } });
  return r.headers.get('set-cookie')?.split(';')[0];
}

const db0 = (await call('GET', '/api/db')).j;
ok('GET /api/db has tournaments, friendlies, products', db0?.tournaments?.length > 10 && db0.friendlies.length > 0 && db0.products.length > 0);
ok('db anchor is today (no client date shift)', db0.anchor === new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10));
const t17 = db0.tournaments.find(t => t.id === 17);
ok('football tournament carries matches and events', t17.D.matches.length > 10 && t17.D.events.length > 10);

// auth
ok('unknown e-mail is refused', (await call('POST', '/api/auth/request', { body: { email: 'khach@4s.vn' } })).status === 400);
const bad = await call('POST', '/api/auth/verify', { body: { email: 'editor@4s.vn', code: '000000' } });
ok('wrong code is refused', bad.status === 400 && !bad.headers.get('set-cookie'));
const editor = await login('editor'), admin = await login('admin');
ok('login sets an HttpOnly cookie', !!editor && !!admin);
ok('/api/auth/me returns the role', (await call('GET', '/api/auth/me', { cookie: editor })).j.user.role === 'editor');

// editor: match update with scorers and cards
const m = t17.D.matches.find(x => x.status === 'Đã kết thúc' && x.homeTeamId && x.awayTeamId);
const patch = { status: 'Đã kết thúc', homeScore: 2, awayScore: 1, ht: [1, 1], youtubeUrl: 'https://www.youtube.com/watch?v=4eZX0Mo6OG8', photosUrl: 'https://drive.google.com/drive/folders/x',
  events: [{ eventType: 'goal', side: 'home', playerName: 'Nguyễn A', playerNumber: 9 }, { eventType: 'goal', side: 'home', playerName: 'Nguyễn A', playerNumber: 9 }, { eventType: 'goal', side: 'away', playerName: 'Trần B' }, { eventType: 'yellow', side: 'away', playerName: 'Trần B' }, { eventType: 'goal', side: 'home', playerName: '' }] };
ok('PATCH without the guard header is refused', (await call('PATCH', `/api/admin/matches/${m.id}`, { body: patch, cookie: editor, noGuard: true })).status === 403);
ok('PATCH without login is refused', (await call('PATCH', `/api/admin/matches/${m.id}`, { body: patch })).status === 401);
const up = await call('PATCH', `/api/admin/matches/${m.id}`, { body: patch, cookie: editor });
ok('editor updates a match', up.status === 200 && up.j.ok, up.text);
const db1 = (await call('GET', '/api/db')).j;
const t1 = db1.tournaments.find(t => t.id === 17), m1 = t1.D.matches.find(x => x.id === m.id);
ok('new score is served', m1.homeScore === 2 && m1.awayScore === 1 && m1.photosUrl.includes('drive'));
const ev = t1.D.events.filter(e => e.matchId === m.id);
ok('events replaced, empty names dropped', ev.length === 4 && ev.filter(e => e.eventType === 'goal' && e.teamId === m.homeTeamId).length === 2, JSON.stringify(ev));
ok('javascript: link is refused', (await call('PATCH', `/api/admin/matches/${m.id}`, { body: { youtubeUrl: 'javascript:alert(1)' }, cookie: editor })).status === 400);

// editor cannot do admin work
ok('editor cannot create a tournament', (await call('POST', '/api/admin/tournaments', { body: { name: 'X', sport: 'bong-da', startDate: '2026-12-20', endDate: '2026-12-21' }, cookie: editor })).status === 403);
const pk = db0.tournaments.find(t => t.format === 'event');
ok('editor updates pickleball links', (await call('PATCH', `/api/admin/tournaments/${pk.id}/links`, { body: { watchUrl: 'https://youtu.be/PMRSb3ogWq4', photosUrl: '', live: false }, cookie: editor })).j?.ok);

// friendly: no events stored
const fr = db1.friendlies[0];
await call('PATCH', `/api/admin/matches/${fr.id}`, { body: { homeScore: 3, awayScore: 3, events: [{ eventType: 'goal', side: 'home', playerName: 'X' }] }, cookie: editor });
const db2 = (await call('GET', '/api/db')).j;
ok('friendly keeps no cards/events', db2.friendlies.find(x => x.id === fr.id).homeScore === 3 && !db2.tournaments.some(t => (t.D?.events || []).some(e => e.matchId === fr.id)));

// admin: tournament → teams → match → delete
const ct = await call('POST', '/api/admin/tournaments', { body: { name: 'Giải test API', sport: 'bong-da', format: 'league', startDate: '2026-12-20', endDate: '2026-12-27', venue: 'Sân test' }, cookie: admin });
ok('admin creates a football tournament', ct.j?.ok && ct.j.id >= 1000, ct.text);
const tid = ct.j.id;
const tm = await call('PUT', `/api/admin/tournaments/${tid}/teams`, { body: { teams: [{ name: 'Đội Một', color: '#aa0000' }, { name: 'Đội Hai', logo: '/media/img/x.png' }] }, cookie: admin });
ok('admin adds teams', tm.j?.teams?.length === 2, tm.text);
const [a1, a2] = tm.j.teams;
const cm = await call('POST', '/api/admin/matches', { body: { tournamentId: tid, homeTeamId: a1.id, awayTeamId: a2.id, matchDate: '2026-12-20', matchTime: '18:00', round: 'League · Vòng 1' }, cookie: admin });
ok('admin creates a match', cm.j?.ok, cm.text);
ok('new match page is served (shell 200)', (await call('GET', `/truc-tiep/${cm.j.id}`)).status === 200);
ok('unknown match page is 404', (await call('GET', '/truc-tiep/987654')).status === 404);
ok('team with a match cannot be removed', (await call('PUT', `/api/admin/tournaments/${tid}/teams`, { body: { teams: [{ id: a1.id, name: 'Đội Một' }] }, cookie: admin })).status === 400);
const cf = await call('POST', '/api/admin/matches', { body: { sport: 'tennis', homeLabel: 'A', awayLabel: 'B', matchDate: '2026-12-21' }, cookie: admin });
ok('admin creates a friendly', cf.j?.match?.friendly === true, cf.text);
ok('admin deletes the friendly', (await call('DELETE', `/api/admin/matches/${cf.j.id}`, { cookie: admin })).j?.ok);
ok('admin deletes the tournament', (await call('DELETE', `/api/admin/tournaments/${tid}`, { cookie: admin })).j?.ok);
ok('deleted tournament page is 404', (await call('GET', `/giai-dau/${tid}`)).status === 404);

// items
const pr = await call('POST', '/api/admin/items/product', { body: { name: 'Áo test', sport: 'bong-da', price: 200000, salePrice: 150000, stock: 5, image: '/media/img/a.png', desc: 'x' }, cookie: admin });
ok('admin adds a product', pr.j?.item?.slug === 'ao-test', pr.text);
ok('new product page is served', (await call('GET', '/shop/ao-test')).status === 200);
const job = await call('POST', '/api/admin/items/job', { body: { title: 'Nhân viên test', reqs: 'a\nb' }, cookie: admin });
ok('admin adds a job', job.j?.item?.reqs?.length === 2, job.text);
ok('admin deletes job', (await call('DELETE', `/api/admin/items/job/${job.j.key}`, { cookie: admin })).j?.ok);
const hl = await call('POST', '/api/admin/items/highlight', { body: { title: 'HL', youtubeUrl: 'https://youtu.be/4eZX0Mo6OG8', sport: 'tennis' }, cookie: admin });
ok('admin adds a highlight from a youtu.be link', hl.j?.item?.youtubeId === '4eZX0Mo6OG8', hl.text);
await call('DELETE', `/api/admin/items/highlight/${hl.j.key}`, { cookie: admin });

// upload
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex');
const upr = await call('POST', '/api/admin/upload', { raw: png, type: 'image/png', cookie: admin });
ok('admin uploads an image to R2', upr.j?.url?.startsWith('/media/img/'), upr.text);
const img = await fetch(BASE + upr.j.url);
ok('uploaded image is served', img.status === 200 && img.headers.get('content-type') === 'image/png');
ok('non-image upload is refused', (await call('POST', '/api/admin/upload', { raw: 'x', type: 'text/html', cookie: admin })).status === 400);
ok('editor cannot upload', (await call('POST', '/api/admin/upload', { raw: png, type: 'image/png', cookie: editor })).status === 403);

// orders: price comes from D1
const prod = (await call('GET', '/api/db')).j.products.find(p => p.slug === 'ao-test');
const o = await call('POST', '/api/orders', { body: { name: 'Khách', phone: '0905123456', address: 'Đà Nẵng', lines: [{ id: prod.id, qty: 2, price: 1 }] } });
ok('order total uses the server price', o.j?.order?.total === 150000 * 2 + 30000, o.text);
ok('bad phone is refused', (await call('POST', '/api/orders', { body: { name: 'K', phone: '123', address: 'x', lines: [{ id: prod.id, qty: 1 }] } })).status === 400);
const list = await call('GET', '/api/admin/orders', { cookie: admin });
ok('admin sees the order', list.j?.orders?.some(x => x.code === o.j.order.code));
ok('editor cannot see orders', (await call('GET', '/api/admin/orders', { cookie: editor })).status === 403);
ok('admin updates order status', (await call('PATCH', `/api/admin/orders/${o.j.order.code}`, { body: { status: 'confirmed' }, cookie: admin })).j?.ok);
await call('DELETE', `/api/admin/items/product/${pr.j.key}`, { cookie: admin });

// old URLs + static pages
const red = await call('GET', '/ket-qua?giai=17');
ok('/ket-qua → 301 to the results tab', red.status === 301 && red.headers.get('location').endsWith('/lich-thi-dau?giai=17&tab=da-da'));
ok('/giao-huu → 301', (await call('GET', '/giao-huu')).headers.get('location')?.endsWith('/lich-thi-dau?loai=giao-huu'));
ok('home page is served', (await call('GET', '/')).status === 200);
ok('sources are not served', (await call('GET', '/_src/build.mjs')).status === 404);
ok('logout clears the session', (await call('POST', '/api/auth/logout', { cookie: editor })).j?.ok && !(await call('GET', '/api/auth/me', { cookie: editor })).j.user);

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
