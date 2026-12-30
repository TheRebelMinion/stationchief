/* Top Secret/S.I. vehicles and chases. Figures from the Equipment Inventory, pp. 13-15; rules from the Player's Guide, pp. 81-88. */
(() => {
  const S = globalThis.SI || require('./si.js'), up = Math.ceil, CARS = {}, CARGROUPS = {};
  const keys = ['max', 'accel', 'handl', 'brake', 'prot', 'pass', 'range', 'cost'], nums = l => Object.fromEntries(l.map((v, i) => [keys[i], +v || 0]));
  const put = (group, name, g) => { CARS[name] = { name, group, ...g }; (CARGROUPS[group] = CARGROUPS[group] || []).push(name); };
  const table = (group, t, x = {}) => { for (const l of t.trim().split('\n')) { const [name, skill, ...r] = l.trim().split('|'); put(group, name, { skill, ...nums(r), ...x }); } };
  /* name|skill|top speed|acceleration|handling|braking|protection|passengers|range|cost */
  table('Automobiles', `Full-size sedan|G4|110|10|0|30|45|4|300|10000
    Compact sedan|G4|100|10|10|40|30|4|300|10000
    Sports car|G4|150|18|30|50|20|2|275|25000
    Limousine|G4|115|8|-20|25|55|8|400|30000
    Police car|G4|120|12|10|40|45|4|350|12000
    Pickup truck|G4|90|10|-10|20|50|2|300|10000
    4WD truck|G4|90|8|-20|20|50|4|300|15000`, { tires: 4 });
  table('Two-wheeled vehicles', `Bicycle|dex|35|4|20|10|0|1|0|300
    Motorcycle|G6|110|16|20|50|10|2|350|4000
    Dirt bike|G6|80|14|30|30|10|1|400|2000
    Police cycle|G6|120|12|10|50|10|2|350|4000`, { tires: 2 });
  table('Larger vehicles', `Delivery truck|G5|80|8|-30|10|50|2|250|15000
    Dump truck|G5|70|6|-40|10|65|2|250|25000
    Motor home|G5|90|6|-40|15|50|8|350|30000
    Semi truck|G5|110|6|-50|10|60|2|500|35000
    Van|G4|115|10|-20|15|45|6|400|15000`, { tires: 4 });
  table('Larger vehicles', 'Bulldozer|G10|30|2|35|10|70|1|50|50000');
  table('Water vehicles', `Canoe|G9|10|2|20|5|0|3|0|400
    Rubber raft|G9|5|1|-20|5|0|6|0|500
    Rowboat|G9|7|1|-10|5|0|6|0|500
    Motorboat|G9|35|6|10|15|20|6|150|5000
    Speedboat|G9|80|12|10|20|20|4|120|9000
    Police boat|G9|75|10|0|20|35|8|200|20000
    Yacht|G9|50|4|-30|5|50|20|3000|500000
    Hydrofoil|G9|100|10|-20|10|20|12|500|300000
    Mini-submarine|G9|40|4|-30|15|120|8|1000|600000`);
  table('Military vehicles', `Armored personnel carrier|G11|40|4|40|20|80|2|250|0
    Tank|G11|45|4|40|20|125|5|200|0`);
  /* aircraft: name|skill|top speed|stall speed|ceiling in thousands|protection|passengers|range|cost */
  for (const l of `1-engine prop plane|G23|200|80|16|25|4|500|20000
    2-engine prop plane|G24|220|100|18|35|6|800|35000
    Small helicopter|G25|140|0|14|10|2|400|30000
    Large helicopter|G26|120|0|15|30|8|1500|100000
    1-engine jet|G27|550|100|24|25|2|500|250000
    Large jet|G28|500|100|24|40|8|1000|600000
    Cargo plane|G24|200|110|18|70|80|5000|900000
    Hang glider|dex|65|5|0|0|1|0|2500`.split('\n')) { const [name, skill, max, stall, ceil, prot, pass, range, cost] = l.trim().split('|'); put('Aircraft', name, { skill, max: +max, accel: 0, handl: 0, brake: 0, prot: +prot, pass: +pass, range: +range, cost: +cost, stall: +stall, ceil: +ceil }); }
  const alt = (name, how, l, x = {}) => { CARS[name].alt = { how, ...nums(l), ...x }; };
  alt('4WD truck', 'Four-wheel drive engaged', [60, 4, 40, 20, 50, 4, 180, 15000], { dry: -20, skill: 'G7' }); alt('Mini-submarine', 'Submerged', [15, 2, -20, 15, 120, 8, 1000, 600000]); alt('Armored personnel carrier', 'In water', [3, 1, -30, 1, 60, 11, 10, 0]);
  CARS['Dirt bike'].dry = -20; CARS['Rubber raft'].seats = '2\u20136';
  CARS.Bicycle.note = 'The book names no skill for it, so this uses a plain Dexterity check.'; CARS['Hang glider'].note = CARS.Bicycle.note;

  const AV = { '.30 cal. medium machine gun': 10, '.50 cal. heavy machine gun': 20, 'Hand grenade, fragmentation': 20, '40mm grenade launcher': 20, 'Dynamite, 1 stick': 10, '60mm mortar': 25, '105mm howitzer': 50, '105mm tank gun': 70, '80mm missile launcher': 50 };
  const SURFACE = { '': ['Dry pavement', 0], wet: ['Wet', -10], gravel: ['Gravel', -20], dirt: ['Dirt', -10], mud: ['Mud', -30], ice: ['Ice', -50], off: ['Water or open country', 0] }, SLOPE = { '': ['Level', 0], up: ['Uphill', 10], down: ['Downhill', -10], steep: ['Steep downhill, 10% grade', -30] };
  const car = name => { const g = CARS[name]; if (!g) return null; return { name, k: name, skill: g.skill, ...Object.fromEntries(keys.map(k => [k, g[k]])) }; };
  const carInfo = v => (v && CARS[v.k]) || {}, onMode = v => (v.alt && carInfo(v).alt) || null;
  /* what the vehicle can do now, after its mode, armor and damage */
  function carStats(v, surface) {
    const m = onMode(v), b = m || v, half = 2 ** (v.half || 0), flat = v.flats || 0, cut = half * (flat > 1 ? 4 : flat ? 2 : 1), dry = (m || carInfo(v)).dry;
    return { max: Math.max(0, up((b.max - (v.proof ? 20 : 0)) / cut)), accel: up((b.accel || 0) / (v.proof ? 2 : 1) / cut), brake: b.brake || 0, prot: (b.prot || 0) + (v.proof ? 30 : 0),
      handl: (dry !== undefined && surface === '' ? dry : b.handl || 0) - (v.bent || 0) - (flat ? 20 + 10 * (flat - 1) : 0) };
  }
  const carCost = v => (v.cost || 0) + (v.proof ? Math.round((v.cost || 0) / 4) : 0);
  const pct = n => up(n), over = sp => sp > 100 ? up((sp - 100) / 10) : 0;                                 // P87: +1 on the crash table for each 10 mph past 100

  /* c: { list: vehicles, name(i), own(i): {own, trained, plus}, surface, slope, other, min, max, turn } */
  const ACTS = { up: 'Speed up', down: 'Slow down', gentle: 'Turn up to 45\u00b0', sharp: 'Turn 45\u00b0 to 90\u00b0', swerve: 'Swerve', skid: 'Braking skid', bootleg: 'Bootleg turn, 180\u00b0', shiftup: 'Downshift to speed up', shiftdown: 'Downshift to brake', hazard: 'Avoid a hazard or obstacle', blowout: 'A tire blows out', ram: 'Ram another vehicle', chicken: 'Play chicken', smash: 'Head-on collision', start: 'Start the engine', regain: 'Regain control' };
  function plan(c, i, a, n = 0, o = {}) {                                                                  // what this move needs: { no } or { need, cut, mods, own } or { free }
    const v = c.list[i], s = carStats(v, c.surface), sp = v.speed || 0, who = c.own(i), boost = v.boost >= c.turn ? 2 : 1;
    if (v.wreck) return { no: 'This vehicle is wrecked.' };
    if (v.out && a !== 'regain') return { no: 'Out of control. The driver can only try to regain control.' };
    if (a === 'regain' && !v.out) return { no: 'The vehicle is under control.' };
    if (a === 'regain' && v.outAt >= c.turn) return { no: 'The driver gets a second check next turn. Press Next turn first.' };
    if (who.none) return { no: 'This driver has no skill for this vehicle, and it cannot be tried untrained.' };
    const roll = (mods = [], cut = 1, bare) => { const m = [...(bare ? [] : [['Handling', s.handl], [(SURFACE[c.surface] || SURFACE[''])[0], (SURFACE[c.surface] || SURFACE[''])[1]], [(SLOPE[c.slope] || SLOPE[''])[0], (SLOPE[c.slope] || SLOPE[''])[1]], ['Loaded past half', v.load ? -20 : 0], ['One hand on the wheel', v.one ? -30 : 0]]), ['Eye-Hand Coordination', who.plus || 0], ...mods, ['Admin modifier', bare ? 0 : c.other || 0]].filter(z => z[1]); return { own: who.own, cut, mods: m, need: pct(who.own * cut) + m.reduce((t, z) => t + z[1], 0) }; };
    const easy = () => who.trained ? { free: true } : { ...roll(), novice: true };
    if (a === 'regain') return roll();
    if (a === 'start') return !v.engine ? { no: 'The engine is running.' } : v.engine === 'dead' ? { no: 'It will not start until a mechanic repairs it: 1d10 minutes and a skill check.' } : roll([], v.engine === 'hurt' ? .25 : 1, true);
    if (a === 'up' || a === 'shiftup') { if (v.engine) return { no: 'The engine is not running.' }; const top = s.accel * (a === 'shiftup' ? 2 : boost); if (!s.accel) return { no: 'Type in an acceleration for this vehicle first.' }; if (sp >= s.max) return { no: `Already at its top speed, ${s.max} mph.` }; const by = Math.min(Math.max(1, n || top), top, s.max - sp); if (a === 'shiftup') return { ...roll([['Downshift', -15]]), by }; return by <= top / 2 || (v.run && v.run >= c.turn - 1) ? { ...easy(), by } : { ...roll(), by }; }
    if (a === 'down' || a === 'shiftdown') { if (!sp) return { no: 'It is already stopped.' }; const by = Math.min(sp, Math.max(1, n || Math.min(sp, s.brake) || 1)); if (a === 'shiftdown') return by > s.brake + 5 ? { no: `Downshifting can take off up to ${s.brake + 5} mph.` } : { ...roll([['Downshift', -15]]), by }; return by > s.brake + 20 ? { no: `The most it can lose in a turn is ${s.brake + 20} mph.` } : by > s.brake + 10 ? { ...roll([], .5), by, wear: true } : by > s.brake ? { ...roll(), by } : { ...easy(), by }; }
    if (a === 'gentle' || a === 'sharp') { const safe = a === 'gentle' ? 50 : 25; return sp >= safe ? roll([[`Over the safe ${safe} mph`, safe - sp]]) : easy(); }
    if (a === 'bootleg') return sp < 25 ? { no: 'A bootleg turn needs at least 25 mph.' } : roll([['Speed', -sp]]);
    if (a === 'skid') return sp ? roll([['Braking skid', -25]]) : { no: 'It is already stopped.' };
    if (a === 'swerve') return roll([['Swerve', -10]]);
    if (a === 'blowout') return carInfo(v).tires || !v.k ? roll([['Blowout', -20]]) : { no: 'This vehicle has no tires to lose.' };
    if (a === 'hazard') return roll();
    const t = c.list[o.t]; if (!t || o.t === i) return { no: 'Choose the other vehicle.' }; if (t.wreck) return { no: 'The other vehicle is wrecked.' };
    if (a === 'ram') { const d = carStats(t, c.surface).prot - s.prot; return roll([['Lighter vehicle', d > 0 ? -d : 0]]); }
    if (a === 'chicken') return Math.abs(t.at - v.at) > 500 ? { no: 'They must be within 500 feet of each other.' } : !faceOff(v, t) ? { no: 'They must be heading straight at each other.' } : { will: true };
    return { free: true };
  }
  const faceOff = (v, t) => (v.dir || 1) !== (t.dir || 1) && (t.at - v.at) * (v.dir || 1) >= 0;
  const test = p => { const r = S.d100(); return { r, ok: r <= 4 || (r < 95 && r <= p.need) }; }, two = n => String(n).padStart(2, '0');
  const tell = (q, p) => `rolled ${two(q.r)} against ${Math.max(4, Math.min(94, p.need))}`;
  const lose = (c, v, hit) => { v.out = true; v.outAt = c.turn; v.run = 0; if (hit) v.hit = hit; };
  function hurt(c, i, sets) {
    const v = c.list[i], out = []; let all = [];
    for (let p = 0; p < Math.max(1, v.aboard || 1); p++) {
      const l = []; for (const [n, d] of sets) for (let k = S.dice(n); k > 0; k--) { const area = S.d(10) - 1; let x = S.dice(d); if (v.hats && !area) x = up(x / 2); l.push({ area, n: x }); }
      if (v.belts) l.splice(0, 3); if (!p) all = l; out.push(`${p ? `Passenger ${p}` : c.name(i)}: ${l.length ? l.map(w => `${w.n} to the ${S.BODY[w.area].toLowerCase()}`).join(', ') : 'unhurt'}`);
    }
    if (!i && all.length) c.wounds.push(...all); return out.join('. ') + '.';
  }
  function crash(c, i, o = {}) {
    const v = c.list[i], sp = o.speed || v.hit || v.speed || 0, going = (v.speed || 0) > 0, die = S.d(10) - 1, plus = o.fixed !== undefined ? 0 : over(sp);
    const n = o.fixed !== undefined ? o.fixed : Math.min(9, Math.max(c.min || 0, Math.min(c.max === 0 ? 0 : c.max || 9, die + plus))), wheels = carInfo(v).tires || !v.k; v.out = false; v.hit = 0; v.run = 0; let t = `Crash table ${n}${plus ? `, with +${plus} for speed` : ''}. `;
    const slow = 'It loses 10 mph a turn until a check restarts it.', stall = () => { v.engine = going ? 'off' : 'hurt'; t += going ? `The engine stalls. ${slow}` : 'The engine is damaged: \u00bc skill to start it.'; }, halve = () => { v.half = (v.half || 0) + 1; t += 'The engine and body are damaged: top speed and acceleration are halved. '; };
    if (n === 0) { t += going ? 'It spins to a halt with the engine running.' : 'Cosmetic damage only.'; v.speed = 0; }
    if (n === 1) { t += (going ? 'It spins to a halt with the engine running. ' : 'Cosmetic damage. ') + (wheels ? 'One tire is flat.' : 'It has no tire to lose.'); v.speed = 0; if (wheels) v.flats = (v.flats || 0) + 1; }
    if (n === 2) stall(); if (n === 3) halve();
    if (n === 4 || n === 6) { stall(); v.bent = (v.bent || 0) + 30; t += ' Handling drops by 30.'; if (n === 6) { v.engine = 'dead'; t = t.replace(` ${slow}`, ' It slows by 10 mph a turn.') + ` It will not restart until a mechanic repairs it: ${S.d(10)} minutes and a skill check.`; } }
    if (n === 5 || n === 7) { halve(); t += hurt(c, i, [['1d4-1', '1d6'], ...(n === 7 ? [['1d4', '1d8']] : [])]); }
    if (n >= 8) { v.wreck = true; v.speed = 0; v.engine = 'dead'; t += (n === 9 ? 'Totally destroyed, and it explodes in flames. ' : 'Totally destroyed. ') + hurt(c, i, [n === 9 ? ['1d6', '2d6'] : ['1d6', '1d10']]); }
    return `${c.name(i)}: ${t.trim()}`;
  }
  function act(c, i, a, n, o = {}) {                                                                      // carry a move out; gives the lines for the log
    const v = c.list[i], p = plan(c, i, a, n, o), who = c.name(i), say = []; if (p.no) return [`${who}: ${p.no}`];
    const needs = p.need !== undefined, q = needs ? test(p) : { ok: true }, how = needs ? ` (${tell(q, p)})` : '', s = carStats(v, c.surface), add = t => say.push(`${who}: ${t}${how}.`), slip = 'slips out of control';
    v.gone = c.turn;
    if (p.novice && !q.ok) { lose(c, v); add(slip); return say; }
    if (a === 'regain') { if (q.ok) { v.out = false; v.hit = 0; v.speed = Math.floor((v.speed || 0) * .75); add(`regains control and drops to ${v.speed} mph`); } else { add('cannot regain control'); say.push(crash(c, i)); } }
    else if (a === 'start') { if (q.ok) v.engine = ''; add(q.ok ? 'the engine starts' : 'the engine does not catch'); }
    else if (a === 'up' || a === 'shiftup') { if (q.ok) { if (a === 'shiftup') v.boost = c.turn + 2; const full = needs || (v.run && v.run >= c.turn - 1); v.speed = (v.speed || 0) + p.by; if (full && !p.novice) v.run = c.turn; add(`${a === 'shiftup' ? 'downshifts and ' : ''}speeds up to ${v.speed} mph`); if (a === 'shiftup') say.push(`${who}: acceleration is doubled through turn ${v.boost}.`); } else { v.speed = Math.min(s.max, (v.speed || 0) + Math.min(p.by, up(s.accel / 2))); v.run = 0; add(`gets only half its acceleration, to ${v.speed} mph`); } }
    else if (['down', 'shiftdown', 'skid'].includes(a)) { v.run = 0; if (q.ok) { v.speed = a === 'skid' ? 0 : v.speed - p.by; add(a === 'skid' ? 'whips around up to 90\u00b0 and stops dead' : `slows to ${v.speed} mph`); if (p.wear) { v.bent = (v.bent || 0) + 10; say.push(`${who}: braking that hard damages the tires. Handling drops by 10.`); } } else { v.speed = Math.max(0, v.speed - 5); add(`the brakes barely hold, and it slows only to ${v.speed} mph`); } }
    else if (a === 'bootleg') { if (q.ok) { v.dir = -(v.dir || 1); v.speed = 0; v.run = 0; add('spins 180\u00b0. It can drive back the other way next turn'); v.spun = c.turn; } else { lose(c, v); add(slip); } }
    else if (a === 'ram') {
      const t = c.list[o.t], head = o.kind === 'head', both = (v.speed || 0) + (t.speed || 0), tp = plan({ ...c, list: c.list }, o.t, 'ram', 0, { t: i }), kind = head ? 'head-on' : o.kind === 'rear' ? 'from behind' : 'side to side'; if (!q.ok) lose(c, v, head ? both : 0); add(`rams ${c.name(o.t)} ${kind} and ${q.ok ? 'stays in control' : slip}`);
      if (t.out) say.push(`${c.name(o.t)}: already out of control.`); else if (tp.need === undefined) say.push(`${c.name(o.t)}: ${tp.no}`); else { const r = test(tp); if (!r.ok) lose(c, t, head ? both : 0); say.push(`${c.name(o.t)}: ${r.ok ? 'stays in control' : slip} (${tell(r, tp)}).`); } }
    else if (a === 'chicken') { const [x, y] = i ? [i, o.t] : [o.t, 0], r = S.d100(), w = c.list[x].will || 0, ok = r <= 4 || (r < 95 && r <= w); say.push(`${c.name(x)}: ${ok ? 'holds steady' : 'loses nerve and swerves away'} (Willpower, rolled ${two(r)} against ${w}). ${ok ? `Check again each turn until ${c.name(y)} swerves or they collide.` : ''}`.trim()); }
    else if (a === 'smash') { const sp = (v.speed || 0) + (c.list[o.t].speed || 0); say.push(`${who} and ${c.name(o.t)} collide head-on at a combined ${sp} mph.`, crash(c, i, { speed: sp }), crash(c, o.t, { speed: sp })); }
    else { if (a === 'blowout') v.flats = (v.flats || 0) + 1; if (!q.ok) lose(c, v); const did = { gentle: 'takes the turn', sharp: 'takes the sharp turn', swerve: 'side-steps up to 10 feet and keeps its speed', hazard: 'gets past the hazard', blowout: 'loses a tire but holds the road' }[a]; add(q.ok ? did : a === 'swerve' ? 'turns toward the swerve and ' + slip : a === 'blowout' ? 'loses a tire and ' + slip : slip); }
    return say;
  }
  function next(c) {                                                                                      // everyone moves, 3 feet a turn for each mph
    const say = []; c.list.forEach((v, i) => { v.at = (v.at || 0) + (v.dir || 1) * (v.speed || 0) * 3; const s = carStats(v, c.surface), was = v.speed || 0; if (v.engine && was) v.speed = Math.max(0, was - 10); else if (was > s.max) v.speed = Math.max(s.max, was - 10); if (v.speed !== was && was) say.push(`${c.name(i)}: slows to ${v.speed} mph${v.engine ? ' with the engine out' : ', past what it can now do'}.`); }); c.turn++; return say;
  }
  function shotAt(c, i, roll) {                                                                           // a hit on the vehicle itself, P88
    const v = c.list[i]; if (v.wreck) return [`${c.name(i)}: already wrecked.`]; if (!(v.speed > 0)) return [crash(c, i, { fixed: Math.floor(roll / 10) })];
    if (roll <= 4 || Math.floor(roll / 10) === roll % 10) return [`${c.name(i)}: a telling hit.`, crash(c, i)]; if (v.out) return [`${c.name(i)}: hit while already out of control.`]; const p = plan(c, i, 'hazard'); if (p.need === undefined) return [`${c.name(i)}: ${p.no}`]; const q = test(p); if (!q.ok) lose(c, v); return [`${c.name(i)}: ${q.ok ? 'is hit but stays in control' : 'is hit and slips out of control'} (${tell(q, p)}).`];
  }
  Object.assign(S, { CARS, CARGROUPS, AV, SURFACE, SLOPE, ACTS, car, carInfo, carStats, carCost, plan, act, next, crash, shotAt, over, faceOff });
  if (typeof module !== 'undefined') module.exports = S;
})();
