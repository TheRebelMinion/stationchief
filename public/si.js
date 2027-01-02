/* Top Secret/S.I. rules (1987 Player's and Administrator's Guides). Numbers from the books, wording our own. Page numbers: P = Player's Guide, A = Administrator's Guide. */
(function (root) {
  const R = root.RULES || require('./rules.js'), d = n => Math.floor(Math.random() * n) + 1, up = Math.ceil, sum = o => Object.values(o).reduce((s, x) => s + x, 0);
  const ATT = [['str', 'Strength'], ['int', 'Intelligence'], ['ref', 'Reflexes'], ['wil', 'Willpower'], ['con', 'Constitution']];
  const CATS = { M: 'Mechanical', C: 'Combat', S: 'Specialty', G: 'General', E: 'Education', L: 'Language' };
  /* number, name, attribute, cost (level 0 / each of 1-3 / each of 4-5; one number = level 0 only), prerequisites, flags: * no default, h default is half */
  const parse = (cat, text) => text.trim().split('\n').map(l => { const [n, name, att, cost, pre = '', flag = ''] = l.trim().split('|'); return { k: cat + n, cat, name, half: att[0] === '/', att: att.replace('/', '').split('+'), cost: cost.split('/').map(Number), pre: pre ? pre.split('+').map(x => cat + x) : [], none: flag.includes('*') || cat === 'E', easy: flag.includes('h') }; });
  const LIST = [
    ...parse('M', `1|Basic Tool Use|mov|1
      2|Carpentry|dex|2/1/2|1
      3|Metalworking|dex|4/2/4|1
      4|Construction|dex|4/2/4|2+3
      5|Basic Mechanic|dex|4/2/4|1
      6|Aircraft Mechanic|dex|5/3/6|5
      7|Electronics|int|4/2/4||*
      8|Computer Technician|int|5/3/6|7|*
      9|Nuclear Technician|int|5/3/6|7|*`),
    ...parse('C', `1|Blowgun|mov|1/3/6
      2|Knife Throwing|mov|2/3/6
      3|Spear Throwing|mov|2/3/6
      4|Slingshot|mov|1/3/6
      5|Bow and Arrow|dex|2/3/6
      6|Crossbow|dex|2/3/6
      7|Basic Firearms|/dex|1
      8|Pistol|dex|2/3/6|7
      9|Rifle|dex|2/3/6|7
      10|Submachine Gun|dex|3/4/8|7
      11|Shotgun|dex|2/3/6|7
      12|Hand Grenade|dex|1/2/4
      13|Basic Heavy Weapons|/dex|2|7
      14|Machine Gun|dex|2/3/6|13
      15|Recoilless Rifle|dex|3/4/8|13
      16|Rocket Launcher|mov|3/4/8|13
      17|Mortar|int|3/4/8|13
      18|Tank Gun|int|4/4/8|13|*
      19|Artillery|int|5/5/10|13|*
      20|Missile|int|5/5/10|13|*
      21|Basic Melee|/str+dex|1
      22|Club/Ax/Blackjack|str|1/2/4|21
      23|Knife|dex+str|1/3/6|21
      24|Fencing|dex|3/4/8|21
      25|Sword|mov|2/4/8|21
      26|Spear/Staff|mov|1/3/6|21
      27|Boxing|str|2/3/6|21|*
      28|Martial Arts|mov|3/4/8|21|*
      29|Wrestling|mov|3/3/6|21|*`),
    ...parse('S', `1|Ballistics|int|3/3/6||*
      2|Concealment|int|2/2/4||h
      3|Cryptography|int|2/4/8
      4|Demolitions|dex|4/2/4||*
      5|Disguise|int|3/3/6
      6|Fingerprinting|int|3/3/6
      7|Forgery|dex|4/4/8
      8|Interrogation|wil|1/2/4
      9|Lockpicking|dex|4/3/6||*
      10|Pickpocket|ref|4/3/6
      11|Safecracking|/int|5/4/8||*
      12|Shadowing|wil|2/2/4||h
      13|Stealth|mov|2/2/4
      14|Surveillance|int|2/2/4
      15|Survival|wil|1/2/4
      16|Tracking|int|2/2/4`),
    ...parse('G', `1|Acting|int|2/3/6
      2|Animal Training|wil|2/2/4
      3|Climbing|mov|2/3/6||h
      4|Driving: Automobile|dex|1/3/6||h
      5|Driving: Truck|dex|1/3/6|4|h
      6|Driving: Motorcycle|dex|1/3/6||h
      7|Driving: Off-Road Vehicle|dex|1/2/4|4|h
      8|Driving: Snowmobile|dex|1/2/4||h
      9|Driving: Boat|dex|1/2/4||h
      10|Driving: Heavy Machinery|dex|3/3/6|5|h
      11|Driving: Tank|dex|5/3/6|10|h
      12|Fine Arts|dex|1/3/6
      13|First Aid|int|2/3/6||h
      14|Fishing|int|1/2/4||h
      15|Horsemanship|mov|2/3/6
      16|Hypnosis|wil|5/3/6||*
      17|Lip Reading|int|3/3/6
      18|Mimicry|int|4/2/4
      19|Musical Instrument|int|1/3/6
      20|Navigation|int|4/2/4
      21|Parachuting|mov|2/3/6
      22|Photography|int|1/3/6||h
      23|Piloting: Single-Engine|dex|3/4/8
      24|Piloting: Multi-Engine|dex|4/5/10|23
      25|Piloting: Helicopter|dex|3/4/8|23
      26|Piloting: Large Helicopter|dex|4/5/10|25
      27|Piloting: Jet|dex|5/5/10|23
      28|Piloting: Multi-Engine Jet|dex|5/5/10|27
      29|Piloting: Space Shuttle|dex|5/5/10|28
      30|Radio Operator|int|1/1/2||h
      31|Sailing|dex|1/2/4||h
      32|Scuba Diving|int|1/2/4|39
      33|Sign Language|int|4/2/4
      34|Skiing|mov|2/3/6
      35|Sleight of Hand|ref|4/3/6
      36|Social Chameleon|int|1/2/4||h
      37|Speed Reading|int|3/4/8||*
      38|Stage Magic|dex|5/5/10|35|*
      39|Swimming|mov|1/3/6||h
      40|Throwing|dex|1/2/4
      41|Ventriloquism|int|4/4/8||*`),
    ...parse('E', `1|Basic Liberal Arts|/int|2
      2|Anthropology/Psychology/Sociology|int|1/2/4|1
      3|Business/Economics|int|1/2/4|1
      4|History/Political Science|int|1/2/4|1
      5|Literature/Journalism|int|1/2/4|1
      6|Philosophy/Religion|int|1/2/4|1
      7|Basic Science|/int|2
      8|Astronomy/Math/Physics|int|2/3/6|7
      9|Biology/Botany/Zoology|int|2/3/6|7
      10|Chemistry|int|2/3/6|7
      11|Engineering|int|2/3/6|7
      12|Law|int|2/3/6|4
      13|Medicine|int|2/4/8|9
      14|Surgeon|dex|3/5/10|13`)];
  const SK = Object.fromEntries(LIST.map(s => [s.k, s])), TONGUE = { k: 'L', cat: 'L', att: ['int'], cost: [4, 2, 4], pre: [], none: true };
  const skill = k => k === 'L' ? TONGUE : SK[k], fixed = k => k !== 'L' && SK[k].cost.length === 1, nameOf = s => s.k === 'L' ? s.name : SK[s.k].name;
  /* name: [points, effect]. The effect is what a player needs at the table. */
  const ADV = {
    'Acting Ability': [[2], 'Acting, Disguise, Mimicry and Social Chameleon rise 10 a level instead of 5. Can pass as a professional actor.'],
    'Acute Hearing': [[2], '+10 INT to hear things.'], 'Acute Smell': [[1], '+20 INT to notice smells.'], 'Acute Taste': [[1], '+20 INT to notice tastes, such as poison.'],
    'Acute Touch': [[1], '+10 where deft fingers matter, such as demolitions or surgery. Opens locks and safes in half the time.'], 'Acute Vision': [[2], '+20 INT to see things.'],
    'Ambidexterity': [[2], 'No penalty for using either hand.'], 'Animal Friendship': [[1], 'INT check to keep animals calm, half INT in a fight. Animal Training rises 10 a level.'],
    'Artistic Ability': [[2], 'Forgery, Fine Arts and Photography rise 10 a level. Can pass as a professional artist.'], 'Athletic Ability': [[1, 2], '+10 MOV for each point. At 2 points, can pass as a professional athlete.'],
    'Attractive Appearance': [[1, 2, 3], '+1 on reactions per point where looks matter, and \u221210 WIL per point for anyone being seduced.'], 'Bilingual Background': [[2], 'A second language at level 0 for free (spoken). It does not count against the language limit.'],
    'Double-Jointed': [[3], 'Slips loose where others need a REF check. Half REF where others have no chance.'], 'Empathy': [[2], 'Half INT to read someone\u2019s strongest emotion after a minute.'],
    'Eye-Hand Coordination': [[3], '+10 to combat, throwing, catching and driving.'], 'Fearlessness': [[2], 'Never checks WIL against fear.'], 'Good Balance': [[2], 'REF check to avoid any fall.'],
    'Internal Compass': [[1], 'Knows which way is north. INT check with no clues at all.'], 'Language Ability': [[2], 'No limit on languages, and they rise 10 a level.'], 'Light Sleeper': [[2], 'Wakes easily and is alert at once.'],
    'Mechanical Aptitude': [[3], 'Mechanical skills rise 10 a level.'], 'Musical Ability': [[1], 'Musical skills rise 10 a level. Can pass as a professional musician.'], 'Night Vision': [[2], 'Ignores darkness modifiers.'],
    'Obscure Knowledge': [[3], 'INT check to recall trivia, half INT when there is no reason to know it.'], 'Observation': [[3], 'INT check to recall anything seen, heard or smelled first-hand.'], 'Peripheral Vision': [[2], 'Always sees to the sides. INT check to the rear corners.'],
    'Photographic Memory': [[6], 'Total recall of anything read, seen or heard.'], 'Presence': [[3], 'Listeners who fail a WIL check go along with suggestions.'], 'Sensuality': [[2], 'WIL check or be enamored.'],
    'Sixth Sense': [[1, 2, 3], 'Ask the Admin about danger once a session per point.'], 'Stamina': [[2], 'Twice the endurance, and rests in 2 minutes instead of 5.'], 'Toughness': [[1, 2, 3, 4], 'One extra damage box in every body area per point.'],
    'Wealth': [[2, 3, 4], 'Yearly allowance of $10,000, $50,000 or $100,000.'] };
  const DIS = {
    'Addiction': [[2, 4], '2: \u22125 to everything without it, then \u221215. 4: everything halved without it.'], 'Allergies': [[1, 2, 3], '1: a nuisance. 2: WIL check or everything halved. 3: WIL check or everything drops to 5.'], 'Clumsiness': [[2], 'REF check now and then to avoid dropping things or tripping.'],
    'Color-Blind': [[1], 'Sees in black, white and gray.'], 'Cowardice': [[4], 'WIL check in danger, or hides, freezes or runs.'], 'Deep Sleeper': [[2], 'Half the usual chance to wake. Four turns to recover.'], 'Dependent': [[2, 3, 4], 'Someone relies on this character. More points means more care.'],
    'Ego Signature': [[2], 'Always leaves a mark at the scene.'], 'Enemy': [[1, 2, 4], '1: a rival. 2: wants this character out of action. 4: a powerful killer.'], 'Gambling': [[2], 'WIL check to resist, half WIL to stop.'], 'Greed': [[3], 'WIL check or goes after what is wanted.'],
    'Hearing Impairment': [[2, 3, 4], '2: needs a hearing aid, half checks for sound. 4: deaf.'], 'Illiteracy': [[2], 'Education and languages rise only 2 a level. Cannot read or write.'], 'Lechery': [[2], 'WIL check to resist temptation.'], 'Moral Qualms': [[2], 'WIL check to act against a firm belief, and only with lives or the mission at stake.'],
    'Night Blindness': [[2], 'Vision checks halved at twilight, quartered at night.'], 'Overweight': [[1, 2, 3], 'Work out the effect with the Admin.'], 'Phobias': [[1, 2, 3], 'WIL check to face the feared thing.'], 'Short-Winded': [[3], 'Half the endurance.'], 'Traumatic Flashbacks': [[2, 4], 'WIL check or freeze for 1d6 turns.'],
    'Unattractive Appearance': [[1, 2, 3], '\u221210 on reactions per point.'], 'Uncouth': [[2], 'INT check when meeting people, or a social blunder.'], 'Unmistakable Feature': [[1], 'Easily identified.'], 'Vision Impairment': [[2, 6], '2: needs glasses, half vision checks without. 6: blind.'] };
  const CLASH = [['Acute Vision', 'Vision Impairment'], ['Attractive Appearance', 'Unattractive Appearance'], ['Acute Hearing', 'Hearing Impairment'], ['Night Vision', 'Night Blindness'], ['Light Sleeper', 'Deep Sleeper'], ['Stamina', 'Short-Winded'], ['Fearlessness', 'Cowardice'], ['Good Balance', 'Clumsiness']];
  const CAREERS = {
    mil: { name: 'Military', need: { C: 10, S: 6, G: 6 }, hint: 'Soldier, officer, sailor, mercenary. Captain from 25, major 35, colonel 40, general 45.' }, pro: { name: 'Professional', need: { E: 10, G: 6, L: 6 }, hint: 'Doctor, lawyer, teacher, engineer, reporter. Must buy at least one college degree.' },
    wrk: { name: 'Worker', need: { M: 10, C: 6, G: 6 }, hint: 'Factory worker, mechanic, farmer, police officer.' }, ent: { name: 'Entertainer', need: { M: 2, C: 2, E: 4, G: 10, L: 4 }, hint: 'Singer, athlete, actor, magician.' }, oth: { name: 'Other', need: {}, max: 8, hint: 'Design your own. No more than 8 points in any one kind of skill.' } };
  const TECH = { 'Attack/Defend': 'BM', 'Blindfighting': 'BWM', 'Drop': 'WM', 'Hold': 'WM', 'Instant Defense': 'M', 'Instant Stand': 'WM', 'Knock Down': 'BWM', 'Leap': 'WM', 'Multi-Attacks': 'BM', 'Multi-Defense': 'BWM', 'Stun': 'M', 'Surprise Action': 'M', 'Throw': 'WM', 'Vital Areas': 'BM' }, STYLE = { C27: 'B', C29: 'W', C28: 'M' };
  const BODY = ['Head', 'Right chest', 'Left chest', 'Abdomen', 'Right arm', 'Left arm', 'Right hand', 'Left hand', 'Right leg', 'Left leg'];
  const PROFILE = ['Cruelty', 'Loyalty', 'Passion', 'Piety', 'Sanity', 'Selfishness'], DEGREE = ['No', 'Low', 'Some', 'High', 'Total'];

  const d60 = () => d(6) * 10 + d(10) - 1, d100 = () => d(100) - 1;                                  // 10-69 (P4); 00-99 with 00 the best
  const rollFive = () => ATT.map(() => d60() + 10);
  const blank = () => ({ on: true, method: 'order', rolls: rollFive(), pick: [0, 1, 2, 3, 4], pts: { str: 55, int: 55, ref: 55, wil: 55, con: 55 }, add: {}, base: 30, career: '', adv: [], dis: [], skills: [], tech: [], age: 21 + d(19) - 1, savings: 0, student: false, degrees: 0, profile: {}, tags: '', native: 'English', luck: 2, hurt: {}, con: 0, arms: [], gear: [], cars: [], log: [] });
  const start = s => s.fixed ? { ...s.fixed } : s.method === 'points' ? { ...s.pts } : Object.fromEntries(ATT.map(([k], i) => [k, s.rolls[s.method === 'assign' ? s.pick[i] : i]]));
  const spare = s => s.fixed || s.method === 'points' ? 0 : Math.max(0, 275 - sum(start(s)));            // points to hand out (P6)
  function spread(s) {                                                                                  // hand them out: always to the lowest, never past 70
    const b = start(s); s.add = {}; for (let n = spare(s); n > 0; n--) { const k = ATT.map(x => x[0]).filter(k => b[k] + (s.add[k] || 0) < 70).sort((x, y) => b[x] + (s.add[x] || 0) - b[y] - (s.add[y] || 0))[0]; if (!k) break; s.add[k] = (s.add[k] || 0) + 1; }
  }
  const has = (s, n) => (s.adv.find(x => x.name === n) || s.dis.find(x => x.name === n) || {}).pts || 0;
  function attrs(s) {
    const b = start(s), t = {}; for (const [k] of ATT) t[k] = b[k] + (s.fixed ? 0 : s.add[k] || 0) + s.log.filter(x => x.up === k).length;
    t.mov = up((t.ref + t.str) / 2) + 10 * has(s, 'Athletic Ability'); t.dex = up((t.ref + t.int) / 2);
    t.boxes = up(t.con / 10) + has(s, 'Toughness'); const e = has(s, 'Stamina') ? 2 : 1, w = has(s, 'Short-Winded') ? 2 : 1; t.wind = up(t.con * e / w); t.rest = has(s, 'Stamina') ? 2 : 5; return t;
  }
  const fast = { 'Acting Ability': ['G1', 'S5', 'G18', 'G36'], 'Animal Friendship': ['G2'], 'Artistic Ability': ['S7', 'G12', 'G22'], 'Musical Ability': ['G19'] };
  function step(s, k) {
    const c = skill(k).cat; if ((c === 'E' || c === 'L') && has(s, 'Illiteracy')) return 2;
    return (c === 'M' && has(s, 'Mechanical Aptitude')) || (c === 'L' && has(s, 'Language Ability')) || Object.entries(fast).some(([n, l]) => l.includes(k) && has(s, n)) ? 10 : 5;
  }
  const best = (k, t) => Math.max(...skill(k).att.map(x => t[x])), base = (k, t) => skill(k).half ? up(best(k, t) / 2) : best(k, t);
  const score = (s, x, t = attrs(s)) => base(x.k, t) + (x.lv || 0) * step(s, x.k) + (x.k === 'C24' ? 10 : 0);
  function untrained(s, k, t = attrs(s)) {                                                              // what to roll without the skill (P34); null = cannot try
    const x = skill(k), own = q => s.skills.some(z => z.k === q), n = +k.slice(1);
    if (x.cat === 'C' && ((n >= 8 && n <= 11 && own('C7')) || (n >= 14 && n <= 17 && own('C13')))) return up(t.dex / 2);
    if (x.cat === 'C' && n >= 22 && n <= 26 && own('C21')) return up(Math.max(t.str, t.dex) / 2);
    return x.none ? null : up(best(k, t) / (x.easy ? 2 : 4));
  }
  const cost = x => { const c = skill(x.k).cost, l = x.lv || 0; return x.free ? cost({ k: 'L', lv: l }) - 4 : x.k === 'L' ? 4 + 2 * Math.min(l, 4) + (l === 5 ? 4 : 0) : c.length === 1 ? c[0] : c[0] + c[1] * Math.min(l, 3) + c[2] * Math.max(0, l - 3); };
  const spent = s => { const by = { M: 0, C: 0, S: 0, G: 0, E: 0, L: 0 }; for (const x of s.skills) by[skill(x.k).cat] += cost(x); by.C += s.tech.filter(x => !x.late).length * 2; return { by, total: sum(by) }; };
  const fame = s => s.log.reduce((n, x) => n + (x.ff || 0), 0) - Math.max(0, spent(s).total - s.base) - s.tech.filter(x => x.late).length * 6;     // Fame & Fortune left
  const tongues = (s, t = attrs(s)) => has(s, 'Language Ability') ? Infinity : up(t.int / 10);
  function warnings(s) {
    const out = [], t = attrs(s), p = spent(s), c = CAREERS[s.career], a = s.adv.reduce((n, x) => n + x.pts, 0), z = s.dis.reduce((n, x) => n + x.pts, 0), left = spare(s) - sum(s.add);
    const w = (at, m) => out.push([at, m]);
    if (!s.fixed) { if (left > 0) w('attr', `${left} ${left === 1 ? 'point' : 'points'} still to add.`); if (left < 0) w('attr', `${-left} more added than allowed.`); if (s.method === 'points' && sum(s.pts) !== 275) w('attr', `These add up to ${sum(s.pts)}. They should make 275.`); const b = start(s); for (const [k, n] of ATT) if (s.add[k] > 0 && b[k] + s.add[k] > 70) w('attr', `${n} can only be raised to 70.`); }
    if (!s.fixed && a > 6) w('adv', `${a} points of advantages. New characters can take up to 6.`); if (!s.fixed && z < a) w('adv', `Take at least ${a - z} more ${a - z === 1 ? 'point' : 'points'} of disadvantages.`);
    for (const [x, y] of CLASH) if (has(s, x) && has(s, y)) w('adv', `${x} and ${y} cancel each other out.`);
    if (!s.fixed && c) { for (const k in c.need) if (p.by[k] < c.need[k]) w('skill', `${CATS[k]}: spend ${c.need[k] - p.by[k]} more.`); if (c.max && p.total <= s.base) for (const k in p.by) if (p.by[k] > c.max) w('skill', `${CATS[k]}: ${p.by[k]} points. This career allows up to ${c.max} in one kind.`); }
    for (const x of s.skills) { const P = skill(x.k).pre; if (P.length && !P.some(k => { const y = s.skills.find(z => z.k === k); return y && (fixed(k) || (y.lv || 0) >= (x.lv || 0)); })) w('skill', `${nameOf(x)} needs ${P.map(k => SK[k].name + (fixed(k) || !x.lv ? '' : ` at level ${x.lv}`)).join(' or ')}.`); }
    const L = s.skills.filter(x => x.k === 'L' && !x.free).length; if (L > tongues(s, t)) w('skill', `${L} languages. This Intelligence allows ${tongues(s, t)}.`);
    for (const k in STYLE) { const y = s.skills.find(x => x.k === k), n = s.tech.filter(x => x.style === k).length; if (n && !y) w('skill', `${SK[k].name} is needed for its techniques.`); else if (n && y.lv < 5 && n > y.lv) w('skill', `${SK[k].name} level ${y.lv} allows ${y.lv} ${y.lv === 1 ? 'technique' : 'techniques'}.`); }
    if (fame(s) < 0) w('skill', `${-fame(s)} more points spent than this character has.`);
    return out;
  }
  function health(s, i, t = attrs(s)) {                                                                 // bruises, wounds and what they do (P69-71)
    const { b = 0, w = 0 } = s.hurt[i] || {}, n = t.boxes, limb = i > 3;
    if (limb) return w > n * 3 ? 'Destroyed' : w >= n ? 'Useless. May be lost.' : b + w >= n ? 'Useless until one point heals' : '';
    return w >= n ? 'Fatal' : b + w >= n ? 'CON check or out for 1d8 minutes' : '';
  }
  /* marks damage in one area (P69-70): a wound turns bruises into wounds before it takes a clear box, and a bruise with no clear box left counts as a wound. A minus number heals. */
  function hit(h, kind, n, boxes) {
    if (n < 0) { h[kind] = Math.max(0, (h[kind] || 0) + n); return h; } let b = h.b || 0, w = h.w || 0;
    const extra = kind === 'w' ? n : Math.max(0, n - Math.max(0, boxes - w - b)); b += kind === 'w' ? 0 : n - extra; h.w = w + extra; h.b = Math.max(0, b - extra); return h;
  }
  const conState = (s, t = attrs(s)) => { const n = t.con - s.con; return !s.con ? '' : n <= 0 ? 'Dead' : n <= up(t.con / 4) ? 'Quarter CON check or unconscious. Everything at one quarter.' : n <= up(t.con / 2) ? 'Half CON check or unconscious. Everything halved.' : ''; };
  const savings = s => { const m = (n, f, x) => Array.from({ length: n }, () => d(f)).reduce((a, b) => a + b, 0) * x; switch (s.career) {
    case 'mil': case 'wrk': return m(2, 6, 1000); case 'pro': return (s.student ? m(1, 10, 100) : m(2, 10, 1000)) + m(s.degrees, 6, 1000);
    case 'ent': return talented(s) ? m(2, 10, 1000) : m(1, 10, 100); default: return m(1, 10, 100); } };
  const talented = s => { const t = attrs(s), ok = l => s.skills.some(x => l.includes(x.k) && score(s, x, t) >= 50); return !!((has(s, 'Acting Ability') && ok(['G1', 'S5', 'G18', 'G36'])) || (has(s, 'Artistic Ability') && ok(['G12', 'G22'])) || (has(s, 'Musical Ability') && ok(['G19'])) || (has(s, 'Athletic Ability') && ok(['G3', 'G15', 'G34', 'G39', 'G40', 'C27', 'C28', 'C29']))); };
  const allowance = s => [0, 0, 10000, 50000, 100000][has(s, 'Wealth')];
  const money = s => { const got = s.savings + s.log.reduce((n, x) => n + (x.money || 0), 0), out = s.gear.concat(s.arms).reduce((n, x) => n + (x.cost || 0) * (x.qty ?? 1), 0) + (s.cars || []).reduce((n, x) => n + SI.carCost(x), 0); return { got, out, left: got - out }; };
  /* ---- combat ---- */
  const chanceOf = n => Math.min(94, Math.max(4, n)) + 1;                                               // 00-04 always works, 95-99 never does (P8, P72)
  const thrown = s => has(s, 'Athletic Ability') ? 10 : 0;   // feet added to each throwing range (P80)
  function ranged(s, g, o, t = attrs(s)) {
    const book = (SI.ARMS || {})[g.k] || {}, x = book.check ? null : s.skills.find(z => z.k === g.skill), own = book.check ? t[book.check] : x ? score(s, x, t) : untrained(s, g.skill, t); if (own === null) return { none: true };
    const mods = [], cut = [], add = (n, v) => { if (v) mods.push([n, v]); }, half = (n, v) => { if (v !== 1) cut.push([n, v]); };
    const from = own + (x && x.spec && o.spec !== '' ? (o.spec === 'in' ? 10 : -20) : 0), shot = g.skill === 'C11', saw = shot && o.sawed, sil = o.silencer, rg = (g.range || [0, 0, 0]).map(r => r && g.skill === 'C12' ? r + thrown(s) : r).map((r, i) => r * (saw ? .5 : 1) * (sil === 'big' ? (i < 2 ? .5 : 0) : sil === 'small' ? .5 : 1));
    const pb = up(own * .1); let band = o.band; if (!band) { const f = o.feet, far = Math.max(...rg); band = f <= pb && (!far || f <= far) && !book.check && !book.indirect ? 'pb' : f <= rg[0] ? 's' : f <= rg[1] ? 'm' : f <= (rg[2] || rg[1]) ? 'l' : 'out'; }
    if (x && x.spec && o.spec) add(o.spec === 'in' ? 'Specialty' : 'Outside the specialty', o.spec === 'in' ? 10 : -20);
    half('Indirect fire', book.indirect || (g.skill === 'C12' && o.lob) ? .5 : 1); half('Called shot', { half: .5, quarter: .25 }[o.called] || 1); half('Soft cover', { half: .5, quarter: .25 }[o.cover] || 1); half('Darkness', has(s, 'Night Vision') ? 1 : { half: .5, quarter: .25 }[o.dark] || 1); half('Drawn this turn', o.draw ? .5 : 1); half('Airborne', { one: .5, both: .25 }[o.air] || 1); half('Fixed mount', o.fixed ? .5 : 1);
    if (o.prot !== undefined) add('Vehicle\u2019s protection', -Math.max(0, o.prot - ((SI.AV || {})[g.k] || 0))); add('Crash helmet', o.helmet && !o.aimed && !o.scope ? -10 : 0); add('Belted, firing ahead', o.ahead ? -20 : 0);
    add('Point blank', band === 'pb' ? 30 : 0); add('Short range', band === 's' ? 10 : 0); add('Long range', band === 'l' ? -40 : 0);
    add('Braced', o.braced ? 10 : 0); add('Short burst', o.burst === 'short' ? 5 : 0); add('Extended burst', o.burst === 'long' ? 10 : 0); add('Rapid fire', o.rapid && !o.burst ? -30 : 0);
    if (o.scope) add('Telescopic sight', 25); else add('Prepared shot', o.aimed ? 5 : 0);
    add('One hand on a two-handed weapon', o.onehand ? -20 : 0); add('Wrong hand', o.wrong && !has(s, 'Ambidexterity') ? -30 : 0);
    const mv = { slow: -10, medium: -25, fast: -40 }; if (o.inline && (o.me || o.foe)) add('Moving straight toward or away', -10); else { add('Shooter moving', mv[o.me] || 0); add('Target moving', mv[o.foe] || 0); }
    add('Shotgun', shot && !o.slug ? (saw ? 20 : 10) : 0); add('Eye-Hand Coordination', has(s, 'Eye-Hand Coordination') ? 10 : 0);
    const need = up(own * cut.reduce((n, c) => n * c[1], 1)) + mods.reduce((n, m) => n + m[1], 0);
    const plus = (o.burst === 'short' ? 1 : o.burst === 'long' ? 2 : 0) + (shot && !o.slug && (band === 's' || band === 'pb') ? 2 : 0) - (shot && !o.slug && o.tload ? 1 : 0) + (book.magnum && o.magnum ? 1 : 0);
    return { own, need, cut, mods, band, pb, plus, halve: shot && !o.slug && band === 'l', lv: x ? x.lv || 0 : 0, calls: !(shot || o.burst), rounds: o.burst === 'short' ? 8 : o.burst === 'long' ? 16 : o.rapid ? 2 : 1, shots: o.rapid && !o.burst ? 2 : 1 };
  }
  function close(s, k, o, t = attrs(s)) {
    const x = s.skills.find(z => z.k === k), own = x ? score(s, x, t) : untrained(s, k, t); if (own === null) return { none: true }; const mods = [], cut = [], add = (n, v) => { if (v) mods.push([n, v]); };
    if (x && x.spec && o.spec) add(o.spec === 'in' ? 'Specialty' : 'Outside the specialty', o.spec === 'in' ? 10 : -20);
    if (o.both) cut.push(['Attacking and defending', .5]); if (o.dark && !has(s, 'Night Vision')) cut.push(['Darkness', o.dark === 'half' ? .5 : o.blind ? .5 : .25]);
    add('Weapon\u2019s close-combat value', o.ccv || 0); add('Special technique', o.tech ? -20 : 0); add('Moved first', o.moved ? -10 * up(o.moved / 10) : 0); add('Wrong hand', o.wrong && !has(s, 'Ambidexterity') ? -30 : 0); add('Eye-Hand Coordination', has(s, 'Eye-Hand Coordination') ? 10 : 0);
    return { own, need: up(own * cut.reduce((n, c) => n * c[1], 1)) + mods.reduce((n, m) => n + m[1], 0), cut, mods, lv: x ? x.lv || 0 : 0, plus: o.surprise ? 2 : 0, calls: true, shots: 1, rounds: 0 };
  }
  function dice(text) { const m = String(text || '').replace(/\s/g, '').match(/^(?:(\d*)d(\d+))?([+-]?\d+)?$/i); if (!m || (!m[2] && !m[3])) return null; let n = +(m[3] || 0); if (m[2]) for (let i = +(m[1] || 1); i > 0 && i < 100; i--) n += d(+m[2]); return Math.max(0, n); }
  function result(q, roll, dmg) {                                                                       // read a roll against what is needed
    const hit = roll <= 4 || (roll < 95 && roll <= q.need), out = { roll, hit, lucky: roll <= 4, bad: roll >= 95, area: roll % 10, crit: hit && Math.floor(roll / 10) === roll % 10, move: q.lv };
    if (hit) { let n = dmg === 'fist' ? Math.floor(roll / 10) : dice(dmg); if (n !== null) { n += q.plus; if (q.halve) n = Math.max(1, up(n / 2)); } out.dmg = n; if (q.halve) out.crit = false; } return out;
  }
  const initiative = (s, speed, wounds, watch, t = attrs(s)) => { const r = d(10); return { r, total: r + (speed || 0) + up(t.dex / 10) - (wounds || 0) + (watch ? 5 : 0), dex: up(t.dex / 10) }; };
  /* ---- converting an original agent (A61-62) ---- */
  const tame = n => { n = up(n); n = n >= 90 ? n - 20 : n >= 80 ? n - 15 : n >= 70 ? n - 10 : n; return Math.max(1, Math.min(79, n)); };
  const lvFor = n => !(n >= 26) ? -1 : n < 40 ? 0 : n < 54 ? 1 : n < 67 ? 2 : n < 79 ? 3 : n < 91 ? 4 : 5, tongueFor = n => !(n > 20) ? 0 : n <= 40 ? 1 : n <= 60 ? 2 : n <= 80 ? 3 : n <= 90 ? 4 : 5;
  const SAME = { 'Animal Science': 'G2', 'Architecture': 'M4', 'Arts & Crafts': 'G12', 'Astronomy/Space Science': 'E8', 'Biology/Biochemistry': 'E9', 'Botany': 'E9', 'Chemistry': 'E10', 'Computer Science': 'M8', 'Ecology/Earth Sciences': 'E9', 'Economics/Finance': 'E3', 'Education/Indoctrination': 'E2', 'Engineering, Aeronautical': 'M6', 'Engineering, Construction/Civil': 'E11', 'Engineering, Electrical': 'M7', 'Engineering, Hydraulic': 'E11', 'Engineering, Industrial': 'E11', 'Engineering, Mechanical': 'E11', 'Engineering, Transportation': 'E11', 'Fine Arts': 'G12', 'Geography': 'G20', 'Law': 'E12', 'Literature': 'E5', 'Mathematics/Accounting': 'E8', 'Medicine/Physiology': 'E13', 'Metallurgy': 'M3', 'Photography': 'G22', 'Physics': 'E8', 'Political Science/Ideology': 'E4', 'Psychology': 'E2', 'Religion': 'E6', 'Social Sciences': 'E2', 'World History/Current Affairs': 'E4' };
  function convert(a, t) {                                                                              // t: the agent's traits under the rules in use
    const s = blank(), put = (k, lv) => { if (lv < 0) return; const x = s.skills.find(y => y.k === k); if (x) x.lv = Math.max(x.lv, fixed(k) ? 0 : lv); else s.skills.push({ k, lv: fixed(k) ? 0 : lv }); const P = SK[k].pre; if (P.length) { const y = P.map(q => s.skills.find(z => z.k === q)).find(Boolean); put(y ? y.k : P[0], lv); } };
    s.fixed = { str: tame(t.ps), int: tame(t.kn), ref: tame(t.cd), wil: tame((t.wi + t.co) / 2), con: tame((t.ps + t.wi) / 2) };
    put('C8', lvFor(t.offense)); put('C22', lvFor(t.hth)); s.lost = [];
    for (const x of a.areas || []) { const n = x.area; if (!n) continue; SAME[n] ? put(SAME[n], lvFor(x.score)) : s.lost.push(n); }
    for (const l of a.langs || []) if (l.name) s.skills.push({ k: 'L', name: l.name, lv: tongueFor(l.score) });
    s.native = a.native && a.native.name || s.native; s.luck = Math.max(0, (R.level(a.bureau, a.xp || 0).level - (a.fameUsed || 0))) + Math.max(0, (a.luck || 0) - (a.luckUsed || 0));
    s.gear = (a.gear || []).map(g => ({ name: g.name, qty: g.qty || 1, cost: 0 })); s.age = a.years ?? R.age(a.age); s.base = spent(s).total; return s;
  }
  const SI = { CLASH, ATT, CATS, LIST, SK, ADV, DIS, CAREERS, TECH, STYLE, BODY, PROFILE, DEGREE, d, d100, rollFive, blank, start, spare, spread, has, attrs, step, score, untrained, cost, spent, fame, tongues, warnings, health, hit, conState, savings, talented, allowance, money, ranged, close, chanceOf, dice, result, initiative, convert, skill, fixed, nameOf, tame, lvFor, tongueFor, base };
  root.SI = SI; if (typeof module !== 'undefined') module.exports = SI;
})(typeof self !== 'undefined' ? self : globalThis);
