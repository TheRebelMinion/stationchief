/* Companion rules: an optional layer over rules.js. Everything here applies only to agents whose co.on is true.
   Page numbers refer to the Companion. */
(function (root) {
  const R = typeof module !== 'undefined' ? require('./rules.js') : root.RULES;
  const { d, d10, d100, round } = R, band = (t, v) => t.find(r => v <= r[0]);
  const on = a => !!(a.co && a.co.on), sum = o => Object.values(o || {}).reduce((s, n) => s + n, 0);

  // p.10 areas of knowledge
  const NEW_AREAS = ['Anthropology', 'Business/Industry', 'Linguistics', 'Naval Science', 'Philosophy'];
  const AREAS = [...R.AREAS, ...NEW_AREAS].sort();
  const areaFor = roll => roll >= 85 ? null : AREAS[Math.ceil(roll / 2) - 1];

  // p.4 weight, blood, prints, handedness
  const WEIGHT = [[3, -35], [9, -28], [17, -21], [28, -14], [42, -7], [58, 0], [72, 10], [83, 20], [91, 30], [97, 40], [100, 50]];
  const weight = (sex, roll) => (sex === 'f' ? 135 : 160) + band(WEIGHT, roll)[1];
  const bloodFor = (g, r) => band([[42, 'O'], [85, 'A'], [95, 'B'], [100, 'AB']], g)[1] + (r <= 85 ? ' positive' : ' negative');
  const BLOOD = ['O', 'A', 'B', 'AB'].flatMap(g => [g + ' positive', g + ' negative']);
  const print = () => Array.from({ length: 5 }, () => String(d100() % 100).padStart(2, '0')).join('');
  const handFor = roll => roll <= 89 ? 'Right' : roll <= 99 ? 'Left' : 'Ambidextrous';

  // p.5 physique, from height, weight and the starting Physical Strength
  const BUILD = { Super: 'MMMMMMMMM', Strong: 'AMAAMAAAA', Average: 'FAEAAAFAE', Weak: 'FEEFAEFFA' };
  const BUILDS = { A: ['Average', 'No changes'], E: ['Ectomorph', 'Evasion +60, life level \u22121'], F: ['Endomorph', 'Life level +1, movement \u221260'], M: ['Mesomorph', 'Hand-to-hand +60, deception \u221260'] };
  function physique(sex, inches, lb, ps) {
    const f = sex === 'f';
    const h = inches > (f ? 68 : 72) ? 0 : inches >= (f ? 63 : 68) ? 1 : 2, w = lb > (f ? 155 : 180) ? 0 : lb >= (f ? 120 : 140) ? 1 : 2;
    return BUILD[ps > 100 ? 'Super' : ps >= 76 ? 'Strong' : ps >= 41 ? 'Average' : 'Weak'][h * 3 + w];
  }
  const pounds = a => parseFloat(a.weight) || weight(a.sex, a.co.wr);
  const sexBonus = a => a.sex === 'f' ? { wi: a.co.sx[0], cd: a.co.sx[1] } : { ps: a.co.sx[0] + a.co.sx[1] };
  function extras(a) {                                   // points from sex (p.4) and college courses (p.68-72)
    const x = { ...sexBonus(a) };
    for (const c of a.co.courses) for (const k in c.gains) x[k] = (x[k] || 0) + c.gains[k];
    return x;
  }
  const build = a => physique(a.sex, R.height(a.sex, ...a.h).inches, pounds(a), R.traits(a.rolls, a.player).ps + (sexBonus(a).ps || 0));
  function traits(a) {
    const x = extras(a), imp = { ...a.imp };
    for (const [k] of R.PRIMARY) imp[k] = (imp[k] || 0) + (x[k] || 0);
    const t = R.traits(a.rolls, a.player, imp, a.lost), b = t.build = build(a);
    if (b === 'E') { t.evasion += 60; t.hth += 60; t.surprise += 60; t.life -= 1; }
    if (b === 'F') { t.life += 1; t.movement -= 60; }
    if (b === 'M') { t.hth += 60; t.deception -= 60; t.surprise -= 60; }
    t.observation = round((t.wi + t.kn) / 2);              // p.3
    t.shock = round((t.co + t.wi) / 2);
    t.gambling = round((t.ch + t.wi + t.co + t.kn + t.cd) / 5);
    t.perception = round((t.co + t.observation) / 2) + (x.pr || 0);
    return t;
  }
  const DERIVED = [['observation', 'Observation', 'Willpower and knowledge, averaged'], ['shock', 'Shock resistance', 'Courage and willpower, averaged'], ['gambling', 'Gambling', 'All primary traits but strength, averaged'], ['perception', 'Perception', 'Courage and observation, averaged']];

  // p.5 education
  const DEGREES = { b: ['Bachelor\u2019s', 10, 19, 4000], m: ['Master\u2019s', 15, 21, 6000], p: ['Doctorate', 20, 23, 8000] };
  const degreeFor = roll => roll <= 71 ? 'b' : roll <= 96 ? 'm' : roll <= 99 ? 'p' : null;
  function age(a) {
    if (a.years !== undefined) return a.years;
    const g = a.co.deg, extra = g.reduce((s, x) => s + { b: 0, m: 2, p: 4 }[x.deg], 0) + Math.max(0, g.length - 1) * 2;
    return Math.max(R.age(a.age) + extra, ...g.map(x => DEGREES[x.deg][2]), 0);
  }

  // p.5-6 military record; rank numbers run from the lowest private up
  const RANKS = {
    Army: ['Private', 'Private', 'Private First Class', 'Corporal', 'Sergeant', 'Staff Sergeant', 'Sergeant First Class', 'Master Sergeant', 'Sergeant Major', 'Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier General'],
    'Air Force': ['Airman Basic', 'Airman', 'Airman First Class', 'Sergeant', 'Staff Sergeant', 'Technical Sergeant', 'Master Sergeant', 'Senior Master Sergeant', 'Chief Master Sergeant', 'Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier General'],
    Marines: ['Private', 'Private First Class', 'Lance Corporal', 'Corporal', 'Sergeant', 'Staff Sergeant', 'Gunnery Sergeant', 'Master Sergeant', 'Sergeant Major', 'Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier General'],
    Navy: ['Seaman Recruit', 'Seaman Apprentice', 'Seaman', 'Petty Officer 3rd Class', 'Petty Officer 2nd Class', 'Petty Officer 1st Class', 'Chief Petty Officer', 'Senior Chief Petty Officer', 'Master Chief Petty Officer', 'Ensign', 'Lieutenant (junior grade)', 'Lieutenant', 'Lieutenant Commander', 'Commander', 'Captain', 'Commodore Admiral'] };
  const RANK_ROLL = [10, 30, 60, 69, 75, 81, 85, 88, 90, 92, 95, 96, 97, 98, 99, 100];
  const maxYears = a => Math.max(0, age(a) - 15);
  function military(a) {
    const m = a.co.mil, years = Math.min(m.years, maxYears(a));
    if (!m.branch || !years) return { served: false, years: 0, awards: 0, rank: '' };
    let rank, awards = 0;
    if (m.officer && a.co.deg.length) {                    // promoted by length of service alone
      rank = a.co.deg.some(x => x.deg !== 'b') ? 11 : 9;
      let left = years; for (const need of [1, 2, 4, 5, 5].slice(rank - 9)) { if (left < need) break; left -= need; rank++; }
      if (m.roll < 99) rank = Math.min(rank, 13);
    } else {
      const top = RANK_ROLL.findIndex(r => m.roll <= r), reach = Math.floor(years / 2);
      rank = Math.min(top, reach); awards = Math.floor((top - rank) / 2);
    }
    return { served: true, years, awards, rank: RANKS[m.branch][rank] };
  }

  // p.6-7 alignment
  const ALIGN = [['Political system', ['Democratic', 'Republican', 'Neutral', 'Authoritarian', 'Autocratic']], ['Political change', ['Radical', 'Liberal', 'Neutral', 'Conservative', 'Reactionary']], ['Economic system', ['Free market', 'Unionist', 'Neutral', 'Socialist', 'Communist']]];
  const alignment = (axis, roll) => ALIGN[axis][1][[6, 19, 81, 94, 100].findIndex(x => roll <= x)];

  // p.7-8 cover jobs: chance to leave for travel, salary added, yearly raise, a few examples
  const JOBS = { Agriculture: [5, 4000, 5, 'farmer, rancher, agronomist'], 'Animal Science': [5, 4000, 5, 'veterinarian, game warden, zoologist'], Anthropology: [70, 4000, 2, 'anthropologist, archeologist'], Architecture: [30, 9000, 2, 'architect, building inspector, carpenter'], 'Arts & Crafts': [5, 1000, 2, 'bookbinder, metalworker, tailor'], 'Astronomy/Space Science': [70, 7000, 5, 'astronomer, astronaut, professor'], 'Biology/Biochemistry': [50, 7000, 5, 'biologist, oceanographer, toxicologist'], Botany: [30, 7000, 5, 'botanist, florist, horticulturist'], 'Business/Industry': [70, 9000, 7, 'executive, buyer, travel agent'], Chemistry: [70, 7000, 5, 'chemist, pharmacist, gemologist'], 'Computer Science': [30, 14000, 7, 'programmer, operator, technician'], 'Ecology/Earth Sciences': [50, 7000, 5, 'forester, meteorologist, ecologist'], 'Economics/Finance': [50, 14000, 5, 'economist, stockbroker, land broker'], 'Education/Indoctrination': [30, 7000, 5, 'teacher, curator, principal'], 'Engineering, Aeronautical': [70, 14000, 5, 'pilot, aircraft designer'], 'Engineering, Construction/Civil': [30, 11000, 5, 'structural engineer, demolitions expert'], 'Engineering, Electrical': [30, 11000, 5, 'electronics engineer, lighting engineer'], 'Engineering, Hydraulic': [30, 11000, 5, 'marine engineer, petroleum engineer'], 'Engineering, Industrial': [70, 13000, 5, 'mining engineer, project manager'], 'Engineering, Mechanical': [30, 11000, 5, 'design engineer, service engineer'], 'Engineering, Transportation': [70, 11000, 5, 'automotive engineer, railroad engineer'], 'Fine Arts': [95, 0, 0, 'actor, musician, painter'], Geography: [95, 5000, 5, 'cartographer, surveyor'], Geology: [95, 7000, 5, 'geologist, mineralogist'], 'Home Economics': [70, 9000, 2, 'chef, decorator, model'], Law: [50, 14000, 5, 'lawyer, detective, criminologist'], Linguistics: [50, 1000, 5, 'linguist, translator'], Literature: [95, 0, 0, 'author, critic, editor'], 'Mathematics/Accounting': [30, 14000, 5, 'accountant, auditor, statistician'], 'Medicine/Physiology': [50, 14000, 5, 'doctor, nurse, dentist'], Metallurgy: [30, 11000, 5, 'machinist, metallurgist'], 'Military Science/Weaponry': [95, 5000, 5, 'soldier, mercenary, military contractor'], 'Naval Science': [50, 14000, 5, 'sailor, navigator, merchant marine'], Philosophy: [30, 14000, 5, 'philosopher, researcher'], Photography: [95, 0, 0, 'photojournalist, fashion photographer'], 'Physical Education': [95, 0, 0, 'athlete, coach, stunt performer'], Physics: [70, 7000, 5, 'research physicist, professor'], 'Political Science/Ideology': [95, 0, 0, 'ambassador, politician, aide'], Psychology: [30, 14000, 5, 'psychologist, psychiatrist'], Religion: [30, 4000, 7, 'minister, theology teacher'], 'Social Sciences': [5, 7000, 5, 'sociologist, demographer'], 'World History/Current Affairs': [70, 7000, 2, 'news correspondent, historian, archivist'] };
  const SOCIAL = [[4, 'Lower lower class', 3, 1000], [12, 'Middle lower class', 9, 3000], [24, 'Upper lower class', 27, 5000], [40, 'Lower middle class', 81, 7000], [60, 'Middle middle class', 243, 10000], [76, 'Upper middle class', 729, 19000], [88, 'Lower upper class', 2187, 37000], [96, 'Middle upper class', 6561, 64000], [100, 'Upper upper class', 19683, 100000]];
  const social = a => { const s = band(SOCIAL, a.co.soc); return { name: s[1], funds: s[2], income: s[3] }; };
  const superior = (a, area) => a.areas.some(x => x.area === area);
  function income(a) {
    const j = JOBS[a.co.job.area], base = social(a).income; if (!j) return base;
    const deg = Math.max(0, ...a.co.deg.filter(x => x.area === a.co.job.area).map(x => DEGREES[x.deg][3]));
    return base + j[1] + (deg || (superior(a, a.co.job.area) ? 2000 : 0));
  }

  function areaBonus(a) {                                 // points added to areas of knowledge
    const b = {}, add = (k, n) => { if (n) b[k] = (b[k] || 0) + n; }, m = military(a);
    a.co.deg.forEach(x => add(x.area, DEGREES[x.deg][1]));
    if (m.served) add(a.co.mil.branch === 'Navy' ? 'Naval Science' : 'Military Science/Weaponry', m.years + 4 * m.awards);
    if (JOBS[a.co.job.area]) add(a.co.job.area, a.co.job.d * (superior(a, a.co.job.area) ? 2 : 1));
    for (const c of a.co.courses) for (const k in c.aok) add(k, c.aok[k]);
    return b;
  }
  function area(a, name) {
    const x = a.areas.find(z => z.area === name);
    return (x ? x.score ?? R.areaScore(x.roll) : R.otherAreas(R.traits(a.rolls, a.player).kn)) + (areaBonus(a)[name] || 0);
  }

  // p.14 bureaus and divisions; above 10th level each level costs "step". total: judged on all experience, not one bureau's
  const o = R.BUREAUS, B = {
    adm: { name: 'Administration', section: 'Section 1', of: 'adm', total: 1, step: 40000, needs: 4, xp: [0, 2979, 6857, 11713, 17625, 24750, 32500, 43000, 58000, 80000], rank: ['Junior case officer', 'Case officer', 'Senior case officer', 'Substation chief', 'Station chief', 'Office director', 'Division director', 'Bureau director', 'Assistant administrator', 'Administrator'] },
    spe: { name: 'Administration, Special Agents Division', section: 'Section 1', of: 'adm', total: 1, xp: [0, 745, 1714, 2928, 4406, 6188, 8125, 10750, 14500, 20000], rank: ['Meddler', 'Tamperer', 'Interloper', 'Intruder', 'Adjuster', 'Problem solver', 'Avenger', 'Pragmatist', 'Expediter', 'Special agent'] },
    inv: { ...o.inv, of: 'inv' },
    inf: { name: 'Investigation, Infiltration Division', section: 'Section 2', of: 'inv', xp: [0, 1000, 2500, 4000, 6000, 8000, 11000, 14000, 17000, 20000], rank: ['Snitch', 'Foist', 'Inside man', 'Plant', 'Ringer', 'Contact', 'Insinuator', 'Penetrator', 'Subversive', 'Infiltrator'] },
    con: { ...o.con, of: 'con' },
    log: { name: 'Confiscation, Logistics Division', section: 'Section 3', of: 'con', xp: [0, 444, 1333, 2666, 4444, 6666, 9333, 12444, 16000, 20000], rank: ['Bearer', 'Carrier', 'Messenger', 'Courier', 'Cut-out', 'Runner', 'Bootlegger', 'Smuggler', 'Contrabandist', 'Logistician'] },
    tec: { name: 'Technical', section: 'Section 4', of: 'tec', xp: [0, 79, 157, 313, 625, 1250, 2500, 5000, 10000, 20000], rank: ['Trainee', 'Clerk', 'Tinker', 'Hobbyist', 'Apprentice', 'Journeyman', 'Master', 'Academician', 'Consultant', 'Technician'] },
    ops: { name: 'Operations', section: 'Section 5', of: 'ops', total: 1, step: 30000, needs: 3, xp: [0, 979, 2857, 5713, 9625, 14750, 20500, 29000, 41000, 60000], rank: ['Guide', 'Leader', 'Boss', 'Supervisor', 'Chief', 'Principal', 'Superior', 'Commander', 'Director', 'Operator'] },
    ass: { ...o.ass, of: 'ass' },
    pro: { name: 'Assassination, Protection Division', section: 'Section 00', of: 'ass', xp: [0, 2222, 4444, 6667, 8889, 11111, 13333, 15556, 17778, 20000], rank: ['Lookout', 'Watchperson', 'Picket', 'Sentry', 'Ward', 'Human shield', 'Bodyguard', 'Guardian', 'Defender', 'Protector'] } };
  B.spc = { ...B.tec, name: 'Technical, Specialty Division' }; B.ana = { ...B.ops, name: 'Operations, Analysis Division' };
  const BUREAUS = Object.fromEntries(['adm', 'spe', 'inv', 'inf', 'con', 'log', 'tec', 'spc', 'ops', 'ana', 'ass', 'pro'].map(k => [k, B[k]]));
  function levelIn(k, xp) {
    const b = BUREAUS[k], step = b.step || 10000;
    if (xp >= b.xp[9]) { const n = 10 + Math.floor((xp - b.xp[9]) / step); return { level: n, rank: b.rank[9], next: b.xp[9] + (n - 9) * step }; }
    let i = 0; while (i < 9 && xp >= b.xp[i + 1]) i++;
    return { level: i + 1, rank: b.rank[i], next: b.xp[i + 1] };
  }
  // Experience belongs to the bureau it was earned under (p.16). co.past holds what was earned elsewhere.
  const total = a => a.xp + a.co.courses.reduce((s, c) => s + c.xp, 0);
  const current = a => Math.max(0, total(a) - sum(a.co.past));
  const level = a => levelIn(a.co.bureau, BUREAUS[a.co.bureau].total ? total(a) : current(a));
  function setBureau(a, k) {
    if (k === a.co.bureau) return;
    const now = current(a); if (now) a.co.past[a.co.bureau] = now;
    a.co.bureau = k; delete a.co.past[k];
  }
  const earned = a => { const e = { ...a.co.past }, n = current(a); if (n) e[a.co.bureau] = n; return e; };
  const PAIRS = { 'inv con': 'Magician', 'inv ass': 'Hunter', 'inv tec': 'Sleuth', 'con ass': 'Saboteur', 'con tec': 'Wizard', 'ass tec': 'Mechanic' };   // p.16
  function classes(a) {
    const best = {}, e = earned(a);
    for (const k in e) if (!BUREAUS[k].total) { const p = BUREAUS[k].of; best[p] = Math.max(best[p] || 0, levelIn(k, e[k]).level); }
    return Object.entries(PAIRS).filter(([p]) => p.split(' ').every(k => best[k])).map(([p, name]) => ({ name, level: Math.min(...p.split(' ').map(k => best[k])) }));
  }
  function bureauNote(a) {
    const k = a.co.bureau, need = BUREAUS[k].needs, n = new Set(Object.keys(a.co.past).map(x => BUREAUS[x].of).filter(x => x !== BUREAUS[k].of)).size;
    if (need && n < need) return `This bureau calls for experience in ${need} other bureaus; this agent has ${n}.`;
    if (k !== 'spe' && a.co.past.spe) return 'By the book, special agents may not transfer to another bureau.';
    return '';
  }

  // p.50 carrying capacity: strength is the lift in kilograms
  function movement(mv, ps, lb) {
    const r = R.movement(mv, ps, 0), max = round(ps * 22) / 10;
    const [load, f] = lb > max ? ['Over the limit', 0] : lb >= max / 2 ? ['Heavily loaded', .5] : lb >= 10 ? ['Loaded', .75] : ['Unencumbered', 1];
    return { ...r, load, factor: f, max, feet: r.feet.map(x => ({ how: x.how, ft: x.ft * f })) };
  }

  // p.19 jobs: name, experience, bureau with the 100-point bonus, pay, bureau with the $25 bonus, person involved, special
  for (const [name, xp, bureau, pay, pb, human, special] of [['Infiltrating a foreign agency', 500, 'inf', 75, 'inf', 1], ['Infiltrating a political group', 400, 'inf', 65, 0, 1], ['Infiltrating a criminal group', 300, 'inf', 60, 'inf', 1], ['Infiltrating a student group', 200, 'inf', 55, 0, 1], ['Infiltrating a street gang', 100, 'inf', 50, 0, 1], ['Passing secret information', 50, 0, 20, 0, 2], ['Identifying group leaders', 25, 'inf', 10, 'inf', 1, 'each'], ['Revealing secret plans', 100, 0, 40, 'inf', 2], ['Disabling a major group function', 200, 'inf', 40, 0, 2], ['Subverting a group', 400, 'inf', 60, 'inf', 1], ['Destroying a group', 300, 0, 50, 'log', 1], ['Locating stolen goods', 100, 'log', 20, 'log', 2], ['Tracing counterfeit currency', 125, 'log', 5, 'log', 2],
    ['Counterfeiting', 10, 'spc', 1], ['Forging', 5, 'spc', 1], ['Manufacturing', 10, 'spc', 2], ['Duplicating', 10, 'spc', 1], ['Sabotaging industry', 100, 'spc', 50], ['Installing alarms', 150, 'spc', 15], ['Appraising', 15, 'ops', .01, 0, 0, 'value'], ['Accounting', 10, 'ops', .01, 0, 0, 'value'], ['Collecting data', 10, 'ops', 1], ['Sentencing', 10, 'ops', 1, 0, 1], ['Executing a sentence', 300, 'ops', 100, 0, 1], ['Assigning', 50, 'ops', 2, 'ops', 1], ['Selling', 10, 'ops', .01, 0, 2, 'sell'], ['Contracting', 50, 'ops', 3, 0, 1], ['Setting prices', 50, 'ana', 2], ['Estimating costs', 75, 'ana', 3], ['Estimating job times', 75, 'ana', 2], ['Analyzing', 75, 'ana', 3, 'ana'],
    ['Protecting, bodyguard', 225, 'pro', 75, 'pro', 1], ['Protecting against blackmail', 200, 'pro', 35, 0, 1], ['Protecting against extortion', 150, 'pro', 15, 0, 1], ['Guard duty', 175, 'pro', 50, 0, 2], ['Prison escape', 400, 'pro', 40, 0, 1], ['Jail escape', 200, 'pro', 30, 0, 1], ['Preventing a rescue', 300, 'pro', 45, 0, 1], ['Preventing a hijacking', 75, 'pro', 20, 0, 2], ['Preventing a skyjacking', 150, 'pro', 30, 0, 2], ['Preventing piracy', 150, 'pro', 25, 0, 2], ['Losing a tail', 10, 'pro', 25, 0, 1], ['Evading surveillance', 75, 'pro', 15, 0, 1], ['Preventing communication', 200, 'pro', 15, 0, 2], ['Preventing a full investigation', 400, 'pro', 30, 0, 1]])
    R.MISSIONS.push({ name, xp, bureau: bureau || null, pay, pb: pb || 'none', bonus: 0, human: human || 0, special, co: true });

  // p.62 weapons chart. Same columns as rules.js, without weights, which the Companion does not give
  const X = null, SP = { VF: ['very fast', 10], F: ['fast', 5], A: ['average', 0], BA: ['below average', -3], S: ['slow', -5], VS: ['very slow', -10] };
  const OTHER = 'Bows, blades and other weapons', CR = 'Carbines and rifles', SMG = 'Submachine guns', AR = 'Assault rifles';
  const CHART = {
    'Companion pistols': ['Pistols', [['Remington .41 double derringer', 36, 10, -46, -146, X, 'A', 1, 2, 425, -6, 2, 'House rule: +10 at point blank; the chart shows 0'], ['Ruger New Model Blackhawk .41 Magnum revolver', 46, 0, -38, -138, X, 'F', 1, 6, 180, -15, 4], ['High Standard .22 derringer', 19, 10, -54, -154, X, 'A', 1, 2, 130, -8, 2], ['Colt Official Police .38 revolver', 41, 0, -41, -141, X, 'VF', 1, 6, 220, -14, 4], ['Smith & Wesson Model 29 .44 Magnum revolver', 52, 0, -36, -136, X, 'F', 1, 6, 375, -15, 4], ['Beretta Model 1919 Bantam (.25)', 35, 0, -55, -155, X, 'F', 1, 7, 150, -4, 3], ['Llama Model VIII (.38)', 40, 0, -39, -139, X, 'VF', 1, 10, 220, -12, 4], ['9mm Makarov PM', 50, 0, -45, -145, X, 'VF', 1, 8, 350, -10, 4], ['Walther Model PP (7.65mm)', 51, 0, -50, -150, X, 'VF', 1, 9, 335, -10, 4], ['Mauser Military Model (9mm)', 54, 0, -37, -137, X, 'VF', 1, 10, 1625, -13, 4], ['9mm Stechkin', 53, 0, -46, -146, X, 'VF', 2, 20, 400, -12, 4], ['Beretta 93R machine pistol (9mm)', 56, 1, -26, -76, -216, 'F', 9, 20, 325, -4, 8], ['13mm gyrojet/microjet launcher', 50, -135, -35, 0, -35, 'A', 1, 5, 500, -15, 4, 'Fires only gyrojet or microjet rounds']]],
    'Companion carbines and rifles': [CR, [['Armalite AR-180 Sporter carbine (.223)', 68, 3, -10, -75, -195, 'S', 2, 5, 275, X, 10], ['7.62mm semi-automatic SKS carbine', 75, 4, -5, -65, -170, 'S', 2, 10, 300, X, 10], ['Ruger Model .44 Magnum carbine', 90, 5, -1, -55, -145, 'S', 2, 4, 240, X, 10], ['Mauser 98 Model 2000 bolt-action (.30)', 62, 3, -9, -54, -139, 'S', 1, 5, 300, X, 16], ['Browning bolt-action Hi-Power (.30)', 72, 2, -10, -55, -140, 'S', 1, 5, 625, X, 16], ['Winchester lever-action M1894 (.30)', 66, 0, -14, -60, -160, 'S', 1, 7, 550, X, 16], ['M21 semi-automatic sniper rifle (7.62mm)', 78, 10, -4, -30, -70, 'S', 6, 20, 400, X, 16], ['SVD semi-automatic sniper rifle (7.62mm)', 82, 7, 0, -35, -90, 'S', 2, 10, 425, X, 16], ['Browning semi-automatic rifle (.30)', 91, 5, -5, -45, -115, 'S', 2, 4, 480, X, 16]]],
    'Companion automatic weapons': [SMG, [['Ingram M-11 (.380)', 51, 3, -26, -100, -260, 'A', 7, 36, 175, -10, 8], ['M61 Skorpion (7.65mm)', 53, 4, -25, -95, -245, 'A', 7, 20, 275, -11, 10], ['Colt XM177E2 (5.56mm)', 57, 5, -16, -76, -196, 'A', 6, 30, 250, -15, 14], ['Sten Mark II (9mm)', 58, -1, -30, -110, -290, 'BA', 5, 32, 200, X, 12], ['Ingram M-10 (.45)', 61, 7, -21, -90, -225, 'A', 6, 36, 150, -10, 8], ['5.56mm Kalashnikov AK74', 67, 4, -13, -67, -186, 'S', 5, 30, 350, X, 14, '', AR], ['Heckler & Koch G3 (7.62mm)', 70, 5, -7, -53, -153, 'S', 5, 20, 300, X, 14, '', AR]]],
    'Companion shotguns': ['Shotguns', [['Winchester pump-action M1200 (20 gauge)', 87, 7, -7, -120, X, 'S', 1, 4, 165, X, 16], ['High Standard M10A (12 gauge)', 88, 9, -5, -72, X, 'S', 2, 5, 400, X, 15]]],
    'Companion military weapons': [OTHER, [['40mm flare pistol', 34, 15, -81, -285, X, 'BA', 1, 1, 0, -12, 6], ['Backpack flamethrower', 42, 6, -10, -150, X, 'S', 1, 20, 0, X, 8], ['40mm grenade launcher', 53, 0, -45, -145, X, 'BA', 1, 1, 0, X, 14], ['80mm missile launcher', 77, 10, 2, -10, -55, 'VS', 1, 1, 0, X, 26], ['.30 caliber medium machine gun', 94, 1, -10, -35, -100, 'BA', 4, 250, 0, X, 18]].map(w => [...w, 'No price listed; ask your Admin'])],
    'Companion hand and non-lethal weapons': [OTHER, [['Taser', -1, -50, -100, X, X, 'VS', 1, 1, 70, -10, 4], ['High-intensity light device', 0, 0, -100, X, X, 'VS', 1, 1, 220, -10, 6], ['Crossbow pistol', 5, 0, -6, -76, X, 'A', '1/4', 1, 40, -15, -7], ['High-intensity sound device', 10, -25, -125, X, X, 'S', 1, 1, 5, -2, 2], ['Aerosol spray device', 20, 5, -130, X, X, 'S', 1, 1, 25, -3, 3], ['Electrical shock device', -5, 0, X, X, X, 'A', 1, 1, 50, -3, 3], ['Blackjack', -13, 0, -40, -130, X, 'A', 1, 1, 1, -5, 7], ['Garotte', -20, 0, -60, X, X, 'F', 1, 1, 1, -3, '3 or 26'], ['Bo, 6-foot staff', -4, 0, -50, -150, X, 'A', 1, 1, 1, X, 15], ['Nunchuka', -12, 0, -50, -140, X, 'F', 1, 1, 12, -15, 12], ['Shuriken', -11, -5, -43, -200, X, 'A', 1, 1, 15, -3, 25], ['Lasso', 0, -55, -110, -225, X, 'S', 1, 1, 6, X, 8], ['Bola', -5, -25, -65, -215, X, 'S', 1, 1, 6, -10, 11], ['Bullwhip', -25, -5, -70, X, X, 'S', 1, 1, 10, -15, 9], ['Katar', -8, -8, -45, X, X, 'A', 1, 1, 4, -6, 51], ['Sai', -10, 0, -20, -180, X, 'A', 1, 1, 6, -15, 9], ['Caltrops', -15, -5, -43, X, X, 'A', 1, 1, 1, -4, 40], ['Net, 1 m square', -15, -5, -56, X, X, 'A', 1, 1, 6, -15, 0]]] };
  const put = (cat, name, lo, hi, cost, note) => { (R.GEAR[cat] = R.GEAR[cat] || []).push([name]); R.ITEMS[name] = { name, cat, lo, hi, cost, note: note || '', co: true }; };
  for (const cat in CHART) for (const w of CHART[cat][1]) {
    put(cat, w[0], 0, 0, w[9], w[12]);
    R.WEAPONS[w[0]] = { cat: w[13] || CHART[cat][0], spd: SP[w[6]][1], speed: SP[w[6]][0], pwv: w[1], rm: w.slice(2, 6), rate: String(w[7]), per: 'phase', ammo: String(w[8]), dec: w[10], hwv: w[11], half: /gauge|flamethrower/.test(w[0]) };
  }
  // p.65 noise suppressors, one per weapon model; not for revolvers or hand-worked actions
  const works = n => !/revolver|derringer|ball point|bolt-action|lever-action|gyrojet/.test(n), carbine = n => /carbine/.test(n) || /machine pistol/.test(n);
  R.ACCESSORIES.push({ key: 'sp4', item: 'Noise suppressor, pistol', co: true, ok: (n, w) => w.cat === 'Pistols' && works(n) && !carbine(n) }, { key: 'sp10', item: 'Noise suppressor, carbine or automatic weapon', co: true, ok: (n, w) => works(n) && ([SMG, AR].includes(w.cat) || carbine(n)) }, { key: 'sp16', item: 'Noise suppressor, rifle or shotgun', co: true, ok: (n, w) => works(n) && !carbine(n) && [CR, 'Shotguns'].includes(w.cat) });
  put('Companion accessories', 'Noise suppressor, pistol', 0, 0, 50, 'Made for one weapon model'); put('Companion accessories', 'Noise suppressor, carbine or automatic weapon', 0, 0, 75, 'Made for one weapon model'); put('Companion accessories', 'Noise suppressor, rifle or shotgun', 0, 0, 100, 'Made for one weapon model');
  // p.65 ammunition per box of 50
  const CAL = ['.001\u2013.100', '.101\u2013.200', '.201\u2013.300', '.301\u2013.400', '.401\u2013.500', '.501\u2013.600'];
  Object.entries({ Superbullet: [2, 2, 3, 4, 5, 6], 'Super dumdum': [168, 108, 78, 63, 56, 53], Duplex: [2, 2, 2, 2, 2, 2], Flechette: [3, 3, 3, 4, 5, 6], Microjet: [4, 4, 4, 5, 6, 7], Incendiary: [163, 103, 73, 58, 50, 46], 'Armor-piercing incendiary': [164, 104, 75, 61, 54, 51], 'High explosive': [165, 105, 75, 60, 53, 50], 'High explosive incendiary': [164, 104, 74, 59, 52, 48], Tracer: [2, 2, 2, 2, 2, 2], Blank: [2, 2, 2, 2, 2, 2] })
    .forEach(([n, p]) => p.forEach((c, i) => put('Companion ammunition, box of 50', n + ', ' + CAL[i] + ' cal.', 1, 6, c)));
  // p.52-56 equipment: name, price, pounds if given, 1 if held back until 4th level
  const S = 1, EQ = {
    'Companion surveillance': [['Voice stress analyzer', 6500, 0, S], ['Voice-activated recording device', 20, 0, S], ['Tonal activity transmitter', 25, 0, S], ['Hydrophone', 150, 0, S], ['Sound sensitive detector', 200, 0, S], ['Seismic detector', 125, 0, S], ['Telescope, per power up to 100', 15], ['Periscope, per foot', 10], ['Microscope, per power from 10', 15], ['Range finder', 750, 0, S], ['Telephoto camera lens', 150], ['Close-up camera lens', 150], ['Periscopic camera lens', 200, 0, S], ['Light intensifying handheld scope', 100, 0, S], ['Active infrared detection scope', 250, 5, S], ['Passive infrared detection scope', 350, 2, S], ['Infrared document scanner', 300, 0, S], ['Infrared goggles', 325, 0, S], ['Video camera', 500], ['Video monitor', 1000], ['Video recorder', 1500], ['Video tape', 10], ['Wireless video camera', 500, 0, S], ['Wireless video monitor', 1000, 0, S], ['Factory fume collector', 65, 0, S], ['Exhaust octane collector', 55, 0, S], ['Body chemistry collector', 45, 0, S], ['Telephone time and call recorder', 250], ['Telephone number decoder/recorder', 300, 0, S], ['Automatic telephone dialer', 200], ['Walk-through metal detector', 750], ['Hand-held metal detector', 500, 2], ['Sonar', 1500, 0, S], ['Radar', 2500, 0, S], ['Fingerprint scanner', 2000, 0, S]],
    'Companion counter-surveillance': [['Transmitter detector', 550, 0, S], ['Transmitter locater/verifier', 1900, 0, S], ['Radio frequency detection system', 18000, 0, S], ['Tape recorder detector', 350, 0, S], ['Tape recorder jammer', 175, 0, S], ['Electronic jammer', 250, 0, S], ['Telephone tap detector', 50, 0, S], ['Telephone tap analyzer, per line', 100, 0, S], ['Flash paper, 50 sheets', 5], ['Edible paper, 100 sheets', 4], ['Water-soluble paper, 100 sheets', 3], ['Incendiary document destroyer', 150], ['Paper shredder', 100], ['Electronic voice mask', 300, 0, S], ['Radar absorbing paint, gallon', 75, 0, S]],
    'Companion communication and protection': [['Electronic keyboard telephone', 350, 0, S], ['Written message transmitter', 450, 0, S], ['Panic button/hotline', 100], ['Explosive vapor detector', 115, 0, S], ['Bomb sweep detonator', 8500, 0, S], ['Bomb suppression wrap', 175], ['Bomb cover', 350], ['Bulletproof glass, square foot', 10], ['Fire bomb detector and suppressor', 150, 0, S]],
    'Companion vehicle equipment': [['Remote auto start', 125, 0, S], ['Bulletproof fabric, square foot', 8, 0, S], ['Gun porthole', 35, 0, S], ['Steel reinforced tire', 200, 0, S], ['Solid rubber tire', 150, 0, S], ['Explosive repellent undercoating', 375, 0, S], ['Onboard tear gas system', 10, 0, S], ['Oil slick emission system', 50, 0, S], ['Emergency atmosphere unit', 75, 0, S], ['Reinforced ram bumpers', 150, 0, S], ['Onboard fire extinguisher', 50, 0, S], ['Abrasive oil contaminants', 15]] };
  for (const cat in EQ) for (const [n, cost, lb, s] of EQ[cat]) put(cat, n, lb || 0, lb || 0, cost, s ? 'Issued from 4th level; technicians and special agents any time' : '');

  // p.67-72 Espionage College. gains: traits raised 1-10 each. aok: area, fixed points, dice of 1-10
  const PE = 'Physical Education', MS = 'Military Science/Weaponry', MED = 'Medicine/Physiology', PSY = 'Psychology', SOC = 'Social Sciences', TR = 'Engineering, Transportation', EL = 'Engineering, Electrical', AC = 'Arts & Crafts', FA = 'Fine Arts', HE = 'Home Economics', LI = 'Linguistics', LIT = 'Literature', PH = 'Philosophy', PO = 'Political Science/Ideology', ME = 'Metallurgy', CH = 'Chemistry', BU = 'Business/Industry', MA = 'Mathematics/Accounting', PT = 'Photography';
  const ones = (...l) => l.map(x => [x, 0, 1]), at = (n, ...l) => Object.fromEntries(l.map(x => [x, n]));
  const CULTURE = ['Agriculture', 'Architecture', 'Economics/Finance', 'Education/Indoctrination', FA, 'Geography', 'Law', LIT, MED, PO, PSY, 'Religion', SOC, 'World History/Current Affairs'];
  const DEVICES = [AC, CH, 'Engineering, Aeronautical', 'Engineering, Construction/Civil', EL, 'Engineering, Hydraulic', 'Engineering, Industrial', 'Engineering, Mechanical', TR, ME, 'Naval Science', 'Physics'];
  const C = (of, name, cost, weeks, xp, o) => ({ of, name, cost, weeks, xp, need: {}, areas: {}, gains: [], aok: [], ...o });
  const COURSES = [
    C('ass', 'Boxing', 4000, 4, 50, { need: { kn: 60 }, either: [[PE, 35], [MS, 25]], gains: ['ps', 'wi'], aok: [[PE, 30, 1], [MS, 25, 1]], able: 'Fights as a trained boxer.' }),
    C('ass', 'Coverup methods', 5000, 5, 50, { need: at(50, 'kn', 'co', 'cd'), aok: ones(HE, 'Law', MED, PE, PSY), able: 'Coverups succeed 25% more often, given a minute to work.' }),
    C('ass', 'Demolition with explosives', 11000, 5, 110, { need: { cd: 75 }, specs: ['Buildings', 'Bridges and trestles', 'Tunnels and arches', 'Towers and aerials', 'Roads and rails', 'Vehicles', 'Miscellaneous structures'], aok: ones(MS, 'Engineering, Construction/Civil'), able: 'Qualified on one type of target: 95% to place a charge correctly, 85% to bring the target down.' }),
    C('ass', 'Judo', 5000, 6, 70, { need: { kn: 85 }, areas: { [PE]: 75, [MS]: 65 }, gains: ['ps', 'wi'], aok: [[PE, 15, 1], [MS, 10, 1]], able: 'Fights as a trained judoka.' }),
    C('ass', 'Martial arts', 8000, 8, 110, { need: { kn: 110 }, areas: { [PE]: 90, [MS]: 75 }, gains: ['ps', 'wi'], aok: ones(PE, MS, MED, PSY), able: 'Fights as a trained martial artist.' }),
    C('ass', 'Non-projectile weapons practice', 500, 10, 20, { weekly: 1, hit: 1, need: at(45, 'ps', 'kn', 'co', 'cd'), specs: ['Knife fighting', 'Swordplay', 'Clubs, staffs and shafted weapons', 'Miscellaneous hand-held weapons', 'Garotte, lasso, whip, net and caltrop'], aok: ones(MS, PE), able: 'Hits better with this type of weapon.' }),
    C('ass', 'Projectile weapons practice', 1000, 10, 15, { weekly: 1, hit: 1, need: at(35, 'ps', 'kn', 'co', 'cd'), specs: ['Pistol', 'Carbine and assault rifle', 'Submachine gun and machine pistol', 'Rifle', 'Shotgun and grenade launcher', 'Bow and crossbow', 'Blow, air and dart gun', 'Flamethrower', 'Spear', 'Miscellaneous projectile and thrown weapons'], aok: ones(MS), able: 'Shoots better with this type of weapon.' }),
    C('ass', 'Silent killing', 1000, 1, 25, { need: at(75, 'co', 'cd'), aok: ones(MED, MS), able: 'Adds 1\u201310 to Surprise when it is compared, 20% to sneak attacks and 10 to the sneak attack damage roll.' }),
    C('ass', 'Sniping', 2000, 2, 50, { need: { offense: 75 }, aok: ones(MED, MS, PSY), able: 'Called shots lose 25 instead of 50, and several can be fired in a phase.' }),
    C('con', 'Animal handling and riding', 5000, 5, 70, { need: at(35, 'kn', 'co'), areas: at(45, 'Animal Science', 'Biology/Biochemistry'), type: 'Kind of animal', gains: ['co', 'ps'], aok: ones('Animal Science'), able: 'Calms this kind of animal: 75% if tame, 25% if wild. Can ride it.' }),
    C('con', 'Driver training', 11000, 9, 130, { need: at(75, 'cd', 'co', 'kn'), areas: { [TR]: 50 }, specs: ['Automobiles', 'Specialty vehicles', 'Two-wheeled vehicles', 'Large vehicles'], gains: ['co'], aok: ones(TR, MS, PE), able: 'Drives this type safely 95% of the time; half of Offense counts toward stunts.' }),
    C('con', 'Gambling', 3000, 2, 50, { need: at(50, 'ch', 'wi', 'co', 'kn', 'cd'), specs: ['Baccarat', 'Backgammon', 'Blackjack', 'Bridge', 'Craps', 'Poker', 'Sports betting', 'Other card games', 'Other games of chance'], aok: ones(AC, MA, SOC, PSY), able: 'Plays this game expertly, using the Gambling value.' }),
    C('con', 'Getaway methods', 1000, 1, 10, { need: at(75, 'ps', 'ch', 'wi', 'co', 'kn', 'cd'), specs: ['Backtrack', 'Hostage and vehicle', 'Vehicle confiscation', 'Hole up', 'Assume new identity', 'Decoy', 'Diversion'], aok: ones(TR, PSY, SOC), able: 'Adds a 1\u2013100 roll when using this getaway method.' }),
    C('con', 'Marine vehicles', 11000, 8, 130, { need: at(75, 'cd', 'co', 'kn'), areas: { [TR]: 50 }, specs: ['Person-powered craft', 'Small sailing vessels', 'Small motorized craft', 'Small submarines and amphibious craft', 'Medium sailing vessels', 'Medium motorized vessels'], gains: ['co'], aok: ones(TR, MS, PE), able: 'Handles this type of craft safely 95% of the time.' }),
    C('con', 'Pickpocket skills', 1000, 2, 25, { need: { surprise: 75 }, gains: ['cd', 'co'], aok: ones(AC, PSY), able: 'Adds 25 to Surprise when picking pockets or being robbed by a pickpocket.' }),
    C('con', 'Pilot training', 12000, 10, 150, { need: at(75, 'cd', 'co', 'kn'), areas: at(75, TR, 'Engineering, Aeronautical'), specs: ['Helicopters and gyrocopters', 'Small propeller aircraft', 'Small jet aircraft', 'Large propeller aircraft'], gains: ['co'], aok: [['Engineering, Aeronautical', 0, 2], [TR, 0, 2]], able: 'Takes off, flies and lands this type safely, 85% each.' }),
    C('con', 'Security detection, deactivation and infiltration', 1000, 1, 25, { need: at(50, 'co', 'deactivation'), able: 'Adds 1\u201310 to Deactivation on each use.' }),
    C('con', 'Surreptitious movement and concealment', 1000, 2, 50, { need: at(50, 'deception', 'evasion'), able: 'Adds 1\u201310 to Deception or Evasion on each use; guards are 25 less likely to notice.' }),
    C('inv', 'Communications', 10000, 10, 100, { need: at(50, 'kn', 'co', 'cd'), areas: { [EL]: 75 }, aok: ones(EL), able: 'Runs communication gear at 95% for 16 hours a day and hides installations 90% of the time.' }),
    C('inv', 'Disguises', 9000, 4, 60, { need: { kn: 35 }, areas: at(50, AC, FA, HE), specs: ['Cosmetics', 'Costuming'], aok: ones(AC, FA, HE), able: 'Cosmetics disguise a face 85% of the time; costumes pass 95% of the time.' }),
    C('inv', 'Elint, electronic intelligence', 11000, 8, 90, { need: at(50, 'kn', 'co', 'cd'), areas: at(50, EL, 'Law', MS), gains: ['wi', 'kn'], aok: ones(EL, 'Law', MS), able: 'Runs surveillance and debugging gear at 95% for 16 hours a day and hides it 90% of the time.' }),
    C('inv', 'Flaps and seals', 1500, 1, 10, { aok: ones(AC, HE), able: 'Opens and reseals mail with an 86\u201395% chance of going unnoticed.' }),
    C('inv', 'Humint, contacts', 2500, 5, 100, { need: at(75, 'ps', 'ch', 'wi', 'co', 'kn', 'cd'), areas: at(75, LI, PH, PO, PSY), aok: ones(LI, PH, PO, PSY), able: 'Can shift a contact\u2019s reaction code by one letter.' }),
    C('inv', 'Languages and cultures', 1000, 19, 10, { weekly: 1, lang: 1, type: 'Language', need: { kn: 75, ch: 50 }, areas: at(50, ...CULTURE), gains: ['kn', 'ch'], aok: ones(...CULTURE), able: 'Gains 1\u20135 points of fluency a week, up to 95.' }),
    C('inv', 'Mountain climbing and wall scaling', 7000, 4, 50, { need: { ps: 50, cd: 50, wi: 75 }, gains: ['ps', 'wi', 'co'], aok: ones('Ecology/Earth Sciences', 'Geology', MS, PE), able: 'With gear, climbs 100 feet 85% of the time and descends safely 95%.' }),
    C('inv', 'Parachuting', 9000, 4, 60, { need: { ps: 25, wi: 25, co: 75 }, gains: ['co'], aok: ones(MS, PE), able: 'Lands safely 85% of the time from 1,500 feet or more.' }),
    C('inv', 'Scuba diving', 8000, 4, 60, { need: { ps: 50, wi: 75 }, specs: ['Closed-circuit', 'Semi-closed-circuit', 'Demand-type'], gains: ['ps', 'wi'], aok: ones(MS, PE), able: 'Dives deeper by fitness and swims a mile underwater 85% of the time.' }),
    C('tec', 'Computer operation', 5000, 10, 150, { need: { kn: 75 }, aok: [['Computer Science', 10, 0]], able: 'Can operate any computer system within reach.' }),
    C('tec', 'Counterfeiting', 9000, 7, 150, { need: at(75, 'kn', 'cd'), aok: ones(AC, BU, FA, 'Law', LI, LIT, MA, PT, PSY), able: 'Makes counterfeits that pass casual inspection 76\u201385% of the time.' }),
    C('tec', 'Cryptography', 5000, 10, 100, { need: { kn: 75 }, gains: ['pr'], aok: ones(AC, LI, LIT, MA), able: 'Has an 81\u201390% chance to break a hand-made cipher in each 8-hour period.' }),
    C('tec', 'First aid', 1000, 2, 50, { need: at(50, 'kn', 'co', 'cd', 'wi'), aok: ones('Biology/Biochemistry', MED, PE, PSY), able: 'With a kit, can save the dying within 5 minutes, revive the unconscious and stop outside bleeding.' }),
    C('tec', 'Forgery', 10000, 10, 150, { need: { kn: 50 }, specs: ['Pharmacological chemistry', 'Pyrotechnic chemistry', 'Special devices manufacture', 'Weapons', 'Other equipment'], aok: ones('Architecture', AC, BU, FA, 'Law', LI, LIT, ME, PT, 'Physics'), able: 'Copies items in this field with a Deception value of 81\u201390.' }),
    C('tec', 'Pharmacological chemistry and duplication', 12000, 12, 150, { after: 'Forgery', areas: at(75, CH, MED), aok: ones(CH, MED), able: 'Analyzes or duplicates drugs with 81\u201390% accuracy.' }),
    C('tec', 'Pyrotechnic chemistry and duplication', 12000, 12, 150, { after: 'Forgery', areas: at(75, CH, MS), aok: ones(CH, MS), able: 'Analyzes or duplicates pyrotechnic devices with 81\u201390% accuracy.' }),
    C('tec', 'Special devices manufacture and duplication', 12000, 12, 150, { after: 'Forgery', areas: at(60, ...DEVICES), aok: ones(...DEVICES), able: 'Analyzes or builds special devices with 81\u201390% accuracy.' }),
    C('tec', 'Weapon modification and duplication', 11000, 11, 150, { after: 'Forgery', areas: at(75, ME, MS), specs: ['Projectile', 'Non-projectile'], aok: ones(ME, MS), able: 'Analyzes or duplicates weapons with 81\u201390% accuracy.' })];
  const TRAIT = { ...Object.fromEntries(R.PRIMARY), offense: 'Offense', surprise: 'Surprise', deception: 'Deception', evasion: 'Evasion', deactivation: 'Deactivation', pr: 'Perception' };
  function enroll(a, name, spec, weeks) {                 // what a course would cost, and what stands in the way
    const c = COURSES.find(x => x.name === name), t = traits(a), kn = t.kn, w = c.weekly ? Math.min(c.weeks, Math.max(1, weeks)) : c.weeks;
    const lv = a.xp > 0 ? level(a).level : 0, off = Math.min(100, lv * 10), missing = [];
    for (const k in c.need) if (t[k] < c.need[k]) missing.push(`${TRAIT[k]} ${c.need[k]}`);
    for (const k in c.areas) if (area(a, k) < c.areas[k]) missing.push(`${k} ${c.areas[k]}`);
    if (c.either && !c.either.some(([k, n]) => area(a, k) >= n)) missing.push(c.either.map(([k, n]) => k + ' ' + n).join(' or '));
    if (c.after && !a.co.courses.some(x => x.name === c.after)) missing.push(c.after + ' course');
    const again = a.co.courses.some(x => x.name === name && x.spec === spec && !c.lang);
    const time = Math.max(0, w + (a.xp > 0 ? BUREAUS[a.co.bureau].of === c.of ? 0 : 1 : 2) + (kn <= 3 ? 2 : kn <= 16 ? 1 : kn >= 98 ? -2 : kn >= 85 ? -1 : 0));
    return { c, weeks: w, time, off, cost: round(c.cost * (c.weekly ? w : 1) * (100 - off) / 100), xp: c.xp * (c.weekly ? w : 1) + (BUREAUS[a.co.bureau].of === 'tec' ? 100 : 0), missing, again };
  }
  function graduate(e, spec) {
    const { c } = e, roll = (n, s) => { let x = 0; while (n-- > 0) x += d(s); return x; };
    return { name: c.name, spec: spec || '', weeks: e.weeks, cost: e.cost, xp: e.xp, gains: Object.fromEntries(c.gains.map(k => [k, d10()])), aok: Object.fromEntries(c.aok.map(([k, n, dice]) => [k, n + roll(dice, 10)])), hit: c.hit ? roll(e.weeks, 10) : 0, fluency: c.lang ? roll(e.weeks, 5) : 0 };
  }
  // which weapons each kind of practice covers
  const TRAINED = { Pistol: (n, w) => w.cat === 'Pistols' && !/machine pistol/.test(n), 'Carbine and assault rifle': (n, w) => w.cat === AR || /carbine/.test(n), 'Submachine gun and machine pistol': (n, w) => w.cat === SMG || /machine pistol/.test(n), Rifle: (n, w) => w.cat === CR && !/carbine/.test(n), 'Shotgun and grenade launcher': (n, w) => w.cat === 'Shotguns' || /grenade launcher/.test(n), 'Bow and crossbow': n => /^Bow$|crossbow/i.test(n), 'Blow, air and dart gun': n => /blowgun|dart gun|air gun/i.test(n), Flamethrower: n => /flame ?thrower/i.test(n), Spear: n => /^Spear/.test(n) };
  const hit = (a, n) => a.co.courses.filter(c => { const f = TRAINED[c.spec]; return c.hit && f && f(n, R.WEAPONS[n]); }).reduce((s, c) => s + c.hit, 0);
  const costs = a => a.co.courses.reduce((s, c) => s + c.cost, 0);
  const fluency = a => { const f = {}; for (const c of a.co.courses) if (c.fluency) f[c.spec] = (f[c.spec] || 0) + c.fluency; return f; };

  const rollMilitary = a => { const max = maxYears(a), y = d100() <= age(a) - 5 && max ? d(max) : 0; return { branch: y ? Object.keys(RANKS)[d(4) - 1] : '', years: y, roll: d100(), officer: false }; };
  function rollDegrees(a) {
    const best = a.areas.slice().sort((x, y) => (y.score ?? R.areaScore(y.roll)) - (x.score ?? R.areaScore(x.roll))).map(x => x.area), out = [];
    let left = 1;
    while (left-- > 0) { const g = degreeFor(d100()); if (g) out.push({ area: best[out.length] || best[0] || AREAS[0], deg: g }); else if (best.length > out.length + left + 1) left += 2; else left++; }
    return out;
  }
  function start(a) {                                     // first time an agent uses the Companion
    a.co = { on: true, bureau: a.bureau, past: {}, sx: [d10(), d10()], wr: d100(), blood: bloodFor(d100(), d100()), finger: print(), voice: print(), retina: print(), hair: '', eyes: '', skin: '', marks: '', deg: [], mil: { branch: '', years: 0, roll: 1, officer: false }, al: [d100(), d100(), d100()], job: { area: '', d: d10() }, soc: d100(), relatives: '', motives: '', friends: '', contacts: '', enemies: '', courses: [] };
    a.co.deg = rollDegrees(a); a.co.mil = rollMilitary(a);
    return a;
  }

  /* NPCs under the Companion. It has no separate way to roll henchmen, so they get the character rules that suit them:
     sex, handedness (p.4 names NPCs), weight, blood type, physique, the four new traits, schooling and military service. */
  const HERS = ['Marta', 'Nadia', 'Olga', 'Petra', 'Rosa', 'Vera', 'Greta', 'Ines'];
  const person = m => ({ player: false, rolls: m.rolls, imp: {}, lost: {}, weight: '', sex: m.co.sex, h: m.co.h, age: m.co.age, areas: (m.knows || []).map(([area, score]) => ({ area, score })), co: { on: true, courses: [], sx: m.co.sx, wr: m.co.wr, deg: m.co.deg, mil: m.co.mil, job: { area: '', d: 1 } } });
  function npcTraits(m, off) {                            // off: percent of Coordination lost to armor
    const p = person(m), full = traits(p).cd; p.lost = { cd: full - R.round(full * (100 - off) / 100) };
    return traits(p);
  }
  function npc(type, lv, weapon, fit) {
    const N = R.NPC[type], m = R.npc(type, lv, weapon, fit); if (N.flat) return m;
    const s = d100(), sex = s <= 49 ? 'f' : s <= 98 ? 'm' : d(2) === 1 ? 'f' : 'm';
    for (let i = 0; i < 200 && HERS.includes(m.name.split(' ')[0]) !== (sex === 'f'); i++) m.name = R.npc('civ', 0, '', false).name;
    m.co = { sex, h: [d10(), d10()], wr: d100(), sx: [d10(), d10()], hand: handFor(d100()), blood: bloodFor(d100(), d100()), age: [d10(), d10(), d10()], deg: [], mil: { branch: '', years: 0, roll: 1, officer: false } };
    if (N.group === 'Specialists') m.co.deg = rollDegrees(person(m)).filter((x, i, l) => l.findIndex(y => y.area === x.area) === i);
    m.co.mil = rollMilitary(person(m));
    const b = areaBonus(person(m)); if (b['Naval Science'] && !m.knows.some(k => k[0] === 'Naval Science')) m.knows.push(['Naval Science', R.areaScore(d100())]);
    m.knows = m.knows.map(([k, v]) => [k, v + (b[k] || 0)]);
    const k = build(person(m));
    m.life = N.group === 'Fighters' ? Math.max(1, npcTraits(m, 0).life) : Math.max(1, m.life + (k === 'F' ? 1 : k === 'E' ? -1 : 0));
    return m;
  }
  function about(m) {                                     // one line of details for the list
    if (!m.co) return ''; const p = person(m), t = traits(p), mil = military(p);
    return [`${m.co.sex === 'f' ? 'Female' : 'Male'}, ${age(p)}, ${R.height(p.sex, ...p.h).text}, ${pounds(p)} lb, ${m.co.hand === 'Ambidextrous' ? 'ambidextrous' : m.co.hand.toLowerCase() + '-handed'}, blood ${m.co.blood}`, BUILDS[t.build][0] + ' build',
      `Observation ${t.observation}, shock resistance ${t.shock}, gambling ${t.gambling}, perception ${t.perception}`, m.co.deg.map(x => `${DEGREES[x.deg][0]} in ${x.area}`).join(', '), mil.served ? `${m.co.mil.branch}, ${mil.years} years, ${mil.rank}` : ''].filter(Boolean).join('. ') + '.';
  }

  const CO = { npc, npcTraits, about, on, AREAS, NEW_AREAS, areaFor, weight, pounds, bloodFor, BLOOD, print, handFor, physique, build, BUILDS, extras, traits, DERIVED, DEGREES, degreeFor, age, RANKS, maxYears, military, ALIGN, alignment, JOBS, SOCIAL, social, income, areaBonus, area, BUREAUS, levelIn, total, current, level, setBureau, earned, classes, bureauNote, movement, COURSES, TRAIT, enroll, graduate, hit, costs, fluency, rollMilitary, rollDegrees, start };
  R.CO = CO;
  if (typeof module !== 'undefined') module.exports = R;
})(typeof self !== 'undefined' ? self : this);
