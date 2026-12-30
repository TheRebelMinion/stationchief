/* The Ops Center's action log. Every save of an agent, a henchmen list or a mission passes through see(), which compares it with the last version and writes down what changed.
   Entries are kept in pages of their own (kind 'log'), so a long campaign never outgrows one stored record. */
(() => {
  const A = APP, R = RULES, S = SI, N = NWO, copy = o => JSON.parse(JSON.stringify(o)), PAGE = 120, uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), cnt = (n, w, p = w + 's') => `${Math.abs(n).toLocaleString('en-US')} ${Math.abs(n) === 1 ? w : p}`;
  const KINDS = [['fight', 'Fights and damage'], ['roll', 'Dice rolls'], ['gear', 'Weapons and equipment'], ['reward', 'Experience and money'], ['roster', 'Joining and leaving'], ['move', 'Changes of location'], ['change', 'Other changes']];
  const seen = {}; let hush = 0, last = { who: '', t: 0 };
  const pages = id => Object.values(A.logs()).filter(z => z.mission === id).sort((p, q) => p.n - q.n), over = m => !!m && (m.status === 'done' || m.status === 'fail');
  const entries = id => pages(id).flatMap(p => Array.isArray(p.items) ? p.items : []);
  function note(id, kind, text, key = '', force, extra) {
    const m = A.mission1(id); if (!m || m.guest || hush || (over(m) && !force) || !text) return; const L = pages(id); let p = L[L.length - 1]; const now = new Date(), t = now.getTime();
    if (!p || p.items.length >= PAGE) { p = { id: `g${id}-${(p ? p.n : 0) + 1}`, kind: 'log', mission: id, n: (p ? p.n : 0) + 1, items: [] }; A.logs()[p.id] = p; }
    const z = p.items[p.items.length - 1]; if (key && z && z.key === key && t - z.t < 6e5) { z.text = text; z.t = t; } else p.items.push({ id: uid(), t, date: A.today(), when: m.when || '', k: kind, text, ...(key ? { key } : {}), ...extra });
    A.keepLog(p);
  }
  const flat = h => { const d = new DOMParser().parseFromString(String(h).replace(/<\/p>|<br>/g, ' '), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim(); };
  /* a roll made in one of the calculators; who is an agent, or [list, henchman] */
  function roll(who, what, html) { const man = Array.isArray(who) ? who[1] : null, id = A.onMission(man ? who[0] : who); if (!id) return; last = { who: man ? man.id : who.id, t: Date.now() }; const p = pages(id).pop(), z = p && p.items[p.items.length - 1]; if (z && z.key === 'shots:' + last.who && last.t - z.t < 60) p.items.pop(); note(id, 'roll', `${man ? man.name : A.label(who)}${what ? `, ${what}` : ''}: ${flat(html)}`); }

  /* ---- what changed ---- */
  const cond = p => p.game === 's' ? (p.down || p.hurts.join(', ') || 'unhurt') : `${Math.max(0, p.left)} of ${p.max} ${p.game === 'n' ? 'hit points' : 'life'} left${p.down ? `, ${p.down.toLowerCase()}` : ''}`;
  const hurtBy = (nm, d, what, p) => ['fight', `${nm} ${d > 0 ? `took ${d} ${what}` : `healed ${-d} ${what}`}: ${cond(p)}.`];
  function areas(nm, b, x, p) { const out = []; S.BODY.forEach((n, i) => { const u = (b || {})[i] || {}, v = (x || {})[i] || {}; for (const [k, w] of [['w', 'wound'], ['b', 'bruise']]) { const q = (v[k] || 0) - (u[k] || 0); if (q) out.push(`${q > 0 ? '+' : '\u2212'}${cnt(q, w)} to the ${n.toLowerCase()}`); } }); return out.length ? [['fight', `${nm}: ${out.join(', ')}. Now ${cond(p).replace(/^F/, "f")}.`]] : []; }
  function stock(x) {                                      // everything carried, by name
    const g = A.ruleOf(x), out = {}, put = (n, q, left, spare, bad) => { if (!n) return; const z = out[n] = out[n] || { q: 0, left: null, spare: 0, bad: '' }; z.q += q; if (left !== null && left !== undefined) z.left = (z.left || 0) + left; z.spare += spare || 0; if (bad) z.bad = bad; };
    if (g === 'o') for (const z of x.gear || []) { if (z.custom) put(z.custom.name, z.q || 1); else { const s = R.WEAPONS[z.name] ? R.state(z) : null; put(z.name, z.q || 1, s && s.cap ? s.left : null, s && s.spare, s && s.bad && ['jam', 'misfire'].includes(s.bad.k) ? s.bad.k : ''); } }
    else { const s = g === 's' ? x.si : x.nwo; for (const z of s.arms) put(z.name || z.k, 1, z.cap || (N.ARMS[z.k] || {}).cap ? z.left : null, z.spare); for (const z of [...s.gear, ...(s.cars || [])]) put(z.name || z.k, z.qty ?? 1); } return out;
  }
  function gear(nm, b, x, id) {
    const p = stock(b), q = stock(x), out = []; for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) {
      const u = p[k] || { q: 0, left: null, spare: 0, bad: '' }, v = q[k] || { q: 0, left: null, spare: 0, bad: '' };
      if (u.q !== v.q) { out.push(['gear', `${nm} ${v.q > u.q ? 'got' : 'no longer has'} ${Math.abs(v.q - u.q) > 1 ? Math.abs(v.q - u.q) + ' \u00d7 ' : ''}${k}.`]); continue; }
      if (v.bad && v.bad !== u.bad) out.push(['fight', `${nm}\u2019s ${k} ${v.bad === 'jam' ? 'jammed' : 'misfired'}.`]);
      if (v.left !== null && u.left !== null && v.left !== u.left) { if (v.left > u.left) out.push(['gear', `${nm} reloaded the ${k}: ${v.left} loaded.`]); else out.push(last.who === id && Date.now() - last.t < 60 ? ['', ''] : ['fight', `${nm} used ${cnt(u.left - v.left, 'round')} from the ${k}, ${v.left} left.`, 'shots:' + id]); }
      else if (v.spare !== u.spare) out.push(['gear', `${nm} has ${cnt(v.spare, 'spare round')} for the ${k}.`]);
    } return out;
  }
  const usd = n => `${n < 0 ? 'paid' : 'received'} ${A.usd(Math.abs(n))}`, more = (b = [], x = []) => x.length > b.length ? x.slice(b.length) : [], added = (b = [], x = []) => { const z = b[b.length - 1], i = z === undefined ? -1 : x.lastIndexOf(z); return i < 0 && z !== undefined ? x.slice(-3) : x.slice(i + 1); };
  function agentDiff(b, x) {
    const nm = A.label(x), g = A.ruleOf(x), out = [], p = A.facts(x), say = (k, t, key) => out.push([k, t, key]);
    if (A.label(b) !== nm) say('change', `${A.label(b)} is now called ${nm}.`);
    if (A.ruleOf(b) !== g) { say('change', `${nm} changed to other rules.`); return out; }
    if (g === 'o') {
      if (b.wounds !== x.wounds) out.push(hurtBy(nm, x.wounds - b.wounds, 'damage', p)); for (const i of more(b.injuries, x.injuries)) say('fight', `${nm} has a ${i.serious ? 'serious' : 'light'} ${R.WOUNDS[i.type].toLowerCase()}: ${i.place.toLowerCase()}.`);
      const L = more(b.log, x.log), money = more(b.ledger, x.ledger); for (const z of L) if (z.xp || z.money) say('reward', `${nm}, ${z.what}: ${[z.xp ? `${z.xp > 0 ? '+' : '\u2212'}${Math.abs(z.xp).toLocaleString('en-US')} experience` : '', z.money ? usd(z.money) : ''].filter(Boolean).join(', ')}.${z.up ? ' ' + z.up + '.' : ''}`); for (const z of money) if (!L.some(q => q.money === z.amount)) say('reward', `${nm} ${usd(z.amount)}: ${z.why}.`);
      if ((x.log || []).length < (b.log || []).length) say('reward', `An entry was taken back from ${nm}\u2019s log.`);
      for (const [k, n] of R.PRIMARY) if ((b.imp?.[k] || 0) !== (x.imp?.[k] || 0)) say('change', `${nm}\u2019s ${n} improvement is now ${x.imp[k] || 0}.`, `imp:${x.id}:${k}`);
      if (x.fameUsed > b.fameUsed) say('fight', `${nm} used a Fame point.`); if (x.luckUsed > b.luckUsed) say('fight', `${nm} used a Fortune point.`);
    } else {
      const u = g === 's' ? b.si : b.nwo, v = g === 's' ? x.si : x.nwo;
      if (g === 's') { out.push(...areas(nm, u.hurt, v.hurt, p)); if (u.con !== v.con) say('fight', `${nm} has lost ${cnt(v.con, 'Constitution point')}.`); if (u.luck > v.luck) say('fight', `${nm} used ${cnt(u.luck - v.luck, 'Luck Point')}.`); }
      else { if (u.hurt !== v.hurt) out.push(hurtBy(nm, v.hurt - u.hurt, 'damage', p)); if ((u.temp || 0) !== (v.temp || 0)) out.push(hurtBy(nm, (v.temp || 0) - (u.temp || 0), 'temporary damage', p)); if ((u.tension || 0) !== (v.tension || 0)) say('fight', `${nm}\u2019s tension is now ${v.tension || 0}.`); if (u.fortune > v.fortune) say('fight', `${nm} used ${cnt(u.fortune - v.fortune, 'Fortune point')}.`); }
      for (const z of more(u.log, v.log)) say('reward', `${nm}, ${z.what}${[z.ff ? cnt(z.ff, 'Fame & Fortune point') : '', z.mp ? cnt(z.mp, 'mission point') : '', z.rep ? `${z.rep} reputation` : '', z.money ? usd(z.money) : ''].filter(Boolean).map((t, i) => (i ? ', ' : ': ') + t).join('')}.`); if (v.log.length < u.log.length) say('reward', `An entry was removed from ${nm}\u2019s log.`);
      if (!u.chase && v.chase) say('fight', `${nm} is in a chase.`); if (u.chase && !v.chase) say('fight', `${nm}\u2019s chase is over.`); if (v.chase) for (const t of added(u.chase?.log, v.chase.log)) say('fight', `Chase. ${flat(t)}`);
    }
    out.push(...gear(nm, b, x, x.id)); if ((b.photo || '') !== (x.photo || '')) say('change', `${nm} has a new photo.`, 'photo:' + x.id); if (b.notes !== x.notes || b.bio !== x.bio) say('change', `${nm}\u2019s notes or background were edited.`, 'notes:' + x.id);
    if (!out.length) { const f = z => JSON.stringify({ ...z, mission: '' }); if (f(b) !== f(x)) say('change', `${nm}\u2019s sheet was updated.`, 'sheet:' + x.id); } return out;
  }
  const manCond = (s, m) => cond(A.manFacts(s, m));
  function squadDiff(b, x) {
    const out = [], was = Object.fromEntries(b.men.map(m => [m.id, m])), now = new Set(x.men.map(m => m.id)), fresh = x.men.filter(m => !was[m.id]), gone = b.men.filter(m => !now.has(m.id));
    if (b.name !== x.name) out.push(['change', `The list ${b.name} is now called ${x.name}.`]); if (fresh.length) out.push(['roster', `${x.name}: ${A.makeup(fresh)} added.`]); if (gone.length) out.push(['roster', `${x.name}: ${gone.map(m => m.name).join(', ')} removed.`]);
    for (const m of x.men) { const u = was[m.id]; if (!u) continue; if (u.name !== m.name) out.push(['change', `${u.name} is now called ${m.name}.`]); const p = A.manFacts(x, m);
      if (x.game === 's') { out.push(...areas(m.name, u.hurt, m.hurt, p)); if (u.luck > m.luck) out.push(['fight', `${m.name} used a Luck Point.`]); } else { if (u.hurt !== m.hurt) out.push(hurtBy(m.name, m.hurt - u.hurt, 'damage', p)); if ((u.temp || 0) !== (m.temp || 0)) out.push(hurtBy(m.name, (m.temp || 0) - (u.temp || 0), 'temporary damage', p)); }
      if (u.left !== m.left) { if (m.left > u.left) out.push(['gear', `${m.name} reloaded: ${m.left} rounds.`]); else if (last.who !== m.id || Date.now() - last.t > 60) out.push(['fight', `${m.name} used ${cnt(u.left - m.left, 'round')}, ${m.left} left.`, 'shots:' + m.id]); } }
    const to = {}; for (const m of x.men) if (was[m.id] && A.spot(was[m.id]) !== A.spot(m)) (to[A.spot(m)] ??= []).push(m.name); const all = x.men.length;
    for (const [z, l] of Object.entries(to)) { const w = l.length === all && all > 2 ? `Everyone in ${x.name}` : l.join(', '); out.push(['move', z ? `${w} moved. Location: ${z}.` : `Location cleared: ${w}.`]); }
    return out;
  }
  const arr = x => Array.isArray(x) ? x.filter(z => z && typeof z === 'object') : [], ST = { plan: 'Planning', go: 'Under way', hold: 'On hold', done: 'Completed', fail: 'Failed' };
  function missionDiff(b, x) {
    const out = [], by = l => Object.fromEntries(arr(l).map(z => [z.id, z])), g = by(b.goals), c = by(b.cards);
    if (b.name !== x.name) out.push(['change', `The mission was renamed from ${b.name}.`]); if ((b.status || 'plan') !== (x.status || 'plan') && !over(x) && !over(b)) out.push(['change', `Status: ${ST[x.status] || 'Planning'}.`]);
    if ((b.when || '') !== (x.when || '')) out.push(['change', `The date in the game is now ${x.when || 'blank'}.`]); if ((b.place || '') !== (x.place || '')) out.push(['change', `The team is now at ${x.place || 'no set place'}.`]); if ((b.notes || '') !== (x.notes || '')) out.push(['change', 'The briefing was edited.', 'brief']);
    for (const z of arr(x.goals)) { const u = g[z.id]; if (!u) out.push(['change', `New objective: ${z.text}`]); else if (!!u.done !== !!z.done) out.push(['change', `Objective ${z.done ? 'met' : 'no longer met'}: ${z.text}`]); } for (const z of arr(b.goals)) if (!by(x.goals)[z.id]) out.push(['change', `Objective removed: ${z.text}`]);
    for (const z of arr(x.cards)) { const u = c[z.id], k = String(z.kind || 'Clue').toLowerCase(); if (!u) out.push(['change', `New ${k}: ${z.name}`]); else { if (!u.open && z.open) out.push(['change', `The players learned of the ${k} ${z.name}.`]); if (u.open && !z.open) out.push(['change', `The ${k} ${z.name} is hidden from the players again.`]); } } for (const z of arr(b.cards)) if (!by(x.cards)[z.id]) out.push(['change', `Removed: ${z.name}`]);
    if (x.fight && b.fight && x.fight.round > b.fight.round) out.push(['fight', `Round ${x.fight.round} begins.`]); return out;
  }
  function see(x) {
    if (!x || x.kind === 'log') return; const b = seen[x.id]; seen[x.id] = copy(x); if (hush) return;
    try {
      if (x.kind === 'mission') { if (b) for (const l of missionDiff(b, x)) note(x.id, ...l); else note(x.id, 'change', 'The mission was created.'); return; }
      const was = b ? A.onMission(b) : '', now = A.onMission(x), nm = x.men ? `${x.name} (${A.makeup(x.men) || 'empty'})` : A.label(x); if (was !== now) { if (was) note(was, 'roster', `${nm} left the mission.`); if (now) note(now, 'roster', `${nm} joined the mission.`); }
      if (now && b && JSON.stringify(b) !== JSON.stringify(x)) for (const l of x.men ? squadDiff(b, x) : agentDiff(b, x)) note(now, ...l);
    } catch (e) { console.error(e); }                       // the log must never get in the way of saving
  }
  window.OPLOG = { unsee: i => { delete seen[i]; }, see, note, roll, entries, pages, over, KINDS, flat, know: x => { if (x && x.kind !== 'log') seen[x.id] = copy(x); }, first: x => { if (x && x.kind !== 'log' && !seen[x.id]) seen[x.id] = copy(x); }, gone: x => { const id = A.onMission(x); if (id) note(id, 'roster', `${x.men ? x.name : A.label(x)} was deleted.`); delete seen[x.id]; }, quiet: fn => { hush++; try { return fn(); } finally { hush--; } } };
})();
