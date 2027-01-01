/* Top Secret/S.I. extras, henchmen and villains. Scores for the generic extras and the ways of rolling are from the Administrator's Guide, pp. 21-24; the skills of named roles are ours. */
(() => {
  const S = globalThis.SI || require('./si.js'); if (!S.ARMS) require('./si-arms.js'); const MEN = {}, up = Math.ceil, one = l => l[S.d(l.length) - 1], KEYS = S.ATT.map(z => z[0]);
  const GR = { x: 'Extras, scores from the book', y: 'Extras for other jobs', h: 'Major henchmen', v: 'Villains' };
  /* key|name|kind|scores or best two|level with own weapon|skills|weapons|armor, chance */
  for (const l of `by|Bystander|x|35 35 35 35 35|||
    thug|Thug|x|45 35 45 35 35|0|G4=3@50|.22 revolver;Knife, hunting;Baseball bat;.45 U.S. Gov. self-load
    guard|Poorly trained guard|x|45 35 45 35 35|0|G4=3@50|.22 revolver;12 gauge shotgun;.45 M3
    guer|Guerrilla|x|45 35 45 35 35|0|G4=3@50|7.62mm AKM;9mm short Sterling MK-4;Hand grenade, fragmentation
    riot|Rioter|x|45 35 45 35 35|0|G4=3@50|Bottle;Baseball bat;
    sold|Soldier|x|45 45 45 45 45|3|C21,C12=0,S15=0|5.56mm NATO M-16;7.62mm AKM;7.62mm Heckler & Koch G3
    cop|Police officer|x|45 45 45 45 45|3|C21,G4=1,S8=0|9mm FN Browning High-Powered;.357 Magnum revolver;12 gauge shotgun
    sec|Well-trained guard|x|45 45 45 45 45|3|C21,S14=0|9mm Uzi;9mm FN Browning High-Powered
    crim|Skilled criminal|x|45 45 45 45 45|3|C21,G4=1,S9=0|.357 snub-nosed revolver;9mm Walther P-38 self-load
    merc|Mercenary|x|45 45 45 45 45|3|C21,S15=1,S4=0|7.62mm NATO FAL;9mm Uzi
    cab|Cab driver|y|35 35 35 35 35||G4=3|Baseball bat;
    clerk|Office worker|y|35 35 35 35 35||E1|
    staff|Household servant|y|35 35 35 35 35|||
    body|Bodyguard|h|str con|2|C21,C27=1,G4=1|9mm FN Browning High-Powered;9mm Uzi|Concealed armor,60
    kill|Assassin|h|ref wil|3|C21,S13=2,S5=1|9mm short Walther PPK;Stiletto;.22 double-action self-load
    snipe|Sniper|h|ref int|4|S13=1,S2=1|7.62 M21 semi-auto sniper;.30-06 Winchester Model 70 bolt action
    fist|Martial artist|h|ref str|1|C28=3|;Sword
    wheel|Getaway driver|h|ref int|0|G4=3,G6=1,M5=1|.357 snub-nosed revolver
    pilot|Pilot|h|ref int|0|G23=2,G25=2,G20=1|.45 U.S. Gov. self-load;
    bomb|Demolitions expert|h|int ref|0|S4=3,C12=1|Hand grenade, fragmentation;.357 snub-nosed revolver
    thief|Burglar|h|ref int|0|S9=2,S11=2,S13=2,G3=1|Switchblade;
    spy|Enemy agent|h|ref int|2|C21,S13=1,S5=1,S12=1,G36=1|9mm short Walther PPK;9mm Walther P-38 self-load
    hack|Computer expert|h|int wil||M7=2,M8=3,S3=1|
    tech|Electronics expert|h|int ref||M7=3,S14=2|
    eng|Equipment engineer|h|int ref||E11=3,M7=2,M5=1|
    sci|Scientist|h|int wil||E8=3,E10=2|
    doc|Doctor|h|int ref||E13=2,G13=2|
    inter|Interrogator|h|wil int|0|S8=3,E2=1|9mm short Walther PPK;
    right|Second in command|h|wil str|2|C21,S8=1,G4=1|.45 U.S. Gov. self-load;9mm Uzi|Concealed armor,50
    boss|Villain|v|wil int|2|C21,S8=2,E3=2,G36=2,G1=1|9mm P-08 Luger self-load;Sword cane, spring-loaded|Concealed armor,40`.split('\n')) {
    const [k, name, kind, nums, own, sk, arms, armor] = l.trim().split('|');
    MEN['i-' + k] = { name, kind, group: GR[kind], scores: 'xy'.includes(kind) ? nums.split(' ').map(Number) : null, best: 'hv'.includes(kind) ? nums.split(' ') : [], own: own === '' ? null : +own, skills: sk ? sk.split(',').map(z => { const [q, r] = z.split('='), [lv, at] = (r || '0').split('@'); return { k: q, lv: +lv, ...(at ? { at: +at } : {}) }; }) : [], arms: arms ? arms.split(';') : [''], armor: armor ? armor.split(',') : null };
  }
  MEN['i-named'] = { name: 'Named character', kind: 'x', group: 'Named characters', scores: null, best: [], own: null, skills: [], arms: [''], armor: null, hide: true };
  const ADV = ['Acute Hearing', 'Acute Vision', 'Ambidexterity', 'Athletic Ability', 'Attractive Appearance', 'Empathy', 'Fearlessness', 'Good Balance', 'Light Sleeper', 'Night Vision', 'Observation', 'Peripheral Vision', 'Presence', 'Sixth Sense', 'Stamina', 'Toughness'], DIS = ['Clumsiness', 'Color-Blind', 'Deep Sleeper', 'Ego Signature', 'Gambling', 'Greed', 'Moral Qualms', 'Night Blindness', 'Overweight', 'Phobias', 'Short-Winded', 'Unattractive Appearance', 'Uncouth', 'Unmistakable Feature'];
  const TAGS = ['Hums under the breath', 'Never blinks first', 'Always eating something', 'Cracks knuckles', 'Whispers everything', 'Wears too much cologne', 'Checks a pocket watch', 'Laughs at the wrong moment', 'Limps slightly', 'Talks to a pet', 'Quotes old movies', 'Cannot stand still', 'Spotless white gloves', 'Yawns through danger', 'Calls everyone \u201cfriend\u201d', 'Polishes sunglasses', 'Chews toothpicks', 'Sweats heavily', 'Answers with questions', 'Missing two fingers'];
  const LEVELS = ['Ordinary', 'Seasoned', 'Elite'], roll60 = () => S.d(6) * 10 + S.d(10) - 1;
  function recruit(type, lv, weapon, book, name) {
    const T = MEN[type], m = { id: 'i' + Date.now().toString(36) + S.d(1e6).toString(36), type, name, lv: T.scores ? 0 : lv, a: {}, skills: [], adv: [], dis: [], tech: [], tag: one(TAGS), luck: T.kind === 'v' ? 1 : 0, hurt: {}, con: 0 };
    KEYS.forEach((k, i) => { m.a[k] = T.scores && book ? T.scores[i] : roll60() + (T.kind === 'v' || T.best.includes(k) ? 10 : 0); });
    if (T.kind === 'v') { const low = () => KEYS.filter(k => m.a[k] < 70).sort((x, y) => m.a[x] - m.a[y])[0]; while (KEYS.reduce((n, k) => n + m.a[k], 0) < 275) m.a[low()]++; }      // made like a player character: at least 275 in all
    m.weapon = weapon === 'random' ? one(T.arms) : weapon; const g = S.ARMS[m.weapon] || {}; m.left = g.cap || 0;
    const learn = (k, n, at) => { const fx = S.fixed(k), x = m.skills.find(z => z.k === k); n = fx ? 0 : Math.min(5, n); if (x) x.lv = Math.max(x.lv, n); else m.skills.push({ k, lv: n, ...(at && book ? { at } : {}) }); const P = S.skill(k).pre; if (P.length) { const h = P.map(q => m.skills.find(z => z.k === q)).find(Boolean); learn(h ? h.k : P[0], n); } };
    if (T.own !== null && g.skill && !g.check) learn(g.skill, T.own + (m.lv || 0)); for (const z of T.skills) learn(z.k, z.lv + (S.fixed(z.k) ? 0 : m.lv), z.at);
    if (type === 'i-fist') { const l = Object.keys(S.TECH).filter(k => S.TECH[k].includes('M')); for (let i = 0; i < 2 + m.lv; i++) m.tech.push({ style: 'C28', name: l.splice(S.d(l.length) - 1, 1)[0] }); }
    if (!T.scores) for (let i = T.kind === 'v' ? 2 : 1; i > 0; i--) { const clash = n => S.CLASH.some(c => c.includes(n) && [...m.adv, ...m.dis].some(z => c.includes(z.name) && z.name !== n)), take = (l, all, to) => { const n = one(l.filter(z => !to.some(q => q.name === z) && !clash(z))); to.push({ name: n, pts: all[n][0][0] }); }; take(ADV, S.ADV, m.adv); take(DIS, S.DIS, m.dis); }
    m.armor = T.armor && S.d(100) <= +T.armor[1] ? T.armor[0] : ''; return m;
  }
  /* the shape the rest of the S.I. rules read */
  const person = m => ({ fixed: m.a, method: 'order', add: {}, log: [], skills: m.skills, adv: m.adv, dis: m.dis, tech: m.tech || [], hurt: m.hurt || {}, con: m.con || 0, luck: m.luck || 0, cars: [], gear: [], arms: m.weapon && S.ARMS[m.weapon] ? [{ ...S.arm(m.weapon), left: m.left || 0 }] : [] });
  const stats = m => { const t = S.attrs(person(m)); if (m.armor) t.mov = Math.max(5, t.mov - (m.armor === 'Concealed armor' ? 10 : 20)); return t; };
  const count = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  function injuries(s, t = S.attrs(s)) {                    // in words, and whether they are out of it
    const st = S.BODY.map((n, i) => S.health(s, i, t)), con = S.conState(s, t), bad = st.indexOf('Fatal');
    return { list: S.BODY.map((n, i) => { const h = s.hurt[i] || {}; return h.w || h.b ? `${n} ${[h.w ? count(h.w, 'wound') : '', h.b ? count(h.b, 'bruise') : ''].filter(Boolean).join(' and ')}${st[i] && st[i] !== 'Fatal' ? ` (${/^CON/.test(st[i]) ? st[i] : st[i][0].toLowerCase() + st[i].slice(1)})` : ''}` : ''; }).filter(Boolean), down: bad >= 0 ? `Fatal wound: ${S.BODY[bad].toLowerCase()}` : con === 'Dead' ? 'Dead' : '' };
  }
  /* what they need to roll with their weapon: [label, number] for each range, or one for close combat */
  function hits(m) {
    const p = person(m), t = stats(m), g = p.arms[0], f = v => Math.max(4, Math.min(94, v)); if (g && +g.skill.slice(1) <= 20 && g.skill[0] === 'C' && !(g.ccv && !g.range.some(Boolean))) { const r = [['Point blank', 'pb'], ['Short', 's'], ['Medium', 'm'], ['Long', 'l']].map(([n, band]) => [n, S.ranged(p, g, { band }, t)]).filter(([n, q], i) => q.none || S.info(g).check || S.info(g).indirect ? i === 1 : i === 0 || g.range[i - 1]); return r.map(([n, q]) => [n, q.none ? null : f(q.need)]); }
    const k = g ? g.skill : m.skills.some(z => z.k === 'C28') ? 'C28' : m.skills.some(z => z.k === 'C27') ? 'C27' : 'C21', q = S.close(p, k, { ccv: g ? g.ccv : 0 }, t); return [['Close combat', q.none ? null : f(q.need)]];
  }
  const skillText = m => { const p = person(m), t = stats(m); return m.skills.map(z => `${S.nameOf(z)} ${z.at ?? S.score(p, z, t)}`).concat((m.tech || []).map(z => z.name)).join(', '); };
  Object.assign(S, { MEN, LEVELS, TAGS, recruit, person, stats, injuries, hits, skillText }); if (typeof module !== 'undefined') module.exports = S;
})();
