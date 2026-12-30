/* Top Secret/S.I. extra lists from the G4 File: weapons pp. 36-53, vehicles pp. 55-79, devices pp. 5-19. Figures only; wording is our own.
   Guns that repeat the Equipment Inventory with the same figures are left out. The book calls everything in it optional. */
(() => {
  const S = globalThis.SI || require('./si-arms.js'); if (!S.CARS) require('./si-cars.js'); const { ARMS, GROUPS, GEAR, CARS, CARGROUPS } = S, n = v => +v || 0, big = v => Math.max(...(String(v).match(/\d+/g) || [0]).map(Number)), lines = t => t.trim().split('\n').map(l => l.trim().split('|'));
  const TYPE = { 'Hidden close-combat weapons': 'Close-combat weapons', 'Unconventional close-combat weapons': 'Close-combat weapons', 'General purpose machine guns': 'Machine guns', 'Medium machine guns': 'Machine guns', 'Heavy machine guns': 'Machine guns', 'Plastic pistols': 'Pistols', 'Flare pistol': 'Other ranged weapons', 'Secret weapons': 'Hidden and unusual weapons', 'Unconventional weapons': 'Hidden and unusual weapons' };
  const put = (group, name, g) => { const type = TYPE[group] || group; group = 'G4: ' + group; if (ARMS[name]) name += ', G4 File'; ARMS[name] = { name, src: 'G4 File', type, ...g }; (GROUPS[group] = GROUPS[group] || []).push(name); return ARMS[name]; };
  const guns = (group, skill, t, x) => { for (const [name, wt, cost, dmg, range, loads, mod, note] of lines(t)) { const l = loads ? loads.split(';').map(z => { const [c, r, how] = z.split(','); return [n(c), n(r), how || '']; }) : []; put(group, name, { skill, wt: n(wt), cost: n(cost), dmg, range: range.split('/').map(n), ...(l.length ? { cap: l[0][0], reload: l[0][1] } : {}), ...(l.length > 1 ? { loads: l } : {}), speed: n(mod), ...(note ? { note } : {}), ...x }); } };
  guns('Pistols', 'C8', `7.62mm 48-M (Hungary)|2|375|1d6|15/50/150|8,1|1
.22 Arminius (Weirauch) HW-3 (West Germany)|1|400|1d6|15/55/165|8,2|2
.45 Ballister Molina M-1927 (Argentina)|2|300|1d8|60/90/180|8,1|1
.32 Beretta M-1951 (Italy)|1|675|1d6|45/150/450|8,1|2
.38 Enfield No.2 Mk I (U.K.)|1|275|1d8|10/40/120|6,3,by hand;6,1,quickloader|1
9mm Lahti M-35 (Finland)|2|250|1d6|15/50/150|8,1|1
.45 M-1914 (Norway)|2|300|1d8|60/90/180|8,1|1
9mm M-39 (Sweden)|2|400|1d6|10/40/120|8,1|1
9mm M-40 (Sweden)|2|250|1d6|15/50/150|8,1|1
9mm M-50 (France)|2|375|1d6|15/50/150|9,1|1
7.62mm M-51 (China)|2|375|1d6|15/50/150|8,1|1
7.62mm M-52 (Czechoslovakia)|2|375|1d6|15/50/150|8,1|1
7.62mm M-57 (Yugoslavia)|2|375|1d6|15/50/150|8,1|1
7.65mm M-67 (Yugoslavia)|2|375|1d6|15/50/150|6,1|1
9mm M-67 (Yugoslavia)|2|375|1d6|15/50/150|6,1|1
9mm Makarov (USSR)|2|375|1d6|10/35/105|8,1|1
9mm Model 64 (Poland)|1|375|1d6|10/35/105|8,1|1
.45 Obregon (Mexico)|2|275|1d8|15/50/150|7,1|1
9mm PA-63 (Hungary)|1|375|1d6|15/50/150|7,1|1
9mm Pistole M (East Germany)|2|375|1d6|10/35/105|8,1|1
7.62mm Pistolet TT (Poland)|2|375|1d6|15/50/150|8,1|1
9mm Radom Wz-35 (Poland)|2|275|1d6|15/50/150|8,1|1
9mm SIG M-49 (Switzerland)|2|375|1d6|20/60/180|8,1|1
7.65mm SIG M-49 (Switzerland)|2|375|1d6|20/60/180|8,1|1
9mm Super Star (Spain)|2|375|1d6|15/50/150|8,1|1
7.62mm Tokarev TT-33 (USSR)|2|375|1d6|15/50/150|8,1|1
7.62mm Type 54 (China)|2|375|1d6|15/50/150|8,1|1
7.65mm Walther PP (West Germany)|2|450|1d6|10/35/105|8,1|1
9mm Walther PP (West Germany)|2|450|1d6|10/35/105|8,1|1
6.35mm Walther PP (West Germany)|2|450|1d6|10/35/105|8,1|1
.22 Walther PP (West Germany)|2|450|1d6|10/35/105|8,1|1
.22 Zip Gun|3|25|1d4|10/35/100|1,1|2`);
  guns('Rifles and carbines', 'C9', `7.62mm AMD-65 (Hungary)|9|350|1d8|120/400/1200|30,2|
7.62mm BM-59 Alpine Rifle (Italy)|10|375|1d8|150/500/1500|20,2|
7.62mm BM-59 Paratroop Rifle (Italy)|10|375|1d8|120/400/1200|20,2|
.30-06 Browning Automatic Rifle (U.S.)|19|320|1d6+1|240/800/2400|20,2|
7.62mm Browning Automatic Rifle (U.S.)|19|320|1d6+1|240/800/2400|20,2|
7.62mm CETME (full charge) (Spain)|9|325|1d8|165/550/1650|20,2|
7.62mm CETME (reduced charge) (Spain)|9|325|1d8|150/500/1500|20,2|
5.56mm Colt Commando Rifle (U.S.)|6|300|1d6|60/200/600|20,2|
5.56mm FA MAS (France)|7|350|1d6|90/300/900|25,2|
5.56mm FN CAL (Belgium)|7|375|1d6|120/400/1200|20,2;30,2|
5.56mm FN FNC (Belgium)|10|375|1d6|180/600/1800|30,2|
7.5mm FRF-1 (France)|8|400|1d8|255/850/2550|10,2|
7.62mm FRF-1 (France)|8|400|1d8|255/850/2550|10,2|
7.62mm FRF-2 (France)|13|425|1d8|240/800/2400|10,2|
5.56mm Galil SAR (Israel)|8|350|1d6|120/400/1200|35,2;50,2|
4.7mm H&K G-11 (West Germany)|9|750|1d6|240/800/2400|50,2|
5.56mm H&K G-41 (West Germany)|9|375|1d6|180/600/1800|30,2|
5.56mm H&K-33 (West Germany)|8|450|1d6|150/500/1500|20,2;30,2;40,2|
7.92mm Hakim (Egypt)|10|325|1d6|175/580/1740|10,2|
7.62mm L1-A1 (U.K.)|11|450|1d8|180/600/1800|20,2|
7.62mm L1-A1 F1 (Australia)|12|475|1d8|180/600/1800|20,2|
7.62mm Lee-Enfield No.4 Mk I (U.K.)|8|300|1d6+1|150/500/1500|16,5|
6.5mm Ljungman AG-42 (Sweden)|10|350|1d6|175/580/1740|10,2|
.30-06 M-1 Garand (U.S.)|9|250|1d6+1|165/550/1650|8,2|
7.62mm M-14 and M-14E2 (U.S.)|9|350|1d8|165/550/1650|20,2|
.30-06 M-1903A (U.S.)|11|245|1d6+1|270/900/2700|5,2|
7.5mm M-1936-CR39 (folding stock) (France)|8|325|1d6|135/450/1350|5,2|
7.5mm M-49 (France)|10|350|1d6|160/540/1620|10,2|
7.5mm M-49/56 (France)|9|350|1d6|160/540/1620|10,2|
7.62mm M-54 (Czechoslovakia)|9|375|1d6|240/800/2400|5,2|
7.62mm M-59/66 (Yugoslavia)|8|300|1d8|135/450/1350|10,2|
7.5mm MAS-36 (France)|8|325|1d6|150/500/1500|5,2|
7.92mm Mauser Kar 98k (West Germany)|9|400|1d6+1|165/550/1650|5,2|
7.62mm Model 64 (Japan)|9|425|1d8|150/500/1500|20,2|
7.62mm Mosin-Nagrant M-1944 (USSR)|9|325|1d6|180/600/1800|5,2|
5.56mm R-4 (South Africa)|11|375|1d6|120/400/1200|35,2|
7.62mm RASHID (Egypt)|9|475|1d6|135/450/1350|10,2|
7.62mm Remington Model 700 (U.S.)|7|450|1d6|245/820/2460|5,2|
5.56mm Ruger Mini-14 (U.S.)|7|200|1d8|115/375/1125|20,2|
.30 SAFN Model 49 (Belgium)|10|475|1d6|205/680/2040|10,2|
7mm SAFN Model 49 (Belgium)|10|475|1d6|205/680/2040|10,2|
7.65mm SAFN Model 49 (Belgium)|10|475|1d6|205/680/2040|10,2|
7.92mm SAFN Model 49 (Belgium)|10|475|1d6|205/680/2040|10,2|
5.56mm SC-70 (Italy)|9|475|1d6|180/600/1800|30,2|
5.56mm SG-540 (Switzerland)|8|500|1d6|120/400/1200|20,2;30,2|
7.62mm SG-542 (Switzerland)|9|525|1d8|120/400/1200|30,2|
7.62mm SIG-510-4 (Switzerland)|9|550|1d8|150/500/1500|20,2|
5.56mm SIG-530 (Switzerland)|8|575|1d6|120/400/1200|30,2|
5.56mm SIG-550 (Switzerland)|10|600|1d6|180/600/1800|30,2|
7.62mm SKS (USSR)|8|300|1d8|135/450/1350|10,2|
5.56mm Steyr AUG (Austria)|9|600|1d6|180/600/1800|30,2|
7.5mm Stg-57 (Switzerland)|12|550|1d8|135/450/1350|24,2|
5.56mm Stoner 63 XM-22 (U.S.)|7|30|1d6|150/500/1500|30,2|
7.62mm SVD Dragunov (USSR)|10|425|1d8|270/900/2700|10,2|
7.62mm Type 53 (China)|9|325|1d6|180/600/1800|5,2|
7.92mm Type D Browning (Belgium)|20|350|1d6+1|420/1400/4200|20,2|
.30-06 Type D Browning (Belgium)|20|350|1d6+1|420/1400/4200|20,2|
7.62mm Vz-58 (Czechoslovakia)|7|575|1d8|120/400/1200|30,2|
.300-magnum Walther 2000 (West Germany)|18|750|1d8|360/1200/3600|6,2|
5.56mm XM-19 Serial Flechette Rifle (U.S.)|9|500|1d4|150/500/1500|50,2|`);
  guns('Submachine guns', 'C10', `9mm Beretta 38/49 Model 4 (Italy)|7|400|1d6|45/150/450|20,2;40,2|
9mm Beretta Model 12 (folding stock) (Italy)|7|400|1d6|30/100/300|20,2;30,2;40,2|
9mm Beretta Model 12 (wooden stock) (Italy)|9|400|1d6|30/100/300|20,2;30,2;40,2|
5.56mm Bushmaster (U.S.)|6|400|1d6|180/600/1800|30,2|
9mm Carl Gustav M45-B (Sweden)|7|400|1d6|45/150/450|36,2|
.30 Cristobal Model 2 (Dominican Republic)|8|400|1d6+1|90/300/900|25,2;30,2|
9mm F1-A1 (Australia)|7|400|1d6|35/120/360|34,2|
9mm FBP M/48 (Portugal)|8|400|1d6|30/100/300|32,2|
9mm H&K 5-A2 (West Germany)|5|400|1d6|45/150/450|10,2;15,2;30,2|
9mm H&K 5-A3 (West Germany)|6|400|1d6|45/150/450|10,2;15,2;30,2|
9mm H&K MP-5 (West Germany)|5|400|1d6|45/150/450|10,2;15,2;30,2|
9mm Hovea M-49 (Denmark)|7|400|1d6|45/150/450|36,2;50,2|
9mm INA 953 (Brazil)|7|500|1d6|45/135/450|32,2|
.45 Ingram MAC-10 (U.S.)|6|175|1d8|75/125/375|30,2|
9mm Ingram MAC-10 (U.S.)|6|175|1d6|75/125/375|32,2|
7.62mm K-50m (Vietnam)|9|375|1d6|45/150/450|35,2,clip;71,3,drum|
7.62mm M-22 (Iran)|9|375|1d6|45/150/450|35,2,clip;71,3,drum|
9mm M-23 (fixed stock) (Czechoslovakia)|7|400|1d6|60/200/600|24,2;40,2|
7.62mm M-24 (fixed stock) (Czechoslovakia)|9|400|1d8|60/200/600|32,2|
9mm M-25 (folding stock) (Czechoslovakia)|7|400|1d6|60/200/600|24,2;40,2|
7.62mm M-26 (folding stock) (Czechoslovakia)|9|400|1d8|60/200/600|32,2|
7.62mm M-48 (Hungary)|9|375|1d6|45/150/450|35,2,clip;71,3,drum|
7.6mm M-56 (Yugoslavia)|7|400|1d6|20/75/225|32,2|
9mm M-63 (with stock) (Poland)|4|375|1d6|60/200/600|15,2;25,2|
9mm M-63 (without stock) (Poland)|4|375|1d6|15/50/150|15,2;25,2|
9mm Madsen M-53 (Denmark)|7|500|1d6|45/135/450|32,2|
9mm Madsen M-53 Mk II (Denmark)|7|525|1d6|45/135/450|32,2|
9mm MAT-49 (France)|8|400|1d6|45/150/450|32,2|
9mm Owen Mk I (Australia)|9|450|1d6|35/120/360|32,2|
7.62mm PPS-43 (USSR)|8|375|1d6|20/75/225|35,2|
7.62mm PPS-43/52 (USSR)|8|375|1d6|20/75/225|35,2|
7.62mm PPSh-41 (USSR)|9|375|1d6|45/150/450|35,2,clip;71,3,drum|
9mm Sten Mk II (U.K.)|6|250|1d6|20/75/225|32,2|
9mm Sterling C-4 (Canada)|6|350|1d6|60/200/600|34,2|
9mm Sterling L2-A3 (U.K.)|6|350|1d6|60/200/600|34,2|
9mm Steyr MP-69 (Austria)|6|525|1d6|30/100/300|25,2;32,2|
.45 Type 36 (China)|8|375|1d8|30/100/300|30,2|
9mm Type 36 (China)|8|375|1d8|30/100/300|30,2|
7.62mm Type 43 (China)|8|375|1d6|20/75/225|35,2|
7.62mm Type 49 (North Korea)|9|425|1d6|45/150/450|71,3,drum|
7.62mm Type 50 (China)|9|425|1d6|45/150/450|35,2|
9mm Vigneron M-2 (Belgium)|7|475|1d6|45/150/450|32,2|
7.65mm Vz-61 Skorpion (Czechoslovakia)|3|550|1d6|20/75/225|10,2;20,2|
9mm Z-62 Star (Spain)|6|425|1d6|30/100/300|20,2;30,2;40,2|`);
  guns('Assault rifles and light machine guns', 'C9', `7.92mm 30-J (Yugoslavia)|21|475|1d8|270/900/2700|20,2|
7.65mm 30-J (Yugoslavia)|21|475|1d8|270/900/2700|20,2|
7.0mm 30-J (Yugoslavia)|21|475|1d8|270/900/2700|20,2|
.303 30-J (Yugoslavia)|21|475|1d8|270/900/2700|20,2|
.30 30-J (Yugoslavia)|21|475|1d8|270/900/2700|20,2|
5.56mm Armalite AR-18 (U.S.)|7|300|1d8|135/450/1350|20,2|
7.62mm BM-59 Standard Rifle (Italy)|10|375|1d8|150/500/1500|20,2|
7.62mm Bren L-4 (U.K.)|24|400|1d8|180/600/1800|30,2|
7.62mm Bren L-4A1 (U.K.)|24|400|1d8|180/600/1800|30,2|
7.62mm Bren Mk III (U.K.)|19|450|1d8|190/640/1920|30,2,clip;50,3,drum;100,3,drum|
.303 Bren Mk III (U.K.)|19|450|1d8|190/640/1920|30,2,clip;50,3,drum;100,3,drum|
7.92mm Bren Mk III (U.K.)|19|450|1d8|190/640/1920|30,2,clip;50,3,drum;100,3,drum|
7.62mm DP/DPM (USSR)|20|450|1d8|240/800/2400|47,3,drum|
.30-06 FN FAL (FAR) (Belgium)|10|450|1d8|150/500/1500|20,2|
7mm FN FAL (FAR) (Belgium)|10|450|1d8|150/500/1500|20,2|
7.65mm FN FAL (FAR) (Belgium)|10|450|1d8|150/500/1500|20,2|
7.92mm FN FAL (FAR) (Belgium)|10|450|1d8|150/500/1500|20,2|
5.56mm Galil ARM (Israel)|9|325|1d6|180/600/1800|35,2;50,2|
7.62mm Galil SAW (Israel)|11|500|1d8|180/600/1800|50,2|
7.62mm H&K 11-E (West Germany)|19|550|1d8|180/600/1800|20,2|
5.56mm H&K 13-E (West Germany)|19|525|1d8|180/600/1800|30,2|
7.62mm H&K 21 (West Germany)|16|575|1d8|240/800/2400|20,2,clip;80,3,drum|
5.56mm H&K 21 (West Germany)|16|575|1d8|240/800/2400|20,2,clip;80,3,drum|
7.62mm IMG-K (East Germany)|11|500|1d8|240/800/2400|30,2;40,2;75,2|
7.62mm Kalashnikov AK-47 (USSR)|9|450|1d8|120/400/1200|30,2|
5.56mm M-16A2 (U.S.)|8|300|1d8|180/600/1800|30,2|
7.5mm M-1925/29 (France)|20|450|1d8|240/800/2400|25,2|
5.56mm M-249 Minimi (U.S.)|22|650|1d8|180/600/1800|200,3,belt|
7.5mm M-51 (Switzerland)|35|500|1d8|240/800/2400|50,3,belt;250,3,belt|
7.62mm M-65A/M-65B (Yugoslavia)|11|500|1d8|240/800/2400|30,2;40,2;75,2|
5.56mm M70-78 (Italy)|13|450|1d8|180/600/1800|40,2|
7mm Madsen (Denmark)|22|550|1d8|270/900/2700|30,2|
.303 Madsen (Denmark)|22|550|1d8|270/900/2700|30,2|
.30-06 Madsen (Denmark)|22|550|1d8|270/900/2700|30,2|
7.92mm Madsen (Denmark)|22|550|1d8|270/900/2700|30,2|
6.5mm Madsen (Denmark)|22|550|1d8|270/900/2700|30,2|
7.62mm Madsen Saetter (Denmark)|34|525|1d8|240/800/2400|50,3,belt|
6.5mm Madsen Saetter (Denmark)|34|525|1d8|240/800/2400|50,3,belt|
7mm Madsen Saetter (Denmark)|34|525|1d8|240/800/2400|50,3,belt|
7.92mm Madsen Saetter (Denmark)|34|525|1d8|240/800/2400|50,3,belt|
7.62mm MG-3 (with bipod) (West Germany)|26|550|1d8|240/800/2400|50,3,belt|
7.92mm MG-42 (with bipod) (West Germany)|26|500|1d8|240/800/2400|50,2|
7.62mm MG-42/59 (with bipod) (West Germany)|26|550|1d8|240/800/2400|50,3,belt|
5.56mm Model 70/223 AR (Italy)|8|500|1d8|120/400/1200|30,2|
7.62mm PKM (USSR)|25|425|1d8|240/800/2400|100,3,belt|
.30-06 RM-2 (Mexico)|14|450|1d8|240/800/2400|20,2|
7.62mm RP-46 (USSR)|29|575|1d8|240/800/2400|47,3,drum;250,3,belt|
7.2mm RPD (USSR)|15|475|1d8|240/800/2400|100,3,belt|
7.62mm RPK (USSR)|11|500|1d8|240/800/2400|30,2;40,2;75,2|
5.45mm RPK-74 (USSR)|11|525|1d8|180/600/1800|40,2|
7.92mm SARAC (with bipod) (Yugoslavia)|26|475|1d8|240/800/2400|50,2|
7.92mm SB-30 (Romania)|21|475|1d8|270/900/2700|20,2|
7.65mm SB-30 (Romania)|21|475|1d8|270/900/2700|20,2|
7.0mm SB-30 (Romania)|21|475|1d8|270/900/2700|20,2|
.303 SB-30 (Romania)|21|475|1d8|270/900/2700|20,2|
.30 SB-30 (Romania)|21|475|1d8|270/900/2700|20,2|
5.56mm Steyr LSW (West Germany)|12|550|1d8|180/600/1800|42,2|
7.62mm Type 56/56-1 (China)|20|450|1d8|240/800/2400|47,3,drum|
7.62mm Type 62 (USSR)|20|450|1d8|240/800/2400|47,3,drum|
7.62mm Type 67 (China)|25|425|1d8|240/800/2400|100,3,belt|
7.62mm Vz-52 (Czechoslovakia)|20|475|1d8|240/800/2400|25,2,clip;100,3,belt|
7.62mm Vz-52/57 (Czechoslovakia)|20|475|1d8|240/800/2400|25,2,clip;100,3,belt|
5.56mm XL-86E1 (U.K.)|15|575|1d8|180/600/1800|30,2|
7.92mm ZB-26/30 (Czechoslovakia)|21|475|1d8|270/900/2700|20,2|
7.65mm ZB-26/30 (Czechoslovakia)|21|475|1d8|270/900/2700|20,2|
7.0mm ZB-26/30 (Czechoslovakia)|21|475|1d8|270/900/2700|20,2|
.303 ZB-26/30 (Czechoslovakia)|21|475|1d8|270/900/2700|20,2|
.30 ZB-26/30 (Czechoslovakia)|21|475|1d8|270/900/2700|20,2|`);
  guns('General purpose machine guns', 'C14', `7.62mm H&K 21-E (West Germany)|27|550|1d8|180/600/1800|100,3,belt|
5.56mm H&K 23-E (West Germany)|25|575|1d8|180/600/1800|200,3,belt|
7.62mm L-7 (on bipod) (U.K.)|24|675|1d8|240/800/2400|250,3,belt|
6.5mm L-7 (on bipod) (U.K.)|24|675|1d8|240/800/2400|250,3,belt|
7.62mm L-7 (on tripod) (U.K.)|24|675|1d8|420/1400/4200|250,3,belt|
6.5mm L-7 (on tripod) (U.K.)|24|675|1d8|420/1400/4200|250,3,belt|
7.62mm M-60 (U.S.)|23|1500|1d8|270/900/2700|250,3,belt|
7.62mm M-60E3 (U.S.)|25|2000|1d8|180/600/1800|100,3,belt|
7.62mm M-62 (Japan)|24|750|1d8|240/800/2400|250,3,belt|
7.62mm MAG (FN MAG), on bipod (Belgium)|24|675|1d8|240/800/2400|250,3,belt|
6.5mm MAG (FN MAG), on bipod (Belgium)|24|675|1d8|240/800/2400|250,3,belt|
7.62mm MAG (FN MAG), on tripod (Belgium)|24|675|1d8|420/1400/4200|250,3,belt|
6.5mm MAG (FN MAG), on tripod (Belgium)|24|675|1d8|420/1400/4200|250,3,belt|
7.5mm MAS (ATT) 52 (heavy barrel) (France)|25|650|1d8|240/800/2400|50,3,belt;100,3,belt|
7.62mm MAS (ATT) 52 (heavy barrel) (France)|25|650|1d8|240/800/2400|50,3,belt;100,3,belt|
7.5mm MAS (ATT) 52 (light barrel) (France)|22|650|1d8|240/800/2400|50,3,belt;100,3,belt|
7.62mm MAS (ATT) 52 (light barrel) (France)|22|650|1d8|240/800/2400|50,3,belt;100,3,belt|
7.62mm MG-3 (West Germany)|31|800|1d8|180/600/1800|100,3,belt|
7.92mm MG-34 (West Germany)|26|850|1d8|240/800/2400|50,3,belt;75,3,drum|
7.62mm PK (USSR)|20|650|1d8|300/1000/3000|50,3,belt;200,3,belt;250,3,belt|
6.5mm SIG 710-1 (Switzerland)|25|875|1d8|240/800/2400|250,3,belt|
7.92mm SIG 710-1 (Switzerland)|25|875|1d8|240/800/2400|250,3,belt|
7.62mm SIG 710-1 (Switzerland)|25|875|1d8|240/800/2400|250,3,belt|
6.5mm SIG 710-2 (Switzerland)|24|900|1d8|240/800/2400|250,3,belt|
7.92mm SIG 710-2 (Switzerland)|24|900|1d8|240/800/2400|250,3,belt|
7.62mm SIG 710-2 (Switzerland)|24|900|1d8|240/800/2400|250,3,belt|
7.62mm SIG 710-3 (Switzerland)|21|925|1d8|240/800/2400|50,3,belt;250,3,belt|
7.62mm Vz-59 (with tripod) (Czechoslovakia)|42|1000|1d8|300/1000/3000|50,3,belt;250,3,belt|
7.62mm Vz-59L (without tripod) (Czechoslovakia)|19|1000|1d8|300/1000/3000|50,3,belt;250,3,belt|`);
  guns('Medium machine guns', 'C14', `.30 Browning (U.S.)|31|580|1d8|270/900/2700|250,3,belt|
.30 C-1 (Canada)|31|580|1d8|270/900/2700|250,3,belt|
7.62mm Goryonov SG-43 (USSR)|30|600|1d8|450/1500/4500|250,3,belt|
7.62mm Goryonov SGM (USSR)|30|600|1d8|450/1500/4500|250,3,belt|
7.62mm Type 53 machine gun (China)|30|600|1d8|450/1500/4500|250,3,belt|
7.62mm Type 57 (China)|30|600|1d8|450/1500/4500|250,3,belt|
.303 USMG Model 1915 (U.S.)|33|450|1d8|600/2000/6000|250,3,belt|
.30 USMG Model 1915 (U.S.)|33|450|1d8|600/2000/6000|250,3,belt|
.303 Vickers Mk I (U.K.)|33|450|1d8|600/2000/6000|250,3,belt|
.30 Vickers Mk I (U.K.)|33|450|1d8|600/2000/6000|250,3,belt|
7.62mm Vz-43 (Czechoslovakia)|30|600|1d8|450/1500/4500|250,3,belt|
7.62mm Wz-43 (Poland)|30|600|1d8|450/1500/4500|250,3,belt|`);
  guns('Heavy machine guns', 'C14', `.50 Browning M-2 (U.S.)|66|850|1d10|420/1400/4200|100,3,belt|
.50 Browning M-2HB (U.S.)|84|850|1d10|420/1400/4200|100,3,belt|
12.7mm DShK-38/46 (USSR)|78|900|1d10|600/2000/6000|250,3,belt|
12.7mm DShK-38/46, anti-aircraft (USSR)|78|900|1d10|300/1000/3000|250,3,belt|
14.5mm KPV (USSR)|108|1000|1d10|330/1100/3300|100,3,belt|
15mm Kulomet ZB-60 (Czechoslovakia)|343|1200|1d10|720/2400/7200|40,3,drum|
20mm M-621 (France)|99|1300|1d12|600/2000/6000|250,3,belt|
20mm M-693 Modele F1|155|1200|1d12|600/2000/6000|250,3,belt|
20mm Mk 20 Rh-202 (West Germany)|269|1400|1d12|600/2000/6000|250,3,belt|
12.7mm NSV (USSR)|116|1500|1d10|240/800/2400|50,5,belt|
12.7mm Type 54 (China)|78|900|1d10|600/2000/6000|250,3,belt|
12.7mm Type 54, anti-aircraft (China)|78|900|1d10|300/1000/3000|250,3,belt|`);
  ARMS['5.56mm Stoner 63 XM-22 (U.S.)'].note = 'The $30 price is as printed, and is probably a misprint for $300.';
  guns('Flare pistol', 'C8', `Olin Flare Pistol, 12-gauge meteor flares|2|400|1d10|20/65/200|1,1|1
    Olin Flare Pistol, 25mm meteor flares|2|400|1d10|35/125/375|1,1|1
    Olin Flare Pistol, 25mm parachute flares|2|400|1d10|100/330/1000|1,1|1`);
  const own = ' The skill is our choice; the book names none.', daze = 'lowers Reflexes, Movement and Dexterity by 1\u2013100%';
  guns('Non-lethal weapons', 'C8', `Aerosol spray device (mace)|0.5|25||5/15/40|1,1|2|Must hit the head. Blinds the target and ${daze} for 30\u2013300 turns. A corrosive spray does 1d6 wounds.${own}
    Air (pellet) gun|2|50|1d3-1|15/50/150|100,2||A result of 0 means the pellet did not break the skin.${own}
    High-intensity light device|2|220||5/20/50|1,2|2|Blinds for 30\u2013300 turns, then ${daze} for 1\u201310 hours.${own}
    High-intensity sound device|4|5||5/15/45|1,2|2|Deafens for 30\u2013300 turns and ${daze} meanwhile.${own}
    Taser|4|70|1|5/20/50|1,2|1|The dart does 1 wound; the shock does Constitution damage. Needs a new CO2 capsule for each shot.${own}
    Crossbow pistol|2|40|1d6|45/150/450|1,1|1|Special tips: hunting $1, 1d6+2; explosive $4, 1d6+3; armor-piercing $3, 1d6+1; knock-down $2, 1d4; incendiary $4, 1d6+2.`);
  ARMS['Crossbow pistol'].skill = 'C6';
  guns('Secret weapons', 'C8', `.22 cigarette gun|1|70|1d4+1|5/10/30|1,0||Fires 3 turns after it is lit. One use.
    .22 wrist gun|1|280|1d4+1|5/20/60|1,1||Strapped under the forearm and fired by flexing the wrist, sometimes by accident.
    .22 safety razor gun|1|25|1d4+1|5/10/30|1,1|
    .30 umbrella gun|6|350|1d8|45/150/450|1,3||The table says .22 but the text says to treat it as a .30 carbine.`);
  guns('Unconventional weapons', 'C8', `Billy club and tear gas gun|4|225||25/85/250|1,1||One tear gas shot. As a club it does 1d6 bruise damage.${own}
    Compressed air dust thrower|7|500||0/5/15|12,2||A mist covers tracks or cuts visibility; a steady stream works like tear gas.${own}
    Double-shot speargun|4|200|1d6|5/15/30|2,7||Special tips: barbed $2, 1d6+2; explosive $5, 1d6+3.${own}
    Knife gun|1|275|1d6+1|5/20/50|1,1|1|Goes through bulletproof vests.${own}
    Linear combustion motorized gun|9|890|1d2|5/10/30|25,3,belt||Fires three flechettes a round. Poison or drugs can be added.${own}
    Paint pellet gun|2|125||10/30/100|3,1|1|Does no damage, but can blind.${own}
    Tranquilizer gun|6|175||25/85/250|1,1||The effect is that of the drug loaded.${own}
    Ultrasonic bombarder|4|20000||0/10/20|24,2||Every 3 turns aimed at a head does 1d10 Constitution damage, then wounds once the victim is out. Runs 60 turns.${own}`);
  guns('Plastic pistols', 'C8', `Glock-17 plastic pistol|2|450|1d6|20/70/200|17,1|1|The book gives only the price. The other figures are our own, based on a 9mm Browning.`);
  /* close combat: name|skill|weight|cost|damage|close-combat value|kind of damage|note */
  const KIND = { B: 'Does bruise damage.', C: 'Does Constitution damage.', W: 'Does wound damage.' };
  const close = (group, t) => { for (const [name, skill, wt, cost, dmg, ccv, k, note] of lines(t)) put(group, name, { skill, wt: n(wt), cost: n(cost), dmg, ccv: n(ccv), book: 'close', note: [KIND[k], note].filter(Boolean).join(' ') }); };
  close('Close-combat weapons', `Blackjack|C22|2|10|1d6|15|B
    Bo, to strike|C22|1|5|1d6|25|B|A six-foot staff. Used to choke, it does Constitution damage.
    Bo, sharpened end|C22|1|5|1d6|15|W
    Bola|C22|5|15|1d8|20|B|Tangles what it hits: an arm for a turn, or the legs, which drops a runner.
    Brass knuckles|C21|1|5|1d4+1|10|B
    Bullwhip, 15 feet|C22|4|15|1d3+1|15|W|May tangle instead: a caught limb cannot move for 3 turns.
    Caltrops|C23|1|1|1|5|W|Anyone crossing a 10-foot area scattered with them rolls Dexterity or steps on one for 1 wound.
    Electrical shock device (prod)|C22|1|50|1d4|10|C|One shock, by touch.
    Garrotte, to strangle|C22|1|1|1d4|20|C
    Garrotte, to slash|C22|1|1|1d4|10|W
    Katar (punching dagger)|C23|2|25|1d6|20|W
    Lasso|C22|3|10|1d4|15|B|Snares the target. Choking does Constitution damage.
    Net|C22|2|5|0|10||Tangles as a bola does, and normally does no damage.
    Nunchuka|C22|4|15|1d6|25|B|Used to choke, it does Constitution damage.
    Sai (wrenching dagger)|C23|2|55|1d4|15|B|A pair can catch a weapon over a foot long, giving up the attack that turn.
    Butt, pistol|C22|1|0|1d4+1|10|B
    Butt, rifle|C22|3|0|1d6+1|25|B
    Fiberglass knife|C23|1|25|1d6|20|W
    Shuriken|C23|1|15|1d4|10|W|Thrown.`);
  close('Hidden close-combat weapons', `Injector umbrella|C26|3|150|0|10||Injects a tiny pellet. The effect is that of what it holds.
    Kicking shoe blades|C21|1|20|1d4+1|10|W
    Plastic death ring|C21|1|5|1|1|W|Gets through metal detectors and holds 1 dose of anything.
    Razor-edged throwing hat|C23|1|20|1d6|20|W|Thrown.
    Sword cane|C25|3|50|1d8|30|W|The G4 File makes it cheaper and better than the Equipment Inventory does.`);
  close('Unconventional close-combat weapons', `Chain, 10 feet|C22|5|10|1d6+1|15|B
    Chainsaw, running|C22|10|200|1d10|35|W
    Chair|C22|4|25|1d8|15|B
    Cleaver|C23|2|10|1d8|30|W
    Cutting board|C22|2|10|1d4|15|B
    Diver\u2019s knife|C23|1|25|1d6|20|W
    Machete|C25|2|25|1d6+1|20|W
    Outboard motor, running|C22|15|250|1d8|30|W
    Purse|C22|3|35|1d4|5|B
    Soldering gun|C22|1|30|1d4|10|W
    Steel-toed shoes or boots|C21|1|45|1d4+1|10|B
    Telescopic metal whip, 10 feet|C22|2|35|1d6|20|B
    Tent stake|C23|1|1|1d6|20|W`);
  for (const [g, t] of [['Surveillance', `Transmit mike|0|100
Infinity microphone|1|100
Voice stress analyzer|15|6500
Tonal activity transmitter|0|25
Infrared beam or laser microphone|10|300
Camera briefcase|5|450
Minox EC camera|0|300
Minox LX camera|0|400
SC5000 lighter camera|0|250
Soviet FD3 wristwatch camera|1|450
Microfilm camera|0|1500
Microfilm containers|0|50
Borescope, per foot|1|1000
Nikon F3 remote shutter release|1|150
Revolver camera|2|150
Light-intensifier scope|2|300
Wireless television monitor|15|1000
Wireless television camera|10|500
TV camera file cabinet, per drawer|8|500
Factory fume collector|1|65
Exhaust octane collector|1|55
Body chemistry collector|1|45
Walk-through narcotics vapor detector|350|2500`],
    ['Telephone', `Telephone time and call recorder|5|250
Telephone number decoder/recorder|10|300
Automatic telephone dialer|5|200
Metal-to-metal telephone tap|1|100
Inductive tap|1|200
Computer bank tap|2|1000
Telephone tap analyzer, per line|4|100
Panic button/hotline|4|100
Red phone, per junction box|4|10000
Cheesebox|4|500
Written message transmitter|8|450`],
    ['Detection and tracking', `Sonar|20|1500
Automobile headlight radar|5|2500
Hand-held continuous-wave radar|4|1250
Spring-steel vibrator radar|12|25
Conductive glass, per square foot|1|10
Fingerprint scan lock|10|2000
Retinal scan lock|15|4000
Printed circuit shadow|1|20000
Printed circuit shadow, extra transponder|0|20
Soviet spy dust|0|25
U.S. tracking powder|0|15
U.S. transmitter antenna umbrella|3|100`],
    ['Counter-surveillance', `Microlab/FXR transistor detector|5|18000
Transmitter locater/verifier|20|900
Radio frequency detection system|15|18000
Field strength meter|5|9000
Tape recorder detector|1|350
Electronic jammer|12|250
Tape eraser, per 100 cubic feet|10|1000
X-ray film fogger, per 100 cubic feet|10|2000
Flash paper|1|5
Edible paper|1|4
Water-soluble paper|2|3
Incendiary document destroyer|50|150
Paper shredder|15|100
Document photography detector, per page|5|1
Smoke pots|5|25
Radar-absorbing paint, per gallon|7|75`],
    ['Security', `Explosive vapor bomb detector|4|115
Nitrogen bomb detector|25|5000
Thermal neutron bomb detector|30|25000
Dielectric analysis bomb detector|25|50000
Radio-controlled bomb sweep detonator|6|8500
Bomb suppression wrap|2|175
Bomb cover|18|350
Bulletproof glass, per square foot|1|10
Fire bomb detector and suppressor|30|150
Burglar alarm switches|1|25
Metal ribbon, per foot|1|1
Acoustical alarm, per microphone|1|25
Acoustical safe alarm, per microphone|1|25
Vibration safe alarm|1|35
Thermal safe alarm, per thermocouple|1|45
Barometric safe alarm|1|55
White light electric eye|5|25
Infrared electric eye|5|35
Modulated electric eye|5|45
Laser electric eye|8|150
Electric eye reflector|0|5
Capacitance perimeter fence, 400 feet|1000|150
Ultrasonic beam alarm|10|500
Ultrasonic volume alarm, 1,000 cubic feet|15|100
Bulletproof shield umbrella|5|300`],
    ['Unusual equipment', `Abrasive oil contaminant|0|15
Invisible ink|0|1
Holographic projector|50|10000
Jelly bearings|0|1
Paper taggants, per ton|10|100
Telescopic ladder, metal|12|250
Telescopic ladder, plastic|12|350
Radar detector|2|100
Vertical beam transmitter|35|3500
Watch crystal magnifying glass|1|20
Truth drugs, per dose|0|100
Carbonophage microbes, per cylinder|0|13000`]]) GEAR['G4: ' + g] = lines(t).map(([name, wt, cost]) => ({ name, wt: n(wt), cost: n(cost), src: 'G4 File' }));
  /* vehicles: name|top speed|acceleration|handling|braking|protection|passengers|range|cost */
  const keep = (group, name, g) => { const type = group; group = 'G4: ' + group; if (CARS[name]) name += ', G4 File'; CARS[name] = { name, src: 'G4 File', type, group, ...g }; (CARGROUPS[group] = CARGROUPS[group] || []).push(name); };
  const cars = (group, skill, t, x = {}) => { for (const [name, ...r] of lines(t)) { const [max, accel, handl, brake, prot, pass, range, cost] = r.map(n); keep(group, name, { skill, max, accel, handl, brake, prot, pass, range, cost, ...x }); } };
  cars('Automobiles', 'G4', `Acura Integra|121|14|10|40|30|4|395|12700
Acura Integra LS|117|14|10|40|30|4|415|12600
Acura Legend|129|15|5|35|30|5|330|20000
Alfa Romeo Graduate|103|12|10|40|30|2|380|14000
Alfa Romeo Milano Silver|127|13|15|35|30|5|350|16825
Alfa Romeo Milano Verde|135|14|20|40|20|5|350|22000
Alfa Romeo Quadrifoglio|113|11|15|45|20|2|350|20500
AMG Mercedes Hammer|183|24|20|50|45|5|289|161400
Aston Martin Lagonda|140|19|10|40|30|4|190|167000
Aston Martin Vantage|168|23|15|35|30|4|160|65000
Aston Martin Vantage Zagato|189|24|15|35|30|4|160|65000
Aston Martin Volante (convertible)|160|20|10|35|20|2|160|73000
Audi 4000S|115|11|15|50|30|4|285|12980
Audi 5000 CS Turbo Quattro|139|16|5|40|30|5|270|30000
Audi 5000 S|113|10|-10|40|30|5|392|19975
Audi GT Coupe|115|13|10|40|30|4|380|16125
Audi Turbo Quattro|124|15|5|45|30|4|340|35335
Avanti II|120|13|10|40|30|4|320|17675
Bentley T-2|118|14|0|35|45|6|280|65000
Bentley Turbo R|135|16|5|40|45|6|265|98400
Bertone X1/9|105|10|30|50|30|2|400|30000
BMW 325es|122|14|20|45|30|5|450|24375
BMW 325ix|132|13|10|35|30|5|420|21000
BMW 528e|113|10|5|45|30|5|300|28325
BMW 535i|131|15|5|45|30|5|270|35000
BMW 635 CSi|131|15|20|45|30|4|280|46315
BMW 735i|119|13|5|50|30|5|270|33900
BMW M5|153|19|20|50|30|5|270|26500
Buick Century Estate Wagon|81|8|-20|25|50|6|260|15000
Buick Electra|108|9|-10|30|45|6|320|17120
Buick LeSabre T-Type|112|14|0|35|45|6|400|15000
Buick Regal Grand National|124|24|10|35|45|5|235|17025
Buick Riviera T-Type|110|12|-10|35|45|5|360|22550
Cadillac Allante|123|13|10|35|30|2|360|55000
Cadillac Cimarron V-6|110|12|0|35|45|4|360|15025
Cadillac Eldorado Touring Coupe|113|10|10|30|30|4|325|27300
Cadillac Fleetwood|105|10|-20|25|45|6|340|20900
Cadillac Seville Elegante|110|10|-10|25|45|6|325|34225
Cadillac Touring Sedan|109|12|-10|35|45|6|290|26550
Cars & Concepts Mark VII GTC|116|12|10|40|30|5|290|38675
Chevrolet (Cavalier) Z24|116|15|20|35|45|4|350|12750
Chevrolet Beretta/Corsica|120|14|10|30|45|4|325|13000
Chevrolet Camaro IROC-Z|129|17|40|40|45|4|225|15000
Chevrolet Caprice Classic|118|11|-10|25|45|6|440|12025
Chevrolet Celebrity Eurosport|102|10|10|30|45|5|315|12350
Chevrolet Celebrity Wagon|116|12|-10|25|50|6|300|10675
Chevrolet Citation X-11|119|13|20|30|45|5|300|12000
Chevrolet Corsica|110|12|0|30|45|5|325|12000
Chevrolet Corvette|154|21|50|50|20|2|305|27475
Chevrolet Corvette (Callaway Turbo)|178|24|50|60|20|2|250|28000
Chevrolet IROC-Z Convertible|128|15|20|40|45|4|250|17000
Chevrolet Monte Carlo SS|118|15|0|35|45|4|315|14425
Chevrolet Nova|95|9|-10|35|45|4|480|8250
Chevrolet Sprint|85|9|0|40|30|4|720|6250
Chevrolet Turbo Sprint|105|15|5|45|30|4|226|8200
Chrysler Laser XE Turbo|122|12|10|45|45|4|300|14500
Chrysler LeBaron Convertible|101|11|-10|25|30|5|460|13500
Chrysler LeBaron Coupe|129|13|-10|25|45|5|465|11875
Chrysler New Yorker Turbo|112|11|-10|35|45|5|260|16000
Citroen CX25 GTi|119|12|0|40|30|5|325|31700
Datsun 240Z|130|18|20|50|30|2|340|12000
De Tomaso Pantera GT5|180|22|30|50|20|2|210|55000
DeLorean DMC-12|120|11|20|35|20|2|320|20000
Dodge 600 ES Turbo|114|11|10|45|45|5|285|13000
Dodge Colt Turbo|108|18|15|40|45|4|430|10150
Dodge Colt Vista|105|8|-20|25|50|7|420|10150
Dodge Conquest TSi|123|18|20|40|45|4|380|14600
Dodge Daytona Turbo Z|125|13|20|40|45|4|330|11300
Dodge Omni GLH Turbo|119|16|25|35|45|5|350|9700
Dodge Shadow ES|111|15|0|40|45|5|465|11575
Dodge Shelby Charger|124|15|20|40|45|5|320|13000
Dodge Shelby Charger GLHS|134|18|25|40|45|5|320|13625
Dodge Shelby GLH-S|120|18|40|40|45|5|320|13625
Dodge Shelby GLHS|130|18|20|40|45|5|380|10800
Ferrari 3.2 Mondial|145|17|30|40|30|4|210|38250
Ferrari 308 GTB|140|12|30|45|20|2|160|36000
Ferrari 328 GTS|153|21|30|50|20|2|265|69700
Ferrari 412|147|18|20|60|20|2|250|40000
Ferrari GTO|179|25|40|60|20|2|400|125000
Ferrari Testarossa|185|24|40|50|20|2|360|102500
Ford Escort EXP|109|12|0|35|30|2|325|10125
Ford Escort GL|99|11|-20|30|45|4|325|8800
Ford Escort GT|109|13|-20|35|45|4|325|10525
Ford Escort L|105|11|-20|30|45|4|465|11000
Ford Mustang GT|148|18|20|35|45|4|250|15850
Ford Mustang GT Convertible|133|16|20|35|30|4|250|17275
Ford Mustang SVO|135|19|20|0|45|4|380|15000
Ford RS 200|146|24|20|60|30|2|305|40000
Ford Scorpio 4X4|127|13|0|50|45|5|340|31425
Ford Scorpio Ghia|124|11|10|50|45|5|335|28350
Ford Sierra RS Cosworth|142|20|20|45|45|5|300|28500
Ford Sierra XR4x4|130|14|0|45|45|5|320|14525
Ford Taurus|116|11|0|35|45|6|480|15250
Ford Taurus LX|114|12|0|40|45|6|372|15075
Ford Tempo All Wheel Drive|103|8|-10|40|45|5|310|10550
Ford Tempo Sport GL|106|12|0|35|45|5|320|9725
Ford Thunderbird Turbo Coupe|137|15|5|40|45|4|370|17025
Honda Accord LX|121|12|0|30|30|5|385|14950
Honda Accord LX Sedan|102|10|0|30|30|5|430|10300
Honda Accord LX-i|116|13|0|30|30|5|400|12700
Honda Accord SE-i|106|12|0|30|30|5|365|13125
Honda Civic|90|9|10|40|30|4|285|9775
Honda Civic CRX 1.5|103|12|0|40|20|2|300|7675
Honda Civic CRXSi|115|15|20|50|20|2|560|9395
Honda Civic Si|118|11|10|45|30|4|285|9100
Honda Civic Wagon|102|8|-10|40|45|4|340|7400
Honda Prelude 2.0 Si|115|13|20|40|30|4|400|13025
Honda Prelude Si|115|12|20|35|30|4|380|12425
Honda Today F-type|69|4|-10|35|30|4|230|4100
Hyundai Excel GL|90|7|-20|25|30|5|385|7275
Hyundai Excel GLS|92|9|-10|30|30|4|505|6550
Isuzu I-Mark|92|10|0|35|30|4|570|9500
Isuzu I-Mark Turbo|110|14|0|35|30|4|550|11000
Isuzu Impulse Turbo|127|18|10|40|30|4|415|12050
Isuzu Impulse Turbo RS|127|14|20|45|30|4|330|14950
Jaguar V-12 XJ-S HE|148|13|10|40|20|2|320|41000
Jaguar XJ-6 3.6|125|13|0|35|30|5|300|36300
Jaguar XJ-S|125|13|10|35|30|4|160|37500
Jaguar XJ-SC Cabriolet|135|14|5|35|20|2|335|43500
Jaguar XJ12|130|13|0|40|30|5|240|25000
Jaguar XJ6 Series III|120|16|0|30|30|5|270|19000
Jaguar XJ6 Vanden Plas|120|16|0|40|30|5|285|40100
JMX Taurus (Ford Taurus conversion)|116|11|10|40|30|5|480|19500
Lamborghini Countach|160|16|20|50|20|2|360|52000
Lamborghini Countach 5000|168|21|20|50|20|2|200|100000
Lamborghini Countach Quattrovalvole|179|24|40|50|20|2|166|122000
Lamborghini Jalpa|148|21|20|45|20|2|317|57850
Lincoln Mark VII LSC|131|14|10|35|30|2|440|27466
Lincoln Town Car|104|11|-20|30|45|6|270|29375
Lotus Eclat|120|12|20|40|20|4|240|28500
Lotus Elite|120|12|20|0|20|4|240|29600
Lotus Turbo Esprit|152|21|35|45|20|2|250|57000
Maserati 425 Biturbo|122|15|10|35|30|4|280|32775
Maserati Biturbo E|129|19|20|40|30|4|290|30000
Maserati Biturbo Spyder|132|15|10|35|30|4|290|31000
Maserati Merak|135|14|15|45|30|4|308|40000
Maserati Quattroporte|143|14|0|25|30|5|230|60000
Mazda 323|120|12|-10|30|30|4|435|6200
Mazda 323 Deluxe|120|12|-10|30|30|4|435|8400
Mazda 323 LX 1.6i|106|11|-5|30|30|4|435|10025
Mazda 626 GT|123|15|0|45|30|5|385|14600
Mazda 626 GT Turbo|130|15|10|45|30|5|300|13350
Mazda RX-7 GSL-SE|128|16|20|40|20|2|285|15100
Mazda RX-7 GXL|128|16|20|40|20|2|290|18500
Mazda RX-7 Turbo|145|18|30|50|20|2|305|20400
Mercedes-Benz 190E|124|14|10|45|30|4|315|23425
Mercedes-Benz 190E 2.3-16|137|16|20|50|30|4|335|34800
Mercedes-Benz 190E 2.6|128|15|10|45|30|4|250|32200
Mercedes-Benz 300E|140|16|20|50|30|5|350|39650
Mercedes-Benz 300SE|140|16|20|50|30|5|395|42725
Mercedes-Benz 300TD|115|12|0|50|30|5|350|22000
Mercedes-Benz 300TD Turbo|123|10|0|50|30|5|350|40950
Mercedes-Benz 380SL|118|12|-10|40|20|2|360|45275
Mercedes-Benz 450SLC|125|13|-10|40|30|4|190|34750
Mercedes-Benz 560SEC|145|17|10|45|30|6|230|66400
Mercedes-Benz 560SL|137|18|10|50|20|2|270|53300
Mercury Lynx XR3|110|13|0|30|45|4|255|9500
Mercury Sable LS|115|10|0|35|45|6|315|14550
Mercury Sable Wagon|115|11|-10|35|50|6|315|15100
Mercury Tracer|105|12|-10|40|45|4|380|9175
Merkur XR4Ti|123|15|10|30|45|4|370|17825
Mitsubishi Conquest TSi|137|18|0|40|30|4|300|11000
Mitsubishi Cordia Turbo|115|14|0|35|30|4|310|11325
Mitsubishi Galant|101|10|0|40|30|5|270|14300
Mitsubishi Mirage|100|10|-10|35|30|4|470|6050
Mitsubishi Mirage Turbo|109|15|-10|40|30|4|470|10575
Mitsubishi Starion ESI|126|15|20|40|30|4|295|15275
Mitsubishi Starion ESI-R|125|15|20|45|30|4|295|17400
Mitsubishi Wagon LS|117|9|-10|25|45|7|255|16125
Nissan 200SX SE|122|14|10|40|30|4|240|15750
Nissan 200SX Turbo|123|13|10|40|30|4|335|13475
Nissan 300ZX 2+2|124|16|20|40|20|4|375|16000
Nissan 300ZX Turbo|137|20|20|40|30|2|340|23150
Nissan Maxima SE|117|12|10|50|30|5|285|16500
Nissan MID4|161|20|50|60|20|2|345|30000
Nissan Pulsar NX SE|115|12|10|40|30|2|385|13000
Nissan Sentra SE|100|9|10|35|30|4|355|10800
Nissan Stanza GXE|104|11|-10|30|30|5|410|12250
Nissan Stanza Wagon|99|9|-20|25|45|5|285|10500
Oldsmobile Calais Supreme|109|11|0|25|45|5|400|12225
Oldsmobile Cutlass Ciera GT|111|13|10|35|45|5|285|15850
Oldsmobile Delta 88|111|12|-10|25|45|6|360|17600
Oldsmobile Firenza GT|122|12|10|35|45|4|245|11025
Oldsmobile Toronado|110|12|10|30|45|4|470|20000
Panther Kallista|126|9|0|45|20|2|230|24875
Peugeot 505 STX|114|13|10|50|30|5|300|24225
Peugeot 505 Turbo|121|15|5|40|30|5|295|20140
Plymouth Horizon America|106|12|-10|25|30|5|325|7000
Plymouth Sundance Turbo|114|14|0|25|30|5|465|10825
Pontiac 2000 Sunbird SE|125|13|20|30|30|4|285|12425
Pontiac 6000 STE|112|12|10|35|45|5|285|16000
Pontiac Bonneville SE|110|13|10|30|45|6|430|19650
Pontiac Fiero GT|126|16|30|40|20|2|340|14800
Pontiac Firebird Trans Am|121|15|30|35|30|4|245|16000
Pontiac Firebird Trans Am GTA|135|16|40|40|30|4|310|18900
Pontiac Grand Am|115|11|20|40|30|5|235|9500
Pontiac Grand Am SE|111|11|20|40|30|5|235|14200
Pontiac Grand Prix|119|13|10|30|30|5|235|18214
Pontiac LeMans|100|10|0|25|45|4|505|9400
Pontiac LeMans SE|100|9|0|25|45|4|505|7000
Pontiac Sunbird Turbo GT|120|17|20|35|30|4|245|13825
Porsche 911 Cabriolet|130|21|10|45|30|2|300|38500
Porsche 911 Turbo|155|26|30|50|30|2|270|49725
Porsche 924S|136|16|20|45|30|2|350|22250
Porsche 928|145|17|20|40|20|2|255|30000
Porsche 928S|154|19|20|50|20|2|375|50700
Porsche 928S 4|165|22|30|60|20|2|365|62250
Porsche 930 Turbo|165|24|25|50|30|2|240|38500
Porsche 944|131|15|30|45|20|2|570|28000
Porsche 944 Turbo|157|20|50|50|20|2|570|31400
Porsche 944S|142|16|30|45|30|2|570|28000
Porsche 959|198|30|50|60|30|2|475|230000
Rapido Merkur (conversion)|132|18|10|40|45|4|270|23125
Renault (Alliance) GTA|101|13|30|40|30|4|225|13500
Renault Alliance|105|9|10|30|30|4|250|6400
Renault Alpine|147|16|30|50|20|2|470|32000
Renault Encore GS|97|9|20|30|30|4|460|8675
Renault Fuego Turbo|116|12|20|35|30|4|320|13500
Renault Medallion LX|117|12|5|35|30|5|450|13000
Rolls-Royce Camargue|118|12|-20|35|45|5|160|115000
Rolls-Royce Silver Shadow|118|12|-20|35|45|6|160|65000
Saab 900 Turbo|128|14|10|40|30|5|380|21400
Saab 900 Turbo Convertible|128|14|10|40|20|4|380|26000
Saab 9000|124|16|10|35|30|5|335|21800
Saab 9000 Turbo|141|16|15|40|30|5|320|26075
Saab 900S|104|12|10|30|30|5|300|16400
Sterling 825 SL|131|14|10|45|30|5|340|24000
Sterling 825S|130|13|10|40|30|5|450|18500
Subaru 4wd Turbo XT Coupe|120|12|0|35|30|5|335|14525
Subaru GL|98|10|0|40|30|5|285|11900
Subaru GL 4wd Turbo 3-Door|118|11|0|40|30|4|240|10600
Subaru GL Wagon|107|9|0|35|45|5|285|10250
Subaru Justy GL|91|11|-30|45|30|4|260|7500
Toyota 2000 GT|120|12|10|40|30|2|350|7225
Toyota Camry LE|112|11|0|40|30|5|285|13000
Toyota Celica GT-S|122|15|20|40|30|4|380|14200
Toyota Corolla FX16|107|14|20|45|30|4|395|12000
Toyota Corolla GT-S|115|11|10|45|30|4|430|10600
Toyota Cressida|118|12|0|35|30|5|335|19350
Toyota MR2|121|15|30|45|20|2|420|14430
Toyota Supra|131|17|30|40|30|4|335|18500
Toyota Supra Turbo|145|19|30|40|30|4|335|23600
Toyota Tercel|99|11|0|35|30|4|720|10250
Toyota Tercel Wagon|103|8|-5|35|45|5|240|8700
Vector W2 Twin Turbo|180|31|20|45|20|2|300|150000
Volkswagen Fox GL|95|11|10|35|30|4|335|7500
Volkswagen Golf GL|101|11|15|30|30|4|290|8750
Volkswagen GT|107|13|20|40|30|4|430|9750
Volkswagen GTI 16V|118|14|30|45|30|4|430|14350
Volkswagen Jetta GLI|115|12|20|45|30|4|290|11500
Volkswagen Quantum Syncro|103|11|15|45|30|5|315|17600
Volkswagen Quantum Syncro Wagon|113|11|0|40|45|5|370|16650
Volkswagen Scirocco GTX 16V|124|15|20|45|20|4|315|13875
Volvo 240DL|113|10|0|40|30|5|380|15725
Volvo 480ES|118|12|10|40|30|4|380|15000
Volvo 740 Turbo|115|14|0|40|45|5|385|22650
Volvo 740 Turbo Wagon|127|17|0|40|45|5|220|28825
Yugo GV|86|9|-30|35|20|4|200|5450
Zimmer Quicksilver (Pontiac Fiero conversion)|112|12|0|30|20|2|175|51950`, { tires: 4 });
  cars('Trucks, vans and off-road', 'G4', `Ford Aerostar XLT|90|8|-20|25|50|7|305|15100
Lamborghini LM002 (off-road)|118|16|20|35|60|4|610|120000
Nissan King Cab 4X4 (mini-truck)|90|13|-10|25|30|4|485|13000
Nissan Pathfinder XE|73|9|-10|35|30|5|160|17000
Range Rover|95|10|-10|25|40|5|340|30825
Suzuki Samurai (mini-truck)|77|7|0|25|30|4|210|7650
Toyota 4Runner SR5 (mini-truck)|71|9|-20|30|30|5|250|12800
Toyota SR5 Turbo (mini-truck)|105|11|-30|30|30|3|220|12075
Vixen 21TD (two-door motorhome)|100|6|-20|25|5|5|470|36600
Volkswagen Vanagon Syncro|85|8|-40|35|45|8|370|16900
Volkswagen Vanagon Syncro Camper|79|7|-40|30|45|6|295|18950`, { tires: 4 });
  cars('Trucks, vans and off-road', 'G10', 'Caterpillar D-8N tractor|9|1|-30|1|30|1|570|270000');
  cars('Trucks, vans and off-road', 'G9', 'Hovertechnics Hoverstar hovercraft|25|8|-20|20|0|2|50|7325');
  cars('Motorcycles', 'G6', `BMW K100|121|36|20|60|10|2|400|6000
BMW K100RS|111|32|20|50|20|2|400|7200
BMW K75C|111|31|20|50|10|2|300|4700
BMW K75S|113|32|20|50|10|2|300|5950
BMW K75T|104|28|20|50|10|2|300|4850
BMW R80|106|28|20|50|10|2|320|4300
Cagiva 650 Elefant|105|28|20|60|10|2|260|4625
Cagiva/Ducati Paso 750|123|28|20|60|10|2|286|6377
Harley-Davidson 883 Sportster|113|24|20|50|10|2|111|3995
Harley-Davidson FLHTC Tour Guide|100|24|20|50|10|2|195|10895
Harley-Davidson FLST Heritage Softail|103|27|20|50|10|2|540|9000
Harley-Davidson FXLR Low Rider Custom|107|29|20|50|10|2|540|9250
Harley-Davidson FXR Super Glide|106|29|20|50|10|2|540|7350
Harley-Davidson FXRS Low Rider|102|26|20|60|10|2|194|9245
Harley-Davidson FXRS Sport Edition|106|28|20|50|10|2|540|8800
Honda CB450SC Nighthawk|94|23|20|50|10|2|270|2000
Honda CB700SC Nighthawk S|118|35|20|50|10|2|280|3400
Honda CBR250 Four|110|33|20|50|10|2|300|3600
Honda CMX450C Rebel|99|25|20|50|10|2|270|2400
Honda GL1200 Aspencade|98|27|20|50|10|2|235|7900
Honda GL1200 Limited Edition|113|32|20|50|10|2|235|10000
Honda V65 Magna|129|29|20|60|10|2|370|4050
Honda V65 Sabre|134|43|20|60|10|2|320|4550
Honda VF1000F Interceptor|131|42|20|60|10|2|400|5500
Honda VF1000R|128|40|20|60|10|2|400|5700
Honda VF1100C Magna|128|39|20|60|10|2|380|4100
Honda VF500C Magna|113|32|20|50|10|2|200|2600
Honda VF500F Interceptor|116|33|20|50|10|2|200|2950
Honda VF700C Magna|119|35|20|50|10|2|280|4000
Honda VF700S|119|35|20|50|10|2|280|3400
Honda VFR750F Interceptor|125|41|20|60|10|2|450|5298
Honda VT1100C Shadow|115|33|20|50|10|2|320|4200
Honda VT700C Shadow|103|27|20|50|10|2|420|3600
Kawasaki 454 LTD|108|30|20|50|10|2|270|2000
Kawasaki EL250 Eliminator|106|25|20|60|10|2|120|2299
Kawasaki EX250R Ninja|101|25|20|60|10|2|250|2300
Kawasaki EX500|112|32|20|50|10|2|200|2900
Kawasaki GPX750R|135|44|20|60|10|2|250|4800
Kawasaki GPz900R Ninja|138|45|20|60|10|2|280|4600
Kawasaki KLR600|99|25|20|50|10|2|225|2450
Kawasaki KZ700A1|120|36|20|60|10|2|280|3300
Kawasaki VN700 Vulcan|105|28|20|50|10|2|280|3300
Kawasaki ZG1000 Concours|125|39|20|60|10|2|400|5700
Kawasaki ZG1200 Voyager|115|33|20|50|10|2|380|7400
Kawasaki ZL1000 Eliminator|131|43|20|60|10|2|360|4900
Kawasaki ZL600|117|35|20|50|10|2|340|3500
Kawasaki ZL900 Eliminator|132|45|20|60|10|2|380|4500
Kawasaki ZX1000R Ninja|135|44|20|60|10|2|300|5200
Kawasaki ZX600R Ninja|118|38|20|50|10|2|350|3300
Kawasaki ZX600RX Ninja|123|37|20|60|10|2|350|4000
Moto Guzzi 1000 LeMans|120|38|20|60|10|2|380|4675
Suzuki GS1150E|137|46|20|60|10|2|320|4400
Suzuki GS1150ESE|135|44|20|60|10|2|320|4775
Suzuki GS700ES|120|36|20|60|10|2|340|3300
Suzuki GSX-R1100|136|46|20|60|10|2|310|5400
Suzuki GSX-R750|126|41|20|60|10|2|350|4300
Suzuki GV1200 Madura|127|39|20|60|10|2|300|4500
Suzuki GV1400GDG Cavalcade LX|107|29|20|50|10|2|270|8000
Suzuki LS650 Savage|93|23|20|50|10|2|330|2000
Suzuki VS700GL Intruder|106|29|20|50|10|2|420|3200
Yamaha FJ1100|137|45|20|60|10|2|320|5000
Yamaha FJ1200|140|47|20|60|10|2|340|5200
Yamaha FJ600L|114|33|20|50|10|2|420|2900
Yamaha FZ600|116|33|20|50|10|2|320|3400
Yamaha FZ750|128|41|20|60|10|2|350|4600
Yamaha FZX700S Fazer|126|108|20|60|10|2|340|3500
Yamaha RZ350L|109|29|20|50|10|2|275|2400
Yamaha VMX12N V-Max|142|45|20|60|10|2|330|5300
Yamaha XJ700 Maxim|117|34|20|50|10|2|340|3000
Yamaha XJ700 Maxim X|124|38|20|60|10|2|340|3500
Yamaha XV1000N Virago|111|31|20|50|10|2|300|4500
Yamaha XV1300 Venture Royale|115|33|20|50|10|2|360|8500
Yamaha XV500|98|26|20|50|10|2|300|2500
Yamaha XV535T Virago|101|26|20|50|10|2|310|2700
Yamaha XV700|111|30|20|50|10|2|340|3050
Yamaha XVZ12TK Venture Royale|114|32|20|50|10|2|340|8300
Yamaha YX600S Radian|117|34|20|50|10|2|460|2400`, { tires: 2 });
  cars('Powerboats', 'G9', `22-24 foot powerboat|50|8|10|20|20|4|735|28625
24-26 foot powerboat|55|7|0|20|25|6|1400|44975
26-30 foot powerboat|60|6|-10|15|30|8|1500|100250
30-35 foot powerboat|65|5|-20|15|35|10|1650|106875
35-40 foot powerboat|70|4|-30|10|40|12|1800|170500
40-50 foot powerboat|75|3|-40|10|45|14|2300|312750
50-120 foot powerboat|80|2|-50|5|50|16|3500|1722000
Chris-Craft 216 WA Scorpion|37|3|10|20|20|4|215|28625
Davis 61 sport-fishing yacht|80|2|-50|5|50|16|700|745500
Grand Banks 49 motor yacht|18|2|-50|5|50|16|1480|352000
Hinckley 51 cruising yacht|9|2|-50|5|50|16|3500|415000
Hunter 23 sailboat with outboard|50|8|10|20|20|4|735|10500
Jersey 36 fishing/cruising boat|40|4|-30|10|40|12|1800|145000
Larson 230 sport boat|40|8|10|20|20|4|735|22500
Present 35 pleasure yacht|12|5|-20|5|35|10|1650|86275
Nauticat 40 cruising yacht|8|4|-30|10|40|12|1800|162500
Seafox 29 sport boat|40|5|-20|20|35|4|1650|59500
Shannon 43 power/sail cruiser|35|3|-40|10|45|14|2300|257200
Symbol 44 sport-fishing/motor yacht|28|3|-40|10|45|14|2300|259000
USS Yorktown, Aegis-class missile cruiser|50|1|-50|5|75|366|6000|1000000000`); cars('Sailboats', 'G9', `20-24 foot sailboat|40|7|10|20|20|4|0|24950
24-28 foot sailboat|40|6|0|15|25|6|0|34450
28-32 foot sailboat|40|5|-10|15|30|8|0|48150
32-36 foot sailboat|40|4|-20|10|35|10|0|71450
36-40 foot sailboat|40|3|-30|10|40|12|0|106250
40-50 foot sailboat|40|2|-40|5|45|14|0|196000
50-87 foot sailboat|40|1|-50|5|50|16|0|491000
Cal 28 sailboat|40|6|0|15|25|6|0|44000
Catamaran, 60 foot|42|1|-50|5|50|16|0|500000
Sailboard|45|7|10|20|0|1|0|2500
Yacht, 12-meter|15|4|-20|5|35|10|0|3000000`);
  const note = (k, t) => { CARS[k].note = t; };
  note('Ford Mustang SVO', 'The book leaves its braking blank. 35 is borrowed from the Mustang GT.'); CARS['Ford Mustang SVO'].brake = 35;
  note('Lotus Elite', 'The book leaves its braking blank. 40 is borrowed from the Lotus Eclat.'); CARS['Lotus Elite'].brake = 40;
  note('Dodge Conquest TSi', 'Protection is printed as 455. We read it as 45.'); note('Mazda 323 Deluxe', 'Top speed is printed as 12. We read it as 120, like the plain 323.');
  note('Yamaha FZX700S Fazer', 'Acceleration is printed as 108, far above every other bike, so it is probably a misprint.'); note('Vixen 21TD (two-door motorhome)', 'Protection is printed as 5, far below anything like it, so it is probably a misprint.');
  note('Hovertechnics Hoverstar hovercraft', 'Top speed is 30 on water and 50 on ice. The book prints 251 for land; 25 is our reading. It gives no protection, and the skill is our choice.'); note('Caterpillar D-8N tractor', 'The book gives a top speed of 7 to 9.');
  /* aircraft: name|skill, our choice where the book names none|top speed|stall speed|ceiling in thousands|protection|passengers|range|cost. @ marks one that can take floats. */
  const air = (group, t) => { for (const [k, skill, max, stall, ceil, prot, pass, range, cost] of lines(t)) { const name = k.replace('@', ''); keep(group, name, { aircraft: true, skill, max: big(max), accel: 0, handl: 0, brake: 0, prot: n(prot), pass: big(pass), range: big(range), cost: n(cost), stall: n(stall), ceil: big(ceil), ...(/\D/.test(pass) ? { seats: pass.replace('/', ' to ').replace('+', ' or more') } : {}), ...(k.includes('@') ? { note: 'Can be fitted with floats to use water.' } : {}) }); } };
  air('Single-engine airplanes', `Aerospatiale Tobago|G23|146|60|13|25|4/5|750|83625
Aerospatiale Trinidad TC|G23|230|68|25|25|4|1185|109800
Air America Javelin (Cessna P210 conversion)|G23|224|67|23|25|6|1255|161500
Beech Bonanza A-36|G23|202|60|19|25|4/6|875|295800
Beech Bonanza A-36 TC|G23|201|80|18|25|6|845|111250
Beech Bonanza F-33A|G23|187|80|8|25|5|900|91950
Beech Bonanza V-35B|G23|187|80|8|25|5|900|91950
Beech Sierra 200|G23|144|80|8|25|4|905|53900
Beech Skipper|G23|110|80|8|25|2|450|19950
Beech Sundowner 180|G23|124|80|8|25|4|780|39525
Bellanca Aries T-250|G23|200|80|8|25|4|1200|66750
Bellanca Citabria 7ECA@|G23|116|80|8|25|2|545|18750
Bellanca Decathlon|G23|132|80|8|25|2|685|26400
Bellanca Scout@|G23|115|80|8|25|2|840|28500
Bellanca Super Viking|G23|186|80|8|25|4|950|62500
Cessna 152@|G23|115|80|8|25|2|780|16950
Cessna 180@|G23|153|80|8|25|6|1115|41975
Cessna 182 Skylane|G23|182|56|15|25|4|1195|114500
Cessna 185@|G23|159|80|8|25|6|940|51275
Cessna Centurion (pressurized)|G23|245|80|23|25|6|1135|117300
Cessna Hawk XP@|G23|137|80|8|25|4|945|35950
Cessna Skyhawk|G23|132|80|8|25|4|860|27250
Cessna Skylane RG|G23|170|80|8|25|4|1205|58750
Cessna Stationair 6|G23|161|80|8|25|6|1000|58750
Cessna Stationair 8|G23|164|80|8|25|8|950|68450
Cessna T-210R|G23|238|63|29|25|6|1380|265825
Cessna Turbo Centurion|G23|259|80|18|25|6|1155|84100
Cessna Turbo Skylane RG|G23|183|80|18|25|4|1210|65500
Cessna Turbo Stationair 6|G23|164|80|18|25|6|950|66175
Grob G-109B|G23|118|45|16|25|2|615|64600
Lake Buccaneer|G23|150|80|8|25|4|840|64400
Maule Lunar Rocket@|G23|154|80|8|25|4|770|32050
Mooney 201|G23|201|63|19|25|4|1110|98900
Mooney 205|G23|205|62|8|25|4|990|101300
Mooney Turbo 231|G23|231|80|18|25|4|1235|57775
Mooney Turbo 252|G23|252|68|28|25|4|1290|176575
Piper Archer II|G23|148|56|14|25|4|870|92375
Piper Arrow IV|G23|147|80|8|25|4|1060|50600
Piper Dakota|G23|158|80|8|25|4|930|41075
Piper Saratoga|G23|159|80|8|25|7|1020|66700
Piper Super Cub@|G23|115|80|8|25|2|610|27110
Piper Tomahawk|G23|106|80|8|25|2|550|19050
Piper Turbo Arrow IV|G23|185|80|18|25|4|1205|55725
Piper Turbo Dakota|G23|168|80|18|25|4|1200|46575
Piper Turbo Saratoga|G23|189|80|18|25|7|1040|74900
Piper Turbo Saratoga SP|G23|189|80|18|25|7|1040|88400
Piper Warrior II|G23|129|80|8|25|4|785|27800
Prescott Pusher|G23|179|66|18|25|4|775|36500
SAH-1|G23|127|46|8|25|2|555|35000
Socata Rallye 235 GT|G23|144|80|8|25|4|750|44900
Task Research Silhouette (kit)|G23|121|49|8|25|1|425|9500
Valentin Taifun 17-E|G23|136|44|19|25|2|775|61400
Varga Kachina|G23|121|80|8|25|2|545|22950`);
  air('Twin-engine airplanes', `Beech Baron 58|G24|233|85|21|35|4/6|1575|493995
Beech Baron 58 P|G24|244|100|18|35|6|1220|271500
Beech Baron 58 TC|G24|244|100|18|35|6|1220|227300
Beech Baron B-55|G24|207|100|18|35|6|1220|141500
Beech Baron E-55|G24|219|100|8|35|6|1335|173750
Beech Duchess 76|G24|179|100|8|35|4|950|107000
Beech Duke|G24|238|100|18|35|6|1430|341700
Cessna 310|G24|209|100|8|35|6|1380|137600
Cessna 335|G24|225|100|18|35|6|1440|209950
Cessna 340-A|G24|225|100|18|35|6|1555|235950
Cessna 402-C|G24|225|100|18|35|8|1350|236950
Cessna 414-A|G24|258|83|31|35|6/8|1495|725800
Cessna Chancellor|G24|219|100|18|35|8|1465|307475
Cessna Golden Eagle|G24|239|100|18|35|8|1600|357470
Cessna Skymaster|G24|184|100|8|35|6|1345|104200
Cessna Skymaster (pressurized)|G24|220|100|18|35|5|1365|159000
Cessna Turbo 310|G24|223|100|18|35|6|1585|160650
Cessna Turbo Skymaster|G24|207|100|18|35|6|1345|121000
Grumman G-111 (HU-16) Albatross (amphibious)|G24|237|100|8|35|28|345/575|2500000
Piper Aerostar 600-A|G24|238|100|8|35|6|1380|186125
Piper Aerostar 601-B|G24|253|100|18|35|6|1440|212275
Piper Aerostar 601-P|G24|253|100|18|35|6|1440|273250
Piper Aztec F|G24|194|100|8|35|6|1415|143300
Piper Chieftain|G24|227|100|18|35|10|1250|268925
Piper Navajo C|G24|221|100|18|35|8|1390|234900
Piper Navajo C/R|G24|225|100|18|35|8|1305|249850
Piper Seminole|G24|178|100|8|35|4|1105|86950
Piper Seneca II|G24|202|100|18|35|7|1295|112225
Piper Seneca III|G24|222|74|25|35|6/7|890|276725
Piper Turbo Aztec F|G24|223|100|18|35|6|1295|179200
Wing Derringer|G24|209|100|8|35|2|1150|125000`);
  air('Turboprop airplanes', `Beech King Air A-100|G24|278|100|22|30|10|1335|2000000
Beech King Air B-100|G24|300|100|22|30|10|1500|2000000
Beech King Air C-90|G24|251|100|18|30|10|1355|2000000
Beech King Air E-90|G24|282|100|18|30|10|1495|2000000
Beech King Air F-90|G24|297|100|18|30|10|1515|2000000
Beech Super King Air 200|G24|338|86|35|30|8/15|2230|2215000
Cessna Conquest 441|G24|312|100|22|30|11|2650|1500000
Cessna Conquest I|G24|297|91|30|30|6/8|1630|1536300
Cessna Corsair|G24|296|100|22|30|8|1685|1500000
Fairchild Metro III|G24|306|100|31|30|21|2415|2800000
Mitsubishi Marquise MU-2B-60|G24|336|100|20|30|11|1780|2500000
Mitsubishi Solitaire MU-2B-40|G24|360|100|20|30|9|1585|2500000
Piper Cheyenne I|G24|269|100|22|30|7|1480|2000000
Piper Cheyenne II|G24|282|100|22|30|8|1860|2000000
Piper Cheyenne III|G24|325|100|22|30|8|1790|2000000
Rockwell Commander 840|G24|308|100|22|30|11|2250|3000000
Rockwell Commander 980|G24|345|100|22|30|11|2105|3250000
Saab SF-340|G24|305|97|31|30|15/35|1980|6000000
Saab-Fairchild SF-340|G24|319|97|25|30|38|2100|6300000
Swearingen Merlin IIIB|G24|330|100|22|30|11|2770|2000000
Swearingen Merlin IVA|G24|284|100|22|30|12|2270|2084000`);
  air('Civilian jets', `Aerospatiale/BAC Concorde|G28|1450|100|60|70|144|4490|10000000
Airbus A-310-200|G28|562|100|33|70|255|3740|4000000
Beech Beechjet|G28|530|100|41|25|11|3000|3189400
Boeing 727-200|G28|599|100|34|70|125|2800|11000000
Boeing 747|G28|608|100|45|70|500|7090|22000000
British Aerospace HS-125-700|G28|512|100|24|25|14|3050|3540000
Canadair Challenger|G28|529|100|24|25|28|3100|6000000
Cessna Citation I|G28|407|100|24|25|8|1900|1470000
Cessna Citation II|G28|443|100|43|25|8/10|2100|2195000
Cessna Citation III|G28|543|102|51|25|8/10|2300|3795000
Dassault Falcon 10|G28|522|100|24|25|10|1900|2300000
Dassault Falcon 20-F|G28|521|100|24|25|12|1955|5800000
Dassault Falcon 200|G28|542|93|42|25|10|3750|7500000
Dassault Falcon 50|G28|497|100|24|25|14|2000|7442000
Dassault Falcon 900|G28|582|100|51|25|18|4830|13500000
Gates Learjet 24-F|G28|511|100|45|25|8|3000|1730700
Gates Learjet 25-D|G28|511|100|45|25|10|3000|3000000
Gates Learjet 35-A|G28|542|112|45|25|12|2635|3782400
Gates Learjet 36-A|G28|498|100|45|25|8|3000|2688000
Gates Learjet Longhorn 28|G28|507|100|45|25|10|3000|1970000
Gates Learjet Longhorn 29|G28|508|100|45|25|8|3000|2025600
Gulfstream Aerospace Gulfstream IV|G28|528|121|45|25|19|4945|15000000
Gulfstream American Gulfstream III|G28|512|100|45|25|23|5000|18366000
Israel Aircraft Westwind I|G28|488|100|24|25|12|4000|2639000
Israel Aircraft Westwind II|G28|489|100|24|25|12|4250|3147500
McDonnell-Douglas DC-8|G28|583|100|30|70|189|4500|11200000
Rockwell International Sabreliner 65|G28|495|100|24|25|10|4000|4275000
Swearingen Fanjet|G28|475|92|45|25|10|2070|1600000`);
  air('Civilian helicopters', `Aerospatiale A-Star 350|G25|147|0|14|10|5|660|277000
Aerospatiale Dauphin|G26|168|0|14|10|14|590|75000
Aerospatiale Dauphin 2|G26|156|0|14|10|14|405|1100000
Agusta 109-A|G26|163|0|14|10|8|425|797500
Bell 205-A|G26|129|0|14|10|15|660|895000
Bell 212|G26|174|0|14|10|15|715|1140000
Bell 214-B|G26|161|0|14|10|16|225|1800000
Bell 222|G26|166|0|14|10|10|465|975000
Bell Long Ranger II|G25|135|0|14|10|7|365|390000
Bell Model 206|G25|141|0|14|10|5|390|245000
Brantly-Hynes 305|G25|104|0|14|10|5|200|103500
Brantly-Hynes B2B|G25|90|0|14|10|2|215|57450
Enstrom Shark 280-C|G25|101|0|14|10|3|275|108000
Hiller 12-E4|G25|70|0|14|10|4|275|109000
Hughes 300-C|G25|100|0|14|10|3|430|86000
Hughes 500-D|G25|164|0|14|10|5|345|250000
Jet Ranger III|G25|141|0|14|10|5|390|245000
MBB BO-105 CBS|G25|145|0|14|10|5|375|680000
McDonnell-Douglas MD 500-ES|G25|150|0|15|10|5/7|335|469725
OH-58 Kiowa|G25|141|0|14|10|5|390|245000
Robinson R-22|G25|108|0|14|10|2|260|43800
Sikorsky S-76 Spirit|G26|174|0|14|10|14|660|1275000
TH-57 Sea Ranger|G25|141|0|14|10|5|390|245000`);
  air('Military combat airplanes', `Boeing B-52G Stratofortress|G28|595|100|55|40|6|7500+|10000000
Convair F-106A Delta Dart|G27|1525|100|65|25|1|1200|15000000
General Dynamics F-111F|G27|1650|100|60+|25|2|3800|17125000
General Dynamics F-16A Fighting Falcon|G27|1400|100|60|25|1|2000|24900000
General Dynamics FB-111A|G27|1650|100|60+|40|2|4100|15000000
Grumman A-6E Intruder|G27|685|100|24|25|2|1800|35700000
Grumman F-14A Tomcat|G27|1544|100|60|25|2|2000|40704000
McDonnell-Douglas AV-8B VSTOL|G27|760|100|50|25|1|3000|25700000
McDonnell-Douglas F-15C Eagle|G27|1676|100|103|25|1|3570|42700000
McDonnell-Douglas F-4E Phantom II|G27|1606|100|71|25|2|2600|9888000
McDonnell-Douglas/Northrop A-18 Cobra|G27|1118|100|40|25|1|230|31900000
McDonnell-Douglas/Northrop F-18A Hornet|G27|1118|100|40|25|1|230|31900000
Northrop F-5E Tiger II|G27|1082|100|54|25|1|1545|1600000`);
  air('Military attack and observation airplanes', `Cessna O-2A|G24|199|100|19|35|2/3|1060|550000
Cessna OA-37B Dragonfly|G27|507|100|42|25|2|460|534000
Fairchild Republic A-10 Thunderbolt II/Warthog|G27|449|100|30|25|1|290|11083000
Greenville AC-130A/H|G24|374|110|33|70|97|2355|8000000
Rockwell OV-10A Bronco|G24|281|100|30|35|2|230|2430000
Vought A-7D Corsair II|G27|698|100|40|25|1|2870|8812000
Vought A-7K Corsair II|G27|698|100|40|25|2|2870|10038000`);
  air('Military reconnaissance and special-duty airplanes', `Beech RC-12D Guardrail|G24|299|100|31|30|10|1825|8810000
Bell/Boeing V-2 Osprey|G24|400|0|15|30|45|2000|30000000
Boeing E-3A Sentry (AWACS)|G28|600|100|40|40|20|1000|71250000
Boeing EC-135|G28|600|110|50|70|126|7000|21307000
Grumman E-2C Hawkeye|G24|374|100|30|30|24|1700|56966000
Grumman EF-111A Raven|G27|1377|100|45|25|2|930|30000000
Grumman X-29 Forward Swept-wing Demonstrator|G27|1056|100|45|25|1|1000|36000000
Lockheed EC-130|G24|374|110|33|70|97|2355|16000000
Lockheed EC-130Q TACAMO|G24|374|110|33|70|2+|2355|38250000
Lockheed P-3C Orion|G24|473|100|30|30|12|3165|51666000
Lockheed SR-71A Blackbird|G27|2189|100|86|40|1|2980|21616000
Lockheed SR-71B Blackbird|G27|1980+|100|80+|40|2|2980|24616000
Lockheed TR-1A|G27|520|100|70|25|1|2600|52650000
Lockheed U-2D|G27|520|100|85|25|2|4000|22060000
Lockheed WC-130E/H|G24|374|110|33|70|97|2355|16000000
McDonnell-Douglas RF-4C|G27|1320|100|40|25|2|1300|36000000`);
  air('Military trainers, transports and tankers', `Beech UC-12B Huron|G24|299|100|31|30|10|1825|1238000
Boeing C-135B Stratolifter|G28|600|110|50|70|131|7000|21307000
Boeing C-137|G28|627|100|42|40|43|7000|20000000
Boeing C-137C (Air Force One)|G28|627|100|42|40|43|7000|21000000
Boeing C-18A|G28|627|100|42|40|2+|7000|1500000
Boeing KC-135A Stratotanker|G28|585|110|50|70|85|9200|21307000
Boeing T-43A|G28|462|100|35|25|22|2995|1000000
Cessna T-37B|G27|426|100|35|25|2|870|750000
Cessna T-41A Mescalero|G23|139|80|13|25|2|720|500000
de Havilland UV-18B|G24|210|100|27|35|22|805|750000
Fairchild Republic T-46A|G27|436|100|47|25|2|1150|12670000
Grumman VC-4 Gulfstream II|G24|334|100|30|30|9|2205|6000000
Lockheed C-130H Hercules|G24|374|110|33|70|97|2355|8560000
Lockheed C-140 JetStar|G28|550|100|45+|25|5/11|2280|8750000
Lockheed C-141 StarLifter|G28|566|110|45|70|5/154|6140|8780000
Lockheed C-5B Galaxy|G28|571|110|36|70|275|2730|69340000
Lockheed HC-130|G24|384|110|33|70|12/92|5135|8825000
Lockheed T-33A Shooting Star|G27|610|100|48|25|2|1345|307700
MC-130E Talon Special Operations Transport|G24|374|110|33|70|97|2355|46300000
McDonnell-Douglas C-17|G28|518|100|35|40|3+|2765|10000000
McDonnell-Douglas C-9A Nightingale|G28|565|100|35|40|48|2000+|5650000
McDonnell-Douglas C-9B Nightingale Skytrain II|G28|565|100|35|40|40|1485|5650000
McDonnell-Douglas KC-10A Extender ATCA|G28|528|100|42|40|4+|4370|80870000
Northrop T-38 Talon|G27|812|100|55+|25|2|1095|875000
Rockwell International CT-39 Sabreliner|G28|595|100|36|25|9|2120|1750000
Short Brothers C-23 Sherpa|G24|218|100|10|35|2|700|1500000`);
  air('Military helicopters', `Bell AH-1S Cobra|G26|207|0|13|10|11|360|2000000
Bell AH-1T Sea Cobra|G26|219|0|13|10|11|360|8772000
Bell UH-1F|G26|138|0|13|10|11|350|1100000
Bell UH-1H Iroquois|G26|127|0|14|10|15|320|242850
Bell UH-1N|G26|126|0|13|10|15|415|1541000
Boeing Vertol CH-47D Chinook|G26|189|0|18|30|44|230|9310000
Hughes AH-64 Apache Advanced Attack Helicopter|G26|197|0|18|10|1|425|8900000
Kaman SH-2F Seasprite LAMPS Mk I|G26|168|0|18|10|11|445|13222000
MH-53E|G26|196|0|18|30|43|540|29300000
Sikorsky CH-3E|G26|162|0|11|30|28|465|29300000
Sikorsky CH-53C|G26|196|0|18|30|43|540|29300000
Sikorsky CH-53E Super Stallion|G26|196|0|18|30|43|540|29290000
Sikorsky EH-60A|G26|167|0|17|30|13|800|11127000
Sikorsky HH-3E Jolly Green Giant|G26|162|0|11|30|28|465|29300000
Sikorsky HH-53B|G26|186|0|18|30|43|540|29300000
Sikorsky HH-53C|G26|196|0|18|30|43|540|29300000
Sikorsky HH-53H Pave Low III|G26|196|0|18|30|43|540|29300000
Sikorsky HH-60A Night Hawk|G26|167|0|17|30|13|800|61000000
Sikorsky SH-60B Seahawk LAMPS Mk III|G26|167|0|17|30|13|800|21422000
Sikorsky UH-60 Blackhawk|G26|198|0|19|30|13|415|8207000
Sikorsky UH-60A Blackhawk|G26|184|0|19|30|13|1350|6400000`);
  air('Gliders and ultralights', `Eipper Quicksilver Ultralight|G23|55|14|12|0|1|95|5625
Sunbird Nova Hang Glider|dex|40|14|12|0|1|45|1250
Volmer VJ 24-E Sunfun Powered Hang Glider (kit)|G23|40|14|12|0|1|95|130`);
  if (typeof module !== 'undefined') module.exports = S;
})();
