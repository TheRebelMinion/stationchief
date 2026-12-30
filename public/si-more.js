/* Top Secret/S.I. extra lists from three more books: Commando pp. 41-59, the Agent 13 Sourcebook pp. 86-88 (the 1930s, at 1930s prices) and F.R.E.E. Lancers pp. 43-47 (the near future).
   Figures only; the wording is our own. Skills the books do not name are our choice. */
(() => {
  const S = globalThis.SI || require('./si-g4.js'), { ARMS, GROUPS, GEAR, CARS, CARGROUPS } = S, n = v => +v || 0, lines = t => t.trim().split('\n').map(l => l.trim().split('|'));
  const add = (src, tag) => ({
    guns(type, skill, t) { for (const [k, wt, cost, dmg, range, loads, mod, note] of lines(t)) { const l = loads ? loads.split(';').map(z => { const [c, r, how] = z.split(','); return [n(c), n(r), how || '']; }) : []; put(type, k, { skill, wt: n(wt), cost: n(cost), dmg, range: range.split('/').map(n), ...(l.length ? { cap: l[0][0], reload: l[0][1] } : {}), ...(l.length > 1 ? { loads: l } : {}), speed: n(mod), note: note || '' }); } },
    close(t) { for (const [k, skill, wt, cost, dmg, ccv, note] of lines(t)) put('Close-combat weapons', k, { skill, wt: n(wt), cost: n(cost), dmg, ccv: n(ccv), book: 'close', note: note || '' }); },
    gear(type, t) { GEAR[`${tag}: ${type}`] = lines(t).map(([name, wt, cost]) => ({ name: tag === '1930s' ? name + ', 1930s' : name, wt: n(wt), cost: n(cost), src })); },
    put, name });
  let src = '', tag = ''; const name = (k, L) => tag === '1930s' ? `${k}, 1930s` : L[k] ? `${k}, ${tag}` : k;
  function put(type, k, g) { const nm = name(k, ARMS), group = `${tag}: ${type}`; ARMS[nm] = { name: nm, src, type, ...g }; (GROUPS[group] = GROUPS[group] || []).push(nm); }
  const from = (a, b) => { src = a; tag = b; return add(a, b); };

  let B = from('Commando', 'Commando'); const BM = 'Black-market price.', NP = 'No price listed.', B3 = 'Can also fire three-round bursts.', SIL = 'Built-in silencer.';
  B.guns('Pistols', 'C8', `9mm ASP M39 (U.S.)|1|1400|1d6|10/40/120|7,1|2|Made for concealed carry. Clear grips show the rounds left.
    .45 Colt M-1911A1 (U.S.)|2|400|1d8|20/60/180|8,1|1
    9mm Glock 17 (Austria)|2|500|1d6|10/40/120|17,1|1
    9mm H&K P7 M8 (West Germany)|2|650|1d6|10/35/105|8,1|1
    9mm H&K P7 M13 (West Germany)|3|700|1d6|10/35/105|13,1|1
    9mm M92 SB Beretta (Italy)|2|600|1d6|25/50/150|15,1|1
    9mm M93 Beretta (Italy)|3|925|1d6|15/50/150|15,1;20,1|1|${B3}
    9mm M93 Beretta, with stock (Italy)|3|925|1d6|30/100/200|15,1;20,1||${B3}
    9mm M951R Beretta (Italy)|3|1200|1d6|30/100/200|10,1||Can also fire fully automatic.
    9mm Makarov (USSR)|2|1200|1d6|10/35/105|8,1|1
    9mm P220 SIG (Switzerland)|2|500|1d6|25/50/150|9,1|1
    5.45mm PSM (USSR)|2|700|1d6-1|10/30/100|8,1|2|${BM} Friction Points 3.
    7.65mm Type 67 (China)|2|2000|1d6|10/25/75|9,1|1|${BM} ${SIL} Takes its own caliber only. Friction Points 2.`);
  B.guns('Sniper rifles', 'C9', `7.62mm Beretta sniper rifle (Italy)|15|1200|1d8|240/800/2400|5,2|-1
    7.62mm C1A1 (Canada)|9|800|1d8|180/600/1800|20,2|-1
    7.62mm FR-F2 (France)|13|1000|1d8|240/800/2400|10,2|-1
    7.62mm Galil sniper rifle (Israel)|15|2300|1d8|240/800/2400|20,2|-1|Has a bipod.
    7.62mm H&K G3 SG/1 (West Germany)|12|1500|1d8|240/800/2400|20,2|-1|Fires single shots when sniping, but can fire fully automatic.
    7.62mm L42A1 (U.K.)|8|1000|1d6+1|240/800/2400|10,2|-1
    .300 Magnum WA2000 Walther (West Germany)|18|3100|1d8+1|360/1200/3600|6,2|-2
    7.62mm Mod. 30-11 FN (Belgium)|12|2000|1d8|300/1000/3000|5,2|-1
    7.62mm Mod. 85 Parker-Hale (U.K.)|20|1200|1d8|300/1000/3000|10,2|-1
    7.62mm PM (U.K.)|13|2500|1d8|360/1800/3600|10,2|-1
    .50 RAI Mod. 500 (U.S.)|25|7000|1d10|500/2100/6500|1,4|-3|${BM}
    7.62mm SVD (USSR)|10|1800|1d8|360/1200/3600|10,2|-1|Takes its own 7.62mm round only.
    7.62mm Vaime SSR MK1 (Finland)|10|4000|1d8|90/300/300|5,2|-2|${SIL} The book gives no long range.`);
  B.guns('Submachine guns', 'C10', `9mm C1 (Canada)|7|750|1d6|60/200/600|10,2;30,2
    9mm CB.M2 Benelli (Italy)|8|0|1d6|60/200/600|20,2;30,2;40,2||${NP} Caseless rounds leave no brass. Friction Points 5.
    9mm H&K MP5A3 (West Germany)|7|1000|1d6|80/250/800|15,2;30,2
    9mm H&K MP5KA5 (West Germany)|5.5|870|1d6|20/50/160|15,2;30,2||${B3}
    9mm H&K MP5SD3 (West Germany)|9|1600|1d6|45/150/450|15,2;30,2||${SIL}
    9mm Ingram MAC-11 (U.S.)|9|900|1d6|60/100/300|36,2
    9mm L2A3 Sterling (U.K.)|8|800|1d6|60/200/600|34,2
    9mm L34A1 Sterling (U.K.)|9|1400|1d6|50/160/500|34,2||${SIL}
    .45 M3A1 (U.S.)|9|500|1d8|40/150/420|30,2
    9mm MAT 49 (France)|8|900|1d6|45/150/450|20,2;32,2
    9mm Micro-Uzi (Israel)|5|1700|1d6|30/100/300|20,2|1
    9mm Mini-Uzi (Israel)|7|2000|1d6|50/160/500|20,2;25,2;32,2
    9mm Mk 7 Sterling (U.K.)|5|1200|1d6|20/50/160|10,2;15,2;34,2
    .45 Mod. 10 Ingram (U.S.)|6|900|1d8|75/125/375|30,2
    9mm Mod. 38/49 Beretta (Italy)|7|400|1d6|45/150/450|20,2;40,2
    7.65mm Mod. 61 Skorpion (Czechoslovakia)|5|600|1d6|20/55/170|10,2;20,2
    7.65mm Mod. 61 Skorpion, with stock (Czechoslovakia)|5|600|1d6|50/220/650|10,2;20,2
    9mm Mod. 1938A Beretta (Italy)|11|400|1d6|60/220/650|10,2;20,2;30,2;40,2||The damage and short range are printed on top of each other; 1d6 and 60 are our reading.
    9mm MP-9 (U.S.)|5|800|1d6|30/100/300|36,2
    9mm Spectre M2 (Italy)|7|1300|1d6|30/100/300|30,2;50,2|1
    7.62mm Type 64 (China)|8|3000|1d6|15/45/135|30,2||${BM} ${SIL}
    9mm Uzi (Israel)|8|1500|1d6|60/220/650|25,2;32,2;40,2`);
  B.guns('Shotguns', 'C11', `FN Riot, pump (Belgium)|8|500|1d10|30/110/330|7,7|-1
    Franchi SPAS 12 (Italy)|8|450|1d10|40/120/400|7,7||Can take a grenade launcher, and be fired one-handed at \u221215.
    Franchi SPAS 15 (Italy)|9|0|1d10|40/120/400|6,2||${NP}
    H&K 512, semi-automatic (West Germany)|8|800|1d10|30/100/300|7,7||Spreads to hit two targets at 60 feet or four at 100.
    Ithaca Mod. 37 (U.S.)|7|450|1d10|30/110/330|6,5|-1
    Mossberg Mod. 500 (U.S.)|7|225|1d10|40/130/400|8,7|-1
    Mossberg Mod. 500 Bullpup (U.S.)|11|300|1d10|40/130/400|8,7||Another \u221210 to hit at long range. Friction Points 3.
    Olin/H&K CAWS (U.S.)|10|0|1d10|50/150/500|10,2||${NP} Can fire fully automatic. Friction Points 8.
    Remington M870 MK1 (U.S.)|9|400|1d10|30/100/300|7,7|-1
    RS 202 M2 Beretta (Italy)|7|350|1d10|40/130/400|7,7|-1`);
  B.guns('Assault rifles and light machine guns', 'C9', `5.56mm 33E H&K (West Germany)|11|900|1d6|120/400/1200|25,2
    7.62mm AK-47 (USSR)|10|450|1d8|100/300/1000|30,2
    5.45mm AK-74 (USSR)|8|500|1d6|120/400/1200|30,2
    7.62mm AKM (USSR)|8|600|1d8|100/300/1000|30,2
    5.56mm Colt Commando (U.S.)|6.5|665|1d6|60/200/600|20,2;30,2
    5.56mm FA MAS (France)|9|1100|1d6|100/300/1000|25,2||${B3}
    7.62mm FN FAL Para (Belgium)|10|950|1d8|200/600/2000|20,2
    7.62mm G3 H&K (West Germany)|11|1100|1d8|120/400/1200|20,2
    4.7mm G11 H&K (West Germany)|9|0|1d6|200/600/1800|50,2||${NP} Caseless. ${B3}
    5.56mm Galil (Israel)|10|1000|1d6|160/550/1600|35,2;50,2
    5.56mm L85A1 (U.K.)|11|0|1d6|200/600/2000|30,2||${NP}
    5.56mm M16A2 (U.S.)|8.5|2000|1d6|200/600/2000|20,2;30,2||${B3}
    5.56mm M76F (Finland)|10|850|1d6|120/400/1200|15,2;20,2;30,2
    5.56mm R4 (South Africa)|11|900|1d6|160/550/1600|35,2;50,2
    5.56mm Ruger AC-556F (U.S.)|7|1200|1d6|100/300/1000|5,2;20,2;30,2||${B3}
    5.56mm SC70/223 Short Beretta (Italy)|9|1300|1d6|180/600/1800|30,2
    5.56mm SG540 SIG (Switzerland)|8|900|1d6|180/600/1800|20,2;30,2||${B3}
    5.56mm Steyr AUG (Austria)|9|500|1d6|150/500/1500|30,2;42,2
    7.62mm Type 56 (China)|9|500|1d8|100/300/1000|30,2`);
  B.guns('Machine guns', 'C14', `7.62mm Degtyarev DPM (USSR)|26|1500|1d8|240/800/2400|47,4|-1|Friction Points 6.
    7.62mm FN MAG (Belgium)|24|2700|1d8|240/800/2400|100,7,belt|-1
    7.62mm H&K 11A1 (West Germany)|18|2000|1d8|180/600/1800|20,3|-1
    7.62mm L7A2 (U.K.)|24|2200|1d8|240/800/2400|50,3,clip;100,5,belt|-1
    5.56mm L86A1 (U.K.)|14|0|1d6|150/500/1500|30,2||${NP}
    7.62mm M60E3 (U.S.)|19|4000|1d8|300/1000/3000|100,4,belt|-1
    5.56mm Minimi Para (Belgium)|16|0|1d6|150/500/1500|30,2,clip;200,6,belt|-1|${NP}
    7.62mm RPK (USSR)|15|3500|1d8|240/800/2400|30,3;40,3;70,3|-1
    5.56mm Steyr AUG LSW (Austria)|12|5000|1d6|160/500/1500|30,2;42,2`);
  B.gear('Clothing', `Ghillie suit|0|150
    Head netting, camouflage|0|6
    Head scarf|0|2
    Hiking boots|0|100
    Insulated gloves, winter camouflage|0|20
    Insulated pants, winter camouflage|0|50
    Jungle boots|0|50
    Leather gloves|0|15
    Long underwear|0|15
    Pants, any camouflage|0|30
    Parka, winter camouflage|0|100
    Poncho|0|20
    Rain suit|0|40
    Shirt, any camouflage|0|30
    Socks|0|4
    Suspenders|0|12
    Sweater|0|50
    Tennis shoes|0|30
    Underwear|0|2
    Wool watch cap|0|6`);
  B.gear('Personal equipment', `Brass catcher|0|25
    Camouflage netting, 10 feet square|0|500
    Camouflage paint stick|0|4
    Canteen|0|20
    Chocks|0|25
    Compass|0|20
    Compass, audio|0|150
    Entrenching tool|0|15
    First-aid kit, field|0|4000
    First-aid kit, personal|0|30
    Flashlight, waterproof|0|30
    Gas mask, military|0|100
    Goggles|0|10
    Hammock|0|40
    Handcuffs, military|0|25
    Jumar ascender|0|100
    Knife, survival|0|70
    Luminous tape|0|3
    Note pad, waterproof|0|5
    Nylon webbing strap, 10 feet|0|5
    Parachute cord|0|10
    Penlight, waterproof|0|10
    Pocket altimeter|0|50
    Climbing rope, 50 feet|0.5|200
    Rucksack|0|100
    Signal flare gun, one shot|0|50
    Signal mirror|0|5
    Survival kit|0|20
    Tire patch kit|0|5
    Web belt|0|15
    Wire saw|0|5`);
  B.gear('Observation and detection', `AN/PVS-4 starlight scope, 4x|3.5|4500
    AN/PVS-5A night-vision goggles|2|3000
    Armored waterproof binoculars, 7x|2|400
    BIS electronic stethoscope|2|200
    HHI-8 thermal imager, 2x to 5x|12|10000
    Leatherwood sniper sight, 3x to 9x|2|500
    Parabolic mike, hand-held|2|150
    Redfield sniper sight, 12x|1|700
    Stabiscope Fujinon binoculars, 10x|4.5|3000
    SUSAT L9A1 sight, 4x|1|500
    TSN-1 spotting scope, 20x|5|600
    Varo Nite-Eye, 3x|1|3000
    ACOUBUOY acoustic sensor (black market)|5|2000
    ADSID/S seismic sensor (black market)|13|5000
    AN/PQS-1B hand-held sonar|22|2000
    EMID magnetic sensor (black market)|14|3000
    Nitewatch intruder alarm|1|75
    PEWS magnetic sensor set (black market)|20|5000
    Radar detector, military|1|350`);
  B.gear('Special ammunition, box of 25', `5.56mm armor-piercing (+1 damage)|0|25
    5.56mm penetrator (+2 damage)|0|30
    5.56mm tracer (\u221215 to hit)|0|30
    7.62mm NATO armor-piercing|0|20
    7.62mm NATO incendiary (+1 damage)|0|40
    7.62mm NATO tracer (\u221215 to hit)|0|25
    7.62mm Warsaw Pact armor-piercing|0|40
    7.62mm Warsaw Pact incendiary (+1 damage, black market)|0|50
    7.62mm Warsaw Pact sniper rounds|0|30
    7.65mm rounds for the Type 67|0|50
    9mm tracer (\u221215 to hit)|0|25
    .45 tracer (\u221215 to hit)|0|45
    .50 ball|0|20
    .50 armor-piercing (black market)|0|150
    .50 armor-piercing explosive (+2 damage, \u221220 to hit, black market)|0|300
    12 gauge slugs (+2 damage)|0|12`);

  B = from('Agent 13 Sourcebook', '1930s');
  B.close(`Axe|C22|3|5|1d6+1|13
    Billy club|C22|2|1|1d6|10
    Brass knuckles|C21|1|1|1d4+1|5
    Foil|C24|2|25|1d8|12
    Knife, pocket|C23|1|1|1d4|6
    Knife, hunting|C23|1|2|1d6|8
    Polearm|C26|10|50|1d10|15
    Stiletto|C23|1|3|1d6|9
    Switchblade|C23|1|3|1d6|8
    Sword|C25|3|20|1d8|15`);
  B.guns('Pistols', 'C8', `.22 revolver|1|20|1d6|10/50/150|6,3|1
    7.62mm Russian 1895|2|20|1d6|10/40/110|7,3|1
    7.62mm Tokarev self-load|2|22|1d6|10/40/120|7,1|1
    7.65mm Mauser self-load|2|25|1d6|10/50/130|8,1|1
    7.65mm Walther PP self-load|2|25|1d6|10/40/120|8,1|1
    8mm Japanese No. 14|2|20|1d6|10/40/150|8,1|1
    9mm Browning HP35|2|30|1d6+1|20/70/200|13,1|1
    9mm P08 Luger self-load|2|30|1d6|20/60/180|8,1|1
    9mm Walther P38|2|30|1d6|10/40/120|8,1|1|The rounds are missing in print; 8 comes from the Equipment Inventory.
    .38 Smith & Wesson Special|2|25|1d6+1|20/60/180|6,3|1|The book prints 3 rounds; 6 is our reading.
    .45 Colt Peacemaker|2|22|1d8|60/90/180|6,3|1
    .45 U.S. Gov. self-load|2|30|1d8|60/90/180|6,3|1`);
  B.guns('Rifles and carbines', 'C9', `6.5mm Arisaka|8|25|1d6|150/500/1500|14,2
    7.92mm Kar 98|8|29|1d8|200/600/1200|14,2
    .30 M1 Garand|8|20|1d8|150/500/1500|8,2
    .30-06 Springfield|8|30|1d8|150/500/1600|13,2
    .303 Lee-Enfield|8|20|1d6+1|150/500/1500|16,5
    .450 H&H Elephant|8|50|1d10+1|200/600/1800|14,5`);
  B.guns('Submachine guns', 'C10', `.45 M3 Grease Gun|8|40|1d8|40/150/420|30,2
    .45 Thompson|11|40|1d8|30/100/330|20,2,clip;50,3,drum
    9mm Schmeisser|9|40|1d8|60/100/300|32,2`);
  const car = (type, k, g) => { const nm = name(k, CARS), group = `${tag}: ${type}`; CARS[nm] = { name: nm, src, type, group, ...g }; (CARGROUPS[group] = CARGROUPS[group] || []).push(nm); };
  for (const [k, max, accel, handl, brake, prot, pass, range, cost] of lines(`1934 Lagonda Rapide|108|10|10|35|30|4|110|6000
    1930 Cadillac|90|6|-10|20|50|6|70|4500
    1932 Duesenberg SJ|130|12|0|25|20|2|100|25000
    1932 Stutz Bearcat|100|10|0|30|30|2|120|5000
    1935 Ford Coupe|95|7|-5|25|40|5|200|600
    1934 Buick Century|100|8|0|25|40|4|150|1000
    1938 Nash|85|6|0|25|40|5|150|1200
    Pickup truck|75|6|-10|20|50|2|140|1500`)) car('Automobiles', k, { skill: 'G4', max: n(max), accel: n(accel), handl: n(handl), brake: n(brake), prot: n(prot), pass: n(pass), range: n(range), cost: n(cost), tires: 4 });
  for (const [k, skill, max, stall, ceil, prot, pass, range, cost, note] of lines(`Curtiss P6|G23|200|80|24|30|1|570|17000
    Boeing F4|G23|180|70|27|25|1|580|16500
    Focke-Wulf 44|G23|110|50|13|30|2|400|16000
    Gloster Gladiator|G23|250|90|32|30|1|430|18000
    Cierva Autogyro|G25|190|0|12|25|2|220|19000|The price is printed as 19,00; we read it as $19,000.
    Zeppelin|G24|60|0|8|0|60|6000|100000
    Boeing 247|G24|160|70|18|50|12|550|50000
    Douglas DC-2|G24|180|80|20|50|16|1200|55000`)) car('Aircraft', k, { aircraft: true, skill, max: n(max), accel: 0, handl: 0, brake: 0, prot: n(prot), pass: n(pass), range: n(range), cost: n(cost), stall: n(stall), ceil: n(ceil), note: note || '' });

  B = from('F.R.E.E. Lancers', 'Lancers'); const LZ = 'A burst uses 10 charges.', TZ = 'The dart does 1 point; then a Willpower check or unconscious for 2d6 minutes.', BB = 'Fires beanbags: bruise damage.', NET = 'No damage. Cuts Reflexes, Movement and Dexterity by 1d100% for 1d4 turns, and holds the target until untangled. \u221210 indoors.';
  B.guns('Lasers and pulsers', 'C8', `Sandusky X-13 laser (U.S.)|30|4000|3d6|50/150/300|50,30|-1|${LZ} Recharges 1 shot a turn from a wall socket.
    TI-45p laser (U.S./South Korea)|25|5000|3d6|25/50/100|30,3||${LZ} Power clips cost $100; the charger $500.
    Silver Spector laser (U.K.)|40|5500|4d4|50/100/300|40,5||${LZ} Power clips cost $100; the charger $500.
    Hrun laser (USSR)|45|6000|2d8+2|100/150/300|50,50|-1|${LZ} Recharges 1 shot a turn from a wall socket.
    Beretta/Douglas Nova laser (Italy)|10|7000|1d6|10/50/100|20,20||${LZ} A belt-worn prototype.
    Model V \u201cJocko\u201d pulser (U.S.)|2|200|1d6|30/60/90|10,0|1|Throwaway. Silent. \u221210 for each shot after the fifth.
    Model VI \u201cRalphie\u201d pulser (U.S.)|1|600|1d6|30/50/150|10,0|2|Throwaway. Silent. \u221210 for each shot after the fifth.`);
  B.guns('Tasers, beanbag guns and net guns', 'C8', `20v Malamuke taser (U.K.)|15|79|1|5/20/50|2,2|1|${TZ}
    30v Grasscutter taser (Ireland)|4|150|1|5/10/50|2,1|2|${TZ}
    25v TI-20x taser (U.S.)|2|100|1|10/20/40|2,1|2|${TZ}
    Tabor Bashmaster|1|100|1d6|10/20/100|1,1||${BB}
    Creason Ministun (Taiwan)|0.5|80|1d4|0/20/0|2,2||${BB} Worn on the wrist.
    Tabor Stunnetto|0.5|85|1d4|0/10/0|1,3|2|${BB}
    GR-7000 \u201cGorby\u201d (USSR)|2|120|1d8|0/30/0|3,1||${BB}
    United Weapons Stunbust Auto|12|400|1d4|0/40/130|100,5,belt|-1|${BB} On a tripod; bursts of up to 10.
    .308 Netmaster (U.S.)|15|2000|0|10/50/110|1,6||${NET} Covers 12 feet square.
    Cassandra 332 \u201cBoloboy\u201d (Mexico)|10|1500|0|10/30/50|1,4||${NET} For one target.
    United Weapons Anaconda (U.S.)|16|2300|0|10/60/100|1,5||${NET} Covers 12 feet square.`);
  B.guns('Other ranged weapons', 'C14', `SM-23 flame thrower (U.S.)|45|3500|2d6|0/180/0|4,45|-3
    Remco Squeezefire 1000 (U.S./Taiwan)|1|100|1d6|0/20/0|1,0|2|One use. The size of an oven baster.
    Wallaby wrist rockets (Australia/China)|3|500|1d6|100/300/600|3,1|1|Refills: standard $100; armor-piercing $200, 1d8; incendiary $300, 2d6; paint $50, no damage; explosive $500.`);
  ARMS['Remco Squeezefire 1000 (U.S./Taiwan)'].skill = 'C8'; ARMS['Wallaby wrist rockets (Australia/China)'].skill = 'C8';
  B.guns('Submachine guns', 'C10', 'Ingram M-11ss Stuttershot (U.S.)|8|550|1d6|60/100/300|36,2||With a Reflexes check, a burst hits only the targets chosen.');
  B.close('Electrical shock device (zapper)|C22|0.5|200|1d4|15|Constitution damage, and a Constitution check to stay awake.');
  if (typeof module !== 'undefined') module.exports = S;
})();
