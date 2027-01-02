/* Screens for the agent maker. All game rules live in rules.js. */
{
const R = RULES, $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = (v, lo, hi, dflt) => { const n = parseFloat(String(v).replace(/[$,\s]/g, '')); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
const usd = n => (n < 0 ? '\u2212$' : '$') + Math.abs(n).toLocaleString('en-US'), clone = o => JSON.parse(JSON.stringify(o));
const last = { get() { try { return JSON.parse(localStorage.getItem('agent-draft')); } catch { return null; } }, set(v) { try { localStorage.setItem('agent-draft', JSON.stringify(v)); } catch {} } };
const CODES = [['Quiet', 'Velvet', 'Amber', 'Winter', 'Silver', 'Paper', 'Hollow', 'Crimson', 'Midnight', 'Copper'], ['Heron', 'Lantern', 'Compass', 'Fox', 'Needle', 'Harbor', 'Cipher', 'Magpie', 'Anchor', 'Sparrow']];
const fresh = keep => R.newAgent({ code: CODES.map(l => l[R.d(10) - 1]).join(' '), ...keep });

let a = null, saved = {}, past = [], store = null, timer = 0, delArmed = false;
const areaScore = x => x.score ?? R.areaScore(x.roll);
const native = () => a.native.score ?? R.nativeScore(a.native.dice);
const langScore = l => l.score ?? R.languageScore(l.roll, native());
const baseKn = () => R.traits(a.rolls, a.player).kn;            // areas of knowledge are set from the starting score
const C = R.CO, on = () => C.on(a), live = x => !!x.custom || !R.ITEMS[x.name]?.co || on();     // Companion rules apply only to agents that use them
const icon = n => R.WEAPONS[n] ? ICONS.svg(n, R.WEAPONS[n].cat) : '';
let squads = {}, villains = {}, openList = ''; const dirty = new Set();               // the Admin's NPC lists
let Q = { rows: [{ type: 'guard', count: 5, lv: 0, weapon: 'random' }], name: '', fit: 'y', co: null };
const ruled = () => Q.game ?? (isNW() ? 'n' : isSI() ? 's' : 'o'), nwMen = () => ruled() === 'n', siMen = () => ruled() === 's', gameOf = s => s?.game || 'o', TYPE = k => R.NPC[k] || NWO.MEN[k] || SI.MEN[k], coMen = () => ruled() === 'o' && (Q.co ?? on()), squadUp = () => document.documentElement.classList.contains('squad');      // henchmen follow the agent's rules until the Admin chooses
/* Missions: the top row of tabs. Every agent, NPC and henchmen list can be on one mission, or none. */
let missions = {}, logs = {}, tab = 'all'; try { tab = localStorage.getItem('mission-tab') ?? 'all'; } catch {}
/* A mission belongs to one rule set, and only people using it count as being on it. The Companion is part of the original game. */
const RULESETS = [['o', 'Original, with or without the Companion'], ['s', 'Top Secret/S.I.'], ['n', 'New World Order']], ruleOf = x => x.men ? gameOf(x) : x.nwo?.on ? 'n' : x.si?.on ? 's' : 'o';
function rulesOf(m) {                                      // missions made before this take the rules most of their people use
  if (!m || m.rules) return m ? m.rules : ''; const n = { o: 0, s: 0, n: 0 }; for (const x of Object.values(saved)) if (x.mission === m.id) n[ruleOf(x)] += 100; for (const x of Object.values(squads)) if (x.mission === m.id) n[ruleOf(x)]++;
  const best = ['o', 's', 'n'].reduce((p, q) => n[q] > n[p] ? q : p); if (n[best]) m.rules = best; return m.rules || '';
}
const fits = (x, m) => !(x.men && m.guest) && (!rulesOf(m) || rulesOf(m) === ruleOf(x)), onMission = x => missions[x.mission] && fits(x, missions[x.mission]) ? x.mission : '', byName = f => (x, y) => f(x).localeCompare(f(y), undefined, { numeric: true });
const theTab = () => tab === 'all' || !Object.keys(missions).length || (tab && !missions[tab]) ? 'all' : tab;       // 'all', '' for no mission, or a mission
const setTab = t => { tab = t; try { localStorage.setItem('mission-tab', t); } catch {} }, newcomer = x => missions[theTab()] && !OPLOG.over(missions[theTab()]) && fits(x, missions[theTab()]) ? theTab() : '';
const missionList = () => Object.values(missions).sort(byName(m => m.name)), missionsFor = x => missionList().filter(m => fits(x, m) && (!OPLOG.over(m) || x.mission === m.id)).map(m => [m.id, m.name]), missionPick = x => [['', 'No mission'], ...missionsFor(x)];
const missionField = () => { if (!Object.keys(missions).length) return ''; const old = !onMission(a) && missions[a.mission]; return sel('mission', old ? `Mission (${esc(old.name)} uses other rules)` : 'Mission', onMission(a), missionPick(a)); };
const isNW = () => !!a.nwo?.on, isSI = () => !!a.si?.on && !isNW(), rulesPick = () => sel('rules', 'Rules', isNW() ? 'n' : isSI() ? 's' : on() ? 'c' : 'o', [['o', 'Original rules'], ['c', 'Original + Companion'], ['s', 'Top Secret/S.I.'], ['n', 'New World Order']]);
const toSI = () => SI.convert({ ...a, xp: xpNow(), areas: a.areas.map(x => ({ area: x.area, score: areaScore(x) + bonusTo(x.area) })), langs: a.langs.map(l => ({ name: l.name, score: langScore(l) })) }, on() ? C.traits(a) : R.traits(a.rolls, a.player, a.imp, a.lost));
const plainLists = () => Object.values(squads).filter(s => !s.cast || s.id === openList || !onMission(s));      // named characters live on their mission's page, not among the henchmen
const squad = () => squads[openList] || plainLists().find(s => gameOf(s) === ruled()) || plainLists()[0] || null;
const shooterMan = () => H.npc && !squad()?.game && squad()?.men.find(m => m.id === H.npc && m.weapon) || null;
const armed = () => a.gear.filter(x => !x.custom && R.WEAPONS[x.name] && live(x));
const xpNow = () => on() ? C.total(a) : a.xp, ageNow = () => on() ? C.age(a) : a.years ?? R.age(a.age), bureauKey = () => on() ? a.co.bureau : a.bureau;
const theBureau = () => on() ? C.BUREAUS[a.co.bureau] : R.BUREAUS[a.bureau], theLevel = () => on() ? C.level(a) : R.level(a.bureau, a.xp);
const bonusTo = area => on() ? C.areaBonus(a)[area] || 0 : 0, weightNow = () => a.weight || (on() ? C.weight(a.sex, a.co.wr) + ' lb' : '');
const areaName = n => on() && n === 'Social Sciences' ? 'Social Sciences/Sociology' : n;
const aim = (x, t) => { const m = x.mods && !on() ? { ...x.mods, sp4: 0, sp10: 0, sp16: 0 } : x.mods, h = on() ? C.hit(a, x.name) : 0, w = R.accuracy(x.name, t.offense + h, m); return { ...w, baseSpeed: w.baseSpeed - h, trained: h }; };
const calm = () => ({ feet: 30, choke: 0, round: 'std', shooter: 'still', target: 'still', mph: 0, other: 0, wound: 'auto', tracer: 'no' });
let H = { name: '', off: null, arm: null, shot: null, ...calm() };          // the shot calculator; null means "take it from the agent"
const heldGun = () => armed().find(x => x.name === H.name);
function aimed(t) {
  const man = shooterMan();
  if (man) {
    const n = R.npcStats(man), off = H.off ?? n.t.offense, w = R.accuracy(H.name = man.weapon, off);
    const s = { ...H, wound: H.wound !== 'auto' ? H.wound : !man.hurt ? 'none' : n.left > man.life / 2 ? 'some' : 'half', arm: H.arm ?? 0, shot: H.shot ?? 1, magnum: !!man.co && /Magnum/.test(man.weapon) };
    return { man, w, st: null, off, s, has: n.t.offense, res: R.shot(H.name, w, s) };
  }
  H.npc = null;
  const list = armed(); if (!R.WEAPONS[H.name] || !live({ name: H.name })) H.name = (list[0] || { name: '9mm P-08 Luger self-load' }).name;
  const x = heldGun(), off = H.off ?? t.offense, w = aim(x || { name: H.name }, { ...t, offense: off }), st = x ? R.state(x) : null;
  const wound = H.wound !== 'auto' ? H.wound : !a.wounds ? 'none' : t.life - a.wounds > t.life / 2 ? 'some' : 'half';
  const arm = H.arm ?? a.injuries.filter(i => i.place === 'Weapon arm or hand').reduce((s, i) => s + i.damage, 0), n = H.shot ?? (st ? st.shots + 1 : 1);
  const s = { ...H, wound, arm, shot: n, sniper: on() && a.co.courses.some(c => c.name === 'Sniping'), magnum: on() && /Magnum/.test(H.name) };
  return { x, w, st, off, s, has: t.offense, res: R.shot(H.name, w, s) };
}
let K = { name: 'Boxing', spec: '', weeks: 1 };                     // the college form
let W = { place: 'Chest', type: 0, serious: 'n', by: 'n', days: 1, care: 'h' };      // the injury form
let M = { i: 0, target: 1, die: R.d10(), team: 1, amount: 0 };    // the mission form
const mission = () => { if (R.MISSIONS[M.i].co && !on()) M.i = 0; const m = R.MISSIONS[M.i]; return { m, ...R.reward(m, bureauKey(), theLevel().level, m.human ? (M.target === '' ? null : M.target) : null, M.die, M.team, M.amount) }; };
const calc = () => { const t = on() ? C.traits(a) : R.traits(a.rolls, a.player, a.imp, a.lost), g = R.gear(a.gear.filter(live), R.funds(a)); if (on()) { g.fees = C.costs(a); g.funds = C.social(a).funds; g.spent += g.fees; g.left += g.funds - g.fees; } return { t, g, m: on() ? C.movement(t.movement, t.ps, g.lb) : { ...R.movement(t.movement, t.ps, g.lb), max: t.ps }, lv: theLevel(), h: R.height(a.sex, ...a.h) }; };

/* ---------- drawing: a part is only redrawn when its markup changed ---------- */
const was = {};
/* Text somebody is still typing outlives a redraw of its section. A section whose cached copy was thrown away (as after Add) starts empty. */
let typed = '', carried = null;
const textBox = c => /^(INPUT|TEXTAREA)$/.test(c?.tagName) && !/^(checkbox|radio|file|button|range)$/.test(c.type);
function put(id, html) {
  if (was[id] === html) return; const box = $(id), half = was[id] === undefined ? [] : [...box.querySelectorAll('input,textarea')].filter(c => c.id && textBox(c) && c.value !== c.defaultValue && (c.id === typed || !c.defaultValue && (c.dataset.enter || /^hn-/.test(c.id)))).map(c => [c.id, c.defaultValue, c.value, c === document.activeElement, c.selectionStart, c.selectionEnd, c.scrollTop]);
  was[id] = html; const outer = carried; carried = new Set(half.map(z => z[0])); try { box.innerHTML = html; } finally { carried = outer; }
  for (const [i, before, v, at, from, to, top] of half) { const c = $(i); if (!c || !box.contains(c) || c.defaultValue !== before || c.value !== before) continue; c.value = v; if (at) { c.focus({ preventScroll: true }); try { c.setSelectionRange(from, to); } catch { /* number boxes have no caret position */ } } c.scrollTop = top; }
}
for (const k of ['change', 'blur', 'focusout']) window.addEventListener(k, e => { if (carried?.has(e.target.id)) e.stopImmediatePropagation(); }, true);      // browsers report a change when a box in use is redrawn; the new box carries the text on
document.addEventListener('input', e => { if (textBox(e.target) && e.target.id) typed = e.target.id; }, true);
document.addEventListener('change', e => { if (e.target.id === typed) typed = ''; }, true);
document.addEventListener('focusout', e => { if (typed && e.target.id === typed && e.target.isConnected) { const c = e.target; typed = ''; if (c.value !== c.defaultValue) c.dispatchEvent(new Event('change', { bubbles: true })); } }, true);      // a box that was redrawn while in use does not report its own change
/* Save what is still being typed when the page is closed, reloaded or put in the background. */
function settle(closing) {
  const c = document.activeElement, id = c?.id; if (!typed || id !== typed || !textBox(c) || /^n?add-|^(hn|hv|hx|ac|im)-/.test(id)) return; typed = ''; const pos = [c.selectionStart, c.selectionEnd, c.scrollTop], text = c.value, real = window.setTimeout;
  if (closing) window.setTimeout = (f, ms, ...a) => ms > 0 ? real(f, ms, ...a) : (f(...a), 0); try { c.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { console.error(e); } finally { window.setTimeout = real; }
  if (!closing) setTimeout(() => { const n = $(id); if (!n || document.activeElement !== n && document.activeElement !== document.body) return; n.focus({ preventScroll: true }); if (n.value !== text && n.value === text.trim()) n.value = text; try { n.setSelectionRange(pos[0], pos[1]); } catch { /* as above */ } n.scrollTop = pos[2]; }, 30);
}
const orgField = () => inp('org', 'Organization', a.org || '', 'autocomplete="off" maxlength="80" list="orgs"') + `<datalist id="orgs">${[...new Set(Object.values(saved).map(z => z.org).filter(Boolean))].sort().map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;      // who the agent works for, with the names already used
const inp = (id, label, v, x = '') => `<div><label for="${id}">${label}</label><input id="${id}" value="${esc(v)}" ${x}></div>`;
const sel = (id, label, v, opts) => `<div>${label ? `<label for="${id}">${label}</label>` : ''}<select id="${id}" ${label ? '' : 'aria-label="Area of knowledge"'}>${opts.map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
/* Stand-in portraits, made with AI: invented people, 48 men and 48 women. The first three of each six have no glasses.
   a.face is the player's pick; a.look is rolled with the agent; agents from before that go by their id. */
const PLAIN = [...Array(48).keys()].filter(i => i % 6 < 3), SPECS = PLAIN.map(i => i + 3), faceList = () => a.specs.on || (isSI() && SI.has(a.si, 'Vision Impairment')) ? [...SPECS, ...PLAIN] : [...PLAIN, ...SPECS];
const faceNow = () => a.face ?? faceList()[a.look ?? [...a.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % 3], faceUrl = () => `faces/${a.sex === 'f' ? 'f' : 'm'}${faceNow()}.jpg`;

function draw() {
  const { t, g, m, lv, h } = calc(), B = on() ? C.BUREAUS : R.BUREAUS, bk = bureauKey(), xs = on() ? C.extras(a) : {};
  dress();
  const src = photoUrl(a);
  put('pic', `<button id="photo">${src ? `<img src="${src}" alt="Photo of ${esc(label(a))}">` : `<img src="${faceUrl()}" alt="Stand-in portrait">`}<span>${src ? 'Change photo' : 'Add your photo'}</span></button>${src ? '<button id="nophoto">Remove photo</button>' : '<button id="newface">Different face</button><button id="pickface">Choose a photo</button>'}`);
  put('who', isNW() ? NWUI.who() : isSI() ? SIUI.who() : rulesPick() + missionField() + inp('name', 'Name', a.name, 'autocomplete="off"') + inp('alias', 'Alias', a.alias, 'autocomplete="off"') + inp('code', 'Code name', a.code, 'autocomplete="off"') + inp('owner', 'Player name', a.owner) + orgField() + sel('bureau', 'Bureau', bk, Object.entries(B).map(([k, b]) => [k, b.name])) + inp('origin', 'National origin', a.origin) + sel('player', 'Character type', a.player ? 'y' : 'n', [['y', 'Player character'], ['n', 'Non-player (no bonus)']]) + inp('race', 'Race', a.race) + inp('residence', 'Residence', a.residence) + inp('cover', 'Cover occupation', a.cover));
  put('rank', isNW() ? NWUI.rank() : isSI() ? SIUI.rank() : `<span>${B[bk].section}: ${B[bk].name}</span><span>Level <b class="v">${lv.level}</b> ${lv.rank}</span><span class="dim">${lv.next.toLocaleString('en-US')} points for level ${lv.level + 1}</span>${on() ? C.classes(a).map(c => `<span>Level <b class="v">${c.level}</b> ${c.name}</span>`).join('') : ''}`);
  put('prim', R.PRIMARY.map(([k, n]) => `<div>${n}<strong>${t[k]}</strong><span class="dim">${a.player ? 'Bonus +' + R.bonus(a.rolls[k]) : 'No bonus'}${xs[k] ? ', Companion +' + xs[k] : ''}</span><div class="in">${inp('r-' + k, 'Die roll', a.rolls[k], 'inputmode="numeric"')}${inp('im-' + k, 'Improved', a.imp[k] || 0, 'inputmode="numeric"')}${inp('lo-' + k, 'Lost', a.lost[k] || 0, 'inputmode="numeric"')}</div></div>`).join(''));
  put('life', `<div>Life level<br><strong>${t.life - a.wounds}</strong> of ${t.life}</div>${inp('wounds', 'Damage taken', a.wounds, 'inputmode="numeric"')}`);
  put('der', [...R.DERIVED, ...(on() ? C.DERIVED : [])].map(([k, n, how]) => `<div>${n}<i style="width:${Math.max(0, Math.min(100, t[k] / (k === 'movement' ? 3 : k === 'hth' || k === 'wrestling' || k === 'surprise' ? 2 : 1)))}%"></i><b class="v">${t[k]}</b><span>${how}</span></div>`).join(''));
  const iv = R.improvement(xpNow(), a.imp);
  put('xpbox', inp('xp', 'Total experience', xpNow(), 'inputmode="numeric"') + `<div>Used on traits<br><b class="v">${iv.used.toLocaleString('en-US')}</b></div><div>Unused<br><b class="v">${iv.unused.toLocaleString('en-US')}</b></div>` + `<div>Fame points left<br><b class="v">${Math.max(0, lv.level - a.fameUsed)}</b> of ${lv.level}</div><div>Fortune points used<br><b class="v">${a.luckUsed}</b></div><button id="fame" ${lv.level > a.fameUsed ? '' : 'disabled'}>Use Fame</button><button id="fortune">Try Fortune</button>`);
  put('xpnote', iv.points < 0 ? `<span class="warn">Traits have been improved ${-iv.points} more than this experience allows.</span>` : `Every full 100 points buys 1 trait point. ${iv.points ? `${esc(label(a))} has <b>${iv.points}</b> to spend: add them under “Improved” in Traits.` : 'None to spend yet.'}`);
  const inj = R.injury(W.place, +W.type, W.serious === 'y', W.by === 'y', t), loss = l => Object.entries(l).filter(([, v]) => v).map(([k, v]) => v + ' ' + R.PRIMARY.find(p => p[0] === k)[1].toLowerCase()).join(', ');
  put('wform', sel('wo-place', 'Where', W.place, Object.keys(R.PLACES).map(x => [x, x])) + sel('wo-type', 'Type of wound', +W.type, R.WOUNDS.map((x, i) => [i, x])) + sel('wo-serious', 'How bad', W.serious, [['n', 'Light'], ['y', 'Serious']]) + sel('wo-by', 'Extra damage by location', W.by, [['n', 'Not used'], ['y', 'Optional rule on']]) + '<button id="wroll">Roll a wound</button>');
  put('wout', `<b class="v">${inj.damage}</b> damage${loss(inj.loss) ? `. Loses ${loss(inj.loss)}` : ''}.${inj.check && inj.check.some(Boolean) ? ` Roll for blindness (${inj.check[0]}%), deafness (${inj.check[1]}%) and unconsciousness (${inj.check[2]}%).` : ''}`);
  put('hurt', (a.injuries.length ? a.injuries.map(i => `<p>${i.serious ? 'Serious' : 'Light'} ${R.WOUNDS[i.type].toLowerCase()}, ${esc(i.place.toLowerCase())}: ${i.damage} damage${loss(i.loss) ? `, ${loss(i.loss)} lost for now` : ''}${loss(R.lasting(i)) ? `; ${loss(R.lasting(i))} will be permanent` : ''}</p>`).join('') : '') + (a.wounds || a.injuries.length ? `<h3>Rest and recuperation</h3><div class="form">${sel('wo-care', 'Care', W.care, [['h', 'Hospital, 1 point a day'], ['r', 'Rest, 1 point every 3 days']])}${inp('wo-days', 'Days', W.days, 'inputmode="numeric"')}<button id="heal">Recover</button></div>` : '<p class="dim" style="border:0">No injuries.</p>'));
  const ms = mission(), sp = ms.m.special;
  put('mform', sel('mi-i', 'Mission task', M.i, R.MISSIONS.map((x, i) => [i, x.name, x.co]).filter(x => !x[2] || on()).sort((p, q) => p[1].localeCompare(q[1]))) + (ms.m.human ? inp('mi-target', ms.m.human === 2 ? 'Target\u2019s level (blank if nobody)' : 'Target\u2019s level (0 for civilians)', M.target, 'inputmode="numeric"') : '') + (sp ? inp('mi-amount', sp === 'moves' ? 'Moves tailed' : ({ ransom: 'Ransom paid', blackmail: 'Blackmail paid', each: 'Leaders identified', sell: 'Value sold, dollars', value: 'Value handled, dollars' })[sp], M.amount, 'inputmode="numeric"') : '') + inp('mi-die', 'Pay die, 1\u201310', M.die, 'inputmode="numeric"') + inp('mi-team', 'Agents taking part', M.team, 'inputmode="numeric"') + '<button id="mroll">Roll pay die</button>');
  const rows = logRows(), sums = campTotals(), picks = [['', 'No campaign'], ...missionsFor(a)], now = onMission(a); if (shown !== '*' && !sums.some(z => z.key === shown)) shown = '*';
  put('campbox', sel('campaign', 'Current campaign', now, picks) + `<p class="dim" id="camphint">${picks.length > 1 ? 'Everything logged from now on counts toward this campaign. It also puts the agent on that mission.' : 'Choose New mission at the top of the page to create the first one.'}</p>`);
  put('campsum', sums.some(z => z.name) ? `<h3>By campaign</h3>${sums.map(z => `<div class="line"><span>${esc(z.name || 'No campaign')}</span><span class="dim">${z.n} task${z.n === 1 ? '' : 's'}</span><b class="v">${signed(z.xp) || 0}</b><span class="lm">${z.money ? (z.money > 0 ? '+' : '') + usd(z.money) : ''}</span></div>`).join('')}` : '');
  const loose = rows.filter(z => !campOf(z.x)[0]).length;
  put('logtools', (sums.length > 1 ? sel('logshow', 'Show', shown, [['*', 'All campaigns'], ...sums.map(z => [z.key, z.name || 'No campaign'])]) : '') + (now && loose ? `<button id="logfill">Put ${loose} without a campaign in ${esc(missions[now].name)}</button>` : ''));
  put('xplog', rows.filter(z => shown === '*' || campOf(z.x)[0] === shown).reverse().map(({ x, i, when, what, more, total }) => `<div class="line"><span class="dim">${esc(when)}</span><div>${esc(what)}${more.map(m => `<div class="dim">${m === x.up ? `<b>${esc(m)}</b>` : esc(m)}</div>`).join('')}</div>${pickCamp(x, i, what, picks)}<div class="lx">${x.xp ? `<b class="v">${signed(x.xp)}</b>` : ''}</div><div class="lm">${x.money ? (x.money > 0 ? '+' : '') + usd(x.money) : ''}</div><div class="lt">${total.toLocaleString('en-US')}</div>${['mission', 'hand'].includes(x.kind) ? `<button class="x" id="xe-${i}" aria-label="Take back ${esc(what)}">×</button>` : '<span></span>'}</div>`).join('') || '<p class="dim">Nothing yet. Mission tasks, courses, trait improvements and experience changes are listed here as you make them.</p>');
  $('xploghead').hidden = !rows.length;
  put('mout', `Reward: <b class="v">${ms.xp.toLocaleString('en-US')}</b> experience and <b class="v">${usd(ms.pay)}</b>${bk === ms.m.bureau ? ', bureau bonus included' : ''}.${M.team > 4 ? ' <span class="dim">Pay for teams over four assumes everyone is the same level.</span>' : ''}`);
  const kp = a.imp.kn || 0;
  put('other', `Every other area scores ${R.otherAreas(baseKn())}. ${kp ? `The ${kp} Knowledge improved so far gives ${kp * 5} points to add to area scores, up to 150 each. ` : ''}You may pick any area marked “your choice.”`);
  const areas = (on() ? C.AREAS : R.AREAS).map(x => [x, areaName(x)]), raised = on() ? Object.entries(C.areaBonus(a)).filter(([k]) => !a.areas.some(x => x.area === k)) : [];
  put('areas', a.areas.map((x, i) => !on() && C.NEW_AREAS.includes(x.area) ? '' : `<div class="line">${sel('a-' + i, '', x.area, areas)}<input id="s-${i}" aria-label="Score" inputmode="numeric" value="${areaScore(x) + bonusTo(x.area)}"><button class="x" id="xa-${i}" aria-label="Remove ${esc(x.area)}">×</button>${x.choice || bonusTo(x.area) ? `<span class="dim" style="grid-column:1/-1">${[x.choice ? 'Your choice' : '', bonusTo(x.area) ? 'includes ' + bonusTo(x.area) + ' from the Companion' : ''].filter(Boolean).join('; ')}</span>` : ''}</div>`).join('') + (raised.length ? `<p class="dim" style="margin-top:8px">Also raised by the Companion: ${raised.map(([k]) => `${esc(areaName(k))} <b>${C.area(a, k)}</b>`).join(', ')}.</p>` : ''));
  put('langs', `<div class="line"><input id="native" list="lg" aria-label="Native language" value="${esc(a.native.name)}"><input id="ns" aria-label="Native fluency" inputmode="numeric" value="${native()}"><span class="dim">native</span></div>` + a.langs.map((l, i) => `<div class="line"><input id="l-${i}" list="lg" aria-label="Language" value="${esc(l.name)}"><input id="f-${i}" aria-label="Fluency" inputmode="numeric" value="${langScore(l)}"><button class="x" id="xl-${i}" aria-label="Remove ${esc(l.name)}">×</button></div>`).join('') + tongues().map(([n, v]) => `<p class="dim">With college study, ${esc(n)} is <b>${v}</b>.</p>`).join(''));
  put('body', `<div>${sel('sex', 'Sex', a.sex, [['m', 'Male'], ['f', 'Female']])}${sel('hand', 'Handedness', a.hand, ['Right', 'Left', ...(on() || a.hand === 'Ambidextrous' ? ['Ambidextrous'] : [])].map(x => [x, x]))}${inp('weight', 'Weight', weightNow())}</div><p>Height <b class="v">${h.text}</b></p><div style="margin-top:8px">${inp('years', 'Current age', ageNow(), 'inputmode="numeric"')}${sel('specs', 'Glasses', a.specs.on ? 'y' : 'n', [['n', 'Not needed'], ['y', 'Needed']])}</div>${a.specs.on ? `<p>Without them, coordination drops ${a.specs.pct}% to <b class="v">${R.withoutGlasses(t.cd, a.specs.pct)}</b>. ${a.specs.noContacts ? 'Cannot wear contact lenses.' : 'Can wear contact lenses.'}</p>` : ''}`);
  put('cash', `<div>Money left<br><b class="v ${g.left < 0 ? 'warn' : ''}" style="font-size:36px">${usd(g.left)}</b></div><div class="dim">Started with $400${g.funds ? ` and ${usd(g.funds)} for clothing or a vehicle` : ''}<br>Spent ${usd(g.spent)}${g.fees ? `, with ${usd(g.fees)} on courses` : ''}<br>${R.funds(a) < 0 ? 'Paid out' : 'Added'} ${usd(Math.abs(R.funds(a)))} since</div>`);
  $('moneylink').textContent = `${$('money').hidden ? 'See' : 'Hide'} money history (${a.ledger.length})`;
  put('money', moneyRows().map(([when, why, amt, i]) => `<div class="line"><span class="dim">${esc(when)}</span><span>${esc(why)}</span><b class="v" style="font-size:16px">${amt > 0 ? '+' : ''}${usd(amt)}</b>${i === undefined ? '<span></span>' : `<button class="x" id="xm-${i}" aria-label="Remove ${esc(why)}">×</button>`}</div>`).join('') + `<p style="margin-top:10px">Total received: <b class="v">${usd(moneyRows().reduce((s, x) => s + x[2], 0))}</b>. <span class="dim">Purchases are listed under equipment.</span></p>`);
  put('own', a.gear.length ? a.gear.map((x, i) => { if (!live(x)) return ''; const it = x.custom || R.ITEMS[x.name], w = it.hi ? it.hi + ' lb each' : 'No weight listed'; return `<div class="line"><div class="nm">${x.custom ? '' : icon(it.name)}<div>${esc(it.name)}<div class="dim">${w}${it.note ? '. ' + esc(it.note) : ''}</div></div></div>${inp('q-' + i, 'Owned', x.q, 'inputmode="numeric"')}${inp('c-' + i, 'Carried', x.c, 'inputmode="numeric"')}${inp('p-' + i, 'Paid each', x.paid, 'inputmode="decimal"')}<button class="x" id="xg-${i}" aria-label="Remove ${esc(it.name)}">×</button></div>`; }).join('') : '<p class="dim">Nothing owned yet. Add equipment from the list below.</p>');
  put('load', `<h3>Carrying ${g.lb} of ${m.max} pounds: <span class="${m.factor < .5 ? 'warn' : ''}">${m.load}</span></h3><p class="dim">${m.fitness} fitness. Feet per five-second turn, with this load. Weight ranges count at their heaviest.</p>`);
  put('moves', m.feet.map(f => `<div>${f.how}<br><b class="v">${+f.ft.toFixed(2)} ft</b></div>`).join(''));
  for (const k of ['notes', 'bio']) if ($(k).value !== (a[k] || '')) $(k).value = a[k] || '';
  const arms = armed();
  put('arms', arms.length ? arms.map(x => { const w = aim(x, t), list = v => v.map(n => n + '%').join(' / '), i = a.gear.indexOf(x);
    const fit = R.ACCESSORIES.filter(c => (!c.co || on()) && (c.ok ? c.ok(x.name, w) : c.fits.includes(w.cat)) && (x.mods?.[c.key] || a.gear.some(g => g.name === c.item && g.q)));
    return `<div><div class="gt">${icon(x.name)}<strong>${esc(x.name)}</strong>${x.c ? '' : ' <span class="dim">not carried</span>'}</div><div class="rng${w.near ? ' five' : ''}">${R.RANGES.flatMap(([n, ft], i) => w.near && i === 2 ? [['Near medium', '51\u2013150 ft', w.near], [n, '151\u2013300 ft', w.at[i]]] : [[n, ft, w.at[i]]]).map(([n, ft, v]) => `<div>${n} <span class="dim">${ft}</span><b class="v" ${v && v.length > 1 ? 'style="font-size:15px"' : ''}>${v ? list(v) : 'No'}</b></div>`).join('')}</div>${fit.length ? `<div class="row" style="margin-bottom:6px">${fit.map(c => `<label class="chk"><input type="checkbox" id="${c.key}-${i}" ${x.mods?.[c.key] ? 'checked' : ''}>${c.item}</label>`).join('')}</div>` : ''}<div class="rng six">${[['Base accuracy', w.base], ['Base speed', w.baseSpeed, w.speed], ['Rate', w.rate, 'per ' + w.per], ['Ammunition', w.ammo || 'None'], ['Hand-to-hand', w.hwv], ['Concealed', w.dec === null ? 'No' : t.deception + w.dec, w.dec === null ? 'too large to hide' : 'deception'], ...(w.trained ? [['Practice', '+' + w.trained, 'included']] : [])].map(([n, v, u]) => `<div>${n}<b class="v">${v}</b>${u ? `<span class="dim">${u}</span>` : ''}</div>`).join('')}</div>${w.chokes ? '<p class="dim">Shotgun chances are for full / modified / improved choke.</p>' : ''}${gunState(x, i, t)}</div>`; }).join('') : '<p>No weapons yet. Pick one below.</p>');
  put('encbar', a.enc ? `<b>Turn ${a.enc.turn}, phase ${a.enc.phase}</b><button id="phase">Next phase</button><button id="turn">New turn</button><button id="encend">End encounter</button>` : '<button id="phase">Start encounter</button><span class="dim">Tracks shots, jams and reloads phase by phase.</span>');
  drawSquad();
  drawShot(t);
  $('pk-o-arm').textContent = `Choose from ${Object.values(R.ITEMS).filter(i => R.WEAPONS[i.name] && (!i.co || on())).length} weapons`;
  drawCompanion(t);
  $('undo').disabled = !past.length; $('abname').textContent = a.name?.trim() || (a.code ? `Code name ${a.code}` : 'New agent'); $('abnote').textContent = saved[a.id] ? 'Changes are saved as you make them.' : 'Not stored yet. Store this agent to keep it.'; $('keep').hidden = !!saved[a.id]; $('del').hidden = !saved[a.id];
  if (window.BUILD && window.ROLLS) { BUILD.draw(a); ROLLS.draw(a); }
  drawTabs();
  if (nwMen()) NWUI.drawMen(); if (isSI() || siMen()) SIUI.drawMen(); if (isNW()) NWUI.draw(); else if (isSI()) SIUI.draw();
}
const tongues = () => on() ? Object.entries(C.fluency(a)).map(([n, v]) => { const l = a.langs.find(x => x.name === n), was = n === a.native.name ? native() : l ? langScore(l) : 0; return [n, Math.max(was, Math.min(95, was + v))]; }) : [];
const area2 = (id, title, v) => `<div><label for="${id}">${title}</label><textarea id="${id}">${esc(v)}</textarea></div>`;
const day = iso => { if (!iso) return 'Earlier'; const [y, m, d] = iso.split('-'); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const moneyRows = () => [['Start', 'Agency starting money', R.START_MONEY], ...(on() ? [['Start', 'Family funds, for clothing or a vehicle', C.social(a).funds]] : []), ...a.ledger.map((x, i) => [day(x.date), x.why, x.amount, i])];
let catsFor = null;
function drawCompanion(t) {
  $('copanel').hidden = $('college').hidden = !on();
  if (catsFor !== on()) { catsFor = on(); const v = $('cat').value; $('cat').innerHTML = Object.keys(R.GEAR).filter(c => on() || !c.startsWith('Companion')).map(c => `<option>${esc(c)}</option>`).join(''); if ([...$('cat').options].some(o => o.value === v)) $('cat').value = v; shop(); }
  if (!on()) return;
  const o = a.co, b = C.BUILDS[t.build], mil = C.military(a), same = x => [x, x];
  put('cofile', inp('co-hair', 'Hair', o.hair) + inp('co-eyes', 'Eyes', o.eyes) + inp('co-skin', 'Complexion', o.skin) + sel('co-blood', 'Blood type', o.blood, C.BLOOD.map(same)) + inp('co-finger', 'Fingerprints', o.finger) + inp('co-voice', 'Voice print', o.voice) + inp('co-retina', 'Retinal pattern', o.retina) + inp('co-marks', 'Distinguishing marks', o.marks));
  put('cobuild', `Physique: <b>${b[0]}</b>. ${b[1]}. It comes from height, weight and starting strength.`);
  put('coedu', o.deg.map((x, i) => `<div class="deg">${sel('cda-' + i, 'Field of study', x.area, C.AREAS.map(n => [n, areaName(n)]))}${sel('cdd-' + i, 'Degree', x.deg, Object.entries(C.DEGREES).map(([k, d]) => [k, `${d[0]}, +${d[1]}`]))}<button class="x" id="xd-${i}" aria-label="Remove degree">×</button></div>`).join('') + '<button id="adddeg">Add a degree</button>');
  put('comil', sel('co-branch', 'Branch', o.mil.branch, [['', 'Did not serve'], ...Object.keys(C.RANKS).map(same)]) + (o.mil.branch ? inp('co-service', `Years served, up to ${C.maxYears(a)}`, mil.years, 'inputmode="numeric"') + inp('co-rankroll', 'Rank roll', o.mil.roll, 'inputmode="numeric"') + sel('co-officer', 'Joined as', o.mil.officer ? 'y' : 'n', [['n', 'Enlisted, by rank roll'], ['y', 'Officer, with a degree']]) : ''));
  put('comilnote', mil.served ? `Rank: <b>${mil.rank}</b>. Decorations: <b>${mil.awards}</b>. Adds ${mil.years + 4 * mil.awards} to ${o.mil.branch === 'Navy' ? 'Naval Science' : 'Military Science'}.` : 'No service record.');
  put('coali', C.ALIGN.map(([n], i) => inp('co-al' + i, `${n}: ${C.alignment(i, o.al[i])}`, o.al[i], 'inputmode="numeric"')).join(''));
  const s = C.social(a), j = C.JOBS[o.job.area];
  put('cojob', sel('co-soc', 'Social level', C.SOCIAL.find(x => o.soc <= x[0])[0], C.SOCIAL.map(x => [x[0], x[1]])) + sel('co-job', 'Cover job draws on', o.job.area, [['', 'No particular area'], ...C.AREAS.map(n => [n, areaName(n)])]) + `<div>Annual income<br><b class="v">${usd(C.income(a))}</b></div>`);
  put('cojobnote', j ? `For example ${j[3]}. ${j[0]}% chance of getting away for a mission; pay rises ${j[2]}% a year. Type the job title under Cover occupation above.` : 'Pick the area of knowledge behind the cover job to set its pay and raise that area.');
  put('copast', `<div>${esc(C.BUREAUS[o.bureau].name)}, current<br><b class="v">${C.current(a).toLocaleString('en-US')}</b></div>` + Object.keys(o.past).map(k => inp('cx-' + k, `${C.BUREAUS[k].name}, level ${C.levelIn(k, o.past[k]).level}`, o.past[k], 'inputmode="numeric"')).join(''));
  put('copastnote', `Experience stays with the bureau where it was earned. Change bureaus at the top of the page and this agent’s earlier record is kept here.${C.bureauNote(a) ? ` <span class="warn">${C.bureauNote(a)}</span>` : ''}`);
  put('copeople', area2('co-relatives', 'Relatives and dependents', o.relatives) + area2('co-motives', 'Motivations', o.motives) + area2('co-friends', 'Friends', o.friends) + area2('co-contacts', 'Contacts', o.contacts) + area2('co-enemies', 'Enemies', o.enemies));
  const c = C.COURSES.find(x => x.name === K.name); if (c.specs && !c.specs.includes(K.spec)) K.spec = c.specs[0]; if (!c.specs && !c.type) K.spec = '';
  const e = C.enroll(a, K.name, K.spec, K.weeks), names = { ass: 'Assassination', con: 'Confiscation', inv: 'Investigation', tec: 'Technical' };
  put('cform', `<div><label for="ck-name">Course</label><select id="ck-name">${Object.keys(names).map(k => `<optgroup label="${names[k]}">${C.COURSES.filter(x => x.of === k).map(x => `<option${x.name === K.name ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></div>` + (c.specs ? sel('ck-spec', 'Specialty', K.spec, c.specs.map(same)) : c.type ? inp('ck-spec', c.type, K.spec, c.lang ? 'list="lg"' : '') : '') + (c.weekly ? inp('ck-weeks', `Weeks, 1\u2013${c.weeks}`, e.weeks, 'inputmode="numeric"') : ''));
  const lack = e.again ? 'This course is already finished.' : c.type && !K.spec.trim() ? `Fill in the ${c.type.toLowerCase()} first.` : e.missing.length ? `Not qualified yet. Needs ${e.missing.join(', ')}.` : '';
  put('cout', `<b class="v">${usd(e.cost)}</b>${e.off ? ` after ${e.off}% off for level` : ''}, <b class="v">${e.time}</b> weeks, <b class="v">${e.xp}</b> experience.${c.gains.length ? ` Raises ${c.gains.map(k => C.TRAIT[k].toLowerCase()).join(', ')} by 1\u201310${c.gains.length > 1 ? ' each' : ''}.` : ''} ${c.able}${lack ? `<br><span class="warn">${esc(lack)}</span>` : ''}`);
  $('cgo').disabled = !!lack;
  put('cdone', o.courses.length ? '<h3>Completed</h3>' + o.courses.map((x, i) => `<div class="taken"><div><b>${esc(x.name)}${x.spec ? ': ' + esc(x.spec) : ''}</b><div class="dim">${courseNote(x)}</div></div><button class="x" id="xc-${i}" aria-label="Remove ${esc(x.name)}">×</button></div>`).join('') : '');
}
const courseNote = x => esc([...Object.entries(x.gains).map(([k, v]) => `${C.TRAIT[k]} +${v}`), x.hit ? `Hit chance +${x.hit}` : '', x.fluency ? `Fluency +${x.fluency}` : '', ...Object.entries(x.aok).map(([k, v]) => `${areaName(k)} +${v}`)].filter(Boolean).join(', ')) + `. ${x.xp} experience, ${usd(x.cost)}. ${C.COURSES.find(c => c.name === x.name).able}`;
PICK.kinds['o-arm'] = () => ({ title: 'Choose a weapon', cols: [['pwv', 'Hit value', 'hit value'], ['rm', 'Point blank / short / medium / long', 'range'], ['speed', 'Speed', 'speed'], ['rate', 'Shots', 'shots'], ['ammo', 'Rounds', 'rounds'], ['hwv', 'Hand value', 'hand value'], ['dec', 'Hiding', 'hiding'], ['wt', 'Pounds', 'pounds', 'up'], ['cost', 'Cost', 'cost', 'up']],
  rows: Object.values(R.ITEMS).filter(i => R.WEAPONS[i.name] && (!i.co || on())).map(i => { const w = R.WEAPONS[i.name], n = v => v === null || v === undefined ? '\u2014' : v > 0 ? '+' + v : String(v).replace('-', '\u2212'), num = v => v === null || v === undefined ? null : v; return { id: i.name, name: i.name, src: i.src === 'Dragon' ? 'Dragon magazine' : i.src === 'Packing Heat' ? 'Packing Heat, by Patrick M. Murphy' : i.co ? 'Companion' : 'Rulebook', type: { Military: 'Military weapons', 'Non-lethal': 'Non-lethal weapons' }[i.kind] || i.kind || (/^Companion (military|hand)/.test(i.cat) ? i.cat.replace('Companion ', '').replace(/^./, c => c.toUpperCase()) : w.cat), note: i.note || '', pwv: w.pwv, rm: w.rm.map(n).join(' / '), speed: w.speed, rate: w.rate + (w.per === 'turn' ? ' a turn' : ''), ammo: String(w.ammo || '').replace(/,(?=\d)/g, ', '), hwv: w.hwv || '', dec: n(w.dec), wt: i.hi || '', cost: i.cost ? usd(i.cost) : '', sort: { rm: num(w.rm[2]) ?? (w.rm[1] === null ? null : w.rm[1] - 1000), speed: w.spd, dec: num(w.dec), ammo: Math.max(0, ...R.sizes(w)) || null, cost: i.cost || null, wt: i.hi || null } }; }),
  note: 'Hit value and ranges add to Offense.', money: () => `${usd(calc().g.left)} left.`, add: v => { const i = R.ITEMS[v]; add({ name: i.name, q: 1, c: 1, paid: i.cost }); $('armsay').textContent = `${i.name} added and carried. Change the price or quantity under Equipment.`; } });
function aimMan(id) { const m = squad()?.men.find(z => z.id === id); H = { ...H, npc: m ? id : null, off: null, arm: null, shot: null, wound: 'auto', choke: m && R.WEAPONS[m.weapon].cat === 'Shotguns' ? 2 : 0, round: m && m.ammo === 'gyrojet' ? 'gyro' : 'std' }; delete was.hform; }
const chance = v => v === null ? 'No' : v + '%', plural = (n, w) => n === 1 ? w : /^second in/i.test(w) ? w.replace(/econd/, 'econds') : w.endsWith('staff') ? w : /person$/.test(w) ? w.replace(/person$/, 'people') : /man$/.test(w) && !/^[Mm]arksman$/.test(w) ? w.replace(/man$/, 'men') : w.endsWith('boss') ? w + 'es' : w === 'Marksman' ? 'Marksmen' : w === 'marksman' ? 'marksmen' : w + 's';
const makeup = men => { const c = {}; for (const t of [...Object.keys(R.NPC), ...Object.keys(NWO.MEN), ...Object.keys(SI.MEN)]) { const n = men.filter(m => m.type === t).length; if (n) c[t] = n; } return Object.entries(c).map(([k, n]) => `${n} ${plural(n, TYPE(k).name.toLowerCase())}`).join(', '); };
const knows = m => (m.knows || []).map(([n, v]) => (n.startsWith('Engineering, ') ? n.slice(13).split('/')[0] + ' Engineering' : areaName(n)) + ' ' + v).join(', ');
const grouped = (id, title, v, groups) => `<div><label for="${id}">${title}</label><select id="${id}">${groups}</select></div>`, option = (v, n, now) => `<option value="${esc(v)}"${v === now ? ' selected' : ''}>${esc(n)}</option>`;
const reopen = t => { const z = hqAgain; hqAgain = ''; if (z && !squadUp() && !rosterUp() && !villUp()) z === 'villains' ? villScreen(true) : z !== 'home' && missions[t] ? hqOpen(true) : opsHome(true); };      // after a reload, back to where the Admin was
function drawTabs() {
  if (!store) return;
  const t = theTab(), all = missionList(), here = x => t === 'all' || onMission(x) === t;
  const mc = reopen(t), people = Object.values(saved).filter(here).sort(byName(label)), lists = plainLists().filter(here).sort(byName(s => s.name)), up = squadUp(), q = squad();
  const now = all.filter(m => !OPLOG.over(m) || m.id === t), top = (v, n) => `<option value="${esc(v)}"${t === v ? ' selected' : ''}>${esc(n)}</option>`, pickOne = now.map(m => top(m.id, m.name)).join('');
  put('mtabs', hqUp() ? `<button id="toall">\u2039 All missions</button>${now.length > 1 ? `<label for="mshow">Mission</label><select id="mshow">${pickOne}</select>` : ''}` : `${all.length ? `<label for="mshow">Show</label><select id="mshow">${top('all', up ? 'All henchmen' : 'Everyone')}${pickOne ? `<optgroup label="On a mission">${pickOne}</optgroup>` : ''}${top('', 'Not on a mission')}</select>` : ''}<button id="mnew">New mission</button>`);
  put('mbar', !missions[t] ? '' : hqUp() ? missions[t].guest || !OPLOG.over(missions[t]) ? '' : '<button id="medit">Edit or delete this record</button>' : `<button id="mhq">${missions[t].guest ? 'Open briefing: ' : 'Open mission: '}${esc(missions[t].name)}</button>`);
  const few = l => { if (l.length <= 8) return l.map(person); const i = l.findIndex(s => s.id === a.id), k = i > 6 ? [...l.slice(0, 6), l[i]] : l.slice(0, 7); return [...k.map(person), `<button data-tolist="1">All ${l.length}\u2026</button>`]; };
  const group = (n, l) => l.length ? `<span class="gl">${n}</span>` + l.join('') : '', person = s => `<button data-id="${esc(s.id)}" aria-pressed="${!up && !hqUp() && s.id === a.id}">${esc(label(s))}</button>`;
  put('files', (up ? '' : group('Agents', few(people.filter(s => s.player !== false))) + group('NPCs', few(people.filter(s => s.player === false)))) + (!up ? '' : group('Lists', lists.map(s => `<button data-squad="${esc(s.id)}" aria-pressed="${up && q === s}">${esc(s.name)} (${s.men.length})</button>`)))
    || (missions[t] ? `<p>${up ? 'No henchmen' : 'No stored agents'} on this mission yet.</p>` : up ? `<p>${t === '' ? 'Every list is on a mission.' : 'No henchmen stored yet. Create a list below.'}</p>` : t === '' && Object.keys(saved).length ? '<p>Everyone is on a mission.</p>' : '<p>No agents stored yet. Roll one you like, then store it.</p>'));
  window.WELCOME?.draw(); window.NEWS?.ready(); if (rosterUp()) ROSTER.draw(); if (villUp()) VILLAINS.draw();
  if (hqUp()) { if (lobbyUp()) HQ.lobby(); else if (missions[t]) HQ.draw(); else opsHome(true); }
}
function dropFrom(x) { if (x.men) { x.mission = ''; keepSquad(x); } else if (x.id === a.id) edit(() => { a.mission = ''; }); else { const y = clone(x); y.mission = ''; storeAgent(y); } }
function assign(x, id) {                                   // move a stored agent, NPC or henchmen list
  if (onMission(x) === id) return;
  if (x.men) { x.mission = id; keepSquad(x); }
  else if (x.id === a.id) edit(() => { a.mission = id; });
  else { const y = clone(x); y.mission = id; storeAgent(y); }
}
let editing = null;                                        // the mission open in the dialog; '' for a new one
function missionForm(id, redo) {
  if (!store) { say('Still opening your stored agents. Try again in a moment.'); return; }
  const at = id && missions[id], begun = at && [...Object.values(saved), ...Object.values(squads)].some(x => onMission(x) === id);
  editing = id; const m = at || { name: '', notes: '' }, rules = $('mdlg').open && $('md-rules') && redo ? $('md-rules').value : rulesOf(m), kept = redo && $('md-name') ? { name: $('md-name').value, notes: $('md-notes').value } : m, ticked = redo ? new Set([...$('mdbody').querySelectorAll('[data-who]:checked')].map(b => b.dataset.who)) : null, ok = x => ruleOf(x) === rules, people = Object.values(saved).filter(ok).sort(byName(label));
  const line = x => { const at = onMission(x); return `<label class="chk"><input type="checkbox" data-who="${esc(x.id)}" ${ticked?.has(x.id) || (id && x.mission === id) ? 'checked' : ''}><span>${esc(x.men ? `${x.name} (${x.men.length})` : label(x))}${at && at !== id ? ` <span class="dim">now on ${esc(missions[at].name)}</span>` : ''}</span></label>`; };
  const part = (n, l) => l.length ? `<h3>${n}</h3><div class="who">${l.map(line).join('')}</div>` : '';
  const roster = part('Agents', people.filter(x => x.player !== false)) + part('NPCs', people.filter(x => x.player === false)) + part('Henchmen', plainLists().filter(s => !s.cast && ok(s)).sort(byName(s => s.name)));
  $('mdbody').innerHTML = `<h2>${id ? 'Edit mission' : 'New mission'}</h2>${!id && window.IMPORT ? '<p class="row" style="margin:0 0 14px"><button id="mdpdf">Create from a PDF</button><span class="dim">or fill it in yourself:</span></p>' : ''}` + inp('md-name', 'Mission name', kept.name, 'maxlength="60" autocomplete="off"') + `<div><label for="md-notes">Briefing notes</label><textarea id="md-notes" maxlength="12000" style="height:110px">${esc(kept.notes)}</textarea></div>` + sel('md-rules', 'Rule set', rules, rules ? RULESETS : [['', 'Choose a rule set'], ...RULESETS]) + `<p class="dim">${!rules ? 'Choose the rules first, then you can add agents and henchmen who use them.' : begun && rules !== rulesOf(at) ? '<span class="warn">Saving this takes everyone using the old rules off the mission.</span>' : 'Everyone on a mission uses the same rules.'}</p>`
    + (OPLOG.over(at) ? '<p class="dim">This mission is concluded, so its roster is closed. Reopen it in the Ops Center to change who is on it.</p>' : !rules ? '' : roster ? `<p class="dim">Tick everyone on this mission. Only people using these rules are listed, and ticking someone moves them from any other mission.</p>${roster}` : '<p class="dim">No stored agents or henchmen use these rules yet. You can add them later.</p>')
    + `<p id="mdsay" class="warn" role="alert"></p><div class="row"><button class="main" id="mdsave">Save mission</button><button id="mdcancel">Cancel</button>${id ? '<button id="mddel">Delete mission</button>' : ''}</div>`;
  if (!$('mdlg').open) $('mdlg').showModal(); if (redo) { $('md-rules').focus(); return; } $('mdlg').scrollTop = 0; $('md-name').focus();
}
function saveMission() {
  const name = $('md-name').value.trim(); if (!name) { $('mdsay').textContent = 'Give the mission a name first.'; $('md-name').focus(); return; }
  if (!$('md-rules').value) { $('mdsay').textContent = 'Choose a rule set for this mission.'; $('md-rules').focus(); return; }
  const id = editing || 'm' + Date.now().toString(36) + R.d(9999).toString(36), m = missions[id] = { ...missions[id], id, kind: 'mission', name, notes: $('md-notes').value.trim(), rules: $('md-rules').value };
  for (const x of [...Object.values(saved), ...Object.values(squads)]) if (x.mission === id && !fits(x, m)) dropFrom(x);
  keepSquad(m);
  for (const box of $('mdbody').querySelectorAll('[data-who]')) { const x = saved[box.dataset.who] || squads[box.dataset.who]; if (!x) continue; if (box.checked) assign(x, id); else if (onMission(x) === id) assign(x, ''); }
  $('mdlg').close(); setTab(id); if (!editing || lobbyUp()) hqOpen(); draw();
}
const hqUp = () => document.documentElement.classList.contains('hq');
function dress() { const at = hqUp() ? 'toops' : villUp() ? 'tovill' : squadUp() ? 'tohench' : 'toagent'; for (const k of ['toagent', 'tohench', 'tovill', 'toops']) k === at ? $(k).setAttribute('aria-current', 'page') : $(k).removeAttribute('aria-current'); if (lobbyUp() || rosterUp() || villUp()) { document.documentElement.classList.remove('si', 'nwo', 'companion'); $('edname').textContent = ''; $('edition').textContent = ''; return; } if (hqUp()) { document.documentElement.classList.remove('si', 'nwo', 'companion'); $('edname').textContent = ({ o: 'Top Secret Original Edition', s: 'Top Secret/S.I.', n: 'Top Secret: New World Order' })[rulesOf(missions[theTab()])] || 'Not chosen yet'; $('edition').textContent = ''; return; } const nw = squadUp() ? nwMen() : isNW(), si = squadUp() ? siMen() : isSI(), c = squadUp() ? coMen() : on(); $('edname').textContent = nw ? 'Top Secret: New World Order' : si ? 'Top Secret/S.I.' : 'Top Secret Original Edition'; document.documentElement.classList.toggle('si', si); document.documentElement.classList.toggle('nwo', nw); $('edition').textContent = c && !si && !nw ? ' + Companion' : ''; document.documentElement.classList.toggle('companion', c); }
function drawSquad() {
  if (nwMen()) put('sform', NWUI.form(squad()) + rulesFor()); else if (siMen()) put('sform', SIUI.form() + rulesFor()); else drawForm();
  drawList();
}
const rulesFor = () => `<div class="lower">${sel('sq-co', 'Rules', nwMen() ? 'w' : siMen() ? 'i' : coMen() ? 'y' : 'n', [['n', 'Original rules'], ['y', 'With the Companion'], ['i', 'Top Secret/S.I.'], ['w', 'New World Order']])}${nwMen() ? NWUI.fit() : siMen() ? SIUI.fit() : sel('sq-fit', 'Traits', Q.fit, [['y', 'Suited to the role'], ['n', 'Straight rolls, by the book']])}${inp('sq-name', 'Name for a new list', Q.name, 'maxlength="60" autocomplete="off"')}${inp('sq-loc', 'Where they are now', Q.loc || '', 'maxlength="60" list="spots" autocomplete="off" placeholder="Optional, such as Front gate"')}</div>` + `<div class="row"><button class="main" id="smake">Create new list</button>${squad() && gameOf(squad()) === ruled() ? '<button id="smore">Add to the open list</button>' : ''}</div>`;
function drawForm() {
  const q = squad(), guns = Object.keys(R.GEAR).map(c => [c, Object.values(R.ITEMS).filter(i => i.cat === c && R.WEAPONS[i.name] && (!i.co || coMen()))]).filter(x => x[1].length), types = Object.entries(R.NPC).filter(x => !x[1].hide && (!x[1].co || coMen()));
  for (const r of Q.rows) { if (!types.some(x => x[0] === r.type)) { r.type = 'guard'; r.weapon = 'random'; } if (R.ITEMS[r.weapon]?.co && !coMen()) r.weapon = 'random'; }
  const total = Q.rows.reduce((n, r) => n + r.count, 0);
  put('sform', Q.rows.map((r, i) => `<div class="batch" role="group" aria-label="Type ${i + 1}">` + grouped('sq-type-' + i, 'Type', r.type, [...new Set(types.map(x => x[1].group))].map(g => `<optgroup label="${g}">${types.filter(x => x[1].group === g).map(([k, v]) => option(k, v.name, r.type)).join('')}</optgroup>`).join(''))
      + inp('sq-count-' + i, 'How many', r.count, 'inputmode="numeric"') + inp('sq-lv-' + i, 'Level', r.lv, 'inputmode="numeric"')
      + grouped('sq-weapon-' + i, 'Weapon', r.weapon, option('random', 'Random, by the book', r.weapon) + option('', 'Unarmed', r.weapon) + guns.map(([c, l]) => `<optgroup label="${esc(c)}">${l.map(z => option(z.name, z.name, r.weapon)).join('')}</optgroup>`).join(''))
      + (Q.rows.length > 1 ? `<button class="x" id="sx-${i}" aria-label="Remove ${esc(R.NPC[r.type].name)} row">×</button>` : '') + '</div>').join('')
    + `<div class="row"><button id="saddtype"${Q.rows.length >= types.length ? ' disabled' : ''}>Add another type</button><span class="dim">${total} in all${total > 100 ? '. A list holds up to 100.' : ''}</span></div>`
    + rulesFor());
}
function drawList() {
  const q = squad();
  const all = plainLists().sort((x, y) => x.name.localeCompare(y.name));
  put('slists', q ? sel('sqopen', 'Open list', q.id, all.map(s => [s.id, `${s.name} (${s.men.length})`])) + inp('sqname', 'List name', q.name, 'maxlength="60"') + (Object.keys(missions).length ? sel('sqmission', 'Mission', onMission(q), missionPick(q)) : '') + sel('sqby', 'Arrange by', ['added', 'place'].includes(q.by) ? q.by : 'type', [['type', 'Type'], ['place', 'Location'], ['added', 'Order added']]) + '<button id="sdoc">Printable list</button><button id="sdel">Delete list</button>' : '');
  put('spots', spots(q).map(z => `<option value="${esc(z)}">`).join(''));
  const cols = `<tr class="cols"><th class="name">Name<th>Life<th>Damage${R.PRIMARY.map(([, n]) => `<th>${n.replace('Physical s', 'S')}`).join('')}<th>Offense<th>Hand-to-hand<th>Knows best<th>Weapon<th>Point blank<th>Short<th>Medium<th>Long<th>Base speed<th>Rounds<th><th></tr>`;
  put('men', !q ? '' : foldBar(q) + (q.game && q.men.length ? (q.game === 'n' ? NWUI : SIUI).table(q, ranks(q)) : !q.men.length ? '<p>This list is empty. Add someone above.</p>' : `<table>${q.by === 'added' ? `<thead>${cols}</thead>` : ''}<tbody>${ranks(q).map(([head, l, type]) => (head ? grpRow(q, head, type, l, 21, cols) : '') + (menShut(q, type) ? [] : l).map(([m, i]) => { const s = R.npcStats(m), hasAmmo = m.weapon && R.sizes(R.WEAPONS[m.weapon]).length;
    return `<tr class="${s.left > 0 ? '' : 'down'}"><td class="name"><input id="mn-${i}" aria-label="Name" value="${esc(m.name)}"><span class="dim">${m.set ? esc(m.title || 'Named character') : `${R.NPC[m.type].name}, level ${m.lv}`}${m.armor ? '. ' + m.armor : ''}</span>${locBox(m, i)}<td><b>${Math.max(0, s.left)}</b>/${m.life}${s.left > 0 ? '' : ' <span class="warn">down</span>'}<td class="n"><input id="mh-${i}" aria-label="Damage to ${esc(m.name)}" inputmode="numeric" value="${m.hurt}">${R.PRIMARY.map(([k]) => `<td>${s.t[k]}`).join('')}<td><b>${s.t.offense}</b><td>${s.t.hth}<td class="know">${SKILLTAB.strip(m, 'o', 2) || 'Nothing special'}${m.co ? `<div class="dim">${esc(C.about(m))}</div>` : ''}<td class="wpn">${m.weapon ? icon(m.weapon) + esc(m.weapon) + (m.ammo ? `<br><span class="dim">${m.ammo}</span>` : '') : 'Unarmed'}${s.hits ? s.hits.map(v => `<td><b>${chance(v)}</b>`).join('') + `<td>${s.speed}` : '<td><td><td><td><td>'}<td class="n">${hasAmmo ? `<input id="ml-${i}" aria-label="Rounds left for ${esc(m.name)}" inputmode="numeric" value="${m.left}">` : ''}<td>${m.weapon ? `<button id="ma-${i}">Shoot</button>` : ''}<td><button class="x" id="mx-${i}" aria-label="Remove ${esc(m.name)}">×</button></tr>`; }).join('')).join('')}</tbody></table>`));
}
let squadTimer = 0;
function flushSquads() { clearTimeout(squadTimer); squadTimer = 0; if (!store) return; for (const id of dirty) { const s = squads[id] || villains[id] || missions[id] || logs[id]; if (s) { const x = clone(s); send(setDoc(x), store === localStore ? 'Saved in this browser only' : 'Saved'); } } dirty.clear(); }
function keepSquad(s) { if (!s) return; OPLOG.see(s); dirty.add(s.id); say('Saving…'); clearTimeout(squadTimer); squadTimer = setTimeout(flushSquads, 700); }
const shelf = x => x.kind === 'log' ? logs : x.kind === 'mission' ? missions : x.kind === 'villain' ? villains : x.rolls ? saved : squads;
function sortStored(all) {                                 // agents and NPC lists share one private store
  const got = {}, sq = {}, ms = {}, lg = {}, vl = {};
  for (const v of all) if (v && v.kind === 'log' && Array.isArray(v.items)) lg[v.id] = clone(v); else if (v && v.kind === 'mission') ms[v.id] = clone(v); else if (v && v.rolls) got[v.id] = R.upgrade(clone(v)); else if (v && v.kind === 'villain') { if (Array.isArray(v.men) && v.men[0] && TYPE(v.men[0].type)) vl[v.id] = clone(v); } else if (v && Array.isArray(v.men)) { sq[v.id] = clone(v); sq[v.id].men = sq[v.id].men.filter(m => TYPE(m.type)); }
  for (const id in held) if (saved[id]) got[id] = saved[id];
  for (const id of new Set([...dirty, ...Object.keys(held)])) if (squads[id]) sq[id] = squads[id]; else if (villains[id]) vl[id] = villains[id]; else if (missions[id]) ms[id] = missions[id]; else if (logs[id]) lg[id] = logs[id];
  squads = sq; villains = vl; missions = ms; logs = lg; const old = [...Object.values(got), ...Object.values(sq), ...Object.values(ms)]; for (const x of old) if (busy || timer || dirty.has(x.id)) OPLOG.first(x); else OPLOG.know(x); return got;
}
function recruit(into) {
  const game = ruled(), ui = game === 'n' ? NWUI : game === 's' ? SIUI : null, rows = ui ? ui.rows() : Q.rows, n = rows.reduce((t, r) => t + r.count, 0), had = into ? into.men.length : 0;
  if (had + n > 100) { $('ssay').textContent = had ? `A list holds up to 100 people. This one has ${had}, so there is room for ${100 - had} more.` : `A list holds up to 100 people, and this adds up to ${n}. Lower a number or make two lists.`; return; }
  const men = ui ? ui.recruit(() => R.npc('guard', 0, '', true).name) : Q.rows.flatMap(r => Array.from({ length: r.count }, () => (coMen() ? C : R).npc(r.type, r.lv, r.weapon, Q.fit === 'y'))), first = TYPE(rows[0].type).name;
  const s = into || { id: 's' + Date.now().toString(36) + R.d(9999).toString(36), kind: 'squad', ...(ui ? { game } : {}), mission: newcomer({ men: [], game: ui ? game : '' }), name: Q.name.trim() || `${rows.length > 1 ? 'Mixed group' : plural(2, first)}, ${day(today())}`, men: [] };
  let t = s.men.filter(m => m.type === 'force').length; for (const m of men) if (m.type === 'force') m.name = `Trooper ${++t}`;       // faceless, says the book
  const here = sameSpot(Q.loc, s); if (here) for (const m of men) m.loc = here;
  s.men.push(...men); squads[s.id] = s; openList = s.id; Q.name = ''; keepSquad(s); draw(); $('ssay').textContent = `${makeup(men)} added. ${s.name} now has ${makeup(s.men)}.${!into && missions[theTab()] && !onMission(s) ? ` It is not on ${missions[theTab()].name}, because that mission uses other rules.` : ''}`;
}
/* The list in display order: [heading, [[npc, its place in the list], …]]. By type unless the Admin picks the order added. */
const ORDER = [...Object.keys(R.NPC), ...Object.keys(NWO.MEN), ...Object.keys(SI.MEN)];
function ranks(q) {
  const all = q.men.map((m, i) => [m, i]); if (q.by === 'added') return [['', all]];
  if (q.by === 'place') return bySpot(all.sort((x, y) => ORDER.indexOf(x[0].type) - ORDER.indexOf(y[0].type)), x => x[0]).map(([t, l, k]) => [`${t} (${l.length})`, l, k]);
  return ORDER.map(t => [t, all.filter(x => x[0].type === t)]).filter(x => x[1].length).map(([t, l]) => [`${plural(2, TYPE(t).name)} (${l.length})`, l, t]);
}
/* Where each henchman is right now. Spelling follows a place already in use, so "lobby" joins "Lobby". */
const spot = m => String(m?.loc ?? '').trim(), NOWHERE = 'No location yet';
const spots = (q, but = []) => { const on = q ? onMission(q) : missions[theTab()] ? theTab() : '', l = Object.values(squads).filter(s => s === q || on && onMission(s) === on).flatMap(s => s.men).filter(m => !but.includes(m)).map(spot).filter(Boolean), seen = {}; for (const z of l) seen[z.toLowerCase()] ??= z; return Object.values(seen).sort((x, y) => x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' })); };
const sameSpot = (v, q, but) => { const t = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 60); return t && spots(q, but).find(z => z.toLowerCase() === t.toLowerCase()) || t; };
const bySpot = (l, of) => { const g = {}; for (const x of l) { const t = spot(of(x)); (g['at:' + t.toLowerCase()] ??= [t, []])[1].push(x); } return Object.entries(g).sort(([, [x]], [, [y]]) => !x - !y || x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' })).map(([k, [t, x]]) => [t || NOWHERE, x, k]); };
const moveMen = (s, men, v) => { const to = sameSpot(v, s, men); let n = 0; for (const m of men) if (spot(m) !== to) { if (to) m.loc = to; else delete m.loc; n++; } if (n) keepSquad(s); return n; };
const locBox = (m, i) => `<input class="loc" id="mp-${i}" list="spots" maxlength="60" autocomplete="off" placeholder="Location" aria-label="Location of ${esc(m.name)}" value="${esc(spot(m))}">`, locLine = m => spot(m) ? `<div style="font-size:8pt">Location: ${esc(spot(m))}</div>` : '';
/* On screen each type or place folds up from its heading. What is folded is remembered in this browser, list by list. */
let shutMen = new Set(); try { shutMen = new Set(JSON.parse(localStorage.getItem('folded-men') || '[]')); } catch {}
const menShut = (q, t) => !!t && shutMen.has(q.id + '|' + t), foldMen = (q, t, off) => { off ? shutMen.add(q.id + '|' + t) : shutMen.delete(q.id + '|' + t); try { localStorage.setItem('folded-men', JSON.stringify([...shutMen].slice(-400))); } catch {} };
const standing = (q, l) => { const n = l.filter(([m]) => !HQ.man(q, m)?.down).length; return n === l.length ? '' : `${n} standing`; };
const grpRow = (q, head, t, l, span, cols) => { const off = menShut(q, t), up = standing(q, l); return `<tr class="grp"><th colspan="${span}" scope="colgroup"><span><button class="gfold" data-gt="${esc(t)}" id="gt-${esc(t)}" aria-expanded="${!off}">${esc(head)}${up ? ` <span class="dim">${up}</span>` : ''}</button></span></th></tr>${off ? '' : cols}`; };
const foldBar = q => { if (!q || !q.men.length) return ''; const g = ranks(q), at = q.by === 'place', w = at ? 'locations' : 'types', many = g.length > 1; return `<div class="gbar"><div class="mover">${sel('mv-who', 'Move', 'all', [['all', `Everyone (${q.men.length})`], ...(many ? g.map(([h, , t]) => [t, h]) : [])])}${inp('mv-to', 'To this location', '', 'maxlength="60" list="spots" autocomplete="off"')}<button id="mvgo">Move</button></div>${many ? `<div class="gall"><button data-gtall="1">Collapse all ${w}</button><button data-gtall="">Expand all ${w}</button></div>` : ''}</div>`; };
document.addEventListener('click', e => {
  const b = e.target.closest?.('#men [data-gt], #men [data-gtall]'), q = b && squad(); if (!q) return; e.stopImmediatePropagation();
  if (b.dataset.gt) foldMen(q, b.dataset.gt, !menShut(q, b.dataset.gt)); else for (const [, , t] of ranks(q)) foldMen(q, t, !!b.dataset.gtall);
  drawList(); if (b.dataset.gt) $('gt-' + b.dataset.gt)?.focus();
}, true);
function squadDoc() {
  const q = squad(), cols = `<tr style="break-after:avoid"><th>Name<th>Life${R.PRIMARY.map(([, n]) => `<th>${n.replace('Physical s', 'S')}`).join('')}<th>Offense<th>Hand-to-hand<th>Knows best<th>Weapon<th>Point blank<th>Short<th>Medium<th>Long<th>Base speed<th>Rounds<th>Armor</tr>`; if (!q) return; const nwo = q.game === 'n', sheet = q.game && (nwo ? NWUI : SIUI);
  showDoc(q.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Henchmen', `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${esc(q.name)}</title><style>@page{size:landscape;margin:10mm}body{font:10pt/1.35 Arial,sans-serif;color:#000;background:#fff;margin:16px auto;padding:0 12px;max-width:270mm}h1{margin:0 0 4px;font-size:20pt}table{width:100%;border-collapse:collapse;font-size:9pt}th{text-align:left;border-bottom:2px solid #000;padding:3px 6px 3px 0;vertical-align:bottom}td{border-bottom:1px solid #bbb;padding:5px 6px 5px 0;vertical-align:top}tr{break-inside:avoid}${SKILLTAB.PRINT}button{font:inherit;padding:8px 14px}@media print{button{display:none}body{margin:0;padding:0}}</style><button onclick="print()">Print</button><h1>${esc(q.name)}</h1><p>${onMission(q) ? `Mission: ${esc(missions[q.mission].name)}. ` : ''}${makeup(q.men)}. ${nwo ? 'Weapon dice run from point blank to long range.' : sheet ? 'Numbers after a weapon are what they need to roll, before modifiers.' : 'Chances to hit are before movement, wounds and other modifiers.'}</p><table>${sheet ? sheet.sheet(q, ranks(q)) : (q.by === 'added' ? cols : '') + ranks(q).map(([head, l]) => (head ? `<tr><td colspan="19" style="font-size:12pt;font-weight:bold;padding-top:14px;break-after:avoid">${esc(head)}</td></tr>${cols}` : '') + l.map(([m]) => { const s = R.npcStats(m); return `<tr><td><b>${esc(m.name)}</b><br>${m.set ? esc(m.title || 'Named character') : `${R.NPC[m.type].name}, level ${m.lv}`}${locLine(m)}<td style="white-space:nowrap">${Math.max(0, s.left)} of ${m.life}${R.PRIMARY.map(([k]) => `<td>${s.t[k]}`).join('')}<td>${s.t.offense}<td>${s.t.hth}<td>${SKILLTAB.strip(m, 'o', 2)}${m.co ? `<div style="font-size:8pt">${esc(C.about(m))}</div>` : ''}<td>${m.weapon ? esc(m.weapon) + (m.ammo ? ', ' + m.ammo : '') : 'Unarmed'}${s.hits ? s.hits.map(v => `<td>${chance(v)}`).join('') + `<td>${s.speed}<td>${m.left || ''}` : '<td><td><td><td><td><td>'}<td>${m.armor || 'None'}</tr>`; }).join('')).join('')}</table></html>`);
}
/* The printable view: everyone can open and copy it. Downloading works only where the platform allows it. */
let docNow = null;
async function showDoc(name, html, opts) {
  $('dopts').hidden = !opts; if (opts) $('dopts').innerHTML = '<span>Include</span>' + opts.map(([k, t]) => `<label class="chk"><input type="checkbox" id="dpart-${k}" value="${k}"${PARTS[k] ? ' checked' : ''}>${t}</label>`).join(''); $('dprint').hidden = !window.CLOUD;
  docNow = { name, html }; const box = $('dbody'), root = box.shadowRoot || box.attachShadow({ mode: 'open' }), p = new DOMParser().parseFromString(html, 'text/html');
  p.querySelectorAll('button').forEach(b => b.remove());
  root.innerHTML = `<style>${p.querySelector('style').textContent.replace(/body\{/g, '.page{')}</style><div class="page">${p.body.innerHTML}</div>`;
  $('ddl').hidden = true; $('dsay').textContent = ''; if (!$('doc').open) { $('doc').showModal(); box.scrollTop = 0; }
  const dl = await saver();
  if (docNow.html !== html) return; docNow.dl = dl; $('ddl').hidden = !dl; if (!$('dsay').textContent) $('dsay').textContent = dl ? '' : 'Guests: choose Copy, then paste into Word or Google Docs to save or print it.';
}
async function copyDoc() {
  const page = $('dbody').shadowRoot.querySelector('.page'), tell = s => { $('dsay').textContent = s; };
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([docNow.html.replace(/<button[^]*?<\/button>/, '')], { type: 'text/html' }), 'text/plain': new Blob([page.innerText], { type: 'text/plain' }) })]); tell('Copied. Paste it into Word, Google Docs or an email.'); }
  catch { try { await navigator.clipboard.writeText(page.innerText); tell('Copied as plain text. Paste it into any document.'); } catch (e) { console.error(e); tell('Copying was blocked. Select the text below and copy it yourself.'); } }
}
function gunState(x, i, t) {
  const s = R.state(x), all = R.sizes(R.WEAPONS[x.name]), b = s.bad, left = b && b.n ? b.n - b.e : 0, lim = R.limit(x), held = !b && !s.ok && lim.used && !(s.cap && !s.left);
  const row = s.shots ? `${s.shots} ${s.shots === 1 ? 'shot' : 'shots'} in a row. ` : '';
  const note = !b ? (s.cap && !s.left ? '<span class="warn">Empty.</span>' : held ? `<span class="warn">${lim.every ? `Fires once every ${lim.every} phases.</span> Ready in ${lim.wait} ${lim.wait === 1 ? 'phase' : 'phases'}.` : `Limit reached: ${lim.did} of ${lim.max} this ${lim.turn ? 'turn' : 'phase'}.</span> Click ${lim.turn ? 'New turn' : 'Next phase'} to go on.`}` : s.ok ? row + 'One extra shot allowed by the Admin.' : lim.did ? `${row}${lim.left} more allowed this ${lim.turn ? 'turn' : 'phase'}.` : row || 'Ready.') : b.k === 'jam' ? `<span class="warn">Jammed.</span> ${b.e < 3 ? `Can try to clear it in ${3 - b.e} more ${3 - b.e === 1 ? 'phase' : 'phases'}.` : `${R.clearChance(s, t.cd)}% chance to clear it this phase.`}` : b.k === 'cleared' ? 'Jam cleared. It can fire next phase.' : `<span class="warn">${b.k === 'reload' ? 'Reloading' : 'Misfired'}.</span> Ready in ${left} ${left === 1 ? 'phase' : 'phases'}.`;
  return `<div class="gun">${s.cap ? inp('stl-' + i, `Rounds left of ${s.cap}`, s.left, 'inputmode="numeric"') + (all.length > 1 ? sel('stc-' + i, 'Magazine', s.cap, all.map(n => [n, n + ' rounds'])) : '') + inp('sts-' + i, 'Spare rounds', s.spare, 'inputmode="numeric"') : ''}<button id="fire-${i}" ${R.ready(x) ? '' : 'disabled'}>${s.cap ? 'Fire 1' : 'Use'}</button>${s.cap ? `<button id="rld-${i}" ${s.left < s.cap && !b ? '' : 'disabled'}>Reload</button>` : ''}${b ? (b.k === 'jam' ? `<button id="clr-${i}" ${b.e < 3 ? 'disabled' : ''}>Try to clear</button>` : '') + `<button id="rdy-${i}">Mark ready</button>` : ''}${held ? `<button id="xtra-${i}">Allow 1 more</button>` : ''}<button id="use-${i}">Calculate shot</button></div><p class="gsay">${note}</p>`;
}
function drawShot(t) {
  const { x, man, w, st, off, s, has, res } = aimed(t), box = (k, n) => `<label class="chk"><input type="checkbox" id="h-${k}" ${H[k] ? 'checked' : ''}>${n}</label>`, moving = H.shooter === 'car' || H.target === 'car', launcher = /gyrojet/.test(H.name);
  const rounds = Object.entries(R.ROUNDS).filter(([k, v]) => k === 'std' ? !launcher : R.isGun(w) && w.cat !== 'Shotguns' && (man && k === 'gyro' || on() ? (['gyro', 'micro'].includes(k)) === launcher : !v[3]));
  if (!rounds.length) rounds.push(['std', R.ROUNDS.std]); if (!rounds.some(r => r[0] === H.round)) { H.round = rounds[0][0]; return drawShot(t); }
  const mine = armed().map(g => g.name), others = Object.values(R.ITEMS).filter(i => R.WEAPONS[i.name] && (!i.co || on()) && !mine.includes(i.name)), opt = n => `<option${n === H.name ? ' selected' : ''}>${esc(n)}</option>`;
  const crew = (squad()?.game ? [] : squad()?.men || []).filter(m => m.weapon);
  put('hform', (crew.length ? sel('h-npc', 'Shooter', man ? man.id : '', [['', 'This agent, or any weapon'], ...crew.map(m => [m.id, `${m.name}, ${R.NPC[m.type].name.toLowerCase()}`])]) : '') + `<div><label for="h-name">Weapon</label><select id="h-name">${man ? opt(man.weapon) : ''}${mine.length ? `<optgroup label="This agent’s weapons">${mine.map(opt).join('')}</optgroup>` : ''}<optgroup label="Any other weapon">${others.filter(i => !man || i.name !== man.weapon).map(i => opt(i.name)).join('')}</optgroup></select></div>` + inp('h-off', `Offense (${man ? 'NPC' : 'agent'} has ${has})`, off, 'inputmode="numeric"') + inp('h-feet', 'Distance in feet', H.feet, 'inputmode="numeric"') + (w.chokes ? sel('h-choke', 'Choke', H.choke, [[0, 'Full'], [1, 'Modified'], [2, 'Improved']]) : '') + (rounds.length > 1 ? sel('h-round', 'Ammunition', H.round, rounds.map(([k, v]) => [k, v[0]])) : '')
    + sel('h-shooter', 'Shooter is', H.shooter, R.SHOOTER) + sel('h-target', 'Target is', H.target, R.TARGET) + (moving ? inp('h-mph', 'Speed in mph (difference if both move)', H.mph, 'inputmode="numeric"') : '') + sel('h-wound', 'Shooter’s wounds', H.wound, [['auto', 'From the shooter’s record'], ['none', 'Not wounded'], ['some', 'Wounded, over half life'], ['half', 'Half life or less']]) + inp('h-arm', 'Damage to gun arm or hand', s.arm, 'inputmode="numeric"') + inp('h-shot', 'Shot number in a row', s.shot, 'inputmode="numeric"') + (on() ? sel('h-tracer', 'After a tracer', H.tracer, [['no', 'No'], ['two', 'Next shot'], ['three', 'Second shot after']]) : '') + inp('h-other', 'Admin adjustment', H.other)
    + `<div class="row" style="grid-column:1/-1;gap:0 8px">${box('called', 'Called shot')}${box('rest', 'Weapon at rest on something solid')}${box('hip', 'Hipshooting')}${box('wrong', 'Wrong hand')}${box('two', 'Firing two weapons')}${box('cover', 'Target obscured or prone')}${box('drops', 'Shooter drops prone')}${box('tdrops', 'Target drops prone')}${box('spray', 'Spraying several targets')}</div>`);
  const sg = n => (n > 0 ? '+' : '\u2212') + Math.abs(n);
  put('hres', `<div>Chance to hit<strong>${res.inRange ? res.pc + '%' : 'None'}</strong><span class="dim">${!res.inRange ? 'Out of range for this weapon' : s.called && res.total < 0 ? 'Below zero, so an automatic miss' : !s.called && res.total !== res.pc ? `Adds up to ${res.total}; the limits are 5% and 95%` : 'With everything listed here'}</span>${icon(H.name)}</div><ul>${res.steps.map(([n, v], i) => `<li><span>${i ? esc(n) : `Offense and weapon value`}</span><b>${i ? sg(v) : v}</b></li>`).join('')}</ul>`);
  $('hgo').disabled = (!!x && !R.ready(x)) || (!!man && R.sizes(w).length > 0 && !man.left);
  $('hgo').textContent = man ? ($('hgo').disabled ? 'Weapon empty' : 'Fire and roll') : !x ? 'Roll' : R.ready(x) ? 'Fire and roll' : st.bad ? 'Weapon not ready' : st.cap && !st.left ? 'Weapon empty' : 'Firing limit reached';
}
const label = s => s.name || s.code || 'Unnamed agent';
function shop() {
  const q = $('q').value.trim().toLowerCase(), c = $('cat').value;
  const items = Object.values(R.ITEMS).filter(i => (!i.co || on()) && (q ? i.name.toLowerCase().includes(q) : i.cat === c));
  put('shop', items.map(i => `<div class="line"><div class="nm">${icon(i.name)}<div>${esc(i.name)}<div class="dim">${i.hi ? (i.lo === i.hi ? i.hi : i.lo + '\u2013' + i.hi) + ' lb' + (i.note ? '. ' : '') : ''}${i.note ? esc(i.note) : ''}${q && i.co ? ' (Companion)' : ''}</div></div></div><b class="v" style="font-size:16px">${usd(i.cost)}</b><button style="padding:0" data-add="${esc(i.name)}" aria-label="Add ${esc(i.name)}">Add</button></div>`).join('') || '<p class="dim">Nothing by that name. Add it below as something else.</p>');
}

/* ---------- storing ---------- */
/* Two screens: the agent, and henchmen. The shot calculator moves to whichever one is showing. */
/* The Ops Center is a third screen, for whichever mission tab is open. */
const villUp = () => document.documentElement.classList.contains('villains');
function villScreen(stay) {                                // the villains and contacts kept for use in any mission
  hqLeave(); if (H.npc) aimMan(''); SIUI.home(false); const root = document.documentElement; root.classList.remove('squad', 'agents'); root.classList.add('villains'); $('notes').closest('section').before($('calc')); try { localStorage.setItem('mission-hq', 'villains'); } catch {}
  dress(); drawTabs(); if (stay) return; window.scrollTo(0, 0); $('vhead')?.focus({ preventScroll: true });
}
const rosterUp = () => document.documentElement.classList.contains('agents');
function agentsOpen() {                                    // every stored agent in one list
  hqLeave(); if (H.npc) aimMan(''); SIUI.home(false); const root = document.documentElement; root.classList.remove('squad', 'villains'); root.classList.add('agents'); $('notes').closest('section').before($('calc'));
  dress(); drawTabs(); window.scrollTo(0, 0); $('rhead').focus({ preventScroll: true });
}
const lobbyUp = () => document.documentElement.classList.contains('lobby');
function opsHome(stay) {                                   // the Ops Center's front page: every mission, to pick one
  const root = document.documentElement; if (H.npc) aimMan(''); SIUI.home(false); root.classList.remove('squad', 'agents', 'villains'); root.classList.add('hq', 'lobby'); $('notes').closest('section').before($('calc')); try { localStorage.setItem('mission-hq', 'home'); } catch {}
  dress(); drawTabs(); if (stay) return; window.scrollTo(0, 0); $('lobbyhead').focus({ preventScroll: true });
}
function hqOpen(stay) {
  if (!missions[theTab()]) return; const root = document.documentElement; if (H.npc) aimMan(''); SIUI.home(false); root.classList.remove('squad', 'lobby', 'agents', 'villains'); root.classList.add('hq'); $('notes').closest('section').before($('calc')); try { localStorage.setItem('mission-hq', '1'); } catch {}
  dress(); drawTabs(); if (stay) return; window.scrollTo(0, 0); $('hqhead').focus({ preventScroll: true });
}
function hqLeave() { document.documentElement.classList.remove('hq', 'lobby'); try { localStorage.removeItem('mission-hq'); } catch {} }
let hqAgain = ''; try { hqAgain = localStorage.getItem('mission-hq') || ''; } catch {}
function screen(hench, stay) {
  hqLeave(); document.documentElement.classList.remove('agents', 'villains');
  document.documentElement.classList.toggle('squad', hench);
  if (hench) $('hench').after($('calc')); else { $('notes').closest('section').before($('calc')); if (H.npc) { aimMan(''); draw(); } }
  SIUI.home(hench); dress(); drawTabs(); if (nwMen() || isNW() || siMen() || isSI()) draw(); if (stay) return; window.scrollTo(0, 0); $(hench ? 'hhead' : 'toagent').focus({ preventScroll: true });
}
$('tohench').addEventListener('click', () => screen(true)); $('toops').addEventListener('click', () => opsHome()); $('tovill').addEventListener('click', () => { VILLAINS.home(); villScreen(); }); $('toagents').addEventListener('click', agentsOpen); for (const k of ['toagent', 'tosheet']) $(k).addEventListener('click', () => screen(false));
const say = s => { $('status').textContent = s; };
const local = { all() { try { return JSON.parse(localStorage.getItem('agents')) || {}; } catch { return {}; } }, write(m) { localStorage.setItem('agents', JSON.stringify(m)); } };
const localStore = { where: 'this browser', async set(x) { const m = local.all(); m[x.id] = x; local.write(m); if (early) { for (const k of kept) if (k.id === x.id) kept.delete(k); kept.add(x); } }, async del(id) { const m = local.all(); delete m[id]; local.write(m); } };
let chain = Promise.resolve(), busy = 0;
/* While a save is on its way, what is on screen stays the truth: an answer about some other record may still carry the old copy of this one. */
const held = {}, setDoc = x => { const c = clone(x), id = x.id; held[id] = (held[id] || 0) + 1; return () => Promise.resolve().then(() => store.set(c)).finally(() => { if (!--held[id]) delete held[id]; }); };
function send(job, done) { busy++; chain = chain.then(job).finally(() => { busy--; }).then(() => say(done), e => { console.error(e); say(e.say || 'Could not save. Your changes are still on screen; try again.'); }); return chain; }
function saveNow() { clearTimeout(timer); timer = 0; if (!store || !saved[a.id]) return; const x = clone(a); saved[a.id] = x; send(setDoc(x), store === localStore ? 'Saved in this browser only' : 'Saved'); }
function changed() { last.set(a); if (saved[a.id]) { saved[a.id] = clone(a); OPLOG.see(a); say('Saving…'); clearTimeout(timer); timer = setTimeout(saveNow, 700); } draw(); }
function edit(fn) { const b = clone(a), xp = xpNow(), lv = theLevel(), was = [on(), bureauKey()].join(); past.push(b); if (past.length > 60) past.shift(); fn(); record(b, xp, lv, was === [on(), bureauKey()].join()); changed(); }
/* A campaign is one of the Admin's missions. Every log entry keeps the mission it was earned on, and its name in case that mission is deleted. */
let shown = '*';
const stamp = (x, id) => { x.campaign = missions[id] ? id : ''; x.campName = missions[id]?.name || ''; delete x.op; };
function campOf(x) {                                       // [key, name] for an entry; entries from before the pull-down hold a typed name
  if (missions[x.campaign]) return [x.campaign, missions[x.campaign].name];
  const old = x.campName || x.campaign || x.op || '', m = old && Object.values(missions).find(z => z.name.toLowerCase() === old.toLowerCase());
  return m ? [m.id, m.name] : [old && '~' + old, old];
}
const campTotals = () => { const t = {}; for (const { x } of logRows()) { const [key, name] = campOf(x), z = t['c' + key] = t['c' + key] || { key, name, xp: 0, money: 0, n: 0 }; z.xp += x.xp; z.money += x.money || 0; if (x.kind === 'mission') z.n++; } return Object.values(t).sort((x, y) => !x.name - !y.name || x.name.localeCompare(y.name)); };
/* The experience log writes itself: every edit is compared with the agent just before it. */
function record(b, xp, lv, same) {
  const log = a.log = a.log || [], had = (b.log || []).length, gain = xpNow() - xp; if (log.length < had) return;          // an entry was taken back
  let x = log.length > had ? log[log.length - 1] : null;
  if (same && !x && gain) { const gone = on() && b.co.courses.find(c => !a.co.courses.some(z => JSON.stringify(z) === JSON.stringify(c))); log.push(x = gone ? { kind: 'course', date: today(), what: `Course removed: ${gone.name}`, xp: gain, money: gone.cost } : { kind: 'hand', date: today(), what: 'Experience changed by hand', xp: gain, money: 0 }); }
  if (x) stamp(x, onMission(a));
  if (x && on()) x.bureau = a.co.bureau;
  if (x && same && theLevel().level !== lv.level) x.up = `${theLevel().level > lv.level ? 'Promoted' : 'Back'} to level ${theLevel().level}, ${theLevel().rank}`;
  for (const [k] of R.PRIMARY) {
    const from = b.imp[k] || 0, to = a.imp[k] || 0, z = log[log.length - 1]; if (from === to) continue;
    if (z && z.kind === 'trait' && z.trait === k && z.date === today() && campOf(z)[0] === onMission(a)) { z.to = to; if (z.to === z.from) log.pop(); } else log.push({ kind: 'trait', date: today(), trait: k, from, to, xp: 0, money: 0, campaign: onMission(a), campName: missions[a.mission]?.name || '' });
  }
}
function takeBack(i) {                                     // a mission or typed change recorded by mistake: remove it and what it gave
  const x = a.log[i];
  edit(() => {
    a.xp = Math.max(0, a.xp - x.xp); if (x.bureau && a.co && x.bureau !== a.co.bureau && a.co.past[x.bureau] !== undefined) a.co.past[x.bureau] = Math.max(0, a.co.past[x.bureau] - x.xp);
    const m = x.money ? a.ledger.findLastIndex(l => l.amount === x.money && l.date === x.date && ['Mission: ', 'Mission task: '].some(p => l.why === p + x.what)) : -1; if (m >= 0) a.ledger.splice(m, 1);
    a.log.splice(i, 1);
  });
}
const logRows = () => { let total = 0; return (a.log || []).map((x, i) => [x, i]).filter(([x]) => x.kind !== 'course' || on()).map(([x, i]) => {
  const n = x.kind === 'trait' ? R.PRIMARY.find(p => p[0] === x.trait)[1] : '';
  return { i, x, when: day(x.date), what: n ? (x.to > x.from ? `${n} improved by ${x.to - x.from}` : `${n} improvement lowered by ${x.from - x.to}`) : (x.kind === 'mission' ? 'Mission task: ' : x.kind === 'course' && !/^Course/.test(x.what) ? 'Course: ' : '') + x.what, more: [x.note, x.up].filter(Boolean), total: total += x.xp }; }); };
const pickCamp = (x, i, what, picks) => { const [key, name] = campOf(x), all = key && !picks.some(z => z[0] === key) ? [...picks, [key, name]] : picks; return `<select id="xk-${i}" aria-label="Campaign for ${esc(what)}">${all.map(([v, n]) => option(v, n, key)).join('')}</select>`; };
const signed = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toLocaleString('en-US');
function open(x) { if (timer) saveNow(); a = clone(x); past = []; disarm(); last.set(a); say(''); draw(); }
const disarm = () => { delArmed = false; $('del').textContent = 'Delete'; };
let early = false; const kept = new Set();
async function connect() {
  if (window.CLOUD && await window.CLOUD.start()) return;      // on the web site, for someone who is signed in
  const slow = setTimeout(() => { if (!store) { early = true; useLocal(); } }, 10000);      // do not keep a guest waiting; anything stored meanwhile is moved below
  try {
    const db = await window.claude?.use?.('db'), user = db && await window.claude.use('user'), id = user && await user.id();
    // Visitors to a public page cannot write to its storage, so theirs stays in their own browser.
    if (id && ((await user.canEdit()) || (await user.can('data.write')) === true)) {
      const col = db.collection('data/users/' + id);
      let first = true;
      col.onSnapshot(s => {
        const got = sortStored(s.docs.map(d => d.data()));
        if (timer && saved[a.id]) got[a.id] = saved[a.id];          // keep edits not yet sent
        const mine = got[a.id];
        saved = got;
        if (!store || early) { store = { set: x => col.doc(x.id).set(x), del: i => col.doc(i).delete() }; if (early) { early = false; for (const x of kept) { shelf(x)[x.id] = x; send(setDoc(x), 'Saved'); } kept.clear(); } }
        $('guest').hidden = true; if (dirty.size && !squadTimer) flushSquads();
        const ahead = first && past.length;                         // edited before the store opened
        first = false;
        if (mine && ahead) changed(); else { if (mine && !timer && !busy && JSON.stringify(mine) !== JSON.stringify(a)) a = clone(mine); draw(); }
      }, e => { console.error(e); if (!store) useLocal(); });
      return;
    }
  } catch (e) { console.error(e); } finally { clearTimeout(slow); }
  useLocal();
}
function useLocal() { store = localStore; $('guest').hidden = false; saved = sortStored(Object.values(local.all())); if (dirty.size) flushSquads(); draw(); }

/* ---------- editing ---------- */
const die = v => { const n = Math.round(num(v, 0, 100, NaN)); return n === 0 ? 100 : n; };
const int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
const setters = {
  campaign: v => setters.mission(v),
  mission: v => { a.mission = v; if (saved[a.id] && theTab() !== 'all') setTab(v); },
  rules: v => { SIUI.reset(); NWUI.reset(); if (v === 'n') { a.nwo = a.nwo || NWO.blank(); a.nwo.on = true; if (a.co) a.co.on = false; if (a.si) a.si.on = false; return; } if (a.nwo) a.nwo.on = false; if (v === 's') { a.si = a.si || (saved[a.id] ? toSI() : SI.blank()); a.si.on = true; if (a.co) a.co.on = false; return; } if (a.si) a.si.on = false; if (v === 'c') { if (a.co) a.co.on = true; else C.start(a); } else if (a.co) a.co.on = false; },
  bureau: v => { if (on()) { C.setBureau(a, v); if (R.BUREAUS[C.BUREAUS[v].of]) a.bureau = C.BUREAUS[v].of; } else a.bureau = v; }, player: v => { a.player = v === 'y'; }, sex: v => { a.sex = v; }, hand: v => { a.hand = v; }, specs: v => { a.specs.on = v === 'y'; },
  xp: v => { const c = xpNow() - a.xp; a.xp = Math.max(0, int(v, 0, 1e7, xpNow()) - c); }, wounds: v => { a.wounds = int(v, 0, 999, a.wounds); }, years: v => { a.years = int(v, 1, 120, ageNow()); },
  native: v => { a.native.name = v; }, ns: v => { a.native.score = int(v, 1, 100, native()); }
};
const co = {
  ...Object.fromEntries(['hair', 'eyes', 'skin', 'blood', 'finger', 'voice', 'retina', 'marks', 'relatives', 'motives', 'friends', 'contacts', 'enemies'].map(k => [k, v => { a.co[k] = v; }])),
  branch: v => { const m = a.co.mil; m.branch = v; if (v && !m.years) m.years = Math.min(2, C.maxYears(a)); }, service: v => { a.co.mil.years = int(v, 1, Math.max(1, C.maxYears(a)), a.co.mil.years); }, rankroll: v => { a.co.mil.roll = die(v) || a.co.mil.roll; }, officer: v => { a.co.mil.officer = v === 'y'; },
  ...Object.fromEntries([0, 1, 2].map(i => ['al' + i, v => { a.co.al[i] = die(v) || a.co.al[i]; }])), soc: v => { a.co.soc = +v; }, job: v => { a.co.job.area = v; }
};
const listSet = {
  xk: (i, v) => { if (v[0] !== '~') stamp(a.log[i], v); },
  co: (k, v) => co[k]?.(v), cda: (i, v) => { a.co.deg[i].area = v; }, cdd: (i, v) => { a.co.deg[i].deg = v; }, cx: (k, v) => { const n = int(v, 0, 1e7, a.co.past[k]); a.xp = Math.max(0, a.xp + n - a.co.past[k]); a.co.past[k] = n; },
  r: (k, v) => { const n = die(v); if (n) { a.rolls[k] = n; if (k === 'kn' && !saved[a.id]) R.fit(a); } },
  ...Object.fromEntries(R.ACCESSORIES.map(c => [c.key, (i, v, on) => { const m = a.gear[i].mods = { ...a.gear[i].mods, [c.key]: on }; if (on && c.key === 'x4') m.x6 = false; if (on && c.key === 'x6') m.x4 = false; }])),
  im: (k, v) => { a.imp[k] = int(v, 0, 999, a.imp[k] || 0); }, lo: (k, v) => { a.lost[k] = int(v, 0, 999, a.lost[k] || 0); },
  stl: (i, v) => { const s = R.state(a.gear[i]); s.left = int(v, 0, s.cap, s.left); a.gear[i].st = s; }, sts: (i, v) => { const s = R.state(a.gear[i]); s.spare = int(v, 0, 99999, s.spare); a.gear[i].st = s; },
  stc: (i, v) => { const s = R.state(a.gear[i]), full = s.left === s.cap; s.cap = +v; s.left = full ? s.cap : Math.min(s.left, s.cap); a.gear[i].st = s; },
  a: (i, v) => { a.areas[i].area = v; }, s: (i, v) => { const x = a.areas[i], b = bonusTo(x.area), n = int(v, 1, 999, areaScore(x) + b); x.score = Math.min(a.player ? 150 : 999, Math.max(1, n - b)); },
  l: (i, v) => { a.langs[i].name = v; }, f: (i, v) => { a.langs[i].score = Math.min(native(), int(v, 1, 100, langScore(a.langs[i]))); },
  q: (i, v) => { const x = a.gear[i], q = int(v, 0, 9999, x.q); x.c = x.c === x.q ? q : Math.min(x.c, q); x.q = q; }, c: (i, v) => { const x = a.gear[i]; x.c = int(v, 0, x.q, x.c); }, p: (i, v) => { a.gear[i].paid = num(v, 0, 1e9, a.gear[i].paid); }
};
const TEXT = ['alias', 'owner', 'org', 'race', 'residence', 'cover', 'name', 'code', 'origin', 'weight', 'notes', 'bio'];
document.addEventListener('keydown', e => { if (e.key === 'Enter' && ['ma', 'mw'].includes(e.target.id)) acts.maddm(); else if (e.key === 'Enter' && e.target.id === 'mv-to') acts.mvgo(); });
document.addEventListener('input', e => { if (e.target.id === 'q') shop(); });
document.addEventListener('change', e => {
  if (e.target.id === 'mshow') { setTab(e.target.value); delete was.mtabs; draw(); $('mshow')?.focus(); return; }
  const { id, value } = e.target, [p, k] = id.split('-');
  if (id === 'cat') { $('q').value = ''; return shop(); }
  if (p === 'ck') { K[k] = k === 'weeks' ? int(value, 1, 19, K.weeks) : value; if (k === 'name') K.spec = ''; delete was.cform; setTimeout(() => { const f = document.activeElement?.id; draw(); if (f) $(f)?.focus(); }); return; }
  if (p === 'sq') { const o = Q.rows[id.split('-')[2]] || Q; if (k === 'co') Q.game = { w: 'n', i: 's' }[value] || 'o'; o[k] = k === 'co' ? value === 'y' : k === 'count' ? int(value, 1, 50, o.count) : k === 'lv' ? int(value, 0, 30, o.lv) : value; if (k === 'type') o.weapon = R.NPC[value].weapon; delete was.sform; setTimeout(() => { const f = document.activeElement?.id; draw(); if (f) $(f)?.focus(); }); return; }
  if (id === 'sqopen') { openList = value; Q.game = gameOf(squads[value]); H.npc = null; delete was.hform; delete was.slists; return draw(); }
  if (id === 'logshow') { shown = value; return draw(); }
  if (id === 'sqmission') { assign(squad(), value); if (theTab() !== 'all') setTab(value); return draw(); }
  if (id === 'sqby') { squad().by = value; keepSquad(squad()); return draw(); }
  if (id === 'sqname' || ['mn', 'mh', 'ml', 'mt', 'mp'].includes(p)) {
    const q = squad(), m = q.men[k]; if (id === 'sqname') q.name = value.trim() || q.name; else if (p === 'mp') moveMen(q, [m], value); else if (p === 'mn') m.name = value.trim() || m.name; else if (p === 'mh') m.hurt = int(value, 0, 999, m.hurt); else if (p === 'mt') m.temp = int(value, 0, 999, m.temp || 0); else m.left = int(value, 0, 9999, m.left);
    keepSquad(q); delete was.men; delete was.slists; delete was.hform; setTimeout(() => { const f = document.activeElement?.id; draw(); if (f) $(f)?.focus(); }); return;
  }
  if (p === 'h') {
    const lim = { off: [0, 999], feet: [0, 99999], mph: [0, 2000], arm: [0, 99], shot: [1, 99], other: [-500, 500], choke: [0, 2] }[k];
    if (e.target.type === 'checkbox') H[k] = e.target.checked; else if (['off', 'arm', 'shot'].includes(k) && !value.trim()) H[k] = null; else H[k] = lim ? int(String(value).replace('\u2212', '-'), ...lim, H[k] ?? lim[0]) : value;
    if (k === 'name') { H.shot = null; H.npc = null; } if (k === 'npc') aimMan(value); $('hsay').textContent = '';
    delete was.hform; setTimeout(() => { const f = document.activeElement?.id; draw(); if (f) $(f)?.focus(); }); return;
  }
  if (p === 'wo') { W[k] = k === 'days' ? int(value, 0, 9999, W.days) : value; delete was.wform; delete was.hurt; setTimeout(() => { const f = document.activeElement?.id; draw(); if (f) $(f)?.focus(); }); return; }
  if (p === 'mi') { const lim = { i: [0, 99], target: [0, 99], die: [1, 10], team: [1, 99], amount: [0, 1e9] }[k]; M[k] = k === 'target' && !value.trim() ? '' : int(value, ...lim, M[k]); if (k === 'i' && M.target === '' && R.MISSIONS[M.i].human === 1) M.target = 1; delete was.mform; setTimeout(() => { const f = document.activeElement?.id; draw(); if (f) $(f)?.focus(); }); return; }
  const fn = TEXT.includes(id) ? () => { a[id] = value; } : setters[id] ? () => setters[id](value) : k !== undefined && listSet[p] ? () => listSet[p](k, value, e.target.checked) : null;
  if (!fn) return;
  setTimeout(() => {                                   // let focus move on first, then put it back after redrawing
    for (const key in was) if ($(key).contains(e.target)) delete was[key];
    const at = () => document.activeElement?.id; const f = at(); edit(fn); if (f && at() !== f) { const el = $(f); el?.focus(); if (el?.select) el.select(); }
  });
});
function add(line) { edit(() => { const x = a.gear.find(g => !g.custom && g.name === line.name); if (x) { x.q++; if (R.ITEMS[x.name].cat !== 'Vehicles') x.c++; } else a.gear.push(line); }); }
const acts = {
  new: () => { if (rosterUp()) screen(false, true); if (timer) saveNow(); const old = clone(a); const want = rulesOf(missions[theTab()]) || ruleOf(a); a = fresh({ bureau: a.bureau, hand: a.hand, ...(want === 'o' && on() ? { co: { on: true } } : {}) }); if (a.co) { C.start(a); a.hand = C.handFor(R.d100()); } if (want === 'n') { a.nwo = NWO.blank(); NWUI.reset(); } else if (want === 's') { a.si = SI.blank(); SIUI.reset(); } a.mission = newcomer(a); past = [old]; disarm(); say(''); changed(); },
  keep: async () => { say('Storing…'); if (!store) { say('Still opening your stored agents. Try again in a moment.'); return; } saved[a.id] = clone(a); OPLOG.see(a); saveNow(); draw(); },
  undo: () => { const x = past.pop(); if (x) { a = x; changed(); } },
  copy: () => { if (timer) saveNow(); a = { ...clone(a), sample: undefined, face: faceNow(), id: fresh().id, name: a.name ? a.name + ' (copy)' : '' }; past = []; changed(); say('This is a copy. Store it to keep it.'); },
  del: () => { if (window.CLOUD?.owner(a.id)) { say('Only the player can delete this agent. You can take the agent off the mission instead.'); return; } if (!delArmed) { delArmed = true; $('del').textContent = 'Delete for good?'; return; } const id = a.id; clearTimeout(timer); timer = 0; delete saved[id]; disarm(); OPLOG.gone(a); send(() => store.del(id), 'Deleted'); past = []; const n = Object.values(saved)[0]; a = n ? clone(n) : fresh(); last.set(a); draw(); },
  rt: () => edit(() => { a.rolls = R.rollTraits(); if (!saved[a.id]) R.fit(a); }),
  ra: () => edit(() => { const n = a.areas.length; a.areas = []; while (a.areas.length < n) a.areas.push(R.rollArea(a.areas.map(x => x.area), on())); }),
  rl: () => edit(() => { a.native = { name: a.native.name, dice: R.three() }; a.langs.forEach(l => { l.roll = R.d100(); delete l.score; }); }),
  rb: () => edit(() => { Object.assign(a, R.rollBody()); delete a.years; }),
  addarea: () => edit(() => { if (a.areas.length < (on() ? C.AREAS : R.AREAS).length) a.areas.push({ ...R.rollArea(a.areas.map(x => x.area), on()), choice: true }); }),
  addlang: () => edit(() => { const used = [a.native.name, ...a.langs.map(l => l.name)]; a.langs.push(R.LANGS.some(l => !used.includes(l)) ? R.rollLang(used) : { name: '', roll: R.d100() }); }),
  addc: () => { const name = $('cn').value.trim(); if (!name) { $('cn').focus(); return; } const w = num($('cw').value, 0, 1e5, 0), p = num($('cc').value, 0, 1e9, 0); edit(() => a.gear.push({ custom: { name, lo: w, hi: w, cost: p, note: '' }, q: 1, c: 1, paid: p })); ['cn', 'cw', 'cc'].forEach(i => { $(i).value = ''; }); },
  moneylink: () => { const open = $('money').hidden; $('money').hidden = !open; $('moneylink').setAttribute('aria-expanded', open); draw(); },
  maddm: () => { const amount = Math.round(num($('ma').value.replace('\u2212', '-'), -1e9, 1e9, 0) * 100) / 100, why = $('mw').value.trim(), tell = s => { $('moneysay').textContent = s; };
    if (!amount) { tell('Enter an amount first, such as 500 or -50.'); $('ma').focus(); return; } if (!why) { tell('Say where the money came from, so it can be listed.'); $('mw').focus(); return; }
    edit(() => a.ledger.push({ date: today(), amount, why })); $('ma').value = $('mw').value = ''; tell(`${usd(amount)} recorded.${saved[a.id] ? '' : ' Store this agent to keep it.'}`); },
  logfill: () => edit(() => { for (const x of a.log) if (!campOf(x)[0]) stamp(x, onMission(a)); }),
  mnew: () => missionForm(''), mhq: () => hqOpen(), medit: () => missionForm(theTab()), mdsave: saveMission, mdpdf: () => { $('mdlg').close(); window.IMPORT.open(''); }, mdcancel: () => $('mdlg').close(),
  mddel: () => { const b = $('mddel'); if (b.textContent !== 'Delete for good?') { b.textContent = 'Delete for good?'; $('mdsay').textContent = 'This also deletes its notes and action log. The people on it are kept.'; return; } const id = editing, name = missions[id].name; for (const x of Object.values(saved)) if ((x.log || []).some(z => z.campaign === id && z.campName !== name)) { for (const z of x.log) if (z.campaign === id) z.campName = name; if (x.id === a.id) a.log = clone(x.log); send(setDoc(x), 'Saved'); } delete missions[id]; for (const p of OPLOG.pages(id)) { delete logs[p.id]; send(() => store.del(p.id), 'Deleted'); } send(() => store.del(id), 'Deleted'); $('mdlg').close(); setTab('all'); draw(); },
  saddtype: () => { const used = Q.rows.map(r => r.type), next = ['guard', 'thug', 'sci', 'tech', 'servant', ...ORDER].find(t => !used.includes(t) && R.NPC[t] && !R.NPC[t].hide && (!R.NPC[t].co || coMen())); Q.rows.push({ type: next, count: 1, lv: 0, weapon: R.NPC[next].weapon }); draw(); $('sq-type-' + (Q.rows.length - 1)).focus(); },
  smake: () => recruit(null), smore: () => recruit(squad()), sdoc: squadDoc, dcopy: copyDoc, dprint: printDoc, dclose: () => $('doc').close(),
  ddl: async () => { const n = docNow; try { await n.dl.save({ filename: n.name + '.html', data: n.html }); $('dsay').textContent = 'Downloaded. Open the file and press Print.'; } catch (e) { console.error(e); $('dsay').textContent = 'It was not saved. You can use Copy instead.'; } },
  mvgo: () => { const q = squad(), who = $('mv-who').value, to = $('mv-to').value, men = (who === 'all' ? q.men.map(m => [m]) : ranks(q).find(z => z[2] === who)?.[1] || []).map(z => z[0]); if (!men.length) return; const n = moveMen(q, men, to), at = spot(men[0]); $('ssay').textContent = !n ? 'They are already there.' : at ? `${n} moved. Location: ${at}.` : `Location cleared for ${n}.`; delete was.men; draw(); $('mv-to').focus(); },
  sdel: () => { const b = $('sdel'); if (b.textContent !== 'Delete for good?') { b.textContent = 'Delete for good?'; return; } const id = squad().id; OPLOG.gone(squad()); delete squads[id]; dirty.delete(id); openList = ''; H.npc = null; delete was.slists; delete was.hform; if (store) send(() => store.del(id), 'Deleted'); $('ssay').textContent = ''; draw(); },
  phase: () => edit(() => R.phase(a)), turn: () => edit(() => R.phase(a, true)), encend: () => edit(() => R.endEncounter(a)),
  hnew: () => { H = { name: H.name, off: null, arm: null, shot: null, ...calm() }; delete was.hform; $('hroll').value = ''; $('hsay').textContent = ''; draw(); },
  hgo: () => {
    const { x, man, w, s, res } = aimed(calc().t), typed = $('hroll').value.trim(), roll = typed ? die(typed) : R.d100(); if (!roll) { $('hsay').textContent = 'Enter a roll from 1 to 100, or leave it blank.'; return; }
    const v = R.verdict(H.name, w, roll, res, s.called), slow = !R.handWorked(H.name), at = x ? a.gear.indexOf(x) : -1;
    if (x) edit(() => R.fired(a, a.gear[at], v)); if (man && man.left) { man.left--; keepSquad(squad()); }
    H.shot = null; $('hroll').value = ''; const armed1 = H.name; draw();
    const left = x ? R.state(a.gear[at]) : null;
    $('hsay').innerHTML = `Rolled <b>${String(roll % 100).padStart(2, '0')}</b> against ${res.pc}%: <b>${{ hit: 'hit', miss: 'miss', near: 'hits something near the called target', weapon: 'hits the target’s weapon, or only clothing if unarmed', jam: 'the weapon jams', misfire: 'misfire' }[v]}</b>.${v === 'misfire' && slow ? ' It can fire again in the third phase after this one.' : ''}${left && left.cap ? ` ${left.left} of ${left.cap} rounds left.` : man && R.sizes(w).length ? ` ${esc(man.name)} has ${man.left} left.` : ''}`; OPLOG.roll(man ? [squad(), man] : a, armed1, $('hsay').innerHTML); if (hqUp()) drawTabs();
  },
  fame: () => { edit(() => { a.fameUsed++; }); say('One Fame point used.'); },
  fortune: () => { if (a.luck === undefined) a.luck = R.d10(); if (a.luckUsed >= a.luck) { changed(); say('Out of luck. No Fortune points are left.'); return; } edit(() => { a.luckUsed++; }); say('Luck held. One Fortune point used.'); },
  wroll: () => { const where = R.d100(), left = a.hand === 'Left'; W.place = where <= 9 ? 'Head or neck' : where <= 18 ? (left ? 'Other' : 'Weapon') + ' arm or hand' : where <= 27 ? (left ? 'Weapon' : 'Other') + ' arm or hand' : where <= 46 ? 'Chest' : where <= 64 ? 'Abdomen' : 'Leg or foot'; const k = R.d10(); W.type = k <= 8 ? Math.ceil(k / 2) - 1 : k - 5; W.serious = R.d10() <= 5 ? 'n' : 'y'; draw(); },
  wgo: () => { const i = R.injury(W.place, +W.type, W.serious === 'y', W.by === 'y', calc().t); edit(() => { a.wounds += i.damage; for (const k in i.loss) a.lost[k] = (a.lost[k] || 0) + i.loss[k]; delete i.check; a.injuries.push(i); }); const l = calc().t.life - a.wounds; if (l <= 0) say('Life level is ' + l + '. A Fame or Fortune point can keep an agent alive.'); },
  heal: () => { edit(() => { for (const i of a.injuries) { const stay = R.lasting(i); for (const k in i.loss) a.lost[k] = Math.max(0, (a.lost[k] || 0) - i.loss[k] + stay[k]); } a.injuries = []; a.wounds = Math.max(0, a.wounds - (W.care === 'h' ? W.days : Math.floor(W.days / 3))); }); },
  redu: () => edit(() => { a.co.deg = C.rollDegrees(a); }), rmil: () => edit(() => { a.co.mil = C.rollMilitary(a); }), rali: () => edit(() => { a.co.al = [R.d100(), R.d100(), R.d100()]; }), rsoc: () => edit(() => { a.co.soc = R.d100(); }),
  adddeg: () => edit(() => { const free = a.areas.find(x => !a.co.deg.some(g => g.area === x.area)); a.co.deg.push({ area: free ? free.area : C.AREAS[0], deg: 'b' }); }),
  cgo: () => { const e = C.enroll(a, K.name, K.spec, K.weeks); let g; edit(() => { g = C.graduate(e, K.spec); a.co.courses.push(g); a.log.push({ kind: 'course', date: today(), what: g.name + (g.spec ? ': ' + g.spec : ''), xp: g.xp, money: -g.cost }); }); if (!saved[a.id]) say('Course completed. Store this agent to keep it.'); },
  mroll: () => { M.die = R.d10(); draw(); },
  mgo: () => { const r = mission(), note = $('mnote').value.trim(); $('mnote').value = ''; edit(() => { a.xp += r.xp; if (r.pay) a.ledger.push({ date: today(), amount: r.pay, why: 'Mission task: ' + r.m.name }); a.log.push({ kind: 'mission', date: today(), what: r.m.name, xp: r.xp, money: r.pay || 0, note }); }); M.die = R.d10(); draw(); if (!saved[a.id]) say('Reward added. Store this agent to keep it.'); },
  print: () => dossier(), photo: () => $('file').click(), nophoto: () => edit(() => { delete a.photo; }), pickface: () => {
    const l = faceList(), now = faceNow(), f = a.sex === 'f', spec = i => i % 6 > 2, group = (t, k) => `<h3>${t}</h3><div class="vfaces">${k.map((i, n) => `<button type="button" data-face="${i}"${i === now ? ' aria-pressed="true"' : ''}><img src="faces/${f ? 'f' : 'm'}${i}.jpg" alt="${f ? 'Woman' : 'Man'} ${n + 1}${spec(i) ? ', with glasses' : ''}" loading="lazy"></button>`).join('')}</div>`, one = spec(l[0]);
    $('facebody').innerHTML = group(one ? 'With glasses' : 'Without glasses', l.slice(0, 24)) + group(one ? 'Without glasses' : 'With glasses', l.slice(24)); $('facesay').textContent = `To see ${f ? 'men' : 'women'}, change Sex in the agent\u2019s description first.`; $('faced').showModal(); $('facebody').scrollTop = 0; $('facebody').querySelector('[aria-pressed=true]')?.focus();
  }, newface: () => edit(() => { const l = faceList(); a.face = l[(l.indexOf(faceNow()) + 1) % l.length]; })
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id !== 'del') disarm();
  if (b.dataset.tolist) return agentsOpen();
  if (b.dataset.id) { open(saved[b.dataset.id]); if (squadUp() || hqUp()) screen(false, true); return; }
  if (b.dataset.squad) { openList = b.dataset.squad; Q.game = gameOf(squad()); H.npc = null; delete was.hform; delete was.slists; draw(); screen(true, true); return; }
  if (b.id === 'toall') return opsHome();
  if (b.dataset.add) { const i = R.ITEMS[b.dataset.add]; return add({ name: i.name, q: 1, c: i.cat === 'Vehicles' ? 0 : 1, paid: i.cost }); }
  if (acts[b.id]) return acts[b.id]();
  const [p, k] = b.id.split('-'), tell = s => { $('use-' + k).parentElement.nextElementSibling.textContent = s; delete was.arms; };   // shown under that weapon until the next change
  if (p === 'ma') Q.game = gameOf(squad());
  if (p === 'ma' && squad().game === 's') { SIUI.aim(squad().men[k].id); draw(); $('simcalc').scrollIntoView(); return; }
  if (p === 'sb') { SIUI.mark(squad(), squad().men[k], k); return; }
  if (p === 'ma' && squad().game === 'n') { NWUI.aim(squad().men[k].id); draw(); $('nwcalc').scrollIntoView(); return; }
  if (p === 'ma') { aimMan(squad().men[k].id); draw(); $('calc').scrollIntoView(); $('h-feet').focus({ preventScroll: true }); return; }
  if (p === 'sx') { Q.rows.splice(k, 1); delete was.sform; draw(); $('saddtype').focus(); return; }
  if (p === 'xe') return takeBack(+k);
  if (p === 'mx') { const q = squad(); q.men.splice(k, 1); keepSquad(q); return draw(); }
  if (p === 'fire') return edit(() => R.fired(a, a.gear[k]));
  if (p === 'xtra') return edit(() => { const x = a.gear[k]; x.st = { ...R.state(x), ok: true }; });
  if (p === 'rdy') return edit(() => { a.gear[k].st.bad = null; });
  if (p === 'rld') { const x = a.gear[k], s = R.state(x); if (!s.spare) { tell(`No spare rounds for the ${x.name}. Enter how many the agent has under Spare rounds.`); $('sts-' + k).focus(); return; } const n = Math.min(s.cap - s.left, s.spare), ph = R.reloadPhases(x.name, R.WEAPONS[x.name]); edit(() => R.reload(a, a.gear[k])); return tell(`${n} loaded into the ${x.name}.${ph ? ` That takes ${ph} phases.` : ''}`); }
  if (p === 'clr') { const x = a.gear[k], pc = R.clearChance(R.state(x), calc().t.cd), roll = R.d100(), ok = pc >= 100 || roll <= pc; if (ok) edit(() => { a.gear[k].st.bad = { k: 'cleared', e: 0 }; }); return tell(`Rolled ${String(roll % 100).padStart(2, '0')} against ${pc}%: ${ok ? 'the jam is cleared.' : 'still jammed. Try again next phase.'}`); }
  if (p === 'use') { H.name = a.gear[k].name; H.shot = null; delete was.hform; draw(); FOLD.open('calc'); $('calc').scrollIntoView(); $('h-feet').focus({ preventScroll: true }); return; }
  const l = { xm: 'ledger', xa: 'areas', xl: 'langs', xg: 'gear' }[p], cl = { xd: 'deg', xc: 'courses' }[p]; if (l) edit(() => a[l].splice(k, 1)); else if (cl) edit(() => a.co[cl].splice(k, 1));
});

/* ---------- photo: cropped to the frame and shrunk before it is stored ---------- */
function photoUrl(x) { const p = x.photo || ''; return /^[\w-]{8,64}$/.test(p) ? '/_blob/' + p : /^data:image\/jpeg;base64,[\w+/=]+$/.test(p) ? p : ''; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('unreadable')); i.src = src; });
function crop(img, w, q) {
  const h = Math.round(w * 21 / 17), k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(img, (w - iw) / 2, (h - ih) * .3, iw, ih);   // faces sit high, so keep more of the top
  return { canvas: c, url: () => c.toDataURL('image/jpeg', q), blob: () => new Promise(ok => c.toBlob(ok, 'image/jpeg', q)) };
}
async function photoFrom(f, say) {                          // opened, checked and shrunk; '' when it was refused, with the reason already said
  const tmp = URL.createObjectURL(f); let img;
  say('Adding the photo…');
  try { img = await loadImg(tmp); } catch { say('That file could not be opened as a picture. Try a JPEG or PNG.'); return; } finally { URL.revokeObjectURL(tmp); }
  let bad; say('Checking the photo. The first one can take a little while…');
  try { bad = await PHOTOCHECK.check(crop(img, 510, .88).canvas); } catch (err) { console.error(err); say('The photo could not be checked, so it was not added. Check your connection and try again.'); return; }
  if (bad) { say('That photo was not added because it looks explicit. Please choose another one.'); return; }
  say('Adding the photo…');
  try {
    const assets = await Promise.race([window.claude?.use?.('assets'), new Promise(ok => setTimeout(ok, 6000, null))]);
    const photo = assets ? (await assets.upload(await crop(img, 510, .88).blob())).id : crop(img, 255, .8).url();
    return photo;
  } catch (err) { console.error(err); say('The photo could not be saved. Please try again.'); }
}
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const id = a.id, photo = await photoFrom(f, say); if (!photo) return;
  if (a.id !== id) { say('You opened another agent, so the photo was not added.'); return; }
  edit(() => { a.photo = photo; }); say(saved[a.id] ? 'Saving…' : 'Photo added. Store this agent to keep it.');
});

/* ---------- printable dossier (the pages themselves are in paper.js) ---------- */
let PARTS = { sheet: true, fight: true, logs: true };
function forPaper() {
  const { t, g, m, lv, h } = calc(), iv = R.improvement(xpNow(), a.imp), o = on() ? a.co : null, mil = o && C.military(a), rest = R.otherAreas(baseKn()), own = {};
  for (const x of a.areas.filter(x => o || !C.NEW_AREAS?.includes(x.area))) own[areaName(x.area)] = areaScore(x) + bonusTo(x.area); if (o) for (const k of Object.keys(C.areaBonus(a))) own[areaName(k)] ??= C.area(a, k);
  return { a, t, co: o && { physique: C.BUILDS[t.build][0], finger: o.finger, hair: o.hair, voice: o.voice, eyes: o.eyes, retina: o.retina, skin: o.skin, blood: o.blood, marks: o.marks, income: usd(C.income(a)), social: C.social(a).name, military: (mil.served ? `${o.mil.branch}, ${mil.rank}, ${mil.years} years` : 'None') + (mil.awards ? `. ${mil.awards}` : ''), relatives: o.relatives, education: o.deg.map(x => `${C.DEGREES[x.deg][0]} degree, ${areaName(x.area)}`).join('; '), align: C.ALIGN.map(([n], i) => `${n}: ${C.alignment(i, o.al[i])}`).join('. '), motives: o.motives, friends: o.friends, contacts: o.contacts, enemies: o.enemies },
    game: o ? 'Original rules with the Companion' : 'Original rules', mission: onMission(a) ? missions[a.mission].name : '', derived: [...R.DERIVED, ...(o ? C.DERIVED : [])], height: h.text, age: ageNow(), weight: weightNow(), sex: a.sex === 'f' ? 'Female' : 'Male', blind: a.specs.on ? R.withoutGlasses(t.cd, a.specs.pct) : '', level: lv.level,
    langs: [[a.native.name + ' (native)', native()], ...a.langs.map(l => [l.name, langScore(l)]), ...tongues().map(([n, v]) => [n + ', with college study', v])],
    file: [['Bureau', theBureau().name], ...(o ? [...C.classes(a).map(c => ['Special classification', `${c.name}, level ${c.level}`]), ...Object.keys(o.past).map(k => [C.BUREAUS[k].name, o.past[k].toLocaleString('en-US') + ' experience'])] : []), ['Total experience points', xpNow().toLocaleString('en-US')], ['Level', lv.level], ['Designation', lv.rank], ['Experience used to raise abilities', iv.used.toLocaleString('en-US')], ['Unused experience', iv.unused.toLocaleString('en-US')], ['Fame points left', Math.max(0, lv.level - a.fameUsed)], ['Fortune points used', a.luckUsed]],
    arms: armed().map(x => { const w = aim(x, t), q = R.state(x), base = R.WEAPONS[x.name]; return { name: x.name, with: R.ACCESSORIES.filter(c => x.mods?.[c.key] && (!c.co || o)).map(c => c.item.toLowerCase()).join(', '), spd: w.spd, speed: w.speed || '', bs: w.baseSpeed, pwv: w.pwv ?? '', ba: w.base, at: w.at.map(v => v ? v.join(' / ') : '\u2014'), rate: `${w.rate}/${w.per}`, ammo: w.ammo || '', hwv: w.hwv ?? '', cap: q.cap, left: q.left, spare: q.spare, reload: R.reloadPhases(x.name, base) }; }),
    gear: a.gear.filter(live).map(x => [x.q, esc((x.custom || R.ITEMS[x.name]).name), x.c >= x.q ? 'Carried' : x.c ? `${x.c} carried` : '']), money: usd(g.left), load: `${g.lb} of ${m.max} lb, ${m.load.toLowerCase()}`, feet: m.feet.map(f => [f.how, +f.ft.toFixed(2)]), areas: [...new Set([...(o && C.AREAS || R.AREAS).map(areaName), ...Object.keys(own)])].sort().map(n => [n, own[n] ?? rest, n in own]) };
}
function paperLogs() {
  const o = on() && !isSI() && !isNW() ? a.co : null, old = !isSI() && !isNW(), P = PAPER, rows = old ? logRows() : [];
  const out = (rows.length ? P.sec('Experience and mission task log', P.grid(['Date', 'What happened', 'Campaign', '>Experience', '>Money', '>Total'], rows.map(({ x, when, what, more, total }) => [esc(when), esc([what, ...more].join('. ')), esc(campOf(x)[1]), x.xp ? signed(x.xp) : '', x.money ? usd(x.money) : '', total.toLocaleString('en-US')])), true) + (campTotals().some(z => z.name) ? P.sec('By campaign', P.grid(['Campaign', '>Mission tasks', '>Experience', '>Money'], campTotals().map(z => [esc(z.name || 'No campaign'), z.n, z.xp.toLocaleString('en-US'), usd(z.money)]))) : '') : '')
    + (old ? P.sec('Money history', P.grid(['Date', 'What for', '>Amount'], moneyRows().map(([when, why, amt]) => [esc(when), esc(why), usd(amt)]), moneyRows().length + 4), true) : (isNW() ? NWUI : SIUI).paperLog()) + (o?.courses.length ? P.sec('Espionage College', o.courses.map(x => `<p><b>${esc(x.name)}${x.spec ? ': ' + esc(x.spec) : ''}.</b> ${courseNote(x)}</p>`).join(''), true) : '') + P.text('Background and personal information', a.bio) + P.text('Notes', a.notes);
  return out ? `<div class="pg"><h1 style="font-size:15pt;margin-bottom:2mm">${esc(label(a))}: history and notes</h1>${out}</div>` : '';
}
async function dossier() {
  let pic = ''; try { pic = `<img src="${crop(await loadImg(photoUrl(a) || faceUrl()), 340, .8).url()}" alt="">`; } catch (e) { console.error(e); }
  const d = isSI() || isNW() ? null : { ...forPaper(), pic }, U = isNW() ? NWUI : SIUI, page = (d ? [() => PAPER.original(d), () => PAPER.originalFight(d)] : [() => U.dossier(pic), () => U.paperFight()]), body = (PARTS.sheet ? page[0]() : '') + (PARTS.fight ? page[1]() : '') + (PARTS.logs ? paperLogs() : '');
  showDoc((label(a).replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Agent') + ' dossier', `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${esc(label(a))}</title><style>${PAPER.CSS}</style><button onclick="print()">Print</button>${body || '<p>Nothing is ticked. Choose what to print above.</p>'}</html>`, [['sheet', 'Character sheet'], ['fight', 'Combat and injuries'], ['logs', 'History and notes']]);
}
$('dopts').addEventListener('change', e => { PARTS[e.target.value] = e.target.checked; dossier(); });
/* On the web site the page can be printed straight away: the sheet is put on the page by itself while the printer reads it. */
function printDoc() {
  const host = document.createElement('div'), css = document.createElement('style'), root = host.attachShadow({ mode: 'open' }), text = $('dbody').shadowRoot.querySelector('style').textContent; host.id = 'paperhost'; root.innerHTML = $('dbody').shadowRoot.innerHTML;
  css.textContent = `${(text.match(/@page\s*\{[^}]*\}/) || [''])[0]}@media print{html,body{background:#fff!important;margin:0!important;padding:0!important;min-height:0!important}body::before,body::after{display:none!important}body>*:not(#paperhost){display:none!important}#paperhost{display:block!important}}#paperhost{display:none}`; document.head.append(css); document.body.append(host);
  const done = () => { host.remove(); css.remove(); }; addEventListener('afterprint', done, { once: true }); try { print(); } catch (e) { console.error(e); done(); $('dsay').textContent = 'Printing was blocked here. Choose Download, open the file and press Print.'; }
}

/* ---------- for the Ops Center: read or change any stored agent, not only the open one ---------- */
const wearing = (x, fn) => { const now = a; a = x; try { return fn(); } finally { a = now; } };
function forget(id) {                                      // delete any stored record; the agent on screen gives way to another
  for (const p of missions[id] ? OPLOG.pages(id) : []) { delete logs[p.id]; dirty.delete(p.id); send(() => store.del(p.id), 'Deleted'); }
  for (const s of [saved, squads, villains, missions]) delete s[id]; dirty.delete(id); if (openList === id) openList = ''; if (a.id === id) { clearTimeout(timer); timer = 0; past = []; const n = Object.values(saved)[0]; a = n ? clone(n) : fresh(); last.set(a); } if (store) send(() => store.del(id), 'Deleted');
}
const storeAgent = x => { saved[x.id] = x; OPLOG.see(x); send(setDoc(x), store === localStore ? 'Saved in this browser only' : 'Saved'); };
function change(id, fn) {
  if (a.id === id) { edit(() => fn(a)); return; }
  const x = clone(saved[id]); wearing(x, () => { const b = clone(a), xp = xpNow(), lv = theLevel(); fn(a); record(b, xp, lv, true); }); storeAgent(x);
}
function swap(x) { if (a.id === x.id) { past.push(clone(a)); a = clone(x); changed(); } else storeAgent(clone(x)); }
/* what the attack panel needs to know about an agent under the original rules */
const shooter = x => wearing(x, () => { const t = calc().t; return { t, co: on(), sniper: on() && a.co.courses.some(c => c.name === 'Sniping'), wound: !a.wounds ? 'none' : t.life - a.wounds > t.life / 2 ? 'some' : 'half', arm: a.injuries.filter(i => i.place === 'Weapon arm or hand').reduce((s, i) => s + i.damage, 0), arms: armed().map(g => { const st = R.state(g); return { name: g.name, at: a.gear.indexOf(g), w: aim(g, t), st, cap: st.cap, cap2: st.cap, left: st.left, ready: R.ready(g), lim: R.limit(g) }; }) }; });
const facts = x => wearing(x, () => {
  const game = isNW() ? 'n' : isSI() ? 's' : on() ? 'c' : 'o', here = onMission(x), sum = (l, k) => l.reduce((n, z) => n + (z[k] || 0), 0), out = { id: x.id, ref: 'a.' + x.id, name: label(x), org: x.org || '', owner: x.owner || window.CLOUD?.owner(x.id) || '', npc: x.player === false, game, face: photoUrl(x) || faceUrl(), temp: 0, hurts: [], down: '' };
  if (game === 'n') { const n = x.nwo, L = NWO.live(n), T = NWO.trades(n), log = n.log.filter(z => campOf(z)[0] === here), t = NWO.attrs(n); return { ...out, rank: `Clearance ${NWO.clearance(n)}`, left: NWO.hpLeft(n), max: NWO.hpMax(n), temp: n.temp || 0, down: NWO.hpLeft(n) <= 0 ? 'Down' : n.temp >= NWO.hpLeft(n) ? 'Knocked out' : '', order: NWO.size(L.reflex), wild: n.wild, arms: n.arms.map(g => ({ name: g.name || g.k, left: (NWO.ARMS[g.k] || {}).cap ? g.left : null })), traits: [...NWO.ATT.map(([k, l]) => [k, l, L[k] || t[k], true]), ...Object.keys(NWO.TRADE).map(k => [k, k, T[k], true])], got: { mp: sum(log, 'mp'), rep: sum(log, 'rep'), money: sum(log, 'money') } }; }
  if (game === 's') { const s = x.si, t = SI.attrs(s), log = s.log.filter(z => campOf(z)[0] === here), inj = SI.injuries(s, t), g = s.arms[0]; return { ...out, rank: `${SI.fame(s)} Fame & Fortune left`, left: 1, max: 1, hurts: inj.list, down: inj.down, order: SI.initiative(s, g ? g.speed || 0 : 0, 0, false, t).total, arms: s.arms.map(z => ({ name: z.name, left: z.cap ? z.left : null })), traits: [...SI.ATT, ['dex', 'Dexterity'], ['mov', 'Movement'], ['per', 'Perception'], ['cha', 'Charisma']].filter(([k]) => Number.isFinite(t[k])).map(([k, l]) => [k, l, t[k]]), got: { ff: sum(log, 'ff'), money: sum(log, 'money') } }; }
  const t = calc().t, lv = theLevel(), log = (x.log || []).filter(z => campOf(z)[0] === here), l = armed(), g = l[0]; return { ...out, rank: `Level ${lv.level} ${lv.rank}`, level: lv.level, bureau: bureauKey(), left: t.life - x.wounds, max: t.life, down: t.life - x.wounds > 0 ? '' : 'Down', order: g ? aim(g, t).baseSpeed : t.offense, arms: l.map(z => { const s = R.state(z); return { name: z.name, left: s.cap ? s.left : null }; }), traits: [...R.PRIMARY, ...R.DERIVED, ...(on() ? C.DERIVED : [])].filter(([k]) => Number.isFinite(t[k])).map(([k, n]) => [k, n, t[k]]), got: { xp: sum(log, 'xp'), money: sum(log, 'money') } };
});

/* ---------- back up and restore ---------- */
/* On an ordinary web site there is no Claude behind the page: everything lives in the browser and files are saved the usual way. */
const SITE = !!window.STATION_SITE;
const siteSave = { save: async ({ filename, data }) => { const u = URL.createObjectURL(new Blob([data], { type: /json$/.test(filename) ? 'application/json' : 'text/html' })), l = document.createElement('a'); l.href = u; l.download = filename; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); } };
const saver = () => SITE ? Promise.resolve(siteSave) : Promise.race([window.claude?.use?.('downloads'), new Promise(ok => setTimeout(ok, 6000, null))]).catch(() => null);
const kinds = l => { const n = f => l.filter(f).length, w = (c, s, p = s + 's') => c ? `${c} ${c === 1 ? s : p}` : ''; return [w(n(x => x.rolls), 'agent'), w(n(x => x.men && x.kind !== 'villain'), 'henchmen list'), w(n(x => x.kind === 'villain'), 'villain'), w(n(x => x.kind === 'mission'), 'mission')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1') || 'nothing'; };
const allMine = () => [...Object.values(saved).filter(x => !window.CLOUD?.owner(x.id)), ...Object.values(squads), ...Object.values(villains), ...Object.values(missions).filter(m => !m.guest), ...Object.values(logs)];
let bkIn = null, bkDl = null;
const bkSay = s => { $('bksay').textContent = s; };
async function backupText() {
  const items = []; let lost = 0;
  for (const v of allMine()) { const x = clone(v); if (x.photo && !/^data:/.test(x.photo)) try { x.photo = crop(await loadImg(photoUrl(x)), 255, .8).url(); } catch (e) { console.error(e); x.photo = ''; lost++; } items.push(x); }
  return { text: JSON.stringify({ app: 'Station Chief', version: 1, date: today(), items }), items, lost };
}
/* A backup may come from someone else, so nothing in it may act as markup: only the two long text boxes keep their characters exactly. */
const tame = (v, k) => typeof v === 'string' ? ((k === 'bio' || k === 'notes') && !/<\s*\/?\s*(script|iframe)|<[^>]*\bon\w+\s*=|(java|vb)script\s*:/i.test(v) ? v : v.replace(/</g, '\u2039').replace(/"/g, '\u201d')) : Array.isArray(v) ? v.map(z => tame(z)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([n]) => !/[<"]|^__proto__$/.test(n)).map(([n, z]) => [n, tame(z, n)])) : v;
const works = x => { const now = a; try { a = x; draw(); } finally { a = now; draw(); } };      // throws for an agent the page could not show
function readBackup(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('That is not a Station Chief backup. Choose the file that Back up saved.'); }
  if (d?.app !== 'Station Chief' || !Array.isArray(d.items)) throw new Error('That is not a Station Chief backup. Choose the file that Back up saved.');
  const ok = d.items.map(sane).filter(Boolean);
  if (!ok.length) throw new Error('That backup has nothing in it to restore.');
  return { items: ok, bad: d.items.length - ok.length };
}
/* One record from somewhere else, made harmless, or null if the page could not show it. Used for backups and for other people's records. */
function sane(x) {
  x = tame(x); if (!x || !/^[\w-]{1,80}$/.test(x.id)) return null; if (x.photo && !/^data:image\/jpeg;base64,[\w+/=]+$/.test(x.photo)) x.photo = '';
    if (x.kind === 'log' ? Array.isArray(x.items) && x.items.every(z => z && typeof z.text === 'string') && typeof x.mission === 'string' : x.kind === 'mission' ? typeof x.name === 'string' : Array.isArray(x.men) ? x.men.every(m => m && TYPE(m.type)) : x.rolls && typeof x.rolls === 'object') { try { if (x.rolls) works(R.upgrade(x)); else if (x.men) for (const m of x.men) { const nw = x.game === 'n'; if (gameOf(x) !== (R.NPC[m.type] ? 'o' : NWO.MEN[m.type] ? 'n' : 's')) throw new Error('mixed list'); if (x.game === 's') { SI.hits(m); SI.skillText(m); SI.injuries(SI.person(m)); if (m.weapon && !SI.ARMS[m.weapon]) throw new Error('unknown weapon'); } else if (nw) { NWO.skillText(m); NWO.hpLeft(NWO.person(m)); if (m.weapon && !NWO.ARMS[m.weapon]) throw new Error('unknown weapon'); } else R.npcStats(m); } return x; } catch (e) { console.error(e); } }
  return null;
}
const mineById = i => saved[i] || squads[i] || villains[i] || missions[i] || logs[i], sorted = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : Array.isArray(v) ? v.map(sorted) : v;
const sameAs = (x, y) => { const f = z => JSON.stringify(sorted({ ...tame(clone(z)), photo: z.photo ? 1 : '' })); return f(x) === f(y); };
function offer(text) {
  try { bkIn = readBackup(text); } catch (e) { bkIn = null; $('bkpick').hidden = true; return bkSay(e.message); }
  const clash = bkIn.items.filter(x => mineById(x.id) && !sameAs(x, mineById(x.id))), fresh = bkIn.items.filter(x => !mineById(x.id)); Object.assign(bkIn, { clash, fresh });
  if (clash.length) { $('bkpick').hidden = false; bkSay(`${kinds(clash)} in this backup ${clash.length === 1 ? 'differs from the copy' : 'differ from the copies'} you have now: ${clash.slice(0, 6).map(x => x.rolls ? label(x) : x.kind === 'log' ? 'an action log' : x.name).join(', ')}${clash.length > 6 ? ' and others' : ''}. Which should be kept?`); $('bknew').focus(); return; }
  putBack([]);
}
function putBack(over, kept) {
  const l = [...bkIn.fresh, ...over], bad = bkIn.bad; bkIn = null; $('bkpick').hidden = true; $('bktext').value = '';
  if (timer) saveNow();
  for (const v of l) { const x = clone(v), old = mineById(x.id); if (old && old.photo && x.photo) x.photo = old.photo; shelf(x)[x.id] = x; OPLOG.know(x); send(setDoc(x), store === localStore ? 'Saved in this browser only' : 'Saved'); }
  const mine = l.find(x => x.id === a.id); if (mine) { a = clone(saved[a.id]); past = []; last.set(a); }
  draw(); const tail = bad ? ` ${bad} could not be read and ${bad === 1 ? 'was' : 'were'} left out.` : '';
  if (!l.length) return bkSay((kept ? 'Nothing was changed. Your current copies were kept.' : 'Everything in that backup is already here.') + tail);
  bkSay('Restoring\u2026'); const done = `Restored ${kinds(l)}.${tail}`; chain.then(() => bkSay(l.every(x => store !== localStore || local.all()[x.id]) ? done : 'This browser has no room left, so not everything was restored. Remove some photos and try again.'));
}
Object.assign(acts, {
  bkopen: async () => { bkIn = null; $('bkpick').hidden = true; bkSay(''); const l = allMine(); $('bkhave').textContent = l.length ? `Stored now: ${kinds(l)}.${saved[a.id] ? '' : ' The agent on screen is not stored yet, so a backup will not include it.'}${window.MAPS?.any() ? ' Map pictures stay on the web site and are not part of a backup.' : ''}` : 'Nothing is stored yet. Store an agent or create a henchmen list first.'; $('bksave').disabled = $('bkcopy').disabled = !l.length; $('bkd').showModal(); bkDl = await saver(); $('bksave').hidden = !bkDl; $('bkcopy').hidden = !!bkDl; },
  bksave: async () => { bkSay('Preparing\u2026'); const { text, items, lost } = await backupText(); try { await bkDl.save({ filename: `Station Chief backup ${today()}.json`, data: text }); bkSay(`Backed up ${kinds(items)}.${lost ? ` ${lost} ${lost === 1 ? 'photo' : 'photos'} could not be included.` : ''} Keep the file somewhere safe.`); } catch (e) { console.error(e); bkSay('The file was not saved. You can copy the backup as text instead.'); $('bkcopy').hidden = false; } },
  bkcopy: async () => { const { text, items } = await backupText(); try { await navigator.clipboard.writeText(text); bkSay(`Copied ${kinds(items)} as text. Paste it into the restore box on the other device or site.`); } catch (e) { console.error(e); $('bktext').value = text; $('bktext').select(); bkSay('Copying was blocked. The backup is in the box below: copy it from there.'); } },
  bkfileb: () => { $('bkfile').value = ''; $('bkfile').click(); }, bkread: () => { if (!store) return bkSay('Your stored agents are still opening. Try again in a moment.'); $('bktext').value.trim() ? offer($('bktext').value) : bkSay('Paste a backup into the box first.'); },
  bknew: () => putBack(bkIn.clash), bkold: () => putBack([], true), bkclose: () => $('bkd').close(),
});
$('bkd').addEventListener('change', async e => { e.stopPropagation(); if (e.target.id !== 'bkfile') return; const f = e.target.files[0]; if (!f) return; if (!store) return bkSay('Your stored agents are still opening. Try again in a moment.'); if (f.size > 3e7) return bkSay('That file is too large to be a backup.'); try { const text = await f.text(); e.target.value = ''; offer(text); } catch (err) { console.error(err); bkSay('That file could not be read.'); } });
if (SITE) $('guest').textContent = 'What you store is kept in this browser only, on this device. Clearing the browser\u2019s data erases it, so back up now and then.';

/* ---------- lent to si-ui.js ---------- */
/* Accounts, on the web site: take in everything the server holds. Edits still on their way here stay as they are. */
function takeIn(all, st) {
  const had = store && saved[a.id], got = sortStored(all), first = !store; if (timer && saved[a.id]) got[a.id] = saved[a.id]; const mine = got[a.id]; saved = got;
  if (first) { store = st; if (dirty.size) flushSquads(); if (mine && past.length) { changed(); return; } if (mine) a = clone(mine); else if (/^x\d+_/.test(a.id)) a = Object.values(saved)[0] ? clone(Object.values(saved)[0]) : fresh(); }
  else if (mine && !timer && !busy && JSON.stringify(mine) !== JSON.stringify(a)) { a = clone(mine); past = []; last.set(a); }
  else if (had && !mine) { const n = Object.values(saved)[0]; a = n ? clone(n) : fresh(); past = []; last.set(a); say('That agent is no longer on your mission.'); }
  draw();
}
window.APP = { calc: () => calc(), face: () => faceNow(), shooter, flush: async () => { if (timer) saveNow(); if (dirty.size) flushSquads(); await chain; }, takeIn, sane, tame, saveOpen: saveNow, say, kinds, waiting: () => [...(timer ? [a.id] : []), ...dirty, ...Object.keys(held)], onDevice: () => Object.values(local.all()), clearDevice: ids => { const m = local.all(); for (const i of ids) delete m[i]; local.write(m); }, assign, setTab, roll: () => $('new').click(), agent: () => a, edit, put, inp, sel, esc, usd, day, today, label, campOf, cache: was, rules: rulesPick, up: squadUp, nwo: isNW, draw: () => draw(), si: isSI, list: (g = 'n') => squad()?.game === g ? squad() : null, lists: (g = 'n') => Object.values(squads).filter(s => s.game === g).sort(byName(s => s.name)), keep: keepSquad, svg: icon, showDoc, saved: () => saved, orgField, people: () => Object.values(saved).sort(byName(label)), squads: () => Object.values(squads).sort(byName(s => s.name)), theMission: () => missions[theTab()] || null, allMissions: () => missionList(), enter: id => { setTab(id); hqOpen(); draw(); }, newMission: () => missionForm(''), addMission: m => { missions[m.id] = m; keepSquad(m); }, fresh, opsHome: () => opsHome(), addAgent: x => storeAgent(x), forget, addSquad: s => { squads[s.id] = s; keepSquad(s); }, villains: () => Object.values(villains).sort(byName(v => v.name)), addVillain: v => { villains[v.id] = v; keepSquad(v); }, dropVillain: i => { delete villains[i]; dirty.delete(i); if (store) send(() => store.del(i), 'Deleted'); }, photoUrl, photoFrom, loadImg, crop, villScreen, ranks, spot, spots, bySpot, moveMen, locBox, locLine, menShut, foldMen, grpRow, standing, logs: () => logs, mission1: id => missions[id], keepLog: p => { dirty.add(p.id); if (!squadTimer) squadTimer = setTimeout(flushSquads, 700); }, makeup, manFacts: (s, m) => HQ.man(s, m), quiet: fn => OPLOG.quiet(fn), roster: () => missionForm(theTab()), dropFrom,  change, swap, raw: i => clone(saved[i]), facts, leave: () => screen(false),
  openAgent: i => { if (theTab() !== 'all' && onMission(saved[i]) !== theTab()) setTab(onMission(saved[i]) || 'all'); open(saved[i]); screen(false); }, openCrew: (i, man) => { const s = squads[i]; if (s) { openList = i; Q.game = gameOf(s); H.npc = null; delete was.hform; delete was.slists; if (man) s.game ? (s.game === 'n' ? NWUI : SIUI).aim(man) : aimMan(man); } else { Q.game = rulesOf(missions[theTab()]) || 'o'; delete was.sform; } screen(true); draw(); if (man) $({ n: 'nwcalc', s: 'simcalc' }[s.game] || 'calc').scrollIntoView(); },
  convert: () => { const x = toSI(); x.on = true; a.si = x; SIUI.reset(); },
  mission: missionField, missions: () => missionsFor(a), onMission, rulesOf, ruleOf, missionRules: () => RULESETS, missionName: () => onMission(a) ? missions[a.mission].name : '', stamp: (x, id = onMission(a)) => stamp(x, id), redraw: () => { for (const k in was) if (/^(si|nw)-/.test(k)) delete was[k]; draw(); } };

/* ---------- start ---------- */
$('lg').innerHTML = [...R.ALL_LANGS, 'English sign', 'English lip reading', 'English Braille'].map(l => `<option value="${l}">`).join('');
const start = async d => { for (let i = 0; !(window.SIUI && window.NWUI && window.HQ && window.OPLOG && window.ROSTER && (!window.STATION_SITE || window.CLOUD)) && i < 200; i++) await new Promise(ok => setTimeout(ok, 25)); begin(d); };
const begin = d => { a = R.upgrade(d?.a || last.get() || fresh()); past = (d?.past || []).map(R.upgrade); M = d?.M || M; H = d?.H || H; draw(); shop(); connect(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ a, M, H, past: past.slice(-10) }));
hot?.ready ? hot.ready(start) : start(hot?.data);
$('mdlg').addEventListener('change', e => { e.stopPropagation(); if (e.target.id === 'md-rules') missionForm(editing, true); });        // nothing in the mission form takes effect until it is saved
addEventListener('pagehide', () => { window.LEAVING = true; settle(true); if (timer) saveNow(); if (dirty.size) flushSquads(); }); addEventListener('pageshow', () => { window.LEAVING = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !window.LEAVING) { settle(false); setTimeout(() => { if (timer) saveNow(); if (dirty.size) flushSquads(); }); } });
$('faced').addEventListener('click', e => { const b = e.target.closest('[data-face]'); if (!b && !e.target.closest('#faceno')) return; e.stopPropagation(); $('faced').close(); if (b) edit(() => { a.face = +b.dataset.face; }); $('pickface')?.focus(); });
}
