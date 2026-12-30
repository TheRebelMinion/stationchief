/* Top Secret/S.I. price and weapon lists. Figures from the Equipment Inventory, pp. 2-10; blasts from the Player's Guide, p. 80. */
(() => {
  const S = globalThis.SI || require('./si.js');
  const ARMS = {}, GROUPS = {}, GEAR = {}, n = v => +v || 0;
  /* blast: [full-damage radius, wounds, damage of each]; half damage out to twice the radius */
  const BLAST = { stick: [5, '1d4', '1d4'], grenade: [5, '1d4', '1d6'], howitzer: [20, '1d6', '2d6'], missile: [10, '1d6', '1d8'], mortar: [8, '1d4', '1d8'], tank: [5, '1d4', '2d6'] };
  const put = (group, name, g) => { ARMS[name] = { name, ...g }; (GROUPS[group] = GROUPS[group] || []).push(name); };
  const lines = t => t.trim().split('\n').map(l => l.trim().split('|'));
  /* close combat: name|skill|weight|cost|damage|close-combat value */
  for (const [name, skill, wt, cost, dmg, ccv] of lines(`Billy club|C22|2|10|1d6|10
    Bottle|C23|1|0|1d4+1|7
    Brass knuckles|C21|1|5|1d4+1|5
    Foil|C24|2|250|1d8|12
    Knife, pocket|C23|1|20|1d4|6
    Knife, hunting|C23|1|20|1d6|8
    Spear|C26|3|40|1d8|12
    Stiletto|C23|1|35|1d6|9
    Switchblade|C23|1|35|1d6|8
    Sword|C25|3|200|1d8|15
    Sword cane|C25|3|150|1d8|15
    Sword cane, spring-loaded|C25|3|300|1d8|15`)) put('Close-combat weapons', name, { skill, wt: n(wt), cost: n(cost), dmg, ccv: n(ccv), book: 'close' });
  ARMS['Sword cane'].note = 'Takes a turn to draw the blade.'; ARMS['Sword cane, spring-loaded'].note = 'The blade is ready at once.';
  /* the rest: name|weight|cost|damage|short/medium/long|holds, turns to load; ...|initiative */
  const guns = (group, skill, t) => { for (const [name, wt, cost, dmg, range, loads, mod] of lines(t)) { const l = loads ? loads.split(';').map(z => { const [c, r, how] = z.split(','); return [n(c), n(r), how || '']; }) : []; put(group, name, { skill, wt: n(wt), cost: n(cost), dmg, range: range.split('/').map(n), ...(l.length ? { cap: l[0][0], reload: l[0][1] } : {}), ...(l.length > 1 ? { loads: l } : {}), speed: n(mod) }); } };
  const REV = c => `${c},3,by hand;${c},1,quickloader`;
  guns('Pistols', 'C8', `.22 ball point pen|1|250|1d4+1|0/30/100|1,5|
    .22 revolver|1|100|1d6|10/50/150|${REV(6)}|1
    .22 double-action self-load|1|400|1d6|15/50/150|8,1|
    .22 pocket Beretta|1|450|1d6|20/60/200|6,1|2
    9mm FN Browning High-Powered|2|450|1d6+1|20/70/200|13,1|1
    9mm P-08 Luger self-load|2|400|1d6|20/60/180|8,1|1
    9mm Walther P-38 self-load|2|400|1d6|10/40/120|8,1|
    9mm short Walther PPK|2|350|1d6|10/40/120|7,1|2
    .357 snub-nosed revolver|2|300|1d6+1|20/60/180|${REV(5)}|
    .357 Magnum revolver|2|400|1d8|30/100/270|${REV(6)}|1
    .45 U.S. Gov. revolver|2|275|1d8|60/90/180|${REV(6)}|1
    .45 U.S. Gov. self-load|2|300|1d8|60/90/180|8,1|1
    9mm Parabellum Mauser|2|1625|1d6|25/80/240|10,1|1
    9mm Stechkin|2|400|1d6|20/60/180|20,1|1`);
  guns('Rifles', 'C9', `.22 Galil semi-auto|8|350|1d6|200/600/1800|10,2|
    .30 Johnson semi-auto|8|350|1d6+1|150/500/1500|16,2|
    .30 M1 carbine|6|300|1d8|90/300/900|16,2|
    .30-06 Winchester Model 70 bolt action|8|500|1d8|240/800/2400|5,2|
    .303 Lee-Enfield bolt action|8|300|1d6+1|150/500/1500|16,5|
    7.62 M21 semi-auto sniper|8|400|1d8|200/600/1800|10,2|`);
  guns('Assault rifles', 'C9', `5.56mm NATO M-16|6|450|1d8|120/400/1200|20,2|
    7.62mm NATO FAL|10|450|1d8|150/500/1500|20,2|
    7.62mm AKM|10|450|1d8|120/400/1200|10,2;20,2;30,2|
    5.56mm NATO CAR-15|7|450|1d8|120/400/1200|30,2|
    5.56mm Kalashnikov AK-74|8|350|1d8|120/400/1200|30,2|
    7.62mm Heckler & Koch G3|9|300|1d8|150/500/1200|20,2|`);
  guns('Submachine guns', 'C10', `.45 Thompson|11|400|1d8|30/100/330|20,2,clip;50,3,drum|
    .45 M3|8|400|1d8|40/150/420|30,2|
    9mm Schmeisser MP-40|9|400|1d6|60/100/300|32,2|
    9mm Uzi|8|400|1d6|60/90/270|25,2;32,2;40,2|
    9mm short Sterling MK-4|8|400|1d6|45/90/270|32,1|
    Ingram M-11 (.380)|8|225|1d6|60/100/300|36,2|`);
  guns('Shotguns', 'C11', `12 gauge shotgun|12|450|1d10|100/250/500|5,3|
    20 gauge shotgun|10|400|1d8|60/200/450|5,3|
    .410 shotgun|9|375|1d6|45/150/450|5,3|`);
  guns('Other ranged weapons', 'C6', `Blowgun|1|10|1d4-1|10/60/120|1,1|
    Compound bow|10|300|1d6|50/150/300|1,1|
    Crossbow|12|350|1d6|80/200/400|1,4|
    Dart gun|3|250|1d4|12/40/120|1,3|1
    Gas jet|20|600||0/50/0|4,30|
    Hand grenade, fragmentation|2|50|EXP|10/40/120||
    Hand grenade, gas|2|250||10/40/120||
    Hand grenade, incendiary|2|200|1d6|0/40/120||
    Hand grenade, smoke|2|50||10/40/120||
    Mace canister|0|10||0/3/0||1
    Spear, thrown|4|25|1d6|10/50/120||
    Speargun|3|150|1d6|5/15/30|1,5|
    Dynamite, 1 stick|0.5|15|EXP|10/40/120||`);
  guns('Military weapons', 'C16', `Flame thrower|45|3500|2d6|0/180/0|4,45|-3
    40mm grenade launcher|7|1200|EXP|0/300/900|1,3|
    80mm missile launcher|35|4000|EXP|0/4500/0|1,8|-3
    .30 cal. medium machine gun|80|3000|1d6|200/700/2000|0,3|
    60mm mortar|80|3300|EXP|0/0/12000|1,2|
    .50 cal. heavy machine gun|130|4500|1d8|300/800/2400|0,4|
    105mm howitzer|4000|0|EXP|0/0/30000|1,10|
    105mm tank gun|0|0|EXP|0/2000/6000|1,8|`);
  const more = (name, x) => Object.assign(ARMS[name], x), own = 'The book names no skill for it, so this one is our choice.';
  more('Blowgun', { skill: 'C1' }); more('Compound bow', { skill: 'C5' }); more('Spear, thrown', { skill: 'C3' });
  more('Dart gun', { skill: 'C8', note: 'Nearly silent. Darts can carry a drug or poison. ' + own });
  more('Speargun', { note: 'Works the same in or out of water. ' + own });
  more('Gas jet', { skill: 'C8', note: 'Reaches everyone within 10 feet of the stream. A light wind halves the range; high wind stops it. The effect is that of the gas loaded, Admin Guide p. 8. ' + own });
  more('Hand grenade, fragmentation', { skill: 'C12', blast: 'grenade' }); more('Dynamite, 1 stick', { skill: 'C12', blast: 'stick' });
  const cloud = 'Makes a cloud 5 feet in radius, growing 5 feet a turn to 20.';
  more('Hand grenade, gas', { skill: 'C12', note: cloud + ' Anyone in it makes a \u00bd Willpower check each turn or suffers the gas, Admin Guide p. 8.' });
  more('Hand grenade, incendiary', { skill: 'C12', note: 'Burns everyone within 5 feet for 1d6, then 1 more point a turn until first aid.' });
  more('Hand grenade, smoke', { skill: 'C12', note: cloud + ' Treat anyone in it, or shooting into it, as in total darkness.' });
  more('Mace canister', { skill: 'C8', check: 'dex', note: 'Uses a plain Dexterity check, up to 3 feet. Same effect as tear gas, Admin Guide p. 8.' });
  more('Flame thrower', { skill: 'C14', note: own }); more('40mm grenade launcher', { blast: 'grenade', note: 'The blast is taken as a hand grenade\u2019s, since the book lists none for it.' }); more('80mm missile launcher', { blast: 'missile' });
  for (const k of ['.30 cal. medium machine gun', '.50 cal. heavy machine gun']) more(k, { skill: 'C14', note: 'Belt fed. The book gives no belt length; type in the rounds it holds to have them counted.' });
  more('60mm mortar', { skill: 'C17', blast: 'mortar', indirect: true }); more('105mm howitzer', { skill: 'C19', blast: 'howitzer', indirect: true }); more('105mm tank gun', { skill: 'C18', blast: 'tank' });
  more('.357 Magnum revolver', { magnum: true }); more('.357 snub-nosed revolver', { magnum: true });
  /* printed in the Player's Guide only */
  put('From the Player\u2019s Guide', 'Baseball bat', { skill: 'C22', dmg: '1d6', book: 'close' });
  for (const [k, skill, dmg] of [['Small bow', 'C5', '1d4'], ['Large bow', 'C5', '1d6'], ['Small crossbow', 'C6', '1d4'], ['Large crossbow', 'C6', '1d6']]) put('From the Player\u2019s Guide', k, { skill, dmg, note: 'No ranges are printed for it. Type them in.' });

  const gear = (group, t) => { GEAR[group] = lines(t).map(([name, wt, cost]) => ({ name, wt: n(wt), cost: n(cost) })); };
  gear('Communications', `All-wave radio|10|1000
    Bug detector|0|550
    Direction finder|10|1200
    Hidden transmit mike|0|100
    Miniature tape recorder|1|100
    Miniature radio transceiver|0|250
    Parabolic microphone|5|500
    Radio receiver|3|300
    Telephone oscillograph|15|1000
    Telephone scrambler|1|400
    Telephone tap, transmitter|1|100
    Telephone tap detector|4|50
    Trail bug|0|100
    Trail bug, large|5|1000
    Transmitter locator|20|900
    Voice mask|8|300
    Walkie-talkie|1|50
    Wired microphone|0|25`);
  gear('Tools of the trade', `Bulletproof vest|5|250
    Bulletproof shield and helmet|5|200
    Concealed armor|3|450
    Dart, hypodermic|0|10
    Explosives detector|25|4500
    Fusing cord, 1000 feet|10|10
    Gas detector|12|2000
    Gas mask|2|40
    Geiger counter|4|1000
    Handcuffs|1|30
    Holster|1|25
    Hypodermic needle and syringe|0|1
    Infrared film, 24 pictures|0|10
    Infrared flashlight|4|250
    Light-intensifier goggles|2|300
    Lockpick set|1|300
    Lockpick set, electronic|1|750
    Metal detector, hand-held|8|750
    Metal detector, walk-through|200|2000
    Mini-camera|0|1200
    Parachute|10|300
    Plastique|1|250
    Plunger detonator|8|50
    Radio detonator|1|75
    Radioactive trace powder|1|100
    Scuba gear|40|400
    Silencer|1|100
    Snow skis, poles and boots|10|400
    Telescopic sight, 4x|1|100
    Telescopic sight, 10x|1|500
    Thermite bomb|1|100
    Timer detonator|1|25
    Torch, metal-cutting|25|400
    Truth serum, 1 dose|0|100
    Vehicle trap|75|500`);
  const box = (name, cost) => `Box of ${name}|0|${cost}`;
  gear('Ammunition', [...[['10-16 gauge', 8, 12, 15], ['20 gauge or .410', 6, 9, 12]].flatMap(([k, a, b, c]) => [box(`25 ${k} target loads`, a), box(`25 ${k} buckshot`, b), box(`25 ${k} slugs`, c)]), ...[['.22 or 5.56mm', 4, 6], ['.25 to .32 or 7.62mm', 8, 12], ['.38 and up or 9mm', 10, 15]].flatMap(([k, a, b]) => [box(`${k} rounds`, a), box(`${k} armor-piercing rounds`, b)]), box('.357 magnum rounds', 12)].join('\n'));

  Object.assign(S, { ARMS, GROUPS, GEAR, BLAST,
    /* a weapon ready to carry: loaded, with only plain values stored; the rest is looked up by k */
    arm(name) { const k = Object.keys(ARMS).find(z => z.toLowerCase() === String(name).trim().toLowerCase()), g = ARMS[k]; if (!g) return null; return { name: k, k, skill: g.skill, dmg: g.dmg || '', speed: g.speed || 0, range: [...(g.range || [0, 0, 0])], reload: g.reload || 0, cap: g.cap || 0, left: g.cap || 0, spare: 0, ccv: g.ccv || 0, wt: g.wt || 0, cost: g.cost || 0 }; },
    info: g => (g && ARMS[g.k]) || {},
    blast(g) { const b = g && /^exp/i.test(g.dmg || '') && BLAST[(ARMS[g.k] || {}).blast]; if (!b) return null; const wounds = Array.from({ length: S.dice(b[1]) }, () => { const v = S.dice(b[2]); return { area: S.d(10) - 1, full: v, half: Math.floor(v / 2) }; }); return { full: b[0], reach: b[0] * 2, wounds, text: `${b[1]} wounds of ${b[2]}` }; } });
  if (typeof module !== 'undefined') module.exports = S;
})();
