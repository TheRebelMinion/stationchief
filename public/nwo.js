/* Top Secret: New World Order. Figures from the core rulebook with the publisher's errata; page numbers are the book's. Wording is our own. */
(() => {
  const d = n => 1 + Math.floor(Math.random() * n), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sum = l => l.reduce((n, x) => n + x, 0);
  /* ---- dice: a die is a step on this ladder; past d12 another die joins in (p. 10) ---- */
  const LADDER = [[], [4], [6], [8], [10], [12], [12, 4], [12, 6], [12, 8], [12, 10], [12, 12]], STEP = { 4: 1, 6: 2, 8: 3, 10: 4, 12: 5 };
  const step = (i, n = 0) => clamp(i + n, 0, 10), die = i => LADDER[i].length ? LADDER[i].map(n => 'd' + n).join(' + ') : 'no die', size = i => LADDER[Math.min(5, i)][0] || 0;
  const conv = (a, b) => { const o = Array(a.length + b.length - 1).fill(0); a.forEach((p, i) => p && b.forEach((q, j) => { o[i + j] += p * q; })); return o; };
  function odds(n, burst, best = 0, deep = 5) {                                                          // chance of each total on one die
    let o = [0]; const add = (l, p, up) => l.forEach((q, i) => { o[i + up] = (o[i + up] || 0) + p * q; });
    for (let f = 1; f <= n; f++) { const p = best > 0 ? (2 * f - 1) / n / n : best < 0 ? (2 * (n - f) + 1) / n / n : 1 / n; f === n && burst && deep ? add(odds(n, true, 0, deep - 1), p, f) : add([1], p, f); }
    return Array.from(o, v => v || 0);
  }
  /* pool: [{ name, i: step, attr, best }]; only attribute dice burst unless play is cinematic */
  const spread = (pool, wild) => pool.reduce((o, x) => LADDER[x.i].reduce((q, n, j) => conv(q, odds(n, x.attr || wild, j ? 0 : x.best || 0)), o), [1]);
  const chance = (pool, need, wild) => sum(spread(pool, wild).slice(Math.max(0, need)));
  const beats = (A, B, tie, wild) => { const a = spread(A, wild), b = spread(B, wild); let p = 0; a.forEach((x, i) => b.forEach((y, j) => { if (i > j || (tie && i === j)) p += x * y; })); return p; };
  function toss(n, burst, best = 0) { let f = d(n), other; if (best) { other = d(n); if ((best > 0) === (other > f)) [f, other] = [other, f]; } const faces = [f]; let x = f; while (burst && x === n && faces.length < 20) faces.push(x = d(n)); return { n, faces, other, total: sum(faces), burst: faces.length - 1, blow: burst && f === 1 }; }
  function roll(pool, wild) { const parts = pool.map(x => ({ ...x, dice: LADDER[x.i].map((n, j) => toss(n, x.attr || wild, j ? 0 : x.best || 0)) })), all = parts.flatMap(x => x.dice); return { parts, total: sum(all.map(x => x.total)), burst: sum(all.map(x => x.burst)), blow: all.filter(x => x.blow).length }; }
  const amount = t => { const s = String(t || '').toLowerCase().trim(); let m; if ((m = s.match(/^(\d*)d(\d+)$/))) return Array.from({ length: +(m[1] || 1) }, () => d(+m[2])).reduce((a, b) => a + b, 0); if ((m = s.match(/^(\d+)-(\d+)$/))) return +m[1] - 1 + d(+m[2] - +m[1] + 1); return /^\d+$/.test(s) ? +s : null; };

  /* ---- making an agent (pp. 11-24) ---- */
  const ATT = [['nerve', 'Nerve', 'Staying calm under pressure'], ['suave', 'Suave', 'Charm and social skill'], ['pulse', 'Pulse', 'Strength, stamina and health'], ['intellect', 'Intellect', 'Reason, learning and perception'], ['reflex', 'Reflex', 'Speed and reaction time']];
  const TRADE = { SIGINT: ['Signals', 'Intellect'], HUMINT: ['People', 'Suave or Nerve, the higher'], TECH: ['Technical', 'Intellect'], COMBAT: ['Combat and physical', 'Reflex'] };
  const SETS = { balanced: [1, 2, 2, 3, 4], specialized: [1, 1, 2, 4, 5] }, fromRoll = r => clamp(Math.ceil((r || 100) / 20), 1, 5);
  const d100 = () => d(100);
  const base = n => n.fixed || Object.fromEntries(ATT.map(([k], j) => [k, n.method === 'array' ? SETS[n.kind][n.pick[j]] : fromRoll(n.rolls[j])]));
  const attrs = n => { const b = { ...base(n) }; for (const k in b) b[k] = Math.min(5, b[k] + (n.ups[k] || 0)); return b; };
  const HALF = [0, 1, 1, 1, 2, 2];                                                                        // half the die, rounded up to a real one (p. 23)
  const trades = (n, a = attrs(n)) => { if (n.tr) return n.tr; const t = { SIGINT: a.intellect, HUMINT: Math.max(a.suave, a.nerve), TECH: a.intellect, COMBAT: a.reflex }; t[n.weak] = HALF[t[n.weak]]; return t; };
  const SKILLS = {}; for (const l of `Analysis|SIGINT|Crateology, Imagery analysis
    Asset handling|HUMINT|Asset assessment, Asset development, Asset recruitment, Cold approach
    Black bag ops|COMBAT|Carjacking, Detect tampering or break-in, Flaps and seals, Hotwire or hack ignition, Key clamming, Leave no trace, Lockpicking, Safecracking
    Climbing|COMBAT|Mountaineering, Parkour, Rappelling, Wall climbing
    Cryptography|SIGINT|Cryptanalysis, Cryptography, Pattern analysis, Steganography
    Deception|HUMINT|Acting, Backstopping, Disguise, Impersonation and accents
    Driving|COMBAT|Cars, Crash survival and vehicle escape, Heavy trucks, Motorcycles, Tractor-trailers
    Electronic communications|SIGINT|Ham radio, Signal boosting, Signal jamming, Phone phreaking, Radio and telephone ciphony, Television and video civision, Radiotelegraphy, Packet radio
    Electronic surveillance|TECH|Bugging, Communications security, Video surveillance
    Exfiltration and infiltration|HUMINT|Body concealment, Personal concealment, Room concealment, Sabotage, Safe house operation, Stealth
    Explosives|COMBAT|Demolition, Disarming explosives, Improvised explosives, Surviving explosions
    First aid|COMBAT|Paramedic
    Forensics|TECH|Ballistics, Biometrics, Clone or hide fingerprints, DNA profiling, Fingerprinting, Leave no trace, Toxicology, Trace analysis, Vehicular forensics
    Forgery|SIGINT|Counterfeiting, Document creation, Handwriting analysis and forgery
    Guerrilla tactics|COMBAT|Area assessment, Identify ballistic cover, Improvised defenses, Improvised weaponry, Restraint and escape artistry, Situational awareness
    Hacking|TECH|Botnets, Device cloning, Malware writing, Password cracking, Security cracking, Social engineering and phishing, Spoofing, TCP/IP traffic analysis, Traffic interception
    Hand to hand combat|COMBAT|
    Illusion and sleight of hand|HUMINT|Cold reading, Flourishes, Pickpocket and placement, Stage magic, Street and close-up magic
    Interrogation|HUMINT|Direct questioning, Drug-assisted interrogation, Interrogation technologies, Intimidation, Persuasion and rapport, Resistance
    Marksmanship and weaponry|COMBAT|Handguns, Heavy weapons, Knife and ax fighting, Knife and ax throwing, Long guns, Sniper
    Parachuting|COMBAT|HALO jump, Skydiving
    Paramilitary|COMBAT|Close-quarter combat, Live-fire evasion
    Physical surveillance|HUMINT|Dry cleaning, Foot tailing and evasion, Stakeout, Vehicle tailing and evasion
    Pilot aircraft|TECH|Commercial airplane, Helicopter, Light airplane, Drones
    Pilot watercraft|COMBAT|Sailing, Skipper and helmsman
    Psyops|SIGINT|Brainwashing, Propaganda, Psychological warfare
    Soft skills|HUMINT|Evaluation, Lip reading, Memory palace, Negotiation
    Street delivery|HUMINT|Brush pass, Dead drops
    Survival|COMBAT|Arctic, Desert, Forest and overland, Jungle and swamp, Mountain`.split('\n')) { const [k, t, p] = l.trim().split('|'); SKILLS[k] = { t, p: p ? p.split(', ') : [] }; }
  /* style: at, [combat striking, combat grappling], note */
  const STYLES = { 'Arnis': ['s', 0, -1, 'One step up when striking with a knife.'], 'Boxing': ['s', 1, -1], 'Brazilian Jiu-Jitsu': ['g', 0, 0], 'Capoeira': ['s', 0, 0, 'A burst sweeps the target to the ground. A blowback means the next attack hits you automatically.'], 'Dambe': ['g', 0, 0], 'Donga': ['s', 0, 0, 'Needs two sticks, which add no die of their own.'], 'Jailhouse rock': ['s', 0, 0, 'Needs a criminal background.'], 'Judo': ['g', 0, 0, 'One step up for throws, one down for holds.'], 'Kalaripayattu': ['s', 0, 0], 'Karate': ['s', 0, 0], 'Krav Maga': ['s', 0, 0], 'Limalama': ['s', 1, -1, 'Needs a Pulse of d8 or better.'], 'Mongolian wrestling': ['g', -1, 1], 'Muay Thai': ['s', 1, -1], 'Okichitaw': ['s', 0, 0], 'Pankration': ['g', 0, 0], 'Sambo': ['g', 0, 0], 'Scottish backhold': ['g', -1, 1], 'Senegalese wrestling': ['g', 0, 0], 'Sh\u00e0ol\u00edn Qu\u00e1n': ['s', 1, -1], 'Taekwondo': ['s', 0, 0], 'Varzesh-e Pahlavani': ['g', -1, 1], 'Viking wrestling': ['g', 0, 0, 'When grappling, one step up attacking and one down defending.'] };
  const list = t => t.trim().split('\n').map(l => l.trim().split('|'));
  const BACK = list(`Actor|Impersonation, accents, charm and holding a cover
    Architect|Buildings, materials, codes and plans
    Art or antiquities dealer|High society, negotiation, dating objects and spotting fakes
    Athlete|Climbing, jumping, running and endurance
    Computer specialist|Hacking, programming, databases and hardware
    Criminal|Break-ins, pickpocketing, cons, heists and underworld contacts
    Detective|Forensics, interrogation, body language and clues
    Doctor|First aid, diagnosis, medicine and field surgery
    Driver or mechanic|Evasive driving and vehicle repair
    Engineer|Improvised devices, repair and sabotage
    Historian or archaeologist|Ancient sources, excavation and broad knowledge
    Hunter or ranger|Survival, tracking, traps, bows, throwing knives and basic rifles
    Lawyer|Bureaucracy, negotiation and the law
    Magician|Sleight of hand, trickery and camouflage
    Military|Combat with or without weapons, strategy and logistics
    Pilot|Most kinds of aircraft
    Police|Non-military weapons, conflict resolution, evasive driving, radio and first aid
    Sailor or ship captain|Most sea vessels
    Scientist|One chosen science
    Clergy|Religion and scholarship`);
  const IMP = list(`Albinism|Eyes sensitive to light, skin that burns easily
    Anosmia|Cannot smell, and barely tastes
    Clumsy|Every Reflex roll is made twice, keeping the lower
    Bromhidrosis|Strong body odor and sweating
    Cataplexy|Strong emotion brings on two minutes of muscle weakness
    Color blind, red and green|Cannot tell red from green
    Color blind, completely|Sees no color at all
    Compulsive liar|Lies often, large and small
    Congestive heart failure|Rests after one flight of stairs, weak above 5,000 feet
    Delusion|Holds one false belief; choose it
    Diplegia|Both arms or both legs paralyzed; choose
    Dyscalculia|Trouble with numbers, clocks and sums
    Dyslexia|Trouble with written words
    Dysphonia|A weak, hoarse voice that does not carry
    Face blindness|Cannot recognize faces
    Hoarding|Keeps a hidden store of junk
    Hubris|Suave one step down on reaction rolls
    Hyperacusis|Ordinary sound is uncomfortable, loud sound disabling
    Hyperalgesia|Heat, cold and touch are painfully strong
    Kleptomania|Steals compulsively
    Megalomania|Fantasies of wealth and power
    Migraines|Severe recurring headaches
    Misophonia|Cannot bear one kind of sound, usually eating
    Missing arm|From the elbow down; choose the side
    Missing foot|Choose the side
    Missing hand|Choose the side
    Missing leg|From the knee down; choose the side
    Motion sickness|Nausea in any vehicle
    Narcissism|Craves admiration and special treatment
    Narcolepsy|Sudden short attacks of sleep
    Non-swimmer|Cannot swim or fight in water
    Obsessive-compulsive|Unwanted thoughts and rituals
    Orthorexia|A strict \u201cpure\u201d diet that gets in the way
    Overconfidence|Leaps into action without thinking
    Panic disorder|Panics and flees under stress
    Paranoia|Sure that someone is after them
    Persona non grata|Barred from one country; choose it
    Phobia|One strong fear; choose it
    Sadism|Enjoys causing pain
    Selective eating|Can eat only a few foods
    Social anxiety|Panics in unfamiliar company
    Luddite|Mistrusts technology newer than they are
    Trigeminal neuritis|Needs a daily pill, or a breeze is agony
    Pacifist|Carries no weapon and fights only to live
    Deaf in one ear|Hard to tell where sounds come from
    Impulse control|Acts before thinking
    Blind in one eye|No depth perception
    Vertigo|Attacks of dizziness lasting about 20 minutes
    No sense of pain|Cannot feel heat, cold, touch or pain at times
    Lame|Walks with a cane and cannot run`);
  const TONGUES = 'Afrikaans,Amharic,Arabic,Armenian,Basque,Bengali,Berber,Bulgarian,Burmese,Chinese (Cantonese),Chinese (Mandarin),Czech,Danish,Dutch,English,Filipino (Tagalog),Finnish,French,German,Greek,Gujarati,Hebrew,Hindi,Hungarian,Indonesian,Italian,Japanese,Khmer (Cambodian),Korean,Kurdish,Lao,Latvian,Lithuanian,Malay,Mongolian,Nepali,Norwegian,Pashto,Persian (Farsi),Polish,Portuguese,Punjabi,Quechua,Russian,Serbo-Croatian,Somali,Spanish,Swahili,Swedish,Tamil,Thai,Tibetan,Turkish,Ukrainian,Urdu,Uyghur,Uzbek,Vietnamese,Yoruba,Zulu'.split(',');       // 10-69 on d6 and d10
  const FLUENT = ['', 'Elementary', 'Basic', 'Advanced', 'Fluent', 'Native'], tongueDie = () => Math.ceil(d(10) / 2);
  function languages(native = 'English') { const o = [], n = d(4) - 1; while (o.length < n) { const t = TONGUES[d(60) - 1]; if (t !== native && !o.some(x => x.name === t)) o.push({ name: t, i: tongueDie() }); } return o; }
  const blank = () => ({ on: true, method: 'random', kind: 'balanced', rolls: ATT.map(d100), pick: [0, 1, 2, 3, 4], ups: {}, weak: 'TECH', back: '', backNote: '', imp: '', impNote: '', native: 'English', langs: languages(), skills: [], styles: [], hurt: 0, temp: 0, tension: 0, fortune: d(6), wild: false, clear: 0, rep: 0, savings: 3000, arms: [], gear: [], cars: [], armor: '', log: [], age: '', height: '', weight: '', hair: '', eyes: '' });
  /* ---- mission points: 4 a skill, step x2 a proficiency, die x3 an attribute (p. 100, errata) ---- */
  const slots = n => 5 + (n.imp ? 1 : 0), climb = s => { let t = 0; for (let i = 1; i < s; i++) t += i * 2; return t; };
  function points(n) {
    const got = sum(n.log.map(x => x.mp || 0)), b = base(n); let used = Math.max(0, n.skills.length - slots(n)) * 4 + Math.max(0, n.styles.length - 1) * 4;
    for (const s of n.skills) for (const k in s.up || {}) used += climb(s.up[k]); for (const s of n.styles) used += climb(s.i); for (const k in n.ups) for (let j = 0; j < n.ups[k]; j++) used += size(b[k] + j) * 3;
    return { got, used, left: got - used };
  }
  const clearPts = n => Math.max(0, sum(n.log.map(x => Math.max(0, x.mp || 0))) + (n.clear || 0)), clearance = n => clamp(1 + Math.floor(clearPts(n) / 15), 1, 5);
  const repPts = n => sum(n.log.map(x => x.rep || 0)) + (n.rep || 0), repStep = n => { const p = repPts(n), i = Math.min(5, Math.floor(Math.abs(p) / 15)); return p < 0 ? -i : i; }, repName = i => !i ? 'Neutral' : (i < 0 ? '\u2212' : '') + die(Math.abs(i));
  const REP = { 5: 'Renowned and trusted by strangers', 4: 'Respected beyond close contacts', 3: 'Well liked, with a record of success', 2: 'Known for fair dealing', 1: 'Generally well regarded', 0: 'Neither good nor bad', '-1': 'Seen as unreliable', '-2': 'Someone to watch out for', '-3': 'Expected to disappoint or betray', '-4': 'Untrustworthy, often met with hostility', '-5': 'Known as a traitor, perhaps hunted' };
  const SALARY = [0, 3000, 6000, 12000, 24000, 48000], BONUS = [0, 500, 1000, 2500, 5000, 10000], TEAM = [0, 2, 3, 4, 5, 6];
  const AWARDS = [['part', 'Took part', 1, 0], ['goal', 'Mission objectives', 1, 1, 9], ['intel', 'Vital intel uncovered', 1, 1, 9], ['trust', 'Gained trust of civilians or police', 1, 0], ['contact', 'New contacts', 2, 0, 9], ['done', 'Mission completed', 1, 0, 5], ['hero', 'Heroic acts', 2, 2, 9], ['saved', 'ICON agents saved', 3, 10, 9], ['mole', 'Undercover enemy exposed', 2, 0, 9],
    ['promise', 'Kept a significant promise', 0, 1, 9], ['stranger', 'Saved strangers', 0, 5], ['helped', 'Helped a colleague\u2019s objective', 0, 1, 9], ['nick', 'Arrived in the nick of time', 0, 3], ['intro', 'Introduced a useful contact', 0, 1, 9],
    ['broke', 'Broke a significant promise', 0, -1, 9], ['leak', 'Gave intel to a hostile', 0, -1, 9], ['lost', 'Caused a colleague\u2019s death', 0, -10, 9], ['killed', 'Caused a stranger\u2019s death', 0, -5], ['spoil', 'Sabotaged a colleague', 0, -1, 9], ['drunk', 'Drunken behavior in public', 0, -1], ['torture', 'Abused a prisoner', 0, -5, 9], ['prisoner', 'Caused a prisoner\u2019s death', 0, -10, 9]];
  /* ---- health and movement (pp. 66-67, 81, 98-99) ---- */
  const HP = [0, 4, 10, 18, 28, 40], hpMax = n => HP[attrs(n).pulse], hpLeft = n => hpMax(n) - n.hurt, pulseNow = n => { const l = hpLeft(n); return l <= 0 ? 0 : HP.findIndex((h, i) => i && l <= h); };
  const live = n => ({ ...attrs(n), pulse: pulseNow(n) });
  const SPRINT = [0, 30, 45, 60, 75, 90], RUN = [0, 12, 24, 36, 48, 60], LONG = [0, 6, 12, 18, 24, 30], FAR = [['', '', ''], ['90 feet', '500 feet', '1,000 feet'], ['135 feet', '\u00bd mile', '3 miles'], ['240 feet', '1 mile', '10 miles'], ['375 feet', '2 miles', '20 miles'], ['450 feet', '3 miles', '30 miles']], SWIM = [0, 9, 13, 15, 18, 20], BREATH = ['', '30 seconds', '45 seconds', '1 minute', '90 seconds', '2 minutes'];
  const moves = n => { const a = attrs(n), i = Math.max(a.pulse, a.reflex); return { ap: size(a.reflex), walk: 12, sprint: SPRINT[i], run: RUN[i], jog: LONG[i], far: FAR[a.pulse], swim: SWIM[a.pulse], breath: BREATH[a.pulse] }; };
  const AP = [['Hand to hand, melee or a throw', 4], ['Aim and fire a handgun', 8], ['Aim and fire a larger gun or a bow', 12], ['Fire again without aiming', 2], ['Snap shot', 4], ['Walk a foot', 1], ['Most other actions', 2], ['Change your mind', 4]];
  const knockout = r => r >= 10 ? 'Stunned for 1 round' : r >= 7 ? 'Stunned for 2 rounds' : r === 6 ? 'Stunned for 3 rounds' : r === 1 ? 'The damage is real, and the agent is dying' : `Unconscious for ${{ 5: '1 round', 4: '5 rounds', 3: '10 rounds', 2: '20 rounds' }[r]}`;

  /* ---- weapons (pp. 78-79, 109-112) ---- */
  const ARMS = {}, GROUPS = {}, put = (g, k, x) => { ARMS[k] = x; (GROUPS[g] = GROUPS[g] || []).push(k); };
  const acc = l => l.split(' ').map(z => z === 'x' ? null : z === '-' ? 0 : STEP[+z]), dmg = l => l.split(' ').map(z => z === 'x' ? null : z === 'F' ? 'Fatal' : z);
  for (const [k, ammo, eff, a, w, cap, rof, auto] of list(`Walther P22|.22 LR|75|10 6 4 x|1d8 1d6 1d4 x|10|5|0
    Ruger LCR|.38 Special|75|10 6 4 x|1d12 1d10 1d8 x|5|4|0
    Glock 17|9mm|100|10 6 4 -|2d12 2d10 2d8 2d6|17|4|0
    Uzi|9mm|100|6 4 4 -|3d12 2d12 2d10 2d8|32|5|30
    Smith & Wesson 686|.357 Magnum|125|6 4 - -|3d20 2d20 1d20 2d12|7|3|0
    Smith & Wesson Model 29|.44 Magnum|125|6 4 - -|F 3d20 2d20 1d20|6|2|0
    Desert Eagle|.50 AE|125|6 4 - -|F 3d20 2d20 1d20|7|1|0`)) put('Handguns', k, { gun: 'hand', ammo, eff: +eff, acc: acc(a), dmg: dmg(w), cap: +cap, rof: +rof, auto: +auto });
  for (const [k, ammo, eff, a, w, cap, rof, auto] of list(`Ruger 10/22|.22 LR|150|10 6 4 x x|1d8 1d6 1d4 x x|10|5|0
    FN P90|5.7x28mm|300|10 6 4 x x|2d12 2d10 2d8 x x|50|5|75
    Remington Model 700|.223 Remington|1000|12 8 6 4 -|F F 3d20 2d20 1d20|4|1|0
    M1 Garand|.30-06 Springfield|500|12 8 6 4 x|F F 3d20 2d20 x|8|3|0
    AK-47|7.62x39mm|400|12 8 6 4 x|F 3d20 2d20 1d20 x|30|5|50
    AR-15 / M16|5.56x45mm|500|12 10 8 6 x|F 3d20 2d20 1d20 x|30|5|60
    Dragunov|7.62x54mmR|900|12 10 8 6 4|F F F F 2d20|10|2|0
    Barrett M82|.50 BMG|2000|12 12 10 8 6|F F F F 3d20|10|2|0`)) put('Long guns', k, { gun: 'long', ammo, eff: +eff * 3, acc: acc(a), dmg: dmg(w), cap: +cap, rof: +rof, auto: +auto });
  put('Long guns', 'FAMAS G2', { gun: 'long', ammo: '5.56x45mm', eff: 1500, acc: acc('12 10 8 6 x'), dmg: dmg('3d20 4d12 3d12 2d12 x'), cap: 30, rof: 5, auto: 60, src: 'The White Queen' });
  const small = (g, x, t) => { for (const [k, w, note, cost] of list(t)) put(g, k, { dmg1: w, note: note || '', cost: +cost || 0, ...x }); };
  small('Hand-held weapons', { melee: true }, `Baton|d4|
    Billy club|d4|
    Blackjack or sap|1-2|
    Blunt sports gear, such as a bat|1|
    Bo staff|d4|
    Brass knuckles|1|
    Bullwhip|1|
    Cable or chain|1|Can also strangle.
    Candlestick or lead pipe|1|
    Cane, sword|d4|
    Cane, walking|1|
    Chainsaw|d6|Up to fatal, depending on how it is used.
    Chair, folding|1|Can knock down.
    Cleaver|d4|
    Crushing weapon over 12 inches|d4|
    Crushing weapon up to 12 inches|1|
    Edged tool, such as an ax or hatchet|d4|
    Edged or pointed weapon, 1 to 10 inches|d4|
    Edged or pointed weapon over 10 inches|d6|
    Elbow|1|
    Electric shock device|1|Briefly disabling.
    Epee, foil or sabre|1|
    Fireplace poker|d4|
    Garrote|d4|Strangles.
    Gigli saw|d4|Takes several rounds.|10
    Gun butt|1|
    Hat pin|1|
    Hypodermic needle|1|The effect depends on what is in it.
    Jambiya|d4||100
    Katar|d4|
    Knife|d4|
    Machete|d4|
    Nunchuka|1|Can also strangle.
    Rope|1|Can also strangle.
    Sai|1|Entangles.
    Shoe blades|d4|
    Spear or trident|d4|
    Steel-toed boots|1|
    Stiletto|1|
    Switchblade or butterfly knife|d4|
    Sword|d4|
    Trocar|d4||150
    Wrench|1|`);
  small('Thrown, bows and odd guns', { gun: 'odd' }, `Ballpoint pen gun|d4|One shot, point blank only.
    Blowgun|1|Quiet, and may be poisoned.|5
    Bola|1|Entangles.
    Boomerang|1-2|
    Bow, compound|d6|
    Bow, simple|d4|
    Ceramic gun|d4|Point blank only.|300
    Cigarette gun|d4|One shot.
    Crossbow|d6|Slower to load than a crossbow pistol, and shoots farther.
    Crossbow pistol|d4|
    Flame thrower|d10|
    Flare pistol|d4|
    Harpoon|d4|
    Hat, razor-edged|d4|
    Knife gun|d4|
    Pellet gun|1|
    Shuriken|1|
    Sling|1||5
    Slingshot|1|
    Speargun|d4|One spear.|200
    Taser|1|Briefly disabling. Three charges.|245
    Umbrella gun|d4|One shot.
    Universal carbine|d6|Gas powered.
    Universal pistol|d4|Gas powered.
    Wrist gun|d4|One shot.
    Zip gun|d4|One shot, point blank only.|5`);
  put('Thrown, bows and odd guns', 'Dart pistol', { gun: 'hand', ammo: 'darts', eff: 75, acc: acc('10 6 4 x'), dmg: ['1', '1', '1', null], cap: 1, rof: 1, auto: 0, cost: 350, note: 'One dose. The effect depends on the dart.' }); put('Thrown, bows and odd guns', 'Dart rifle', { gun: 'long', ammo: 'darts', eff: 300, acc: acc('10 6 4 x x'), dmg: ['1', '1', '1', null, null], cap: 1, rof: 1, auto: 0, cost: 450, note: 'One dose. The effect depends on the dart.' });
  small('Grenades and gas', { gun: 'odd' }, `Fragmentation grenade|d10|Shrapnel damage.
    Flash-bang grenade|1|May burn on contact.|15
    Pepper spray|1|Reach 10 feet. Reflex two steps down for d4 x 15 minutes; a gas mask prevents it.|5
    Psychochemical gas|0|Suave, Intellect and Reflex two steps down for 1d10 minutes.|25
    Sleeping gas|1|
    Smoke bomb|0|
    Sting or sponge grenade|1||20
    Tear gas|1|Disabling and blinding for a while.
    Thermite bomb|d10|Melts through metal.`);
  const arm = k => { const g = ARMS[k]; return g ? { name: k, k, left: g.cap || 0, spare: 0, cost: g.cost || 0 } : null; }, info = g => (g && ARMS[g.k]) || {};
  const HAND = [4, 10, 75], LONGG = [4, 300, 900, 1500], BANDS = ['Point blank', 'Close range', 'Medium range', 'Long range', 'Extreme range'];
  const bandOf = (g, ft) => { const l = g.gun === 'long' ? LONGG : HAND; if (ft < 4) return 0; for (let i = 1; i < l.length; i++) if (g.gun === 'long' && i === 1 ? ft < l[1] : ft <= l[i]) return i; return l.length; };
  const ARMOR = { 'Soft armor': [2, 0, 0, 'Stops no bullets'], 'Type I': [2, 1, 0, '.22 and .380'], 'Type II-A': [2, 1, 0, '9mm and .40'], 'Type II': [2, 1, -1, '.357 Magnum'], 'Type III-A': [2, 2, -1, '.44 Magnum'], 'Type III': [2, 2, -2, '7.62mm rifle; d8 against lighter rounds'], 'Type IV': [2, 2, -2, '.30 armor-piercing, one shot only'] };      // die against melee, die against bullets, steps off Reflex
  const DEFEND = [['partcon', 'Partly concealed', 1], ['fullcon', 'Fully concealed', 4], ['partcov', 'Partial cover', 3], ['fullcov', 'Full cover', 5], ['steady', 'Moving steadily', 1], ['wild', 'Moving erratically', 3], ['stress', 'Shooter under high stress', 3], ['snap', 'Snap or unaimed shot', 3]];
  /* the dice each side rolls for a shot (pp. 77-82). a, f: { reflex, combat } steps */
  function shot(a, f, g, o = {}) {
    const odd = g.gun === 'odd', b = odd ? o.band ?? 1 : o.band ?? bandOf(g, o.feet || 0), A = odd ? 0 : g.acc[b]; if (!odd && (A === null || A === undefined)) return { no: `${BANDS[b]} is beyond what this weapon can do.` };
    const past = !odd && (o.feet || 0) > g.eff && o.band === undefined ? -1 : 0, arc = o.mode === 'auto' ? { 40: -1, 60: -2 }[o.arc] || 0 : 0;
    const me = [{ name: 'Reflex', i: step(a.reflex, arc), attr: true, best: o.best }, { name: 'COMBAT', i: step(a.combat, past + (o.ease || 0)) }, { name: 'Weapon', i: step(A || (o.scope ? 0 : 0), (o.scope || 0) - (o.mode === 'burst' && o.many ? 1 : 0)) }];
    const drop = o.mode === 'burst' && !o.many ? 1 : o.mode === 'auto' ? 2 : 0, arm = ARMOR[o.armor], rx = step(f.reflex, arm ? arm[2] : 0), fr = Math.max(0, rx - drop), over = Math.max(0, drop - rx);
    const foe = o.unaware ? [] : [{ name: 'Reflex', i: fr, attr: true }, { name: 'COMBAT', i: Math.max(0, f.combat - (o.mode === 'auto' ? over : 0)) }];
    for (const [k, n, i] of DEFEND) if (o[k]) foe.push({ name: n, i }); if (o.wind && b > 1) foe.push({ name: o.wind === 'heavy' ? 'Heavy wind' : 'Wind', i: (b > 2 ? 2 : 1) + (o.wind === 'heavy' ? 1 : 0) }); if (arm && arm[1] && !o.pierce) foe.push({ name: 'Armor', i: arm[1] });
    return { band: b, me: me.filter(x => x.i), foe: foe.filter(x => x.i), dmg: odd ? g.dmg1 : g.dmg[b], past, rounds: o.mode === 'burst' ? 3 : o.mode === 'auto' ? g.auto : 1 };
  }
  const bullets = (mode, by) => mode === 'burst' ? by > 6 ? 3 : by > 3 ? 2 : 1 : mode === 'auto' ? Math.max(1, by) : 1;
  /* hand to hand (pp. 73-77). me: { reflex, combat, pulse, style, styleI, tool }, tool: a damage text */
  const tool = w => { const m = String(w || '').match(/^d(\d+)$/); return m ? STEP[+m[1]] || 0 : 0; };
  function brawl(a, f, o = {}) {
    const st = STYLES[a.style], g = o.hold ? 1 : 0, fits = st && (st[0] === 'g') === !!g, bend = st ? st[1 + g] : 0, s = fits ? step(a.styleI, (a.style === 'Viking wrestling' && g ? 1 : 0) + (a.style === 'Arnis' && o.knife ? 1 : 0)) : 0, t = g ? 0 : tool(o.tool), aid = o.use === 'tool' && !g ? t : s;
    const me = [{ name: 'Reflex', i: a.reflex, attr: true, best: o.best }, { name: 'COMBAT', i: step(a.combat, bend) }, { name: o.use === 'tool' && !g ? 'Weapon' : 'Fighting style', i: aid }], arm = ARMOR[o.armor];
    const foe = o.unaware ? null : [{ name: 'Reflex', i: step(f.reflex, arm ? arm[2] : 0), attr: true }, { name: 'COMBAT', i: f.combat }, { name: 'Style or weapon', i: o.foeAid || 0 }];
    return { me: me.filter(x => x.i), foe: foe && foe.filter(x => x.i), hurt: [{ name: 'Pulse', i: a.pulse, attr: true }, { name: o.use === 'tool' ? 'Weapon' : 'Fighting style', i: aid }].filter(x => x.i), flat: o.use === 'tool' && !g && !t ? o.tool : 0, soak: [{ name: 'Pulse', i: f.pulse, attr: true }, { name: 'Armor', i: arm ? arm[0] : 0 }].filter(x => x.i) };
  }
  /* explosions (pp. 83-84) */
  const BLAST = { 'A pound of TNT or small block of C-4': [5, 10, 13, 15, 18, 20], 'Pipe bomb': [10, 20, 25, 30, 35, 40], 'Satchel charge or suitcase bomb': [50, 75, 100, 125, 150, 200], 'Car bomb': [100, 200, 250, 300, 350, 400], 'Cargo van bomb': [200, 400, 500, 600, 700, 800], 'Small truck bomb': [300, 600, 750, 900, 1050, 1200], 'Large truck bomb': [600, 1200, 1500, 1800, 2100, 2400] }, POWER = [['Black powder or ammonium nitrate', -2], ['ANFO', -1], ['TNT', 0], ['Dynamite, Semtex or C-4', 1], ['Nitroglycerine or Octol', 2], ['Penthrite or Octogen', 3], ['Octanitrocubane', 4]];
  function blast(k, ft, p = 0, inside, scrap) { const r = BLAST[k], j = r.findIndex(x => ft <= x); if (j === 0) return { fatal: true }; if (j < 0) return { safe: true }; const i = step(6 - j, p); return { i, n: 1 + (inside ? 1 : 0) + (scrap ? 1 : 0) }; }

  /* ---- cars and chases (pp. 86-95). Speeds are inches a round; an inch is 15 feet ---- */
  const CARS = {}; for (const [k, a, h, lo, hi, top, br, cr, cost] of list(`Supercar|18|12|16|32|60|30|10|200000
    Sports car|13|10|15|29|50|25|10|80000
    Sports sedan|9|8|13|26|40|20|6|60000
    Passenger car|7|6|12|25|35|18|6|30000
    Pickup truck or SUV|6|6|12|25|35|18|6|40000
    Economy car|4|6|12|25|30|15|8|15000
    Old car|3|4|9|18|25|10|12|5000
    Heavy commercial truck|1|4|7|15|25|10|4|50000
    Motorcycle|13|10|15|29|50|25|4|10000`)) CARS[k] = { acc: +a, hand: STEP[+h], lo: +lo, hi: +hi, top: +top, brake: +br, crash: +cr, cost: +cost };
  const car = k => ({ name: k, k, ...CARS[k] }), mph = n => Math.round(n * 15 / 3 * 3600 / 5280), PROF = { 'Heavy commercial truck': 'Heavy trucks', Motorcycle: 'Motorcycles' };
  const MOVES = { up: 'Accelerate', down: 'Brake', corner: 'Turn a corner', hazard: 'Avoid the hazard', boot: 'Bootlegger reverse', hand: 'Handbrake turn', drift: 'Drift through a curve', jturn: 'J-turn, from reverse', pit: 'PIT maneuver', donut: 'Donut, from a standstill', ski: 'Drive on two wheels', other: 'Another maneuver', close: 'Close the gap', restart: 'Restart the engine' }, SPECIAL = ['boot', 'hand', 'drift', 'jturn', 'pit', 'ski', 'other'];
  const CITY = [[3, 'A slow car turns into the lane', 'crash'], [5, 'A pedestrian is in the road', 'person'], [8, 'A red light with cross traffic', 'crash'], [9, 'Wet cement', 'cement'], [10, 'An open construction hole', 'hole'], [11, 'Dirt piled into a ramp', 'ramp'], [13, 'A cart or a pile of boxes', 'none'], [16, 'A major pothole', 'tire'], [18, 'A bicyclist is in the lane', 'person'], [19, 'Two workers carry a pane of glass', 'none'], [20, 'Oil or ice', 'spin']], ROADS = [[5, 'A slow car moves into the lane', 'crash'], [10, 'A large animal crosses the road', 'crash'], [15, 'Jersey barriers', 'crash'], [18, 'Debris on the road', 'd8'], [19, 'Heavy debris on the road', 'd12'], [20, 'Oil or ice', 'spin']];
  /* c: { list, name(i), own(i): { reflex, combat }, need, where, round, haz, wounds, wild } */
  function plan(c, i, a, n = 0, o = {}) {
    const v = c.list[i], sp = v.speed || 0, top = v.flats ? Math.floor(v.top / 2) : v.top; if (v.dead) return { no: 'This vehicle is out of action.' }; if (v.slide) return { no: `Sliding for ${v.slide} more round${v.slide > 1 ? 's' : ''}. The driver can only hold on.` };
    const w = c.own(i), pool = [{ name: 'Reflex', i: w.reflex, attr: true }, { name: 'COMBAT', i: w.combat }, { name: 'Handling', i: v.hand }].filter(x => x.i), chk = times => ({ pool, times });
    if (a === 'restart') return v.stall ? { free: true, say: 'Starts on an 8 on a d8.' } : { no: 'The engine is running.' };
    if (a === 'up') return v.stall ? { no: 'The engine has stalled.' } : sp >= top ? { no: `Already at its top speed, ${top}.` } : { free: true, by: Math.min(n || v.acc, v.acc, top - sp) };
    if (a === 'down') return sp ? { free: true, by: Math.min(n || v.brake, v.brake, sp) } : { no: 'It is already stopped.' };
    if (a === 'corner') return sp > v.hi ? { doom: true } : sp >= v.lo ? chk(1) : { free: true };
    if (a === 'hazard') return c.haz ? chk(1) : { no: 'No hazard in the road. Roll for hazards first.' };
    if (a === 'donut') return sp ? { no: 'A donut starts from a standstill.' } : chk(1);
    const t = c.list[o.t]; if ((a === 'pit' || a === 'close') && (!t || o.t === i)) return { no: 'Choose the other car.' };
    if (a === 'close') return { gap: true }; return sp > v.hi ? { doom: true } : chk(sp >= v.lo ? 2 : 1);
  }
  const faces = r => r.parts.map(x => `${x.name} ${x.dice.map(q => q.faces.join('+')).join(', ')}`).join(', ');
  function occupants(c, i, n) { const v = c.list[i], o = []; for (let p = 0; p < Math.max(1, v.aboard || 1); p++) { let x = 0; for (let k = 0; k < n; k++) x += d(v.crash); if (!i && !p) c.wounds += x; o.push(`${p ? 'Passenger ' + p : c.name(i)} takes ${x}`); } return o.join(', ') + '.'; }
  const face = v => { const f = d(4); if (f === 4) v.dir = -(v.dir || 1); return ['forward', 'left', 'right', 'back the way it came'][f - 1]; };
  function crash(c, i, o = {}) {
    const v = c.list[i], sp = v.speed || 0, mod = o.plain ? 0 : sp < 4 ? -1 : sp > 20 ? 2 : sp > 15 ? 1 : 0, n = o.fixed ?? d(o.die || 20) + (o.less || 0) + mod; let t = `${c.name(i)}: crash table ${n}. `;
    if (o.less && n <= 0) return `${c.name(i)}: lands cleanly and drives on.`;
    const tire = () => { v.flats = (v.flats || 0) + 1; if (v.flats >= (v.k === 'Motorcycle' ? 2 : 4)) { v.dead = true; v.speed = 0; t += 'The last tire is gone, and it is disabled. '; } };
    if (n <= 3) { v.stall = true; t += 'The engine stalls. It loses 3 a round until restarted.'; }
    else if (n <= 5) { t += 'A tire blows. It drops 7 a round to half its top speed, with a driving check every round.'; tire(); }
    else if (n <= 7) { v.slide = d(4); t += `It slides out of control for ${v.slide} round${v.slide > 1 ? 's' : ''}, losing 7 a round.`; }
    else if (n <= 9) { v.speed = 0; t += `It spins to a halt, facing ${face(v)}.`; }
    else if (n <= 11) { v.speed = 0; v.dead = true; t += `It rolls over and lands ${['upright', 'driver\u2019s side up', 'passenger\u2019s side up', 'upside down'][d(4) - 1]}. Disabled. ` + occupants(c, i, 2); }
    else if (n <= 13) { t += 'A tire blows and it hits something solid. '; tire(); t += occupants(c, i, 1); }
    else if (n <= 15) { t += 'It slides into something solid, but can go on. ' + occupants(c, i, 1); v.speed = 0; }
    else if (n <= 17) { v.speed = 0; v.dead = true; t += 'It spins into something solid. Disabled. ' + occupants(c, i, 2); }
    else if (n <= 19) { v.speed = 0; v.dead = true; t += 'A head-on collision. Disabled. ' + occupants(c, i, 3); }
    else if (n === 20) { v.speed = 0; v.dead = true; t += 'A severe head-on collision traps everyone inside. Getting out is a difficult Pulse save. ' + occupants(c, i, 3); }
    else { v.speed = 0; v.dead = true; t += occupants(c, i, 2) + ` It burns and explodes in ${d(4)} rounds: 6d${v.crash} to anyone still inside.`; }
    return t.trim();
  }
  function act(c, i, a, n, o = {}) {
    const v = c.list[i], p = plan(c, i, a, n, o), who = c.name(i), out = [], need = c.need; if (p.no) return [`${who}: ${p.no}`]; v.gone = c.round;
    if (p.doom) return [`${who}: ${v.speed} is past what this vehicle can do in a turn, so it crashes.`, crash(c, i)];
    let ok = true; if (p.pool) for (let k = 0; k < p.times && ok; k++) { const r = roll(p.pool, c.wild); ok = r.total >= need; out.push(`${who}: driving check${p.times > 1 ? ` ${k + 1} of 2` : ''} ${r.total} against ${need}, ${ok ? 'made' : 'failed'} (${faces(r)}).${r.blow ? ' Blowback!' : ''}`); if (r.blow) c.blow = (c.blow || 0) + r.blow; }
    if (a === 'restart') { const r = d(8); if (r === 8) v.stall = false; return [`${who}: rolls ${r}. The engine ${r === 8 ? 'starts' : 'does not catch'}.`]; }
    if (a === 'up') { v.speed = (v.speed || 0) + p.by; return [`${who}: accelerates to ${v.speed}.`]; } if (a === 'down') { v.speed -= p.by; return [`${who}: brakes to ${v.speed}.`]; }
    if (a === 'close') { const t = c.list[o.t], A = c.own(i), B = c.own(o.t), x = roll([{ name: 'Reflex', i: A.reflex, attr: true }, { name: 'COMBAT', i: A.combat }], c.wild).total + v.acc, y = roll([{ name: 'Reflex', i: B.reflex, attr: true }, { name: 'COMBAT', i: B.combat }], c.wild).total + t.acc, won = x >= y; if (won) { v.at = (t.at || 0) - 3 * (t.dir || 1); v.dir = t.dir || 1; v.speed = t.speed || 0; } return [`${who}: ${x} against ${y}. ${won ? `Closes to three car lengths behind ${c.name(o.t)}, at the same speed` : 'Cannot close the gap'}.`]; }
    if (a === 'corner') out.push(ok ? `${who}: makes the corner.` : crash(c, i));
    else if (a === 'donut') { if (!ok) out.push(`${who}: stops facing ${face(v)}.`); else out.push(`${who}: spins in place and can leave in any direction.`); }
    else if (a === 'pit') out.push(ok ? crash(c, o.t, { fixed: 8 }) : `${who}: misses ${c.name(o.t)}. No effect.`);
    else if (a === 'ski') out.push(ok ? `${who}: is up on two wheels. Check again every round, for a minute at most.` : crash(c, i, { fixed: 10 }));
    else if (a === 'hazard') { const f = c.haz.f; if (ok) out.push(`${who}: gets past it.`); else if (f === 'crash') out.push(crash(c, i)); else if (f === 'person') out.push(`${who}: hits them. Driving on without helping badly hurts the agent\u2019s reputation.`); else if (f === 'cement') { v.speed = Math.max(0, (v.speed || 0) - 16); out.push(`${who}: ${v.speed ? `slows to ${v.speed} and plows through` : 'is stuck fast'}.`); if (!v.speed) v.dead = true; } else if (f === 'hole') { v.speed = 0; v.dead = true; out.push(`${who}: is stuck in the hole. ` + occupants(c, i, 1)); } else if (f === 'ramp') out.push(`${who}: flies through the air.`, crash(c, i, { less: -3, plain: true })); else if (f === 'tire') out.push(crash(c, i, { fixed: 4 })); else if (f === 'spin') out.push(crash(c, i, { fixed: 8 })); else if (f[0] === 'd') out.push(crash(c, i, { die: +f.slice(1), plain: true })); else out.push(`${who}: smashes through, but the car is fine.`); }
    else if (!ok) out.push(crash(c, i)); else { if (a === 'boot' || a === 'jturn') v.dir = -(v.dir || 1); out.push(`${who}: ${{ boot: 'spins 180\u00b0 and heads back the other way', jturn: 'spins 180\u00b0 and drives off forward', hand: 'swings through the tight turn', drift: 'drifts through without slowing', other: 'pulls it off' }[a]}.`); }
    return out;
  }
  function hazard(c) { const lead = Math.max(...c.list.map(v => v.dead ? 0 : v.speed || 0)), city = c.where !== 'road'; if (lead <= 4) { c.haz = null; return ['No hazards at 4 or slower.']; } const r = d(city ? 6 : 12), hit = city ? r >= (lead > 18 ? 4 : 5) : r >= (lead > 25 ? 10 : 12); if (!hit) { c.haz = null; return [`Hazard roll ${r}: the road is clear.`]; } const k = d(20), h = (city ? CITY : ROADS).find(x => k <= x[0]); c.haz = { t: h[1], f: h[2] }; return [`Hazard roll ${r}. ${h[1]}. Every car that reaches it makes a driving check.`]; }
  function next(c) {
    const out = []; c.list.forEach((v, i) => { const sp = v.speed || 0; v.at = (v.at || 0) + (v.dir || 1) * sp; if (v.dead) return; const half = Math.floor(v.top / 2);
      if (v.slide) { v.slide--; v.speed = Math.max(0, sp - 7); out.push(`${c.name(i)}: slides, down to ${v.speed}.${v.slide ? '' : ' The driver has control again.'}`); } else if (v.stall && sp) { v.speed = Math.max(0, sp - 3); out.push(`${c.name(i)}: coasts down to ${v.speed}.`); } else if (v.flats) { if (sp > half) { v.speed = Math.max(half, sp - 7); out.push(`${c.name(i)}: slows to ${v.speed} on a flat.`); } if (v.speed) { const w = c.own(i), r = roll([{ name: 'Reflex', i: w.reflex, attr: true }, { name: 'COMBAT', i: w.combat }, { name: 'Handling', i: v.hand }], c.wild); out.push(`${c.name(i)}: flat tire check ${r.total} against ${c.need}, ${r.total >= c.need ? 'made' : 'failed'}.`); if (r.total < c.need) out.push(crash(c, i)); } } });
    c.round++; c.haz = null; return out;
  }
  /* ---- equipment and prices (pp. 43-59) ---- */
  const GEAR = {}; const g = (n, t) => { GEAR[n] = t.split(';').map(z => { const j = z.lastIndexOf(':'); return { name: z.slice(0, j).trim(), cost: +z.slice(j + 1) }; }); };
  g('Animals', 'Cyborg beetle or rodent:1000;Dog, drug-sniffing:10000;Falcon or eagle:10000;Pigeon, homing:100;Rabbit, domestic:10;Vulture:200');
  g('Anti-surveillance', 'Bug detector:400;Camouflage face paint:1;Cellular jammer:400;Color contact lenses:350;Combustible notebook:230;False identity contact lenses:350;Flash paper, ream:230;Ghillie suit:50;Sound-dampening foam:2500;Rear-view sunglasses:100;Water-soluble paper, ream:115');
  g('Communication', 'Augmented reality glasses:2000;Citizen band radio:250;Comlink with earbud:1000;Decoder ring:1;Ham radio, portable:500;Ham radio, base:4000;Invisible ink pen:10;Mechanical typewriter:250;One-time pads:5;Satellite phone:2500;Swimming headphones:390');
  g('Concealment', 'Bar of soap:25;Board game:30;Book safe:15;Brass button:35;Brick dead drop:20;Cigarette lighter:30;Cloth suitcase:25;Dead drop spike:15;Diversion can:20;Escape pen:15;Fake rock:50;Flying boot:10;Hollow coin:25;Hollow steel bolt:27;Playing cards:10;Shoe heel:20;Shoe lace:25;Silk map:20;Skeleton key:15;Smoking pipe:20;Soda can dead drop:10;Toothpaste tube:15;Tree limb dead drop:5');
  g('Drones and anti-drone', 'Albatross drone:50000;Bat drone:40000;Black hornet drone:30000;Bumblebee or dragonfly drone:20000;Butterfly drone:10000;Ductwork drone:15000;Hummingbird drone:20000;Mosquito drone:25000;Raven drone:30000;Roach drone:35000;Scarab drone:40000;Swarm drone, each:10000;Switchblade drone:20000;Triphibian drone:1500;Vampire bat drone:35000;Vulture drone:50000;Micro air vehicle:40000;Anti-drone camouflage:10000;Anti-drone jammer:10000;Anti-drone microphones:15000;Anti-drone net launcher:10000');
  g('Less than lethal', 'Amplified sound weapon:2500;Dart ammunition, each:5;Exploding cigar:15;Infrasonic weapon:2500;Malodor:350;Neoprene slug:5;Paint gun:55;Pepperball:1;Rubber buckshot:20;Slippery fluid:2500;Sticky foam:2500;Thermal beam weapon:2000;Ultrasonic weapon:2500');
  g('Medical', 'Colored contact lens:50;Death-simulating drug, dose:100;Pressure pad bandage:5;Tourniquet:10;VitaGel, dose:100;XRHS wound sealant, dose:200');
  g('Surveillance', 'Binoculars:1300;Bionic ear:500;DNA capture pen:20;Fountain pen camera:300;Full body scanner:50000;Iris recognition system:100000;Key logger:45;Laser microphone:200;Peephole reverser:75;Pen document scanner:200;Screw camera:10;Smoke detector camera:15;Spy dust:15;Tree stump bug:100;Water cooler sensor:150');
  g('Underwater', 'Breathing device:11000;H&K P11 underwater pistol:5000;TOZ SPP-1 underwater pistol:3000;Tula ASM-DT rifle:8000;Tula ADS assault rifle:12000;Powerhead:150;Multi-environment ammunition, 20:225;Diver propulsion vehicle:6000');
  g('Vehicle devices', 'Bumper beeper:75;Field strength meter:200;GPS tracker:150;GPS tracker launcher:100;Night goggles:250;Off-road vehicle:100000;Reflective sticker:5');
  g('Special weaponry', 'Camera pistol:245;CornerShot:450;Fake lump of coal:10;Fingerprint-locked trigger:550;Laser sight:200;Pen with window punch:10;Revolver without a barrel:200;Safety slug:5;Seashell bomb:25;Shellfish toxin:250;Slow death special:100;Spud silencer:1');
  g('Miscellaneous', '3D printer:2000;Flash roll:100;Footprint shoes:20;Gecko gloves:1000;Handcuff key zipper pull:15;Lie box:240;Lifts:50;Lockpick set:50;Pocket litter:50;RANGE-R:6000;Safecracker tools:500;USB killer:500;Wing suit:2500');
  const money = n => { const got = (n.savings || 0) + sum(n.log.map(x => x.money || 0)), out = sum([...n.arms, ...n.gear, ...n.cars].map(x => (x.cost || 0) * (x.qty ?? 1))); return { got, out, left: got - out }; };
  const warn = n => { const w = [], a = attrs(n); if (n.skills.length < slots(n)) w.push(['skill', `${slots(n) - n.skills.length} specialized skill${slots(n) - n.skills.length > 1 ? 's' : ''} still to choose.`]); if (points(n).left < 0) w.push(['skill', `${-points(n).left} more mission points are needed for this.`]); if (n.styles.length && !n.skills.some(s => s.k === 'Hand to hand combat')) w.push(['style', 'Fighting styles need the hand to hand combat skill.']); if (n.styles.some(s => s.name === 'Limalama') && a.pulse < 3) w.push(['style', 'Limalama needs a Pulse of d8 or better.']); if (n.styles.some(s => s.name === 'Jailhouse rock') && n.back !== 'Criminal') w.push(['style', 'Jailhouse rock needs a criminal background.']); return w; };
  const need = n => Math.min(20, 13 + Math.floor((n.tension || 0) / 3));
  /* steps a tradecraft die goes up for a skill or one of its proficiencies */
  const level = (n, k, p) => { const s = n.skills.find(z => z.k === k); return !s ? 0 : s.at ? s.at - (trades(n)[SKILLS[k].t] || 0) : p ? (s.up || {})[p] || 1 : (s.up || {})['*'] || 1; };
  const DECIDE = [['Heroic, no die', 0], ['Extraordinary, d4', 1], ['Challenging, d6', 2], ['Difficult, d8', 3], ['Moderate, d10', 4], ['Easy, d12', 5]], HELP = [0, 1, 2, 3, 4, 5];
  const NWO = { d, LADDER, STEP, step, die, size, odds, spread, chance, beats, toss, roll, faces, amount, ATT, TRADE, SETS, base, attrs, trades, SKILLS, STYLES, BACK, IMP, TONGUES, FLUENT, tongueDie, languages, blank, d100, slots, points, clearPts, clearance, repPts, repStep, repName, REP, SALARY, BONUS, TEAM, AWARDS, HP, hpMax, hpLeft, pulseNow, live, moves, AP, knockout, ARMS, GROUPS, arm, info, BANDS, bandOf, ARMOR, DEFEND, shot, bullets, brawl, tool, BLAST, POWER, blast, CARS, car, mph, PROF, MOVES, SPECIAL, plan, crash, act, hazard, next, GEAR, money, warn, need, level, DECIDE, HELP };
  globalThis.NWO = NWO; if (typeof module !== 'undefined') module.exports = NWO;
})();
