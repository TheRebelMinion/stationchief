/* Rules for the original edition: dice, tables and formulas only, no screen code.
   Every table was read from the rulebook pages; page numbers are noted beside each. */
(function (root) {
  const d = n => Math.floor(Math.random() * n) + 1;
  const d10 = () => d(10), d100 = () => d(100);
  const round = x => Math.floor(x + 0.5);              // p.5: nearest whole number, .5 goes up
  const band = (table, v) => table.find(r => v <= r[0]);

  // p.5 primary traits
  const PRIMARY = [['ps', 'Physical strength'], ['ch', 'Charm'], ['wi', 'Willpower'], ['co', 'Courage'], ['kn', 'Knowledge'], ['cd', 'Coordination']];
  const BONUS = [[25, 25], [50, 15], [70, 10], [90, 5], [100, 0]];
  const bonus = roll => band(BONUS, roll)[1];

  // p.5 secondary and tertiary traits
  function traits(rolls, isPlayer, imp, lost) {         // imp: points bought with experience; lost: temporary or permanent losses
    const t = {};
    for (const [k] of PRIMARY) t[k] = rolls[k] + (isPlayer ? bonus(rolls[k]) : 0) + ((imp || {})[k] || 0) - ((lost || {})[k] || 0);
    t.offense = round((t.cd + t.co) / 2);
    t.deception = round((t.co + t.ch) / 2);
    t.evasion = round((t.ch + t.cd) / 2);
    t.deactivation = round((t.kn + t.cd) / 2);
    t.life = round((t.ps + t.wi) / 10);
    t.movement = t.ps + t.wi + t.cd;
    t.hth = t.evasion + t.ps;
    t.wrestling = t.offense + t.ps;
    t.surprise = t.deception + t.evasion;
    return t;
  }
  const DERIVED = [
    ['offense', 'Offense', 'Coordination and courage, averaged'],
    ['deception', 'Deception', 'Courage and charm, averaged'],
    ['evasion', 'Evasion', 'Charm and coordination, averaged'],
    ['deactivation', 'Deactivation', 'Knowledge and coordination, averaged'],
    ['hth', 'Hand-to-hand', 'Evasion plus strength'],
    ['wrestling', 'Wrestling', 'Offense plus strength'],
    ['surprise', 'Surprise', 'Deception plus evasion'],
    ['movement', 'Movement', 'Strength, willpower and coordination']];

  // p.5-6 height, age, glasses
  const TABLE_I = [[1, -8], [2, -7], [3, -6], [4, -5], [6, -4], [8, -3], [10, -2]];
  const TABLE_II = [[3, 3], [6, 4], [8, 5], [9, 6], [10, 7]];
  function height(sex, a, b) {
    const base = sex === 'f' ? 65 : 70;
    const ch = a === 1 ? band(TABLE_I, b)[1] : a <= 3 ? -1 : a <= 5 ? 0 : a <= 7 ? 1 : a <= 9 ? 2 : band(TABLE_II, b)[1];
    const n = base + ch;
    return { inches: n, text: Math.floor(n / 12) + '\u2032 ' + (n % 12) + '\u2033' };
  }
  const age = dice => 12 + dice[0] + dice[1] + dice[2];
  const withoutGlasses = (cd, pct) => round(cd - cd * pct / 100);

  // p.7 areas of knowledge, two percent each from 01
  const AREAS = ['Agriculture', 'Animal Science', 'Architecture', 'Arts & Crafts', 'Astronomy/Space Science', 'Biology/Biochemistry', 'Botany', 'Chemistry', 'Computer Science', 'Ecology/Earth Sciences', 'Economics/Finance', 'Education/Indoctrination', 'Engineering, Aeronautical', 'Engineering, Construction/Civil', 'Engineering, Electrical', 'Engineering, Hydraulic', 'Engineering, Industrial', 'Engineering, Mechanical', 'Engineering, Transportation', 'Fine Arts', 'Geography', 'Geology', 'Home Economics', 'Law', 'Literature', 'Mathematics/Accounting', 'Medicine/Physiology', 'Metallurgy', 'Military Science/Weaponry', 'Photography', 'Physical Education', 'Physics', 'Political Science/Ideology', 'Psychology', 'Religion', 'Social Sciences', 'World History/Current Affairs'];
  const areaFor = roll => roll >= 75 ? null : AREAS[Math.ceil(roll / 2) - 1];
  const areaCount = kn => Math.ceil(kn / 10);
  const areaScore = roll => roll + (roll <= 20 ? 50 : 30);
  const otherAreas = kn => Math.ceil(kn / 2);
  function rollArea(taken, co) {                         // co: use the Companion's longer list
    const list = co ? R.CO.AREAS : AREAS;
    for (;;) {
      const a = (co ? R.CO.areaFor : areaFor)(d100());
      if (a === null) {                                // 75-00: the player chooses; start on a free one
        const free = list.filter(x => !taken.includes(x));
        return { area: free[d(free.length) - 1], roll: d100(), choice: true };
      }
      if (!taken.includes(a)) return { area: a, roll: d100(), choice: false };
    }
  }

  // p.6 languages
  const languageCount = kn => Math.ceil(kn / 25);
  const nativeScore = dice => 70 + dice[0] + dice[1] + dice[2];
  const languageScore = (roll, native) => Math.min(Math.max(roll, 40), native);

  // p.7-8 bureaus
  const BUREAUS = {
    inv: { name: 'Investigation', section: 'Section 2', xp: [0, 2000, 4000, 6000, 8000, 10000, 12000, 14000, 17000, 20000], rank: ['Informer', 'Scout', 'Tail', 'Examiner', 'Interrogator', 'Shadow', 'Sleuth', 'Inspector', 'Spy', 'Investigator'] },
    con: { name: 'Confiscation', section: 'Section 3', xp: [0, 400, 1200, 2400, 4000, 6000, 8000, 11000, 15000, 20000], rank: ['Shoplifter', 'Pilferer', 'Swindler', 'Crook', 'Burglar', 'Second-story man', 'Thief', 'Con man', 'Purloiner', 'Confiscator'] },
    ass: { name: 'Assassination', section: 'Section 00', xp: [0, 500, 1500, 3000, 5000, 7500, 10000, 13000, 16000, 20000], rank: ['Punk', 'Thug', 'Ruffian', 'Hood', 'Muscleman', 'Killer', 'Torpedo', 'Hit man', 'Mechanic', 'Assassin'] }
  };
  function level(bureau, xp) {
    const b = BUREAUS[bureau];
    if (xp >= 20000) {
      const n = 10 + Math.floor((xp - 20000) / 10000);
      return { level: n, rank: b.rank[9], next: 20000 + (n - 9) * 10000 };
    }
    let i = 0; while (i < 9 && xp >= b.xp[i + 1]) i++;
    return { level: i + 1, rank: b.rank[i], next: b.xp[i + 1] };
  }

  // p.10-11 movement and encumbrance
  const MOVES = ['Crawling', 'Walking', 'Running', 'Running and dodging', 'Wading', 'Swimming'];
  const RATES = [[120, 'Weakling', [5, 20, 60, 35, 5, 10]], [220, 'Average', [10, 25, 75, 40, 10, 15]], [300, 'Strong', [15, 30, 90, 45, 15, 20]], [Infinity, 'Super', [20, 35, 105, 50, 20, 25]]];
  function movement(mv, ps, lb) {
    const r = band(RATES, mv);
    const load = lb > ps ? ['Over the limit', 0] : lb <= 10 ? ['Unencumbered', 1] : lb >= ps / 2 ? ['Heavily encumbered', 1 / 4] : ['Encumbered', 1 / 2];
    return { fitness: r[1], load: load[0], factor: load[1], feet: r[2].map((f, i) => ({ how: MOVES[i], ft: f * load[1] })) };
  }

  // p.8-9, 11 equipment: name, low lb, high lb, dollars, note
  const G = {
    'General outfitting': [['Attache case, empty', 3, 3, 10], ['Backpack, waterproof', 2, 2, 30], ['Belt', 0, 0, 5], ['Boots', 2, 2, 30], ['Cane', 1, 1, 10], ['Casual outfit', 1, 3, 50], ['Coat, heavy', 2, 3, 70], ['Flashlight', .5, 2, 5], ['Formal outfit', 2, 4, 200], ['Gloves', 0, 0, 10], ['Goggles', .5, .5, 5], ['Hat', 0, 0, 20], ['Jacket', 3, 3, 30], ['Jacket, leather', 3, 4, 70], ['Jumpsuit', 1, 3, 30], ['Money belt', 0, 0, 10], ['Notebook, locked', .5, 2, 10], ['Overcoat', 2, 3, 50], ['Purse, empty', 1, 3, 10], ['Scarf', 0, 0, 5], ['Shoes', 1, 2, 30], ['Shoes, athletic', 1, 1, 25], ['Ski suit', 2, 4, 60], ['Socks/stockings', 0, 0, 2], ['Suit, functional', 2, 3, 100], ['Suitcase, empty', 10, 10, 50], ['Sweater', 1, 1, 20], ['Swim suit', 0, 0, 3], ['Tackle box', 2, 7, 10], ['Umbrella', 1, 1, 10], ['Underwear', 0, 0, 1], ['Work clothes', 1, 3, 30]],
    'Tools of the trade': [['Binoculars', 1.5, 1.5, 50], ['Bulletproof vest', 4, 6, 175], ['Bulletproof shield and helmet', 5, 5, 150], ['Camera, 35mm', 1, 1, 200], ['Chain, 10 ft', 8, 8, 4], ['Crampons/climbing irons', 2, 2, 15], ['Handcuffs', .5, .5, 10], ['Infrared mini-camera', .5, .5, 900], ['Lockpick set', 0, 0, 125], ['Lockpick set, electronic', 1, 1, 500], ['Makeup kit', 5, 10, 35], ['Metal detector', 5, 8, 500], ['Parachute', 8, 12, 200], ['Photographic film', 0, 0, 3], ['Piano wire, 10 ft', 0, 0, 3], ['Radioactive trace powder and geiger counter', 4, 4, 600, 'Tracks within 25 feet'], ['Rope, 10 ft', 2, 2, 2], ['Rubber gloves', 0, 0, 10], ['Scuba gear', 15, 25, 250], ['Snow skis and poles', 5, 8, 200], ['Special costumes', 0, 0, 125], ['Steel cable, 10 ft', 4, 6, 4], ['Telescope, tripod mount', 5, 15, 100], ['Torch, metal-cutting', 20, 35, 200], ['Wet suit', 5, 10, 100], ['Wire, electrical, 10 ft', 1, 1, 1]],
    'Weapons and accessories': [['Billy club', 1.5, 1.5, 10], ['Brass knuckles', .5, .5, 3], ['Dart', 0, 0, 1], ['Holster', .5, .5, 5], ['Knife, hunting', .5, .5, 5], ['Magazine, assault rifle', .5, .5, 3], ['Magazine, carbine', .5, .5, 3], ['Magazine, pistol', .5, .5, 2], ['Magazine, shotgun', 1, 1, 3], ['Magazine, submachine gun', 1, 1, 6], ['Magazine, Thompson drum (50 shot)', 1, 1, 7], ['Silencer, fitted', .5, .5, 50], ['Sling, shoulder or rifle', .5, .5, 3], ['Stiletto', .5, .5, 25], ['Switchblade', .5, .5, 20], ['Telescopic sight, 4x', 1, 1, 50], ['Telescopic sight, 6x', 1, 1, 100]],
    'Special weapons': [['Air gun (pellet)', 2, 2, 50], ['Anesthetic', 0, 0, 2], ['Boomerang', 1, 1, 5], ['Dart gun', 2, 3, 250], ['Dynamite, 1 stick', .5, .5, 10], ['Fusing cord', 10, 10, 1], ['Earphones (vs. sonic traps)', .5, .5, 100], ['Gas mask', 2, 2, 15], ['Hand grenade', 1, 2, 20], ['Hypodermic needle and syringe', 0, 0, 1], ['Light intensifier goggles', 2, 2, 200, 'Bright light blinds the wearer for 5 minutes'], ['Plastic explosive', 1, 1, 50, 'Listed as $50 and up'], ['Plunger detonator', 8, 8, 10], ['Radio detonator', 1, 1, 50], ['Sabre/foil', 2, 5, 40], ['Sleeping gas capsule', 0, 0, 5], ['Smoke bomb capsule', 0, 0, 10], ['Speargun', 2, 3, 100], ['Sword cane', 3, 3, 50], ['Thermite bomb', 1, 1, 30], ['Timer detonator', 1, 1, 10], ['Truth serum', 0, 0, 10]],
    'Communications': [['All-wave radio (receiver and scanner)', 10, 10, 10000, 'No range limit with the right antenna'], ['Hidden transmit mike', 0, 0, 40, 'Plus the cost of the item hiding it; receiver within 1 mile'], ['Miniature tape recorder', 1, 1, 25], ['Miniature radio transceiver in fountain pen', 0, 0, 100, 'Range 5 miles city, 20 rural'], ['Parabolic mike (long distance)', 2, 5, 350, 'Hears up to half a mile'], ['Radio receiver', 10, 10, 200, 'No range limit with the right antenna'], ['Telephone oscillograph', 10, 20, 500, 'Needs a recording of the dialing'], ['Telephone scrambler', 1, 1, 250], ['Telephone tap, transmitted', .5, .5, 50, 'Range 5 miles city, 20 rural'], ['Trail bug and direction finder', 10, 10, 900, 'Range 5 miles city, 20 rural'], ['Transmitter locater', 100, 150, 9000, 'Range 5 miles city, 20 rural'], ['Walkie-talkie', 1, 1, 25, 'Range 1 mile, half that in a city'], ['Wired mike (probe, drop or contact)', .5, .5, 20]],
    'Ammunition, box of 50': [],
    'Vehicles': [['Domestic 4-passenger car', 6000, 110], ['Sportscar (2-passenger)', 10000, 155], ['Limousine', 15000, 115], ['Jeep (4-wheel drive)', 7500, 65], ['Snowmobile', 2000, 65], ['Bicycle', 125, 35], ['Motorcycle', 1500, 100], ['Van', 6000, 90], ['Motor home', 25000, 85], ['Pickup truck', 7000, 95], ['Truck', 10000, 75], ['Semi-trailer truck', 60000, 85], ['Canoe', 150, 15], ['Rubber raft (paddled)', 200, 5], ['Rowboat', 300, 12], ['Speedboat', 9000, 65], ['Yacht', 75000, 55], ['Hydrofoil', 25000, 90], ['Mini-submarine', 50000, 50], ['Helicopter, 2 seats', 30000, 120], ['Light twin-prop plane, 2 seats', 20000, 190], ['Small jet, 6 seats', 250000, 500], ['Amphibious airplane, 2 seats', 25000, 170], ['Cargo plane', 150000, 170], ['Hang glider with tow rope', 2000, 65]].map(v => [v[0], 0, 0, v[1], 'Top speed ' + v[2] + ' mph'])
  };
  // p.21-23 weapons chart. Columns: accuracy (PWV); range modifiers point blank, short, medium, long (null = cannot be used);
  // speed; rate; ammo; cost; deception change (null = cannot be concealed); hand-to-hand value; pounds
  const X = null, NC = null;
  const CHART = {
    'Pistols': [
      ['.22 ball point pen, 1-shot', 14, 0, -50, X, X, 'A', '1', '1', 140, 0, 2, .25], ['.22 small frame, swing-out revolver', 23, 0, -40, -145, X, 'F', '1', '6', 300, -2, 4, .75], ['.22 double-action self-load', 23, 0, -45, -145, X, 'F', '1', '8', 325, -2, 4, .75], ['.22 pocket self-load Beretta', 35, 0, -50, -150, X, 'VF', '1', '6', 350, -2, 4, .5],
      ['9mm FN Browning High-Powered self-load', 47, 0, -50, -150, X, 'VF', '1', '13', 375, -4, 4, 2], ['9mm P-08 Luger self-load', 47, 0, -55, -145, X, 'VF', '1', '8', 350, -4, 4, 2], ['9mm Walther P-38 short-barrel self-load', 42, 0, -60, -160, X, 'VF', '1', '8', 350, -3, 4, 2], ['9mm short Walther PPK self-load', 37, 0, -45, -145, X, 'VF', '1', '7', 325, -3, 4, 1.5],
      ['.357 snub-nosed, swing-out revolver', 31, 0, -50, -160, X, 'VF', '1', '5', 300, -2, 4, 1.5], ['.357 Police Magnum swing-out revolver', 40, 0, -40, -135, X, 'F', '1', '6', 345, -4, 4, 2.25], ['.45 U.S. Gov. revolver', 28, 0, -45, -140, X, 'F', '1', '6', 265, -8, 4, 2.5], ['.45 U.S. Gov. self-load', 45, 0, -45, -145, X, 'F', '1', '8', 295, -8, 4, 2.5]],
    'Carbines and rifles': [
      ['.30 M1 semi-automatic carbine', 71, 5, -6, -69, -145, 'S', '2', '16', 300, NC, 10, 5.5], ['.22 Galil semi-automatic rifle', 75, 0, -2, -23, -60, 'S', '2', '10', 325, NC, 16, 8], ['.30 Johnson semi-automatic rifle', 83, 5, -4, -46, -120, 'S', '2', '16', 300, NC, 16, 8.25], ['.303 Lee-Enfield bolt-action rifle', 64, 5, -3, -44, -116, 'S', '1', '16', 275, NC, 16, 8.25]],
    'Submachine guns': [
      ['.45 Thompson', 84, 5, -27, -95, -287, 'BA', '5', '20 or 50', 300, NC, 12, 10.75], ['.45 M3', 78, 5, -22, -80, -240, 'BA', '4', '30', 300, NC, 12, 8.25], ['9mm Schmeisser MP-40', 78, 0, -25, -85, -250, 'BA', '4', '32', 300, NC, 12, 9], ['9mm Uzi', 78, 0, -20, -110, X, 'BA', '4', '25, 32 or 40', 300, NC, 12, 7.75], ['9mm short Sterling MK-4', 75, 0, -15, -120, X, 'BA', '4', '32', 300, NC, 12, 7.75]],
    'Assault rifles': [
      ['5.56mm NATO M-16', 79, 5, -8, -50, -160, 'S', '3', '20', 325, NC, 14, 6.25], ['7.62mm NATO FAL', 88, 5, -10, -50, -150, 'S', '3', '20', 325, NC, 15, 9.5], ['7.62mm AKM', 85, 5, -10, -60, -175, 'S', '3', '10, 20 or 30', 325, NC, 14, 9.5], ['5.56mm NATO CAR-15', 75, 0, -5, -80, -200, 'S', '3', '30', 325, NC, 13, 6.5]],
    'Shotguns': [],
    'Bows, blades and other weapons': [
      ['Speargun, manual', 3, 5, -54, -196, X, 'S', '1', '1', 50, NC, 10, 6.5], ['Throwing knife', -8, -5, -40, -150, X, 'BA', '1', '', 10, -6, 35, .5], ['Axe', -16, 0, -48, -108, X, 'S', '1', '', 10, NC, 150, 1.5], ['Spear', -17, 0, -30, -109, X, 'S', '1', '', 0, NC, 40, 2.5], ['Bow', 5, 0, -5, -75, -180, 'S', '1', '1', 50, NC, -15, 1],
      ['Crossbow', 10, 0, -3, -38, X, 'A', '1/6', '1', 75, NC, -14, 6], ['Flame thrower', 4, 0, -33, X, X, 'S', '1/3', '500', 250, NC, 20, 15], ['Sword', -18, 0, -50, X, X, 'S', '1', '', 30, NC, 250, 3], ['Blowgun', -5, 0, -25, X, X, 'A', '1/2', '1', 10, -1, 0, .25]]
  };
  // gauge, accuracy, point blank, short and medium for full / modified / improved choke, cost, hand-to-hand, pounds
  for (const [n, pwv, pb, s, m, cost, lb] of [['10 gauge', 84, 10, [-4, -4, -4], [-67, -60, -54], 400, 13], ['12 gauge', 80, 9, [-5, -5, -5], [-80, -72, -65], 375, 12.5], ['16 gauge', 76, 8, [-7, -6, -5], [-107, -96, -86], 375, 11], ['20 gauge', 72, 7, [-8, -7, -6], [-133, -120, -108], 375, 10], ['28 gauge', 68, 6, [-12, -11, -10], [-187, -168, -151], 375, 9.5], ['.410 caliber', 64, 5, [-28, -25, -23], [-450, -405, -365], 350, 9]])
    for (const semi of [0, 1]) for (const sawn of [0, 1])
      CHART.Shotguns.push([n + (semi ? ' semi-automatic' : ' pump') + ' shotgun' + (sawn ? ', sawed-off' : ''), pwv + semi * 15, pb + sawn * 10, s.map(v => v - sawn * 5), sawn ? X : m, X, 'S', semi ? '2' : '1', '5', cost + semi * 100, sawn ? -10 : NC, sawn ? 13 : 16, lb]);
  const SPEED = { VF: 'very fast', F: 'fast', A: 'average', BA: 'below average', S: 'slow' };
  const OTHER = 'Bows, blades and other weapons', WEAPONS = {}, NOTES = { Bow: 'Only a longbow or compound bow reaches long range', 'Crossbow': 'Six phases to reload', 'Flame thrower': 'Fires once every three phases', '7.62mm NATO FAL': 'Its rounds do not fit the AKM', '7.62mm AKM': 'Its rounds do not fit the FAL', Spear: 'No price on the chart' };
  // p.20 weapon speed adds to offense to give base speed
  const SPEEDMOD = { VF: 10, F: 5, A: 0, BA: -3, S: -5 };
  const weapon = (c, per, cat) => ({ cat, spd: SPEEDMOD[c[6]], pwv: c[1], rm: c.slice(2, 6), speed: SPEED[c[6]], rate: c[7], per, ammo: c[8], dec: c[10], hwv: c[11] });
  const first = {};
  for (const cat in CHART) { first[cat] = CHART[cat].map(c => { WEAPONS[c[0]] = weapon(c, cat === OTHER ? 'turn' : 'phase', cat); return [c[0], c[12], c[12], c[9], NOTES[c[0]] || '']; }); }
  // items on the equipment list that the chart also rates; the equipment list's price and weight are kept
  for (const c of [['Speargun', 3, 5, -54, -196, X, 'S', '1', '1', 0, NC, 10], ['Switchblade', -12, -5, -44, X, X, 'BA', '1', '', 0, -1, 10], ['Stiletto', -15, -5, -47, X, X, 'A', '1', '', 0, -2, 14], ['Knife, hunting', -10, -5, -42, -150, X, 'S', '1', '', 0, -6, 52], ['Sabre/foil', -20, 0, -55, X, X, 'BA', '1', '', 0, NC, 150], ['Billy club', -8, 0, -50, -150, X, 'S', '1', '', 0, -5, 6], ['Boomerang', -10, 0, -20, -200, X, 'BA', '1', '', 0, NC, 5], ['Dart gun', 10, 0, -30, X, X, 'F', '1', 'varies', 0, -3, 10]]) WEAPONS[c[0]] = weapon(c, 'turn', OTHER);
  // p.23: offense + PWV + range modifier, never under 5 or over 95 while in range
  const RANGES = [['Point blank', '0\u20133 ft'], ['Short', '4\u201350 ft'], ['Medium', '51\u2013600 ft'], ['Long', '601\u20133,000 ft']];
  // p.47 accessories: key, item name, kinds of weapon they fit
  const RIFLES = ['Carbines and rifles', 'Assault rifles'], GUNS = ['Pistols', 'Submachine guns', 'Shotguns', ...RIFLES];
  const ACCESSORIES = [['stock', 'Folding stock', ['Pistols', 'Submachine guns']], ['barrel', 'Barrel extension and muzzle brake', GUNS], ['silencer', 'Silencer, fitted', ['Pistols', ...RIFLES]], ['x4', 'Telescopic sight, 4x', RIFLES], ['x6', 'Telescopic sight, 6x', RIFLES]].map(([key, item, fits]) => ({ key, item, fits }));
  function accuracy(name, offense, mods) {
    const m0 = mods || {}, w = { ...WEAPONS[name] }, scope = m0.x6 ? 60 : m0.x4 ? 40 : 0;
    w.pwv += (m0.stock ? 10 : 0) + (m0.barrel ? 20 : 0) - (m0.silencer ? 10 : 0);
    const sup = m0.sp4 ? 4 : m0.sp10 ? 10 : m0.sp16 ? 16 : 0;      // Companion p.65: +20, and range penalties a quarter smaller
    if (sup) { const q = v => v < 0 ? round(v * .75) : v; w.pwv += 20; w.rm = w.rm.map(m => m === null ? null : Array.isArray(m) ? m.map(q) : q(m)); }
    if (m0.barrel) w.dec = null; else if (w.dec !== null) w.dec -= (m0.stock ? 6 : 0) + (m0.silencer ? 10 : 0) + sup;
    if (scope) { w.rate = '1'; w.rm = w.rm.map((m, i) => i > 1 && m !== null ? m + scope : m); }
    const pc = m => Math.min(95, Math.max(5, offense + w.pwv + m));
    const chokes = Array.isArray(w.rm[1]);
    return { ...w, chokes, base: offense + w.pwv, baseSpeed: offense + w.spd, at: w.rm.map((m, i) => m === null ? null : !Array.isArray(m) ? [pc(m)] : m.map(v => pc(v))), near: w.half ? [round(pc(w.rm[2] / 2))] : chokes && w.rm[2] && !name.startsWith('.410') ? w.rm[2].map(v => pc(v / 2)).map(round) : null };
  }

  // p.12, 18 missions: name, experience, bureau with the 100-point bonus, pay, $25 bonus too, person involved (1 yes, 2 sometimes), special
  const MISSIONS = [['Assassination, ultraclean', 500, 'ass', 100, 1, 1], ['Assassination, clean', 300, 'ass', 100, 0, 1], ['Assassination, messy', 100, 'ass', 100, 0, 1], ['Mugging, clean', 100, 'ass', 50, 1, 1], ['Mugging, messy', 50, 'ass', 50, 0, 1], ['Defection protection', 200, 'ass', 25, 0, 1], ['Blackmail', 10, 'ass', .01, 0, 1, 'blackmail'], ['Extortion', 150, 'ass', 15, 0, 1], ['Kidnapping', 250, 'ass', .02, 0, 1, 'ransom'], ['Arson', 100, 'ass', 40, 0, 2], ['Bombing', 150, 'ass', 45, 0, 2], ['Prison break-in', 400, 'ass', 40, 0, 1], ['Jail break-in', 200, 'ass', 30, 0, 1], ['Rescue', 300, 'ass', 45, 0, 1],
    ['Hijacking', 75, 'con', 20, 0, 2], ['Skyjacking', 150, 'con', 30, 0, 2], ['Piracy', 150, 'con', 25, 0, 2], ['Transportation of goods', 100, 'con', 20, 0, 0], ['Stealing, clean', 250, 'con', 60, 1, 0], ['Stealing, messy', 125, 'con', 60, 0, 0], ['Use of counterfeit money', 125, 'con', 5, 0, 2],
    ['Breaking and entering', 50, 'inv', 10, 0, 0], ['Desensitizing alarms', 150, 'inv', 15, 0, 0], ['Animal handling', 25, 'inv', 5, 0, 0], ['Lying by assignment', 50, 'inv', 5, 0, 1], ['Tailing', 1, 'inv', 25, 0, 1, 'moves'], ['Surveillance', 75, 'inv', 15, 0, 1], ['Communication', 200, 'inv', 15, 0, 1], ['Full investigation', 400, 'inv', 30, 1, 1],
    ['Unassigned: killing a civilian', 25, 'ass', 0, 0, 1], ['Unassigned: harming a civilian', 10, 'ass', 0, 0, 1], ['Unassigned: killing an arms bearer', 50, 'ass', 0, 0, 1], ['Unassigned: harming an arms bearer', 25, 'ass', 0, 0, 1]].map(([name, xp, bureau, pay, bonus, human, special]) => ({ name, xp, bureau, pay, bonus, human, special }));
  function reward(m, bureau, lv, target, die, team, amount) {   // target null = nobody involved
    const own = bureau === m.bureau;
    const base = m.special === 'blackmail' ? 10 * Math.floor(amount / 500) : m.special === 'moves' ? amount : m.special === 'sell' ? 10 * Math.floor(amount / 1000) : m.special === 'each' ? m.xp * amount : m.xp;
    const pay = (m.pay < 1 && m.pay > 0) || m.special === 'each' ? m.pay * amount : m.pay;
    return { xp: round((base + (own ? 100 : 0)) / lv / team), pay: pay ? round(lv * (target === null ? 1 : target) * die * (pay + ((m.pb ? bureau === m.pb : own && m.bonus) ? 25 : 0)) * (team > 4 ? 4 / team : 1)) : 0 };
  }
  // p.25, 45, 46 injuries. Losses are light strength/coordination then serious strength/coordination, in percent
  const WOUNDS = ['Abrasion', 'Incision', 'Laceration', 'Puncture', 'Fracture', 'Internal damage'], PERMANENT = [0, 10, 20, 30, 40, 50];
  const PLACES = {
    'Weapon arm or hand': [0, [0, 0, 0, 0], [0, 3, 1, 5], [1, 5, 3, 10], [3, 8, 5, 15], [5, 10, 10, 20], [5, 13, 10, 25]],
    'Other arm or hand': [0, [0, 0, 0, 0], [0, 2, 1, 4], [1, 4, 3, 8], [3, 6, 5, 12], [5, 8, 10, 16], [5, 10, 10, 20]],
    'Leg or foot': [0, [0, 0, 0, 0], [1, 1, 3, 3], [2, 2, 5, 5], [5, 5, 9, 9], [9, 9, 17, 18], [9, 9, 17, 18]],
    'Abdomen': [1, [0, 0, 0, 0], [1, 1, 2, 2], [2, 2, 4, 4], [4, 3, 8, 6], [8, 4, 15, 8], [8, 5, 15, 10]],
    'Chest': [2, [0, 0, 0, 0], [1, 0, 3, 1], [3, 1, 6, 3], [6, 3, 12, 5], [9, 4, 18, 7], [12, 5, 24, 9]],
    'Head or neck': [3] };
  // head and neck: chance of blindness, deafness, unconsciousness; loss of knowledge, coordination
  const HEAD = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 1], [1, 0, 0, 0, 5], [5, 1, 25, 5, 10], [10, 5, 50, 10, 25], [15, 10, 75, 25, 50]];
  function injury(place, type, serious, byPlace, t) {
    const damage = type * 2 + (serious ? 2 : 1) + (byPlace ? PLACES[place][0] : 0), part = (v, pct) => round(v * pct / 100), loss = {};
    let check = null;
    if (place === 'Head or neck') { const h = HEAD[type]; loss.kn = part(t.kn, h[3]); loss.cd = part(t.cd, h[4]); check = h.slice(0, 3); }
    else { const l = PLACES[place][type + 1], o = serious ? 2 : 0; loss.ps = part(t.ps, l[o]); loss.cd = part(t.cd, l[o + 1]); }
    return { place, type, serious, damage, loss, check };
  }
  const lasting = i => Object.fromEntries(Object.entries(i.loss).map(([k, v]) => [k, Math.floor(v * PERMANENT[i.type] / 100)]));
  // p.18: one trait point for each full 100 experience points
  function improvement(xp, imp) { const spent = Object.values(imp || {}).reduce((s, n) => s + n, 0); return { spent, used: spent * 100, unused: xp - spent * 100, points: Math.floor(xp / 100) - spent }; }

  const CAL = ['.001\u2013.100', '.101\u2013.200', '.201\u2013.300', '.301\u2013.400', '.401\u2013.500', '.501\u2013.600'];
  const ammo = G['Ammunition, box of 50'];
  Object.entries({ Standard: [1, 1, 1, 1, 1, 1], 'Armor-piercing': [1, 1, 2, 3, 4, 5], 'Dum-dum': [2, 2, 2, 2, 3, 4], Gyrojet: [5, 5, 5, 6, 7, 8] }).forEach(([n, p]) => p.forEach((c, i) => ammo.push([n + ', ' + CAL[i] + ' cal.', 1, 1, c, i === 2 ? 'Includes 5.56 mm and 7.62 mm' : i === 3 ? 'Includes 9 mm' : ''])));
  const GA = ['10 gauge', '12 gauge', '16 gauge', '20 gauge', '28 gauge', '.410 bore'];
  Object.entries({ '1\u20132': [12, 10, 8, 6, 4, 2], '3\u20134': [10, 8, 6, 4, 4, 1], '5\u20136': [8, 7, 5, 4, 3, 1], '7\u20138': [6, 5, 4, 3, 2, 1] }).forEach(([n, p]) => p.forEach((c, i) => ammo.push(['Shotgun shells, ' + GA[i] + ', shot ' + n, 1, 1, c])));
  ammo.push(['Magnum surcharge, per box', 0, 0, 1, 'Add one for each box of magnum rounds']);
  // p.37 hand-to-hand values, and p.37-38 notes, for ordinary items
  const HWV = { 'Attache case, empty': 5, Belt: 3, Flashlight: 6, Goggles: 2, 'Purse, empty': 3, Shoes: 2, 'Suitcase, empty': 4, 'Tackle box': 4, Umbrella: 6, 'Camera, 35mm': 4, 'Chain, 10 ft': 14, Handcuffs: 3, 'Lockpick set': 12, 'Metal detector': 14, 'Piano wire, 10 ft': 10, 'Radioactive trace powder and geiger counter': 4, 'Rope, 10 ft': 8, 'Steel cable, 10 ft': 10, 'Brass knuckles': 3, 'Earphones (vs. sonic traps)': 3, 'Gas mask': 3, 'Hand grenade': 7, 'Hypodermic needle and syringe': 1, 'Sleeping gas capsule': 2, 'Smoke bomb capsule': 2, 'Walkie-talkie': 5 };
  const USE = { 'Bulletproof vest': 'Coordination drops 5% while worn', 'Bulletproof shield and helmet': 'Coordination drops 30% while holding the shield', 'Lockpick set': 'Deactivation +20 on key locks', 'Lockpick set, electronic': 'Deactivation +25 on combination locks' };
  for (const cat in G) for (const i of G[cat]) { const n = [i[4], USE[i[0]], HWV[i[0]] !== undefined && 'Hand-to-hand value ' + HWV[i[0]]].filter(Boolean).join('. '); i[4] = n; }
  const general = { ...G }; for (const k in G) delete G[k];
  for (const k of ['General outfitting', 'Tools of the trade']) G[k] = general[k];
  Object.assign(G, first); for (const k in general) G[k] = general[k];
  G['Weapons and accessories'].push(['Folding stock', 0, 0, 20, 'Fits pistols and submachine guns'], ['Barrel extension and muzzle brake', 0, 0, 50, 'Fits any gun; $25 for the P-38']);
  for (const [n, c, h] of [['Deliriant', 410, 41], ['Inebriant', 420, 42], ['Convulsionary', 310, 31], ['Depressant', 620, 62], ['Asthenic', 520, 52], ['Irritant', 510, 51]]) G['Special weapons'].push([n + ' poison, 1 dose', 0, 0, c], [n + ' antidote, 1 dose', 0, 0, h]);
  const ITEMS = {};
  for (const cat in G) for (const [name, lo, hi, cost, note] of G[cat]) ITEMS[name] = { name, cat, lo, hi, cost, note: note || '' };

  const START_MONEY = 400;
  function gear(list, earned) {
    let lb = 0, spent = 0;
    for (const g of list) { const i = g.custom || ITEMS[g.name]; lb += i.hi * g.c; spent += g.paid * g.q; }
    return { lb, spent, left: START_MONEY + (earned || 0) - spent };
  }

  // p.55 language list (a few names updated to today's); a new agent starts with random ones from the widely spoken group
  const LANGS = ['English', 'Spanish', 'French', 'German', 'Russian', 'Italian', 'Portuguese', 'Arabic', 'Chinese', 'Japanese', 'Korean', 'Hindi', 'Polish', 'Czech', 'Hungarian', 'Romanian', 'Serbo-Croatian', 'Greek', 'Turkish', 'Persian', 'Hebrew', 'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Vietnamese', 'Thai', 'Indonesian', 'Swahili', 'Bengali'];
  const ALL_LANGS = [...LANGS, 'Afrikaans', 'Albanian', 'Aleut', 'Aramaic', 'Armenian', 'Bantu', 'Basque', 'Bulgarian', 'Burmese', 'Cherokee', 'Cheyenne', 'Comanche', 'Coptic', 'Esperanto', 'Estonian', 'Flemish', 'French Creole', 'Georgian', 'Hawaiian', 'Icelandic', 'Interlingua', 'Inuit', 'Irish Gaelic', 'Khmer', 'Khoekhoe', 'Kurdish', 'Lao', 'Latin', 'Latvian', 'Lithuanian', 'Malagasy', 'Malay', 'Maltese', 'Maya', 'Mongolian', 'Nepali', 'Nubian', 'San', 'Sanskrit', 'Scottish Gaelic', 'Sioux', 'Slovak', 'Sranan Tongo', 'Tahitian', 'Tatar', 'Tibetan', 'Ukrainian', 'Welsh', 'Yiddish', 'Yuma'].sort();
  const three = () => [d10(), d10(), d10()];
  const rollLang = used => { const f = LANGS.filter(l => !used.includes(l)); return { name: f[d(f.length) - 1], roll: d100() }; };

  // Set the knowledge and language lists to the length the Knowledge dice allow. Used at creation, not in play.
  // gear lines: name or custom, q owned, c carried, paid per item
  function fit(a) {
    const kn = traits(a.rolls, a.player).kn;
    a.areas.length = Math.min(a.areas.length, areaCount(kn));
    while (a.areas.length < areaCount(kn)) a.areas.push(rollArea(a.areas.map(x => x.area), a.co && a.co.on));
    a.langs.length = Math.min(a.langs.length, languageCount(kn) - 1);
    while (a.langs.length < languageCount(kn) - 1) a.langs.push(rollLang([a.native.name, ...a.langs.map(l => l.name)]));
    return a;
  }
  const rollTraits = () => Object.fromEntries(PRIMARY.map(([k]) => [k, d100()]));
  const rollBody = () => ({ h: [d10(), d10()], age: three(), specs: { on: d10() <= 3, noContacts: d10() === 1, pct: d100() } });
  function newAgent(keep) {
    return fit(Object.assign({
      id: 'a' + Date.now().toString(36) + d(9999).toString(36), look: d(24) - 1, edition: 'original', name: '', code: '', bureau: 'inv', player: true,
      sex: d(2) === 1 ? 'f' : 'm', hand: 'Right', weight: '', origin: '', rolls: rollTraits(), native: { name: 'English', dice: three() },
      areas: [], langs: [], gear: [], imp: {}, lost: {}, owner: '', org: '', alias: '', race: '', residence: '', cover: '', fameUsed: 0, luck: d10(), luckUsed: 0, injuries: [], wounds: 0, xp: 0, ledger: [], log: [], notes: '', bio: ''
    }, rollBody(), keep));
  }

  // Agents stored by earlier versions kept one "gained" number; split it into improvements and losses.
  function upgrade(a) {
    if (!a.imp) { a.imp = {}; a.lost = {}; for (const k in a.adj || {}) { if (a.adj[k] > 0) a.imp[k] = a.adj[k]; else if (a.adj[k] < 0) a.lost[k] = -a.adj[k]; } delete a.adj; }
    if (a.fameUsed === undefined) {                    // earlier versions kept points left as typed text
      const n = v => { const x = parseInt(v, 10); return x >= 0 ? x : null; }, f = n(a.fame), l = n(a.fortune);
      a.fameUsed = f === null || !a.bureau ? 0 : Math.max(0, level(a.bureau, a.xp).level - f); a.luckUsed = 0; if (l !== null) a.luck = l; delete a.fame; delete a.fortune;
    }
    if (!a.ledger) { a.ledger = a.earned ? [{ date: '', amount: a.earned, why: 'Earned before money history was kept' }] : []; delete a.earned; }
    if (!a.injuries) a.injuries = [];
    if (!a.log) {                                      // before the log existed, missions were written into the notes
      a.log = []; const MON = 'JanFebMarAprMayJunJulAugSepOctNovDec';
      for (const l of (a.notes || '').split('\n')) {
        const m = l.match(/^([A-Z][a-z]{2}) (\d+), (\d{4}): (.+)\. ([\d,]+) experience, (.?)\$([\d,.]+)\.$/); if (!m) continue;
        a.log.push({ kind: 'mission', date: `${m[3]}-${String(MON.indexOf(m[1]) / 3 + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`, what: m[4], xp: +m[5].replace(/,/g, ''), money: (m[6] ? -1 : 1) * m[7].replace(/,/g, '') });
      }
      for (const c of a.co && a.co.courses || []) a.log.push({ kind: 'course', date: '', what: c.name + (c.spec ? ': ' + c.spec : ''), xp: c.xp, money: -c.cost });
      const rest = (a.xp || 0) - a.log.reduce((s, x) => s + (x.kind === 'course' ? 0 : x.xp), 0);
      if (rest) a.log.unshift({ kind: 'old', date: '', what: 'Experience from before this log was kept', xp: rest, money: 0 });
    }
    for (const k of ['owner', 'alias', 'race', 'residence', 'cover', 'bio', 'notes', 'org']) if (a[k] === undefined) a[k] = '';
    return a;
  }
  const funds = a => (a.ledger || []).reduce((s, x) => s + x.amount, 0);      // money added or paid out since the start
  // p.24 hit determination chart
  const SHOOTER = [['still', 'Standing still', 0], ['prone', 'Still and prone', 5], ['walk', 'Walking', -5], ['wade', 'Wading', -10], ['crawl', 'Crawling', -10], ['run', 'Running', -20], ['dodge', 'Running and dodging', -30], ['car', 'In a moving vehicle', 0]];
  const TARGET = [['still', 'Standing still', 0], ['walk', 'Walking', -5], ['wade', 'Wading', -5], ['crawl', 'Crawling', -5], ['run', 'Running', -10], ['dodge', 'Running and dodging', -20], ['car', 'In a moving vehicle', 0]];
  const AUTO = [0, -11, -22, -33, -46, -63, -85, -100, -150, -200], SEMI = [0, -11, -21, -32, -44, -57, -73, -96, -130, -180];
  function fireType(name, w) {                             // which consecutive-shot penalties apply
    const n = parseFloat(w.rate);
    if (/semi-auto|pump|M10A/.test(name) || (n === 2 && !/Stechkin/.test(name))) return 'semi';
    return !String(w.rate).includes('/') && n > 1 ? 'auto' : 'single';
  }
  function inARow(name, w, shot) { const i = Math.max(1, shot) - 1, t = { auto: AUTO, semi: SEMI }[fireType(name, w)]; return t ? t[Math.min(i, 9)] : -10 * i; }
  // ammunition: label, change to hit, range penalties multiplied by, Companion only
  const ROUNDS = { std: ['Standard', 0, 1], gyro: ['Gyrojet', 10, 1], micro: ['Microjet', 20, 1, 1], flech: ['Flechette', 10, 1, 1], sd: ['Super dumdum', 5, 2, 1], lv: ['Low velocity', -10, 1.25, 1], dp1: ['Duplex, first projectile', -10, 1, 1], dp2: ['Duplex, second projectile', -75, 1, 1] };
  // w comes from accuracy(); s is the situation the Admin describes. Returns every step so the sum can be checked.
  function shot(name, w, s) {
    const steps = [['Base accuracy', w.base]], add = (label, n) => { if (n) steps.push([label, n]); }, find = (l, k) => l.find(x => x[0] === k), ft = s.feet;
    const gauge = w.cat === 'Shotguns', cone = gauge || w.half, band = ft <= 3 ? 0 : ft <= 50 ? 1 : ft <= 600 ? 2 : ft <= 3000 ? 3 : 4;
    let rm = band > 3 || (gauge && ft > 300) ? null : w.rm[band];
    if (Array.isArray(rm)) rm = rm[s.choke];
    if (rm === null || rm === undefined) return { steps, inRange: false, pc: 0 };
    if (cone && band === 2 && ft <= 150) rm = -Math.floor(-rm / 2 + .5);
    const ammo = ROUNDS[s.round] || ROUNDS.std;
    add('Range', rm < 0 ? Math.ceil(rm * ammo[2] - .5) : rm);
    add(ammo[0] + ' ammunition', ammo[1]);
    const sh = find(SHOOTER, s.shooter), tg = find(TARGET, s.target);
    add('Shooter ' + sh[1].toLowerCase(), sh[2]); add('Target ' + tg[1].toLowerCase(), tg[2]);
    if (s.shooter === 'car' || s.target === 'car') add('Vehicle movement', -10 - s.mph);
    if (s.drops) add('Shooter drops prone', -20);
    if (s.tdrops) add('Target drops prone', -5);
    add('Shooter wounded', { none: 0, some: -5, half: -20 }[s.wound]);
    add('Wounded gun arm or hand', -5 * s.arm);
    add('Shot ' + s.shot + ' in a row', inARow(name, w, s.shot));
    if (s.magnum) add('Magnum recoil', -5 * (s.shot - 1));
    add('Following a tracer', { no: 0, two: 10, three: 5 }[s.tracer] || 0);
    if (s.rest) add('Weapon at rest on something solid', 10);
    if (s.wrong) add('Wrong hand', -10);
    if (s.two) add('Firing two weapons', -30);
    if (s.hip) add('Hipshooting', -10);
    if (s.cover) add('Target obscured or prone', -10);
    if (s.spray) add('Spraying several targets', -10);
    if (s.called) add('Called shot', s.sniper ? -25 : -50);
    add('Admin adjustment', s.other);
    const total = steps.reduce((n, x) => n + x[1], 0);
    return { steps, inRange: true, total, pc: s.called ? Math.max(0, Math.min(95, total)) : Math.min(95, Math.max(5, total)) };
  }
  const isGun = w => GUNS.includes(w.cat), handWorked = n => /revolver|derringer|pump|bolt-action|lever-action|ball point/i.test(n) || n === '40mm flare pistol';
  function verdict(name, w, roll, res, called) {           // p.23-25 and, for called shots, p.45
    if (isGun(w) && roll === 100 && !/revolver/i.test(name)) return 'jam';
    if (isGun(w) && roll >= 99) return 'misfire';
    if (!res.inRange) return 'miss';
    if (called) return res.total < 0 ? 'miss' : res.total === 0 ? 'near' : roll <= res.pc ? 'hit' : 'miss';
    return roll <= 5 || roll < res.pc ? 'hit' : roll === res.pc ? 'weapon' : 'miss';
  }
  // p.25 phases needed to reload; 0 where the pages give no figure
  const reloadPhases = (name, w) => /revolver|speargun/i.test(name) ? 10 : name === 'Crossbow pistol' ? 4 : name === 'Crossbow' ? 6 : isGun(w) && !/ball point|derringer|bolt-action|lever-action|gyrojet/i.test(name) ? 4 : 0;
  const sizes = w => (String(w.ammo).match(/\d+/g) || []).map(Number);

  // Encounter tracking. x is a weapon in the agent's gear; x.st holds its state, a.enc the clock. Five phases make a turn (p.20).
  function state(x) { const s = x.st || {}, all = sizes(WEAPONS[x.name]), cap = s.cap && all.includes(s.cap) ? s.cap : all[all.length - 1] || 0; return { spare: 0, shots: 0, ph: 0, tn: 0, cool: 0, ok: false, bad: null, ...s, cap, left: Math.min(s.left ?? cap, cap) }; }
  // p.21-22: guns fire up to their rate each phase; other weapons attack up to their rate each turn; 1/n means once every n phases
  function limit(x) {
    const s = state(x), w = accuracy(x.name, 0, x.mods), [n, every] = String(w.rate).split('/').map(Number), turn = w.per === 'turn';
    if (every) return { used: s.cool > 0, left: s.cool > 0 ? 0 : 1, wait: s.cool, every };
    const did = turn ? s.tn : s.ph; return { used: did >= n, left: Math.max(0, n - did), max: n, did, turn };
  }
  const ready = x => { const s = state(x); return !s.bad && (!s.cap || s.left > 0) && (s.ok || !limit(x).used); };
  function fired(a, x, result) {
    const s = state(x), w = WEAPONS[x.name]; a.enc = a.enc || { turn: 1, phase: 1 };
    if (s.cap) s.left--; s.shots++; s.ph++; s.tn++; s.ok = false; s.cool = limit(x).every || 0;
    if (result === 'jam') s.bad = { k: 'jam', e: 0 };
    if (result === 'misfire' && !handWorked(x.name)) s.bad = { k: 'misfire', e: 0, n: 3 };
    x.st = s; return w;
  }
  function phase(a, newTurn) {
    const e = a.enc = a.enc || { turn: 1, phase: 0 };
    const over = newTurn || e.phase >= 5; if (over) { e.turn++; e.phase = 1; } else e.phase++;
    for (const x of a.gear) if (x.st) {
      const s = x.st; if (over || !s.ph) s.shots = 0; s.ph = 0; s.ok = false; s.cool = Math.max(0, (s.cool || 0) - 1); if (over) s.tn = 0;             // a phase without firing steadies the aim
      if (s.bad) { s.bad.e++; if (s.bad.k === 'cleared' || (s.bad.n && s.bad.e >= s.bad.n)) s.bad = null; }
    }
  }
  function reload(a, x) {
    const s = state(x), n = Math.min(s.cap - s.left, s.spare); if (n <= 0) return 0;
    s.left += n; s.spare -= n; s.shots = 0; const p = reloadPhases(x.name, WEAPONS[x.name]);
    if (a.enc && p) s.bad = { k: 'reload', e: 0, n: p };
    x.st = s; return n;
  }
  const clearChance = (s, cd) => s.bad.e < 3 ? 0 : Math.min(100, cd + 10 * (s.bad.e - 3));
  function endEncounter(a) { delete a.enc; for (const x of a.gear) if (x.st) { x.st.shots = x.st.ph = x.st.tn = x.st.cool = 0; x.st.ok = false; x.st.bad = null; } }

  // Henchmen. p.13: straight percentile rolls with no player bonus; civilians have 1-10 life. p.15-16: armor for guards, random weapons, ammunition
  // Roles: name, group, armed, may wear armor, traits that matter most, areas of knowledge, usual weapon. The roles' strengths are this tool's own; the book has no such table.
  const F = 'Fighters', S = 'Specialists', P = 'Support staff', MIL = 'Military Science/Weaponry', PED = 'Physical Education', EE = 'Engineering, Electrical', ME = 'Engineering, Mechanical', TE = 'Engineering, Transportation', AE = 'Engineering, Aeronautical', CH = 'Chemistry', BI = 'Biology/Biochemistry', MD = 'Medicine/Physiology', PY = 'Psychology', HO = 'Home Economics', EC = 'Economics/Finance';
  const role = (name, group, armed, armor, top, areas, weapon) => ({ name, group, armed, armor, top, areas, weapon: weapon === undefined ? (armed ? 'random' : '') : weapon });
  const NPC = {
    guard: role('Guard', F, 1, 1, ['cd', 'co', 'ps'], [MIL]), thug: role('Thug', F, 1, 0, ['ps', 'co'], [PED]), bodyguard: role('Bodyguard', F, 1, 1, ['co', 'cd', 'ps'], [MIL, PED]), sharp: role('Marksman', F, 1, 0, ['cd', 'co'], [MIL, 'Geography'], '.30 Johnson semi-automatic rifle'), bruiser: role('Bruiser', F, 0, 0, ['ps', 'wi'], [PED], 'Billy club'), agent: role('Enemy agent', F, 1, 0, ['ch', 'co', 'cd'], [MIL, PY, 'Political Science/Ideology']), police: role('Police officer', F, 1, 0, ['co', 'ps'], ['Law', PED]),
    sci: role('Scientist', S, 0, 0, ['kn', 'wi'], ['Physics', CH, BI]), comp: role('Computer specialist', S, 0, 0, ['kn', 'cd'], ['Computer Science', 'Mathematics/Accounting', EE]), tech: role('Technician', S, 0, 0, ['kn', 'cd'], [EE, ME]), doc: role('Doctor', S, 0, 0, ['kn', 'cd', 'wi'], [MD, BI, PY]), demo: role('Demolitions expert', S, 0, 0, ['cd', 'kn', 'co'], [CH, MIL, 'Engineering, Construction/Civil']), pilot: role('Pilot', S, 0, 0, ['cd', 'kn', 'co'], [AE, TE, 'Geography']), driver: role('Driver', S, 0, 0, ['cd', 'co'], [TE, ME]), quiz: role('Interrogator', S, 0, 0, ['wi', 'ch', 'kn'], [PY, MD]),
    mech: role('Mechanic', P, 0, 0, ['cd', 'ps'], [ME, TE]), clerk: role('Office worker', P, 0, 0, ['kn', 'ch'], ['Mathematics/Accounting', EC]), servant: role('Household staff', P, 0, 0, ['ch', 'wi'], [HO]), labor: role('Laborer', P, 0, 0, ['ps', 'wi'], ['Engineering, Construction/Civil']), civ: role('Civilian', P, 0, 0, [], [])
  };
  NPC.force = { ...role('Agency assault trooper', F, 1, 0, [], [MIL], '5.56mm NATO M-16'), co: true, flat: 50 };                    // Companion p.25: level zero, every primary trait 50
  NPC.named = { ...role('Named character', 'Named characters', 0, 0, [], []), hide: true };                                    // exact scores from an adventure; see villains.js
  const NPC_GUNS = ['.22 double-action self-load', '.357 snub-nosed, swing-out revolver', '9mm P-08 Luger self-load', '.45 U.S. Gov. self-load', '5.56mm NATO M-16', '.30 M1 semi-automatic carbine', '9mm short Sterling MK-4', '.45 M3', '12 gauge semi-automatic shotgun', '.410 caliber semi-automatic shotgun'];
  const ARMOR = [[5, 'Vest and helmet', 5], [9, 'Vest', 5], [14, 'Shield', 30], [15, 'Vest and shield', 35], [100, '', 0]];                       // p.37: percent off Coordination
  const armorFor = roll => band(ARMOR, roll);
  const npcGun = roll => NPC_GUNS[Math.ceil(roll / 10) - 1];
  const npcAmmo = (w, roll) => w.cat === 'Shotguns' ? 'shot size ' + [2, 4, 6, 8][Math.ceil(roll / 25) - 1] : roll <= 70 ? 'standard' : roll <= 80 ? 'armor-piercing' : roll <= 95 ? 'dum-dum' : 'gyrojet';
  const FIRST = ['Anton', 'Boris', 'Carlo', 'Dieter', 'Emil', 'Felix', 'Goran', 'Hugo', 'Ivan', 'Jorge', 'Klaus', 'Luca', 'Marta', 'Nadia', 'Olga', 'Petra', 'Rosa', 'Sasha', 'Tomas', 'Vera', 'Yuri', 'Zoltan', 'Greta', 'Ines'];
  const LAST = ['Adler', 'Bruno', 'Castel', 'Draganov', 'Eriksen', 'Falk', 'Garza', 'Horvat', 'Ilic', 'Jansen', 'Kessler', 'Lazar', 'Moreau', 'Novak', 'Orlov', 'Petrov', 'Rossi', 'Silva', 'Toth', 'Varga', 'Weiss', 'Zeman'];
  const pick = l => l[d(l.length) - 1];
  function npc(type, lv, weapon, fit) {                    // weapon: 'random', '' for unarmed, or a name from the chart
    const N = NPC[type], m = { id: 'n' + Date.now().toString(36) + d(1e6).toString(36), type, name: pick(FIRST) + ' ' + pick(LAST), lv, rolls: rollTraits(), hurt: 0 };
    if (N.flat) { m.lv = 0; for (const [k] of PRIMARY) m.rolls[k] = N.flat; } else if (fit) {                                             // the same six rolls, with the best ones given to the traits this role needs
      const v = Object.values(m.rolls).sort((x, y) => y - x);
      for (const k of N.top) m.rolls[k] = v.shift();
      for (const [k] of PRIMARY) if (!N.top.includes(k)) m.rolls[k] = v.splice(d(v.length) - 1, 1)[0];
    }
    m.knows = N.areas.map(x => [x, areaScore(d100())]);    // p.7 scores
    m.life = N.group === F ? Math.max(1, round((m.rolls.ps + m.rolls.wi) / 10)) : d10();
    m.weapon = weapon === 'random' ? npcGun(d100()) : weapon; m.armor = N.armor ? armorFor(d100())[1] : '';
    if (m.weapon) { const w = WEAPONS[m.weapon], n = sizes(w); m.left = n[n.length - 1] || 0; m.ammo = isGun(w) ? /gyrojet/.test(m.weapon) ? 'gyrojet' : npcAmmo(w, d100()) : ''; }
    return m;
  }
  function npcStats(m) {
    const off = (ARMOR.find(x => x[1] === (m.armor || '')) || [0, '', 0])[2], t = m.co ? R.CO.npcTraits(m, off) : traits({ ...m.rolls, cd: round(m.rolls.cd * (100 - off) / 100) }, false);
    if (m.set) Object.assign(t, m.set);                     // scores printed in the adventure stand as they are
    const w = m.weapon ? accuracy(m.weapon, t.offense + (m.ammo === 'gyrojet' ? 10 : 0)) : null;
    return { t, left: m.life - m.hurt, w, hits: w && w.at.map(v => v ? v[v.length - 1] : null), speed: w && t.offense + w.spd };   // the book gives henchmen improved cylinder, the last choke
  }
  const R = { NPC, NPC_GUNS, armorFor, npcGun, npcAmmo, npc, npcStats, SHOOTER, TARGET, ROUNDS, shot, verdict, handWorked, isGun, reloadPhases, sizes, state, limit, ready, fired, phase, reload, clearChance, endEncounter, funds, ACCESSORIES, WOUNDS, PLACES, injury, lasting, ALL_LANGS, upgrade, WEAPONS, RANGES, accuracy, MISSIONS, reward, improvement, d, d10, d100, three, round, PRIMARY, DERIVED, bonus, traits, height, age, withoutGlasses, AREAS, areaFor, areaCount, areaScore, otherAreas, rollArea, languageCount, nativeScore, languageScore, rollLang, LANGS, BUREAUS, level, movement, GEAR: G, ITEMS, START_MONEY, gear, fit, rollTraits, rollBody, newAgent };
  if (typeof module !== 'undefined') module.exports = R; else root.RULES = R;
})(typeof self !== 'undefined' ? self : this);
