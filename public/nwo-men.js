/* New World Order henchmen and NPCs. The book's own characters are from pp. 102-108. It gives no dice for guards and the like, so those types are ours. */
(() => {
  const N = globalThis.NWO || require('./nwo.js'), MEN = {}, MW = 'Marksmanship and weaponry', H2 = 'Hand to hand combat', one = l => l[N.d(l.length) - 1];
  const skills = t => t ? t.split(', ').map(s => { const [k, p] = s.split(':'), up = {}; if (p) for (const q of p.split('+')) { const [n, v] = q.split('='); up[n] = +v; } return { k, ...(p ? { up } : {}) }; }) : [];
  /* key|name|nerve suave pulse intellect reflex|best two|tradecraft known|skills|weapons|armor, chance */
  const add = (group, t) => { for (const l of t.trim().split('\n')) { const [k, name, dice, top, know, sk, arms, armor] = l.trim().split('|'); MEN['n-' + k] = { name, group, dice: dice.split(' ').map(z => N.STEP[z]), top: top.split(' '), know: know ? know.split(' ') : [], skills: skills(sk), arms: arms ? arms.split(';') : [''], armor: armor ? armor.split(',') : null }; } };
  add('Muscle', `guard|Guard|6 6 8 6 6|pulse reflex|COMBAT HUMINT|${MW}|Glock 17;Ruger LCR;Uzi|Type II-A,50
    thug|Thug|6 4 8 4 6|pulse reflex|COMBAT|${H2}|Knife;Brass knuckles;Baton;Ruger LCR|
    heavy|Enforcer|8 6 10 6 8|pulse reflex|COMBAT|${H2}:*=2, ${MW}|Desert Eagle;Smith & Wesson 686;Blackjack or sap|Type II-A,40
    soldier|Soldier|8 6 8 6 8|reflex pulse|COMBAT|Paramilitary, ${MW}:Long guns=2, Guerrilla tactics|AK-47;AR-15 / M16|Type III,60
    sniper|Sniper|10 6 6 8 8|reflex nerve|COMBAT|${MW}:Long guns=2+Sniper=2, Guerrilla tactics|Dragunov;Remington Model 700;Barrett M82|
    body|Bodyguard|10 6 10 6 10|reflex pulse|COMBAT HUMINT|${MW}:Handguns=2, ${H2}, Driving|Glock 17;Uzi|Type II-A,80
    fist|Martial artist|8 6 10 6 10|reflex pulse|COMBAT|${H2}:*=2|;Nunchuka;Sword;Bo staff|`);
  add('Operatives', `spy|Enemy agent|8 8 8 8 8|reflex nerve|SIGINT HUMINT TECH COMBAT|Deception, Physical surveillance, Black bag ops, ${MW}|Walther P22;Glock 17|
    killer|Assassin|10 8 8 8 10|reflex nerve|SIGINT HUMINT TECH COMBAT|Black bag ops:Lockpicking=2, Deception, ${H2}, ${MW}:Handguns=2|Walther P22;Garrote;Stiletto|
    watch|Lookout|6 6 6 8 6|intellect reflex|HUMINT SIGINT|Physical surveillance:Stakeout=2, Electronic surveillance||
    driver|Getaway driver|8 6 6 6 10|reflex nerve|COMBAT|Driving:Cars=2|Ruger LCR;|
    pilot|Pilot|8 6 6 8 8|reflex intellect|TECH COMBAT|Pilot aircraft:Helicopter=2|Ruger LCR;|
    bomber|Bomb maker|8 4 6 8 6|intellect nerve|COMBAT TECH|Explosives:Improvised explosives=2|Fragmentation grenade;Ruger LCR|`);
  add('Specialists', `hack|Computer expert|6 4 4 10 6|intellect nerve|TECH SIGINT|Hacking:Security cracking=2, Cryptography||
    tech|Technician|6 6 6 8 6|intellect reflex|TECH|Electronic surveillance||
    sci|Scientist|6 6 6 10 6|intellect nerve|TECH|Forensics||
    doc|Doctor|8 6 6 10 6|intellect nerve|TECH COMBAT|First aid:Paramedic=2||
    inter|Interrogator|10 8 6 8 6|nerve suave|HUMINT|Interrogation:Direct questioning=2+Intimidation=2, Soft skills|Walther P22;|`);
  add('Leaders', `boss|Mastermind|10 10 6 12 6|intellect suave|SIGINT HUMINT TECH COMBAT|Soft skills:Negotiation=2, Psyops, Deception|Smith & Wesson Model 29;Cane, sword|Type I,50
    right|Right-hand man|8 8 8 8 8|reflex nerve|COMBAT HUMINT|${MW}:Handguns=2, ${H2}, Interrogation:Intimidation=2|Glock 17;Smith & Wesson 686|Type II-A,60`);
  add('Bystanders and staff', `civ|Civilian|6 6 6 6 6|suave intellect||||
    clerk|Office worker|6 6 6 8 6|intellect suave||||
    staff|Household staff|6 8 6 6 6|suave pulse||||`);
  /* key|name|nerve suave pulse intellect reflex|humint sigint tech combat|clearance|reputation|background|languages|skills|styles|weapon|flaw */
  const BOOK = 'Characters from the book';
  for (const l of `sales|Salesperson|8 10 8 10 8|8 10 6 8|4|6|Actor|Mandarin d6, Cantonese d4, English d12, Russian d4|Asset handling, Analysis, Deception, Interrogation, Paramilitary, Soft skills||Ruger LCR|Megalomania
    lamp|Lamplighter|12 6 6 12 6|10 8 6 6|6|4|Computer specialist|English d12, Arabic d8, Portuguese d6, French d4|Asset handling, Exfiltration and infiltration, Driving, Interrogation, Street delivery, Soft skills|||Fear of snakes
    shoe|Shoemaker|10 6 6 6 6|8 6 10 6|6|4|Art or antiquities dealer|English d12, Hindi d8, Russian d4, Spanish d6|Analysis, Deception, Illusion and sleight of hand, Forensics, Forgery|||
    mech|Mechanic|6 10 6 10 6|8 8 8 6|6|6|Lawyer|Chinese d12, English d8, Hindi d6, Russian d4|Driving, Electronic communications, Electronic surveillance, Forgery, Soft skills|||
    wet|Technician|6 6 10 6 10|8 8 8 10|4|-4|Military|Russian d12, Spanish d4, German d8, English d6|Black bag ops, Driving, Explosives, Guerrilla tactics, Paramilitary|||
    inq|Inquisitor|6 12 12 6 12|10 10 6 8|6|4|Scientist|English d12, Russian d12, Spanish d4, Arabic d4|Deception, First aid, Forensics, Interrogation, Psyops|||
    wrang|Wrangler|8 6 6 8 6|6 8 10 6|6|4|Architect|English d12, Spanish d10, German d4, Japanese d4|Electronic communications, Electronic surveillance, Forgery, Hacking, Psyops, Physical surveillance, Soft skills|||Fear of small spaces
    merch|Merchant|12 12 6 6 6|8 8 8 6|8|4|Art or antiquities dealer|Arabic d12, English d12, Portuguese d6, French d6|Climbing, Driving, Forensics, Forgery, Illusion and sleight of hand|||
    ronin|Ronin|6 6 6 8 6|10 8 8 6|8|6|Athlete|Mandarin d8, English d12, Hindi d8, Russian d8, Spanish d6, German d8, Japanese d8, Arabic d8, Bengali d8, Portuguese d6|Black bag ops, Deception, Guerrilla tactics, ${H2}, ${MW}, Pilot aircraft, Survival|Krav Maga=2||Fear of flying
    spot|Spotter|6 6 6 8 6|10 8 8 6|8|6|Clergy|English d12, Russian d4, Spanish d8, Arabic d6|Asset handling:Asset assessment=2+Cold approach=2, Deception, First aid, Forgery, Soft skills|||
    jan|Janitor|6 8 6 12 6|6 8 10 6|6|0|Police|English d12, Arabic d6, Portuguese d8, French d8|Analysis, Electronic surveillance, Exfiltration and infiltration, Guerrilla tactics, ${MW}|||
    nanny|Nanny|12 6 12 6 12|6 8 8 12|4|6|Military|English d12, Hindi d10, Russian d10|Black bag ops, Climbing, Driving, Exfiltration and infiltration, Explosives, Guerrilla tactics, ${H2}|Taekwondo=3||Fear of public speaking
    ferret|Ferret|6 6 6 8 6|6 10 10 8|6|4|Engineer|English d12, Spanish d8, Japanese d10|Black bag ops, Cryptography, Electronic surveillance:Bugging=3+Communications security=2, Forensics, Hacking|||
    mother|Mother|6 10 6 6 6|8 8 8 8|8|6|Detective|English d12, Spanish d8, Portuguese d6, French d8|Asset handling:Asset recruitment=3, Analysis, First aid, Psyops, Street delivery|||
    sand|Sandbagger|6 6 8 6 10|10 8 6 10|8|-4|Hunter or ranger|Cantonese d8, English d12, Hindi d8, Russian d6|Climbing:Mountaineering=2, Black bag ops, Deception, Guerrilla tactics, Survival|||
    street|Street person|6 8 6 8 6|10 8 6 6|8|4|Magician|English d12, Russian d8, German d8|Asset handling, Forgery, Illusion and sleight of hand, Soft skills, Street delivery|||
    priv|Privateer|8 6 6 8 6|6 10 8 6|8|4|Sailor or ship captain|English d12, Russian d8, German d8, Arabic d8|Deception, First aid, Guerrilla tactics, ${H2}, Pilot watercraft|Dambe=2||
    arms|Arms dealer|8 8 6 8 8|8 10 8 8|8|4|Criminal|English d12, Russian d10, Arabic d8|Deception, Driving, Explosives, ${MW}, Soft skills|||
    narc|Narc|6 4 6 6 6|8 8 6 10|8|4|Criminal|English d10, Russian d12, German d8, Arabic d6|First aid, Forensics, Interrogation:Drug-assisted interrogation=2, Pilot aircraft, Parachuting|||
    hacker|Hacker|8 6 6 10 6|6 10 10 6|8|4|Computer specialist|English d12, Russian d12, Chinese d10|Analysis, Cryptography, Electronic communications, Explosives, Forgery, Hacking:Botnets=2+Device cloning=2, Illusion and sleight of hand, ${MW}|||Non-swimmer
    ward|Ward|8 8 6 8 6|10 8 6 8|8|4|Criminal|English d12, Russian d8, German d6, Arabic d8|Black bag ops, Deception, Exfiltration and infiltration, Interrogation, Street delivery|||
    choir|Choir boy|10 10 6 8 6|10 8 8 6|8|4|Criminal|English d12, Russian d8, Arabic d8|Climbing, Driving, Explosives, Forgery, Physical surveillance|||May not carry a weapon`.split('\n')) {
    const [k, name, dice, tr, clear, rep, back, langs, sk, st, arm, flaw] = l.trim().split('|'), t = tr.split(' ').map(z => N.STEP[z]);
    MEN['b-' + k] = { name, group: BOOK, dice: dice.split(' ').map(z => N.STEP[z]), tr: { HUMINT: t[0], SIGINT: t[1], TECH: t[2], COMBAT: t[3] }, clear: 'd' + clear, rep: rep === '0' ? '0' : rep.replace(/^(-?)/, (z, m) => m ? '\u2212d' : 'd'), back, langs, skills: skills(sk), styles: st ? st.split(',').map(z => { const [n, i] = z.split('='); return { name: n, i: +i }; }) : [], arms: arm ? [arm] : k === 'choir' ? [''] : ['Walther P22', 'Glock 17', 'Ruger LCR'], flaw: flaw || '' };
  }
  MEN['n-named'] = { name: 'Named character', group: 'Named characters', dice: [1, 1, 1, 1, 1], top: [], know: [], skills: [], arms: [''], armor: null, hide: true };
  const LEVELS = ['Ordinary', 'Seasoned', 'Elite'], KEYS = N.ATT.map(z => z[0]), FROM = { SIGINT: a => a.intellect, HUMINT: a => Math.max(a.suave, a.nerve), TECH: a => a.intellect, COMBAT: a => a.reflex }, clone = o => JSON.parse(JSON.stringify(o));
  function recruit(type, lv, weapon, fit, name) {
    const T = MEN[type], m = { id: 'w' + Date.now().toString(36) + N.d(1e6).toString(36), type, name, lv: T.tr ? 0 : lv, hurt: 0, temp: 0 }, sway = [-1, 0, 0, 1]; m.a = {};
    KEYS.forEach((k, i) => { const top = T.top?.includes(k); m.a[k] = T.tr ? T.dice[i] : Math.min(5, Math.max(1, (fit ? T.dice[i] + (top ? Math.max(0, one(sway)) : one(sway)) : Math.ceil(N.d100() / 20)) + (top ? m.lv : 0))); });
    if (T.tr) m.tr = { ...T.tr }; else { m.tr = { SIGINT: 0, HUMINT: 0, TECH: 0, COMBAT: 0 }; for (const k of T.know) m.tr[k] = FROM[k](m.a); if (T.know.length === 4) { const w = one(['SIGINT', 'HUMINT', 'TECH']); m.tr[w] = [0, 1, 1, 1, 2, 2][m.tr[w]]; } }
    m.weapon = weapon === 'random' ? one(T.arms) : weapon; const G = { hand: 'Handguns', long: 'Long guns' }[(N.ARMS[m.weapon] || {}).gun];
    m.skills = clone(T.skills); if (m.lv) for (const s of m.skills) { const p = N.SKILLS[s.k].p, ks = s.up ? Object.keys(s.up) : s.k === MW ? [G || '*'] : p.length ? [one(p)] : ['*']; s.up = s.up || {}; for (const k of ks) s.up[k] = Math.min(5, (s.up[k] || 1) + m.lv); }
    m.styles = clone(T.styles || []); if (type === 'n-fist') m.styles = [{ name: one(['Karate', 'Muay Thai', 'Krav Maga', 'Taekwondo', 'Judo', 'Boxing', 'Capoeira']), i: Math.min(5, 2 + m.lv) }];
    m.left = (N.ARMS[m.weapon] || {}).cap || 0; m.armor = T.armor && N.d100() <= +T.armor[1] ? T.armor[0] : ''; return m;
  }
  /* the shape the combat calculator and dice read */
  const person = m => ({ fixed: m.a, tr: m.tr, ups: {}, skills: m.skills, styles: m.styles || [], armor: m.armor, hurt: m.hurt || 0, temp: m.temp || 0, arms: m.weapon ? [{ k: m.weapon, name: m.weapon, left: m.left || 0, spare: 0 }] : [], tension: 0, imp: '', log: [] });
  const skillText = m => m.skills.map(s => { if (s.at) return `${s.k} ${N.die(s.at)}`; const t = N.SKILLS[s.k].t, up = Object.entries(s.up || {}).filter(z => z[1] > 1), at = p => N.die(N.step(m.tr[t], p)); return `${s.k} ${at((s.up || {})['*'] || 1)}${up.filter(z => z[0] !== '*').length ? ` (${up.filter(z => z[0] !== '*').map(([p, v]) => `${p} ${at(v)}`).join(', ')})` : ''}`; }).concat((m.styles || []).map(s => `${s.name} ${N.die(s.i)}`)).join(', ');
  Object.assign(N, { MEN, LEVELS, BOOKMEN: BOOK, recruit, person, skillText }); if (typeof module !== 'undefined') module.exports = N;
})();
