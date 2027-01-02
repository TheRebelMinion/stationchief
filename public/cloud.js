/* Accounts on the web site: signing in, keeping everything on the server, and playing missions together.
   The server decides who may see what (api.php). This page only shows what it was sent. */
(() => {
  const A = APP, $ = i => document.getElementById(i), { esc, put, inp, sel } = A, copy = o => JSON.parse(JSON.stringify(o)), same = (p, q) => JSON.stringify(p) === JSON.stringify(q), HERE = location.origin + location.pathname;
  let me = null, since = 0, players = {}, codes = {}, briefs = [], timer = 0, chain = Promise.resolve(), down = false, lastKey = 0;
  const base = new Map(), unsent = new Map(), stale = new Set();      // base: each record as the server last had it; unsent: saves waiting for a connection

  async function call(what, data = {}) {
    let r, x; const body = JSON.stringify(data); try { r = await fetch('api.php?a=' + what, { method: 'POST', keepalive: !!window.LEAVING && body.length < 60000, credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Station-Chief': '1' }, body }); x = await r.json(); } catch (e) { throw Object.assign(new Error('no connection'), { offline: true, say: 'No connection to the server. Try again in a moment.' }); }
    if (!r.ok) { if (x.banned) { try { localStorage.removeItem(KEEP()); } catch {} unsent.clear(); me = null; clearTimeout(timer); clearTimeout(look.t); face(); page('in', x.error); } else if (r.status === 401 && me) lost(); throw Object.assign(new Error(x.error), { say: x.error, code: r.status, offline: r.status >= 500 }); } return x;
  }

  /* ---- what changed in a record, as small steps the server can apply to whatever it has now ---- */
  const MARKS = ['id', 'name', 'k', 'key', 'what'], obj = z => z !== null && typeof z === 'object' && !Array.isArray(z), mark = z => { for (const k of MARKS) if (typeof z[k] === 'string') return z[k]; return null; };
  function diff(b, x, p = [], out = []) {
    const keys = [...new Set([...Object.keys(b), ...Object.keys(x)])].sort((u, v) => MARKS.includes(u) - MARKS.includes(v));      // a renamed thing is renamed last, so the other steps still find it
    for (const k of keys) {
      const u = b[k], v = x[k], at = [...p, k]; if (!(k in x)) { out.push({ p: at, x: 1 }); continue; } if (k in b && same(u, v)) continue;
      if (k in b && obj(u) && obj(v)) { diff(u, v, at, out); continue; }
      if (Array.isArray(u) && Array.isArray(v)) {
        if (v.length > u.length && same(u, v.slice(0, u.length))) { out.push({ p: at, a: v.slice(u.length) }); continue; }
        if (u.length === v.length && u.every(obj) && v.every(obj)) { u.forEach((z, i) => { if (!same(z, v[i])) diff(z, v[i], [...at, [i, mark(z)]], out); }); continue; }
      } out.push({ p: at, v });
    } return out;
  }

  /* ---- saving ---- */
  const KEEP = () => 'unsent-' + me.id, hold = () => { try { unsent.size ? localStorage.setItem(KEEP(), JSON.stringify([...unsent.values()])) : localStorage.removeItem(KEEP()); } catch {} };
  const store = {
    where: 'your account',
    async set(x) {
      if (x.kind === 'mission' && x.guest) return; x = copy(x); const m = base.get(x.id), late = () => { if (stale.delete(x.id)) { since = 0; soon(300); } };
      let steps = m && diff(m.doc, x); if (m && !steps.length) { unsent.delete(x.id); hold(); late(); return; }
      if (window.LEAVING) { unsent.set(x.id, x); hold(); }      // the page is closing: kept on this device too, until the next visit confirms it
      try {
        const r = await call('save', m ? { id: x.id, steps, base: m.rev } : { id: x.id, doc: x }); base.set(x.id, { rev: r.rev, who: m?.who, doc: r.doc ? tidy(r.doc, m?.who) || x : x }); unsent.delete(x.id); hold(); stale.delete(x.id);
        if (r.rev === since + 1) since = r.rev; if (r.doc && !same(base.get(x.id).doc, x)) setTimeout(show); online();
      } catch (e) {
        if (e.offline || e.code === 401 || e.code === 429) { unsent.set(x.id, x); hold(); offline(); e.say = e.code === 401 ? e.say : 'No connection. Your changes are on screen and will be saved when it is back.'; }
        else if (e.code === 410 || m?.who) { base.delete(x.id); since = 0; soon(300); } throw e;
      }
    },
    async del(id) { await call('del', { id }); base.delete(id); unsent.delete(id); hold(); },
  };
  function offline() { if (down) return; down = true; clearTimeout(offline.t); offline.t = setTimeout(retry, 5000); }
  function online() { if (down) { down = false; if (!unsent.size) A.say('Saved'); } }
  async function retry() { down = false; for (const x of [...unsent.values()]) { try { await store.set(x); } catch (e) { if (e.offline || e.code === 401) return; unsent.delete(x.id); hold(); A.say(e.say || 'A change could not be saved.'); } } if (!unsent.size) A.say('Saved'); soon(0); }
  addEventListener('online', () => { if (me && unsent.size) retry(); });

  /* ---- hearing about other people's changes ---- */
  const typing = () => { const e = document.activeElement; return Date.now() - lastKey < 2500 && e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName); };
  for (const k of ['input', 'pointerdown', 'keydown']) document.addEventListener(k, e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) lastKey = Date.now(); }, true);
  /* Records other people may have written are made harmless first; one the page could not show is left out. */
  const tidy = (d, who) => who ? A.sane(d) : d.rolls ? A.tame(d) : d;
  function soon(ms) { clearTimeout(timer); timer = setTimeout(sync, ms); }
  const sync = () => chain = chain.then(async () => {
    if (!me) return; if (typing()) return soon(800);
    const r = await call('sync', { since }), news = [], busy = new Set([...A.waiting(), ...unsent.keys()]), had = JSON.stringify([players, codes, briefs, me]); let fresh = r.docs.length > 0, bad = 0; since = r.rev;
    for (const d of r.docs) {
      const doc = tidy(d.doc, d.who); if (!doc) { bad++; continue; } if ('was' in d) news.push([d.was ? A.tame(d.was) : null, doc]);
      if (base.has(d.id) && busy.has(d.id)) { stale.add(d.id); continue; } base.set(d.id, { rev: d.rev, doc, who: d.who });
    }
    const ids = new Set(r.ids); for (const i of [...base.keys()]) if (!ids.has(i) && !unsent.has(i)) { base.delete(i); fresh = true; } if (!bad && !sync.full && r.ids.some(i => !base.has(i) && !busy.has(i))) { sync.full = true; since = 0; soon(0); } else sync.full = false;
    if (r.now) { const d = r.now - Date.now(); if (skew === null || Math.abs(d - skew) > 1500) skew = d; } me = r.me; players = r.players; codes = r.codes; briefs = r.briefs.map(b => A.tame(b)); face(); if (fresh || news.length || r.news.length || had !== JSON.stringify([players, codes, briefs, me])) show(news, r.news); turnBar(); if (peek) repeek(); clearTimeout(look.t); look.t = setTimeout(look, every()); if (bad) A.say('One player\u2019s agent is damaged and could not be shown.');
  }).catch(e => { console.error(e); if (me) soon(e.code === 429 ? 60000 : 15000); });
  function show(news = [], texts = []) {
    const e = document.activeElement, id = e?.id, box = e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && !/checkbox|radio|file/.test(e.type), v = box && e.value !== e.defaultValue ? e.value : null, pos = box ? [e.selectionStart, e.selectionEnd] : null;
    A.takeIn([...[...base.values()].map(z => z.doc), ...unsent.values(), ...briefs].map(copy), store);
    for (const [was, doc] of news) { if (was) OPLOG.know(was); else OPLOG.unsee(doc.id); OPLOG.see(doc); } for (const n of texts) OPLOG.note(n.mid, 'roster', n.text); if (news.length || texts.length) A.draw();
    const f = id && $(id); if (f && document.activeElement !== f && !document.querySelector('dialog[open]')?.contains(document.activeElement)) { f.focus({ preventScroll: true }); if (v !== null) f.value = v; if (pos && pos[0] !== null) try { f.setSelectionRange(...pos); } catch {} } else if (f && v !== null && f !== e) f.value = v;
  }
  let skew = null;                                          // how far this device's clock is from the server's, so that timers end together
  const every = () => inFight().length ? 2000 : together() ? 4000 : 30000;
  const together = () => briefs.length || Object.values(players).some(l => l.length) || Object.keys(codes).length;
  /* A tiny file says when there is anything new, so the server is only asked when there is. */
  async function look() {
    clearTimeout(look.t); if (!me) return;
    if (!document.hidden || inFight().length) { try { const r = await fetch(`../stationchief-live/${me.live}.txt?${Date.now()}`, { cache: 'no-store', credentials: 'omit' }); if (!r.ok) throw 0; if (+(await r.text()) > since) sync(); } catch { if (Date.now() - (look.last || 0) > 25000) { look.last = Date.now(); sync(); } } }
    look.t = setTimeout(look, every());
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && me) look(); });

  /* ---- coming and going ---- */
  const flag = v => { try { v ? localStorage.setItem('account', '1') : localStorage.removeItem('account'); } catch {} };
  const leave = () => { for (const k of ['agent-draft', 'mission-tab', 'mission-hq', 'folded-men', 'account']) try { localStorage.removeItem(k); } catch {} location.replace(HERE); };      // nothing of the account stays on this device
  function lost() { me = null; clearTimeout(timer); A.say('You were signed out.'); page('in', 'You were signed out. Sign in again to carry on; changes made just now are kept on this device until you do.'); }
  let invite = '', token = '';
  function hash() { const h = new URLSearchParams(location.hash.slice(1)); if (h.has('join')) invite = h.get('join').slice(0, 20); if (h.has('reset')) token = h.get('reset').slice(0, 100); if (invite || token) history.replaceState(null, '', HERE); }
  async function start() {
    hash(); let r; for (;;) { try { r = await call('me'); break; } catch (e) { let was; try { was = localStorage.getItem('account'); } catch {} if (!was) { face(); return false; } $('files').innerHTML = '<p>The server could not be reached. Trying again\u2026</p>'; await new Promise(ok => setTimeout(ok, 4000)); } }
    me = r.me; face(); flag(!!me); try { count(); } catch (e) { console.error(e); } if (!me) { if (token) page('reset'); else if (invite) page('up'); return false; }
    try { for (const x of JSON.parse(localStorage.getItem(KEEP()) || '[]')) unsent.set(x.id, x); } catch {}
    while (!base.ready) { const err = await sync().then(() => since > 0); if (err) break; await new Promise(ok => setTimeout(ok, 3000)); } base.ready = true;
    $('guest').hidden = true; if (!base.size && !briefs.length) show(); if (unsent.size) retry(); look(); if (token) page('reset'); else if (invite) join(invite); else if (A.onDevice().length && !flagged('kept-here')) page('move'); return true;
  }
  const flagged = k => { try { return localStorage.getItem(k); } catch { return ''; } };

  /* ---- the account window ---- */
  const field = (id, t, type, auto, x = '') => `<div><label for="${id}">${t}</label><input id="${id}" name="${id}" type="${type}" autocomplete="${auto}" required ${x}></div>`, go = (t, more = '') => `<p class="warn" role="alert" id="acsay"></p><div class="row"><button class="main" type="submit">${t}</button>${more}<button type="button" data-ac="shut">${me ? 'Close' : 'Not now'}</button></div>`;
  const link = (k, t) => `<button type="button" class="aclink" data-ac="${k}">${t}</button>`;
  const shown = c => `${c.slice(0, 5)}-${c.slice(5)}`, letter = (x, c) => `Join my Top Secret mission \u201c${x.name}\u201d on Station Chief:\n${HERE}#join=${c}\n\nIf it asks for an invite code, use ${shown(c)}.`;
  const PAGES = {
    inv: () => { const x = A.theMission(), c = codes[x.id]; return [`Invite players to ${esc(x.name)}`, `<p>Send this link to your players. They create an account or sign in, and they are on the mission.</p><label for="ac-link">Invite link</label><input id="ac-link" readonly value="${esc(`${HERE}#join=${c}`)}"><p class="accode">Invite code <b class="v">${shown(c)}</b></p><p class="dim">Anyone with the link or code can join as a player. They see only what you share. To change or turn off the code, go to Players on the mission page.</p><p role="status" id="acsay"></p><div class="row"><button type="button" class="main" data-ac="invlink">Copy link</button><a class="acmail" href="mailto:?subject=${encodeURIComponent('Join my mission: ' + x.name)}&body=${encodeURIComponent(letter(x, c))}">Email the invite</a>${navigator.share ? '<button type="button" data-ac="invsend">Share</button>' : ''}<button type="button" data-ac="shut">Close</button></div>`]; },
    in: () => ['Sign in', `${field('ac-email', 'Email', 'email', 'username')}${field('ac-pass', 'Password', 'password', 'current-password')}${go('Sign in')}<p>${link('up', 'Create an account')} ${link('forgot', 'Forgot your password?')}</p>`],
    up: () => ['Create an account', `<p class="dim">${invite ? 'You were invited to a mission. Create an account to join it, or sign in if you have one.' : 'An account keeps your agents and missions on the web site, so you can use them on any device and play missions with others.'} Accounts that try to attack the site are suspended.</p>${field('ac-name', 'Name other players see', 'text', 'nickname', 'maxlength="40"')}${field('ac-email', 'Email, used only to sign in and reset your password', 'email', 'username')}${field('ac-pass', 'Password, at least 8 characters', 'password', 'new-password', 'minlength="8"')}${go('Create account')}<p>${link('in', 'I already have an account')}</p>`],
    forgot: () => ['Reset your password', `<p class="dim">We will email you a link that works for one hour.</p>${field('ac-email', 'Email', 'email', 'username')}${go('Send the link')}<p>${link('in', 'Back to sign in')}</p>`],
    reset: () => ['Choose a new password', `${field('ac-pass', 'New password, at least 8 characters', 'password', 'new-password', 'minlength="8"')}${go('Save and sign in')}`],
    join: () => ['Join a mission', `<p class="dim">Your Admin can give you an invite code. You will see the mission\u2019s briefing and anything the Admin shares, and the Admin will see the agents you bring to it.</p>${field('ac-code', 'Invite code', 'text', 'off', 'maxlength="20" autocapitalize="characters" spellcheck="false"')}${go('Join')}`],
    move: () => { const l = A.onDevice(); return ['Move what is on this device', `<p>This device holds ${esc(A.kinds(l))} from before you signed in. Move ${l.length === 1 ? 'it' : 'them'} into your account?</p>${go('Move into my account', '<button type="button" data-ac="keephere">Leave on this device</button>')}`]; },
    you: () => ['Your account', `<p>Signed in as <b>${esc(me.name)}</b><br><span class="dim">${esc(me.email)}</span></p><div class="row"><button type="button" class="main" data-ac="out">Sign out</button><button type="button" data-ac="join">Join a mission</button>${A.onDevice().length ? '<button type="button" data-ac="move">Move what is on this device</button>' : ''}</div><p class="acmore">${link('name', 'Change your name')} ${link('pass', 'Change your password')} ${link('close', 'Delete your account')}</p>${me.owner ? `<p>${link('news', 'Memo From the Director')} ${link('bugs', me.bugs ? `Bugs and ideas (${me.bugs} open)` : 'Bugs and ideas')} ${link('usage', 'Site usage')} ${link('site', 'Manage site accounts')} <span class="dim">You are the site owner.</span></p>` : ''}<p class="warn" role="alert" id="acsay"></p><div class="row"><button type="button" data-ac="shut">Close</button></div>`],
    name: () => ['Change your name', `${field('ac-name', 'Name other players see', 'text', 'nickname', `maxlength="40" value="${esc(me.name)}"`)}${go('Save')}`],
    pass: () => ['Change your password', `<input type="text" autocomplete="username" value="${esc(me.email)}" hidden>${field('ac-old', 'Current password', 'password', 'current-password')}${field('ac-pass', 'New password, at least 8 characters', 'password', 'new-password', 'minlength="8"')}${go('Save')}`],
    close: () => ['Delete your account', `<p><b>This deletes your account and every agent, henchmen list and mission in it. It cannot be undone.</b> Players on your missions keep their own agents. The server\u2019s own spare copies are erased within a week. Save a backup first if you want a copy.</p>${field('ac-pass', 'Type your password to confirm', 'password', 'current-password')}${go('Delete everything')}`],
  };
  /* the site owner's usage counts */
  let use = null, span = 30;
  PAGES.usage = () => {
    const days = [], d0 = new Date(use.today + 'T12:00:00Z'); for (let i = span - 1; i >= 0; i--) days.push(new Date(d0 - i * 864e5).toISOString().slice(0, 10));
    const get = (d, k) => use.days[d]?.[k] || 0, sum = (k, l = days) => l.reduce((t, d) => t + get(d, k), 0), news = days.reduce((t, d) => t + (use.new[d] || 0), 0), most = Math.max(1, ...days.map(d => get(d, 'people'))), nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    const table = (title, pre, names) => { const m = {}; for (const d of days) for (const k in use.days[d] || {}) if (k.startsWith(pre)) { const z = k.slice(pre.length); m[z] = (m[z] || 0) + use.days[d][k]; } const l = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12); return l.length ? `<div><h3>${title}</h3><dl>${l.map(([k, n]) => `<div><dt>${esc(names?.[k] || k)}</dt><dd>${n}</dd></div>`).join('')}</dl></div>` : ''; };
    return ['Site usage', `<p class="dim">Only you can see this. Your own visits and known search robots are left out.${use.since ? ` Counting began ${nice(use.since)}.` : ''}</p><div class="row" role="group" aria-label="Period">${[7, 30, 90].map(n => `<button type="button" data-ac="span" data-n="${n}" aria-pressed="${span === n}">${n} days</button>`).join('')}</div>
      <div class="ustat"><p><b>${sum('people', [use.today])}</b> today</p><p><b>${sum('people')}</b> daily visitors, added up</p><p><b>${sum('visits')}</b> page opens</p><p><b>${news}</b> new ${news === 1 ? 'account' : 'accounts'}</p></div>
      <h3>Visitors each day</h3><div class="ubars" role="img" aria-label="${esc(`Visitors each day, ${nice(days[0])} to ${nice(use.today)}. Busiest day: ${most === 1 && !sum('people') ? 0 : most}.`)}">${days.map(d => `<i title="${esc(`${nice(d)}: ${pl(get(d, 'people'), 'visitor', 'visitors')}, ${pl(get(d, 'visits'), 'page open', 'page opens')}`)}"><b style="height:${get(d, 'people') / most * 100}%"></b></i>`).join('')}</div><p class="uends dim"><span>${nice(days[0])}</span><span>${sum('people') ? `Busiest day: ${most}` : 'No visitors counted yet'}</span><span>Today</span></p>
      <div class="utabs">${table('Where they came from', 'from:', { direct: 'Typed the address or unknown', other: 'Other sites' })}${table('Games used', 'game:', { o: 'Original', c: 'Original + Companion', s: 'Top Secret/S.I.', n: 'New World Order' })}${table('What they did', 'do:', { ops: 'Opened the Ops Center', hench: 'Created henchmen', vill: 'Opened Villains', help: 'Opened Help', sample: 'Tried the sample mission', roll: 'Rolled an agent', store: 'Stored an agent', fight: 'Started an encounter', list: 'Opened a weapon or gear list', dossier: 'Opened a dossier' })}${table('Device', 'on:', { computer: 'Computer', phone: 'Phone', tablet: 'Tablet' })}${table('Signed in', 'who:', { in: 'Signed in', out: 'Not signed in' })}</div>
      <p class="dim">Someone who comes back on another day counts again. Actions count once per page open.</p><p class="warn" role="alert" id="acsay"></p><div class="row"><button type="button" data-ac="usage">Refresh</button><button type="button" data-ac="open">Back</button></div>`];
  };
  const tally = async () => { use = await call('usage'); page('usage'); };

  /* counting this visit: never the owner's, and nothing that says who it is */
  function count() {
    const MINE = 'station-chief-owner'; try { if (me?.owner) localStorage.setItem(MINE, '1'); if (localStorage.getItem(MINE)) return; } catch {} if (navigator.webdriver && !window.COUNT_TESTS) return;
    let from = ''; try { from = document.referrer ? new URL(document.referrer).hostname : ''; if (from === location.hostname) from = ''; } catch {} const did = new Set(); let wait = [], timer = 0; const off = () => { try { return !!localStorage.getItem(MINE); } catch { return false; } };
    const send = x => { if (off()) return; fetch('api.php?a=seen', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'X-Station-Chief': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(x) }).catch(() => {}); }, flush = () => { clearTimeout(timer); timer = 0; if (wait.length) send({ did: wait.splice(0) }); };
    const note = k => { if (did.has(k)) return; did.add(k); wait.push(k); timer ||= setTimeout(flush, 4000); };
    send({ first: true, from }); addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    const WHAT = [['#toops', 'ops'], ['#tohench, #smake', 'hench'], ['#tovill', 'vill'], ['#helpbtn', 'help'], ['#w-load', 'sample'], ['#new, [data-cl=roll]', 'roll'], ['#keep', 'store'], ['#phase', 'fight'], ['[data-pick]', 'list'], ['#print', 'dossier']];
    document.addEventListener('click', e => { const t = e.target; if (!t.closest || t.closest('#acct, #acbar')) return; for (const [s, k] of WHAT) if (t.closest(s)) note('do:' + k); setTimeout(game, 50); }, true); document.addEventListener('change', () => setTimeout(game, 50), true);
    const game = () => { const c = document.documentElement.classList; if (c.contains('hq')) return; const v = $('rules')?.value; if (/^[ocsn]$/.test(v)) note('game:' + v); };
  }

  /* the site owner's list of accounts */
  let site = null, sure = 0; const when = t => t ? new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'never';
  PAGES.site = () => ['Site accounts', `<p>${site.all} ${site.all === 1 ? 'account' : 'accounts'}. ${site.week} used in the last week, ${site.day} in the last day.</p><div class="aclist">${site.list.map(u => `<div class="hqline"><div><b>${esc(u.name)}</b> <span class="dim">${esc(u.email)}</span><br><span class="dim">${u.agents} ${u.agents === 1 ? 'agent' : 'agents'}. Joined ${when(u.made)}, last here ${when(u.last)}.</span>${u.banned ? `<br><span class="warn">Suspended ${when(u.banned)}. ${esc(u.why)}</span>` : ''}</div>${u.id === me.id ? '' : u.banned ? `<button type="button" data-ac="unban" data-who="${u.id}">Restore</button>` : `<button type="button" data-ac="ban" data-who="${u.id}">${sure === u.id ? 'Suspend now?' : 'Suspend'}</button>`}</div>`).join('')}</div><p class="warn" role="alert" id="acsay"></p><div class="row"><button type="button" data-ac="open">Back</button></div>`];
  /* the site owner's list of bug reports */
  let bugs = null, gone = 0, pickSort = ''; const agent = b => { const s = b.browser, w = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /Firefox\//.test(s) ? 'Firefox' : /Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : 'Unknown browser', o = /iPhone/.test(s) ? 'iPhone' : /iPad/.test(s) ? 'iPad' : /Android/.test(s) ? 'Android' : /Mac OS/.test(s) ? 'Mac' : /Windows/.test(s) ? 'Windows' : /Linux/.test(s) ? 'Linux' : ''; return o ? `${w} on ${o}` : w; };
  PAGES.bugs = () => { const n = bugs.filter(b => !b.done).length; const S = { bug: 'Bug', idea: 'Feature request', note: 'Feedback' }, shown = bugs.filter(b => !pickSort || b.sort === pickSort); return ['Bugs and ideas', `<p>${bugs.length ? `${n} open, ${bugs.length - n} done.` : 'Nothing yet.'}</p>${new Set(bugs.map(b => b.sort)).size > 1 || pickSort ? `<div class="row" role="group" aria-label="Show">${[['', 'All'], ['bug', 'Bugs'], ['idea', 'Requests'], ['note', 'Feedback']].map(([k, t]) => `<button type="button" data-ac="bugsort" data-n="${k}" aria-pressed="${pickSort === k}">${t} (${bugs.filter(b => !b.done && (!k || b.sort === k)).length})</button>`).join('')}</div>` : ''}<div class="aclist buglist">${shown.map(b => `<div class="bug${b.done ? ' done' : ''}"><p><b class="bugtag t-${esc(b.sort)}">${S[b.sort] || 'Bug'}</b></p><p class="bugtext">${esc(b.text)}</p><p class="dim">${[when(b.t), b.page, b.rules && ({ o: 'Original', c: 'Companion', s: 'S.I.', n: 'New World Order' }[b.rules] || b.rules), b.version && 'version ' + b.version, b.source, agent(b)].filter(Boolean).map(esc).join(', ')}${b.who ? `<br>From ${esc(b.who)}` : ''}${b.errors ? `<br>Errors: ${esc(b.errors)}` : ''}</p><div class="row">${b.mail ? `<a class="acmail" href="mailto:${encodeURIComponent(b.mail)}?subject=${encodeURIComponent('Your message about Station Chief')}">Reply to ${esc(b.mail)}</a>` : ''}<button type="button" data-ac="${b.done ? 'bugopen' : 'bugdone'}" data-who="${b.id}">${b.done ? 'Reopen' : 'Mark done'}</button><button type="button" data-ac="bugdrop" data-who="${b.id}">${gone === b.id ? 'Delete for good?' : 'Delete'}</button></div></div>`).join('')}</div><p class="warn" role="alert" id="acsay"></p><div class="row"><button type="button" data-ac="open">Back</button></div>`]; };
  const bugwork = async (x = {}) => { const top = $('acbody').querySelector('.buglist')?.scrollTop || 0, r = await call('bugs', x); bugs = r.list; me = r.me; face(); page('bugs'); $('acbody').querySelector('.buglist').scrollTop = top; };
  const roll = async () => { site = await call('accounts'); page('site'); };
  let on = 'in';
  function page(k, say = '') { on = k; const keep = $('ac-email')?.value, [h, html] = PAGES[k](); $('acbody').innerHTML = `<h2 id="ach">${h}</h2><form id="acform">${html}</form>`; if (keep && $('ac-email')) $('ac-email').value = keep; if (k === 'join' && invite) $('ac-code').value = invite; if ($('acsay')) $('acsay').textContent = say; if (!$('acct').open) $('acct').showModal(); $('acform').querySelector('input:not([hidden]),button')?.focus(); }
  const val = i => $(i)?.value ?? '';
  const SEND = {
    in: async () => { await call('login', { email: val('ac-email'), password: val('ac-pass') }); arrive(); }, up: async () => { await call('signup', { name: val('ac-name'), email: val('ac-email'), password: val('ac-pass') }); arrive(); },
    forgot: async () => { await call('forgot', { email: val('ac-email') }); page('in', 'If there is an account with that email, a link is on its way. Check the junk folder too.'); }, reset: async () => { await call('reset', { token, password: val('ac-pass') }); token = ''; arrive(); },
    join: () => join(val('ac-code')), name: async () => { me = (await call('rename', { name: val('ac-name') })).me; face(); page('you', 'Your name was changed.'); }, pass: async () => { await call('password', { old: val('ac-old'), password: val('ac-pass') }); page('you', 'Your password was changed. Other devices were signed out.'); },
    close: async () => { await call('close', { password: val('ac-pass') }); try { localStorage.removeItem(KEEP()); } catch {} leave(); },
    move: async () => { const l = A.onDevice(), ok = []; let bad = 0; for (const x of l) { if (base.has(x.id)) { ok.push(x.id); continue; } try { await call('save', { id: x.id, doc: x }); ok.push(x.id); } catch (e) { if (e.offline) throw e; bad++; } } A.clearDevice(ok); since = 0; await sync(); if (bad) page('you', `${bad} could not be moved and ${bad === 1 ? 'is' : 'are'} still on this device.`); else { $('acct').close(); A.say(`Moved ${A.kinds(l)} into your account.`); } },
  };
  function arrive() { flag(true); try { for (const k of ['mission-tab', 'mission-hq']) localStorage.removeItem(k); } catch {} location.replace(HERE + (invite ? '#join=' + encodeURIComponent(invite) : '')); if (invite) location.reload(); }
  async function join(code) { invite = ''; try { const r = await call('join', { code }); await sync(); if ($('acct').open) $('acct').close(); A.enter(r.mission); A.say('You joined the mission.'); } catch (e) { invite = code; page('join', e.say || 'That did not work. Try again.'); invite = ''; } }
  const CLICK = { invlink: async () => { const i = $('ac-link'); i.select(); try { await navigator.clipboard.writeText(i.value); $('acsay').textContent = 'The link was copied.'; } catch { $('acsay').textContent = 'The link is selected. Copy it from the box above.'; } }, invsend: async () => { const x = A.theMission(); try { await navigator.share({ title: 'Station Chief', text: letter(x, codes[x.id]) }); } catch (e) { if (e.name !== 'AbortError') throw e; } }, usage: tally, news: () => { $('acct').close(); document.querySelector('#fnews [data-news]').click(); }, bugsort: b => { pickSort = b.dataset.n; gone = 0; page('bugs'); }, bugs: () => { gone = 0; pickSort = ''; return bugwork(); }, bugdone: b => bugwork({ id: +b.dataset.who, do: 'done' }), bugopen: b => bugwork({ id: +b.dataset.who, do: 'open' }), bugdrop: async b => { const i = +b.dataset.who; if (gone !== i) { gone = i; const t = $('acbody').querySelector('.buglist').scrollTop; page('bugs'); $('acbody').querySelector('.buglist').scrollTop = t; return; } gone = 0; await bugwork({ id: i, do: 'drop' }); }, span: b => { span = +b.dataset.n; page('usage'); }, site: () => { sure = 0; return roll(); }, ban: async b => { const i = +b.dataset.who; if (sure !== i) { sure = i; const top = $('acbody').querySelector('.aclist').scrollTop; page('site'); $('acbody').querySelector('.aclist').scrollTop = top; return; } sure = 0; await call('suspend', { id: i }); await roll(); }, unban: async b => { await call('restore', { id: +b.dataset.who }); await roll(); }, shut: () => { invite = token = ''; $('acct').close(); }, keephere: () => { try { localStorage.setItem('kept-here', '1'); } catch {} $('acct').close(); },
    out: async () => { if (A.waiting().length || unsent.size) { A.saveOpen(); await new Promise(ok => setTimeout(ok, 1200)); if (unsent.size) { $('acsay').textContent = 'Some changes are not saved yet, because the server cannot be reached. Try again in a moment.'; return; } } await call('logout'); me = null; leave(); } };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-ac]'); if (!b) return; e.stopImmediatePropagation(); const k = b.dataset.ac; if (CLICK[k]) Promise.resolve(CLICK[k](b)).catch(x => { if ($('acsay')) $('acsay').textContent = x.say || 'That did not work. Try again.'; }); else page(k === 'open' ? me ? 'you' : 'in' : k); }, true);
  document.addEventListener('submit', async e => { if (e.target.id !== 'acform') return; e.preventDefault(); const b = e.target.querySelector('[type=submit]'); if (b.disabled) return; b.disabled = true; $('acsay').textContent = ''; try { await SEND[on](); } catch (x) { console.error(x); if ($('acsay')) $('acsay').textContent = x.say || 'That did not work. Try again.'; } b.disabled = false; });
  $('acct').addEventListener('change', e => e.stopPropagation());
  function face() { $('acbtn').textContent = me ? `Account: ${me.name}${me.bugs ? ` (${me.bugs})` : ''}` : 'Sign in'; $('acnew').hidden = !!me; if (!me) $('guest').innerHTML = 'You are not signed in, so what you store is kept in this browser only. Sign in to keep it in an account and play missions with others.'; }

  /* ---- a mission, from each side ---- */
  let kick = 0, told = '', peek = null;                      // peek: the mission as players get it, while its Admin is looking at it that way
  async function peekAt(from) { const x = A.theMission(); if (!x || x.guest) return; await A.flush(); const r = await call('preview', { mission: x.id }); peek = { id: x.id, from, b: A.tame(r.brief) }; told = ''; A.draw(); if (from === 'page') { scrollTo(0, 0); $('pkback')?.focus({ preventScroll: true }); } }
  function unpeek() { if (!peek) return; const page = peek.from === 'page'; peek = null; A.draw(); if (page) $('hqhead')?.focus({ preventScroll: true }); }
  const peeking = () => peek && A.theMission()?.id === peek.id ? peek : null;
  async function repeek() { const p = peeking(); if (!p) return; try { const r = await call('preview', { mission: p.id }); if (peek === p) { p.b = A.tame(r.brief); A.draw(); } } catch (e) { console.error(e); } }
  function draw(x) {
    if (peek && peek.id !== x.id) peek = null; const pk = peek?.from === 'page'; $('brief').hidden = !x.guest && !pk; $('hqgrid').hidden = !!x.guest || pk; $('hqplay').hidden = $('hqmaps').hidden = !me; if (x.guest || pk) { briefing(pk ? peek.b : x, pk); return true; } if (!me) return false;
    const l = players[x.id] || [], c = codes[x.id], pretty = c ? `${c.slice(0, 5)}-${c.slice(5)}` : '';
    put('hq-play', `<p>Players see this mission\u2019s name, date, place and team, the objectives and items marked \u201cPlayers know,\u201d and their own agents. During a fight they can follow whose turn it is. Everything else on this page is yours alone.</p><div class="row"><button data-cl="peek">See it as players do</button></div>${l.length ? l.map(p => { const mine = A.people().filter(z => A.onMission(z) === x.id && z.id.startsWith(`x${p.id}_`)).map(z => esc(A.label(z))); return `<div class="hqline"><div><b>${esc(p.name)}</b><br><span class="dim">${mine.length ? mine.join(', ') : 'No agent on this mission yet'}</span></div><button data-cl="kick|${p.id}" id="cl-kick-${p.id}">${kick === p.id ? 'Remove for good?' : 'Remove'}</button></div>`; }).join('') : '<p class="dim">No players have joined yet.</p>'}
      ${c ? `<p class="accode">Invite code <b class="v">${pretty}</b></p><p class="dim">Anyone with this code can join as a player.</p><div class="row"><button class="main" data-cl="link">Copy invite link</button><button data-cl="code">Copy code</button><button data-cl="fresh">Make a new code</button><button data-cl="off">Turn the code off</button></div>` : `<div class="row"><button class="main" data-cl="fresh">Create an invite code</button></div>`}<p role="status">${esc(told)}</p>`); MAPS.draw(x);
    return false;
  }
  /* ---- a fight, as a player sees it: only what the server sent, which never includes anyone the Admin keeps hidden ---- */
  const myTurn = x => { const w = x?.fight?.who[x.fight.now]; return w?.mine && A.saved()[w.mine] ? w : null; }, inFight = () => briefs.filter(x => x.fight && x.fight.who.some(w => w.mine && A.saved()[w.mine]));
  const acting = F => F.now < 0 ? 'The Admin is acting' : `Acting now: ${esc(F.who[F.now].name)}`;
  function wait(F) {                                        // who goes before this player's next turn, as far as a player can know
    const n = F.who.length; if (!n || F.now < 0) return ''; let last = F.who[F.now]; for (let i = 1; i <= n; i++) { const w = F.who[(F.now + i) % n]; if (w.down) continue; if (w.mine) return i === n ? '' : `${esc(w.name)} acts after ${esc(last.name)}.`; last = w; } return '';
  }
  function fightFor(x, here, life, pk) {
    const F = x.fight; if (!F) return ''; const mine = F.who.filter(w => w.mine).map(w => here.find(p => p.id === w.mine)).filter(Boolean), t = myTurn(x), guns = p => p.arms.length ? p.arms.map(g => `${esc(g.name)}${g.left === null || g.left === undefined ? '' : `, <b class="v">${g.left}</b> left`}`).join('<br>') : 'Unarmed';
    return `<section class="sheet wide fplay${t ? ' mine' : ''}" id="brfight"><div class="fhead"><h2>Fight</h2><p>Round <b class="v">${F.round}</b></p></div><p class="fnow" role="status">${t ? `Your turn: <b>${esc(t.name)}</b>` : acting(F)}</p>${t ? '' : `<p class="dim">${wait(F)}</p>`}
      <div class="fcols"><ol class="forder">${F.who.map((w, i) => `<li class="${[i === F.now && 'now', w.down && 'out', w.mine && 'you'].filter(Boolean).join(' ')}"${i === F.now ? ' aria-current="true"' : ''}><span>${esc(w.name)}</span>${w.mine ? '<span class="ftag">Yours</span>' : ''}${w.down ? '<span class="warn">Down</span>' : ''}</li>`).join('')}</ol>
      <div>${mine.length ? mine.map(p => `<article class="fme"><h3>${esc(p.name)}</h3><p>${life(p)}${p.down ? ` <span class="warn">${esc(p.down)}</span>` : ''}</p><p class="dim">${guns(p)}</p><button data-cl="sheet|${p.id}">Open sheet</button></article>`).join('') : `<p class="dim">${pk ? 'Each player sees their own agents in the fight here.' : 'None of your agents is in this fight.'}</p>`}</div></div></section>`;
  }
  /* on any other page during a fight, one line at the bottom says whose turn it is */
  const bar = document.createElement('button'); bar.id = 'fbar'; bar.type = 'button'; bar.hidden = true; document.body.append(bar); bar.addEventListener('click', () => { if (bar.dataset.m) { A.enter(bar.dataset.m); turnBar(); } });
  let rang = '', title = document.title;
  function turnBar() {
    const l = me ? inFight() : [], x = l.find(myTurn) || l[0], at = A.theMission(), c = document.documentElement.classList, here = x && at?.id === x.id && c.contains('hq') && !c.contains('lobby'); bar.hidden = !x || here; document.documentElement.classList.toggle('fbarred', !bar.hidden);
    if (x) { const t = myTurn(x), h = `<span>${t ? `<b>Your turn: ${esc(t.name)}</b>` : acting(x.fight)}</span><span>${esc(x.name)}, round ${x.fight.round}</span>`; bar.dataset.m = x.id; bar.classList.toggle('mine', !!t); if (bar.innerHTML !== h) bar.innerHTML = h; }
    const t = x && myTurn(x), key = t ? `${x.id}:${x.fight.round}:${x.fight.now}` : ''; if (key && key !== rang) { try { navigator.vibrate?.(200); } catch {} if (document.hidden) document.title = `Your turn: ${t.name}`; } rang = key; if (!key || !document.hidden) document.title = title;
  }
  document.addEventListener('click', () => setTimeout(turnBar), true); document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = title; });
  function briefing(x, pk) {
    const mine = A.people().filter(z => !owner(z.id)), here = mine.filter(z => A.onMission(z) === x.id).map(A.facts), free = mine.filter(z => A.onMission(z) !== x.id && z.player !== false && (!x.rules || A.ruleOf(z) === x.rules)), rules = A.missionRules().find(z => z[0] === x.rules)?.[1].replace(/,.*/, ''), st = { go: 'Under way', done: 'Completed', fail: 'Failed', hold: 'On hold' }[x.status] || 'Planning', br = t => TABLES.html(t, t => esc(t).replace(/\n/g, '<br>'));
    const life = p => p.game === 's' ? p.hurts.map(esc).join(', ') || 'Unhurt' : `${p.game === 'n' ? 'Hit points' : 'Life'} <b class="v">${Math.max(0, p.left)}</b> of ${p.max}`, KINDS = ['Person', 'Place', 'Clue', 'Item', 'Event'];
    put('brief', `${pk ? '<div class="pkbar wide"><p>This is what your players see.</p><button id="pkback" data-cl="unpeek">Back to my view</button></div>' : ''}<section class="sheet wide"><h2 id="brhead">${esc(x.name)}</h2><p>${[st, x.when && esc(x.when), x.place && esc(x.place)].filter(Boolean).join('. ')}.</p><p class="dim">Run by ${esc(x.by)}${rules ? `, using ${rules} rules` : ''}. This page updates by itself when the Admin shares something.</p>${x.notes ? `<h3>Briefing</h3><p>${br(x.notes)}</p>` : ''}</section>
      ${CLOCKS.guest(x)}${fightFor(x, here, life, pk)}<section class="sheet wide"><h2>Your agents</h2>${pk ? '<p class="dim">Each player sees their own agents here, and can bring one or roll a new one.</p>' : `${here.length ? here.map(p => `<article class="hqman${p.down ? ' out' : ''}"><img src="${p.face}" alt=""><div><h4>${esc(p.name)}</h4><p class="dim">${[p.rank, p.org].filter(Boolean).map(esc).join(', ')}</p><p>${life(p)}${p.down ? ` <span class="warn">${esc(p.down)}</span>` : ''}</p></div><div class="hqdo"><div class="row"><button data-cl="sheet|${p.id}">Open sheet</button><button data-cl="off1|${p.id}">Take off mission</button></div></div></article>`).join('') : '<p>You have no agent on this mission yet.</p>'}
      <div class="hqadd">${free.length ? `<div><label for="cl-add">Bring one of your agents</label><select id="cl-add">${free.map(z => `<option value="${z.id}">${esc(A.label(z))}</option>`).join('')}</select></div><button class="main" data-cl="bring">Bring this agent</button>` : ''}<button data-cl="roll"${free.length || here.length ? '' : ' class="main"'}>Roll a new agent for this mission</button></div><p class="dim">The Admin can see and change agents you bring here, such as adding damage or rewards.</p>`}</section>
      ${MAPS.cards(x)}<section class="sheet"><h2>Objectives</h2>${x.goals.length ? `<ul class="brlist">${x.goals.map(g => `<li${g.done ? ' class="met"' : ''}>${esc(g.text)}${g.done ? ' <span class="dim">(done)</span>' : ''}</li>`).join('')}</ul>` : '<p class="dim">None shared yet.</p>'}</section>
      <section class="sheet"><h2>Team</h2>${x.team.length ? x.team.map(p => `<p><b>${esc(p.name)}</b>${p.who ? ` <span class="dim">played by ${esc(p.who)}</span>` : ''}</p>`).join('') : '<p class="dim">Nobody yet.</p>'}</section>
      ${x.rewards?.length ? `<section class="sheet wide"><h2>What the mission pays</h2><table class="rwt"><thead><tr><th>For</th><th>What it pays</th><th></th></tr></thead><tbody>${x.rewards.map(z => `<tr class="${z.paid ? 'paid' : ''}"><td><b>${esc(z.what)}</b></td><td>${HQ.pays(z)}</td><td>${z.paid ? 'Paid' : ''}</td></tr>`).join('')}</tbody></table></section>` : ''}
      <section class="sheet wide"><h2>What you know</h2>${KINDS.map(k => { const l = x.cards.filter(c => (KINDS.includes(c.kind) ? c.kind : 'Clue') === k); return l.length ? `<h3>${{ Person: 'People', Place: 'Places', Clue: 'Clues', Item: 'Items', Event: 'Events' }[k]}</h3>${l.map(c => `<p><b>${esc(c.name)}</b>${c.text ? '<br>' + br(c.text) : ''}</p>`).join('')}` : ''; }).join('') || '<p class="dim">People, places and clues the Admin shares will appear here.</p>'}</section>
      ${pk ? '' : `<section class="wide brend"><button data-cl="leave">${kick === -1 ? 'Leave for good?' : 'Leave this mission'}</button></section>`}`); MAPS.after(); CLOCKS.tick();
  }
  function lobby() {
    put('lobbyguest', me ? `${briefs.length ? '<h2>Missions you play in</h2><div class="mgrid">' + briefs.map(x => `<button class="mission st-${esc(x.status || 'plan')}${/^[osn]$/.test(A.rulesOf(x)) ? ' ed-' + A.rulesOf(x) : ''}" data-cl="enter|${x.id}"><span class="mname">${esc(x.name)}</span>${x.fight ? `<span class="mstat">${myTurn(x) ? 'Fight: your turn' : 'Fight in progress'}</span>` : ''}<span class="dim">Run by ${esc(x.by)}${x.place ? ', ' + esc(x.place) : ''}</span><span>${(n => n ? `${n} of your agents ${n === 1 ? 'is' : 'are'} on it.` : 'You have no agent on it yet.')(A.people().filter(z => !owner(z.id) && A.onMission(z) === x.id).length)}</span></button>`).join('') + '</div>' : ''}` : '');
  }
  const pasted = async (t, ok) => { try { await navigator.clipboard.writeText(t); told = ok; } catch { told = t; } A.draw(); };
  const ACT = { peek: () => peekAt('page'), unpeek,
    fresh: async () => { await A.flush(); const r = await call('invite', { mission: A.theMission().id }); codes[A.theMission().id] = r.code; told = ''; A.draw(); look(); }, off: async () => { await call('invite', { mission: A.theMission().id, off: true }); delete codes[A.theMission().id]; told = 'The code is off. Players who already joined are still on the mission.'; A.draw(); },
    link: () => pasted(`${HERE}#join=${codes[A.theMission().id]}`, 'The invite link was copied. Send it to your players.'), code: () => { const c = codes[A.theMission().id]; return pasted(`${c.slice(0, 5)}-${c.slice(5)}`, 'The code was copied.'); },
    kick: async i => { if (kick !== +i) { kick = +i; A.draw(); return; } kick = 0; await call('leave', { mission: A.theMission().id, player: +i }); await sync(); }, leave: async () => { if (kick !== -1) { kick = -1; A.draw(); return; } kick = 0; await call('leave', { mission: A.theMission().id }); since = 0; A.setTab('all'); await sync(); A.draw(); },
    enter: i => A.enter(i), sheet: i => A.openAgent(i), off1: i => { A.dropFrom(A.saved()[i]); A.draw(); }, bring: () => { A.assign(A.saved()[$('cl-add').value], A.theMission().id); A.draw(); }, roll: () => { A.leave(); A.roll(); A.say('Store this agent to bring it to the mission.'); },
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-cl]'); if (!b) { if (kick) { kick = 0; } return; } e.stopImmediatePropagation(); const [k, ...r] = b.dataset.cl.split('|'); if (!['kick', 'leave'].includes(k)) kick = 0; Promise.resolve(ACT[k](...r)).catch(x => { console.error(x); told = x.say || 'That did not work. Try again.'; A.say(told); A.draw(); }); }, true);

  const owner = id => /^x\d+_/.test(id) ? base.get(id)?.who || 'a player' : '';
  /* the button at the top of a mission: uses the code it has, or makes the first one */
  async function inviting() { if (!me) return page('in', 'Sign in or create an account first. Players join the missions kept in your account.'); const x = A.theMission(); if (!x || x.guest) return; if (!codes[x.id]) { try { await ACT.fresh(); } catch (e) { console.error(e); return A.say(e.say || 'The invite could not be made. Try again.'); } } page('inv'); }
  window.CLOUD = { peekAt, unpeek, peeking, now: () => Date.now() + (skew || 0), who: () => me, call, invite: inviting, start, on: () => !!me, owner, draw, lobby, _: { diff, sync, base, unsent } };
})();
