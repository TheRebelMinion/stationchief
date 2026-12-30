/* Original edition: more weapons, always optional. Figures only; the wording is our own.
   "Packing Heat" is a fan collection by Patrick M. Murphy (Mad Irishman Productions), which gathers weapons from the modules and adds his own designs.
   "Dragon" is the magazine's Top Secret articles, 1981 to 1986. Columns match companion.js, with the weight in pounds added before the note. */
(function () {
  const R = globalThis.RULES || require('./rules.js'), X = null, SP = { VF: ['very fast', 10], F: ['fast', 5], A: ['average', 0], BA: ['below average', -3], S: ['slow', -5], VS: ['very slow', -10] }, OTHER = 'Bows, blades and other weapons';
  const KIND = { Military: OTHER, 'Non-lethal': OTHER, 'Machine pistols': 'Submachine guns' }, SETS = {
    'Packing Heat': {
      "Pistols": [
        [".10 self-load",18,0,-50,-160,X,"F","1","6",120,-6,3,0.5,""],
        [".38 military self-load",31,0,-45,-150,X,"VF","1","5",300,-2,4,2.0,""],
        [".38 self-load",35,0,-50,-150,X,"VF","1","8",325,-2,3,2.0,""],
        [".38 standard weight revolver",40,0,-47,-147,X,"VF","1","6",310,-4,4,2.0,""],
        [".44 special self-load",28,0,-40,-140,X,"F","1","8",300,-8,4,2.5,""],
        ["7.62mm Model 52 self-load (Czechoslovakia)",45,0,-45,-135,X,"F","1","8",270,-12,4,2.16,""],
        ["7mm match pistol",50,0,-20,-90,X,"S","1","1",400,X,8,4.0,""],
        ["High Standard .22 Target Pistol (USA)",45,0,-36,-140,X,"F","1","10",325,-6,4,2.0,""],
        ["SIG P-210-6 9mm Target self-load (Switzerland)",52,2,-40,-135,X,"F","1","8",360,-4,4,1.98,""],
        ["9mm Walther GSP match pistol (Germany)",41,0,-20,-100,X,"A","1","5",900,X,8,3.06,""],
        ["ASP 9mm (USA)",48,0,-40,-140,X,"VF","1","8",450,-3,4,2.0,""],
        ["9mm P-64 self-load (Poland)",50,0,-47,-147,X,"VF","1","6",400,-10,4,1.4,""],
        ["9mm Mab PA-15 self-load (France)",47,0,-42,-142,X,"F","1","15",450,-12,4,2.36,""],
        ["7.62mm Tula-Tokarev TT-33 self-load (USSR)",42,0,-42,-142,X,"F","1","8",350,-9,4,1.83,""],
        ["9mm Glock Model 17 self-load (Austria)",43,0,-50,-150,X,"VF","1","17",300,-4,4,1.44,""],
        ["9mm CZ-75 (Czechoslovakia)",47,0,-45,-145,X,"VF","1","15",450,-8,4,2.16,""],
        ["Colt Python .357 Magnum revolver (USA)",35,0,-40,-140,X,"F","1","6",350,-8,4,2.25,""],
        [".357 Desert Eagle (Israel)",55,0,-43,-143,X,"VF","1","9",350,-10,4,2.25,""],
        ["9mm Walther P88 self-load (Germany)",51,0,-45,-145,X,"VF","1","15",365,-8,4,1.98,""],
        ["9mm Beretta Model 92F self-load (Italy)",49,0,-40,-137,X,"VF","1","15",450,-8,4,2.16,""],
        ["Freedom Arms .454 Casull Magnum revolver (USA)",51,0,-40,-144,X,"F","1","5",525,-15,4,2.5,""],
        [".44 Magnum Auto Mag (USA)",65,0,-48,-148,X,"VF","1","7",800,-10,4,2.5,""],
        ["SIG-Sauer P-220 9mm self-load (Switzerland)",48,0,-41,-141,X,"VF","1","9",395,-6,4,1.83,""],
        ["SIG-Sauer P-225 9mm self-load (Switzerland)",46,0,-45,-145,X,"VF","1","8",410,-5,4,1.63,""],
        ["SIG-Sauer P-226 9mm self-load (Switzerland)",50,0,-38,-138,X,"VF","1","15",440,-6,4,1.65,""],
        ["SIG-Sauer P-228 9mm self-load (Switzerland)",45,0,-44,-145,X,"VF","1","8",450,-4,4,1.83,""]],
      "Carbines and rifles": [
        ["16.1-inch barrel 9mm Uzi carbine, semi-automatic (Israel)",74,5,-16,-80,-240,"S","2","20,25,32",280,-24,12,8.4,"Only that easy to hide in its case or folded; ready to fire, it cannot be concealed"],
        ["10.2-inch barrel 9mm Uzi carbine, semi-automatic (Israel)",62,5,-16,-80,-240,"S","2","20,25,32",250,-12,11,7.7,""],
        ["5.56mm SIG SG 551 (Switzerland)",74,5,-10,-64,-164,"S","3","20,30",475,X,14,7.71,""],
        ["4mm pocket assassination rifle",25,0,-2,-20,-55,"S","1","1",500,-3,0,3.0,"Only that easy to hide in its case or folded; ready to fire, it cannot be concealed"],
        ["Steyr-Mannlicher .223 AUG (Austria)",82,5,-5,-64,-164,"S","1","30",210,-24,14,7.93,"Only that easy to hide in its case or folded; ready to fire, it cannot be concealed"],
        ["Springfield Armory .308 BM-59 (USA)",85,5,-12,-55,-150,"S","2","20",325,-32,16,10.14,"Only that easy to hide in its case or folded; ready to fire, it cannot be concealed"],
        ["7.62mm M14 NATO semi-automatic (USA)",75,5,-10,-55,-185,"S","2","20",300,X,16,8.55,""],
        ["7.62mm M40 bolt-action Marine Sniper (USA)",76,0,-5,-35,-80,"S","1","5",325,X,16,14.48,"Has a telescopic sight; add it yourself"],
        [".22 AR-7 Survival Rifle (USA)",66,5,-15,-65,-165,"S","1","8",470,-14,13,7.0,"Only that easy to hide in its case or folded; ready to fire, it cannot be concealed"],
        ["7.62mm SIG-Sauer SSG2000 bolt-action (Switzerland)",85,5,-4,-45,-110,"S","1","4",550,X,15,14.55,""]],
      "Submachine guns": [
        ["10.2-inch barrel 9mm Uzi submachine gun, semi-automatic (Israel)",60,4,-17,-83,-250,"BA","2","20,25,32",300,-12,10,7.7,""],
        ["9.2-inch barrel 9mm Uzi submachine gun, automatic (Israel)",70,4,-17,-83,-250,"BA","5","20,25,32",305,-10,9,7.48,""],
        ["9.2-inch barrel 9mm Uzi submachine gun, semi-automatic (Israel)",58,4,-17,-83,-250,"BA","2","20,25,32",305,-10,9,7.48,""],
        ["7.62mm PPSh-41 (USSR)",75,0,-28,-100,-295,"BA","5","35,71",600,X,12,8.0,""],
        ["7.62mm CZ-24 (Czechoslovakia)",76,0,-30,-95,-295,"BA","4","32",750,-12,10,7.25,""],
        ["9mm MAT-49 (France)",67,4,-20,-95,-270,"BA","5","20,32",650,-12,12,7.72,""],
        ["9mm Beretta M12 (Italy)",70,2,-21,-92,-233,"BA","5","20,30,40",650,-13,12,6.5,""],
        ["9mm SIG MP310 (Switzerland)",74,0,-25,-84,-245,"BA","5","40",600,-8,12,6.94,"Only that easy to hide in its case or folded; ready to fire, it cannot be concealed"]],
      "Assault rifles": [
        ["5.56mm NATO FA-MAS (France)",80,5,-10,-55,-165,"S","3","25",400,X,13,7.96,""],
        ["5.56mm NATO Enfield L85 IW (UK)",89,5,-8,-50,-130,"S","5","30",400,X,18,10.98,""],
        ["SIG Stgw 57 7.5mm (Switzerland)",89,0,-10,-62,-172,"S","3","24",600,X,17,12.24,""],
        ["SIG SG 510 7.62mm (Switzerland)",90,5,-9,-55,-155,"S","3","20",375,X,15,9.37,""],
        ["SIG SG 530 5.56mm (Switzerland)",80,5,-10,-70,-170,"S","3","30",400,X,14,7.21,""],
        ["SIG SG 540 5.56mm (Switzerland)",83,5,-9,-62,-164,"S","3","20,30",450,X,14,7.19,""],
        ["SIG SG 550 5.56mm (Switzerland)",86,5,-8,-54,-154,"S","3","20,30",475,X,14,9.04,""]],
      "Machine pistols": [
        ["9mm Mini-Uzi machine pistol, semi-automatic (Israel)",56,3,-17,-87,-260,"A","3","20,25,32",300,-8,8,5.84,""],
        ["9mm Mini-Uzi machine pistol, automatic (Israel)",68,3,-17,-87,-260,"A","10","20,25,32",300,-8,8,5.84,""],
        ["9mm Micro-Uzi machine pistol (Israel)",48,3,-22,-97,X,"A","10","20",350,-6,5,4.29,""],
        ["9mm Glock Model 18 machine pistol (Austria)",50,0,-50,-150,X,"VF","3","17,19,33",400,-5,4,1.4,""]],
      "Military": [
        [".50 M2 Heavy Barrel machine gun (USA)",157,-50,-30,0,-30,"VS","3","20",3500,X,22,84.0,""],
        [".60 caliber Heavy Machine Gun",95,0,-2,-30,-80,"S","10","250",0,X,28,97.0,"No price listed; ask your Admin"],
        [".303 Vickers Mk 1 MMG (UK)",82,10,0,-20,-65,"VS","6","250",700,X,16,33.0,""],
        ["7.62mm M-60 GPMG (USA)",93,10,0,-35,-85,"VS","8","50,100,200,300",950,X,22,22.75,""],
        ["7.62mm Goryonov SG43 MMG (USSR)",94,8,-5,-30,-82,"VS","7","50,200,250",850,X,22,30.0,""],
        ["7.62mm PK-GPMG (USSR)",95,10,-3,-30,-90,"VS","8","50,200,250",925,X,24,19.5,""],
        ["7.62mm MAG GPMG (Belgium)",101,10,0,-37,-100,"S","8","50,100,200,300",950,X,18,23.75,""],
        ["7.62mm NATO MG-42",101,10,-2,-35,-85,"VS","10","50,100,200,300",950,X,20,25.5,""],
        ["Arpac Freeflight ATM (France)",68,10,2,-10,-80,"VS","1","1",150,X,25,2.75,""],
        ["Miniman PML (Sweden)",77,10,1,-13,-50,"VS","1","1",200,X,26,6.25,""],
        ["Armbrust 300 PML (Germany)",62,10,2,-10,-45,"VS","1","1",300,X,26,9.5,""],
        ["M-72A LAW (USA)",85,10,2,-10,-60,"VS","1","1",225,X,26,4.5,""],
        ["Sarpac AT (France)",75,10,2,-10,-60,"VS","1","1",185,X,25,5.0,""],
        ["20mm aircraft cannon",100,20,15,-15,-75,"VS","10","125",0,X,0,0,"No price listed; ask your Admin"],
        ["23mm aircraft cannon",98,23,17,-13,-67,"VS","15","1000",0,X,0,0,"No price listed; ask your Admin"],
        ["30mm aircraft cannon",115,30,25,-5,-65,"VS","20","125",0,X,0,0,"No price listed; ask your Admin"],
        ["M61A1 20mm cannon",94,12,7,-23,-83,"VS","25","1028",0,X,0,0,"No price listed; ask your Admin"],
        ["M-39 20mm cannon",100,5,0,-30,-90,"VS","12","280",0,X,0,0,"No price listed; ask your Admin"],
        ["IWKA-Mauser 27mm cannon",110,7,2,-28,-88,"VS","12","210",0,X,0,0,"No price listed; ask your Admin"],
        ["DEFA 553 30mm",120,5,0,-30,-90,"VS","12","125",0,X,0,0,"No price listed; ask your Admin"],
        ["Oerlikon KCA 30mm",120,14,9,-21,-81,"VS","12","150",0,X,0,0,"No price listed; ask your Admin"],
        ["Aden m/55 cannon",120,15,10,-20,-70,"VS","10","100",0,X,0,0,"No price listed; ask your Admin"],
        ["M203 40mm Grenade Launcher (USA)",57,0,-45,-145,X,"BA","1","1",450,X,0,3.0,"Fits under an assault rifle"],
        ["RPG-16 58.3mm Rocket Launcher (USSR)",60,10,1,-15,-65,"VS","1","1",500,X,26,22.0,""],
        ["5.56mm NATO Enfield L86 LSW (UK)",99,10,-1,-24,-70,"S","10","50,100,200,300",500,X,18,11.9,""],
        ["14.5mm KPV anti-aircraft machine gun (USSR)",110,-40,-15,0,-20,"VS","7","100",4500,X,26,107.95,""],
        ["SIG MG710-3 7.62mm machine gun (Switzerland)",92,8,0,-32,-90,"S","9","200",850,X,20,20.39,""]],
      "Non-lethal": [
        ["Scorpion Air Pistol",18,0,-40,X,X,"BA","2","varies",100,X,4,3.0,""],
        ["Paint Pellet Pistol",22,0,-65,-185,X,"S","1","10",75,-10,4,3.0,"No damage; washable or permanent paint"],
        ["Tranquilizer gun",65,5,-4,-44,-124,"S","1","1",600,X,16,6.75,"1 injury point, plus the drug: a head hit drops a human at once, any other in 1 to 3 phases"]] },
    Dragon: {
      "Pistols": [
        [".25 self-load",31,0,-54,-154,X,"F","1","6",360,0,3,0,""],
        [".32 self-load",43,0,-50,-150,X,"VF","1","6",370,-2,4,0,""],
        ["9mm double-column self-load",47,0,-46,-148,X,"VF","1","8",365,-4,4,0,""],
        [".357 Magnum small-frame revolver",33,0,-40,-140,X,"F","1","6",325,-4,4,0,""],
        [".380 self-load",45,0,-41,-141,X,"VF","1","8",380,-2,4,0,""],
        [".38 S&W 5-shot small-frame revolver",34,0,-41,-141,X,"VF","1","5",375,-2,4,0,""],
        [".38 standard-weight 6-shot revolver",35,0,-41,-141,X,"VF","1","6",370,-4,4,0,""],
        [".38 Llama self-load",47,0,-39,-139,X,"VF","1","8",380,-6,4,0,""],
        [".41 Magnum revolver",43,0,-38,-138,X,"F","1","6",320,-8,4,0,""],
        [".44 Special revolver",43,0,-37,-137,X,"F","1","6",260,-8,4,0,""],
        [".44 Magnum revolver",43,0,-36,-136,X,"F","1","6",280,-8,4,0,""],
        ["Heckler & Koch HK4, .22 or .25",46,0,-41,-141,X,"VF","1","10",400,-8,4,1.06,"Changes caliber in a few minutes"],
        ["Heckler & Koch HK4, 7.65mm or 9mm short",48,0,-39,-139,X,"VF","1","8",400,-8,4,1.06,"Changes caliber in a few minutes"],
        ["Heckler & Koch 9mm P9S",47,0,-37,-140,X,"VF","1","9",375,-10,5,1.94,""],
        ["Heckler & Koch 9mm P7 (PSP)",43,0,-40,-143,X,"VF","1","8,13",350,-10,4,1.73,""],
        ["Heckler & Koch 9mm VP70M",53,0,-41,-144,X,"VF","1","18",450,-11,5,1.81,""],
        ["Heckler & Koch 9mm VP70M, with stock",60,1,-25,-97,X,"F","3","18",450,X,8,2.81,"The price is that of the pistol"]],
      "Carbines and rifles": [
        ["Heckler & Koch 7.62mm High Precision Marksman rifle",88,6,0,-39,-91,"S","1","5,20",600,X,16,15.86,""]],
      "Submachine guns": [
        ["Heckler & Koch 9mm MP5A2",68,4,-24,-92,-242,"A","5","15,30",475,X,12,5.4,"Rate and rounds are our own; the article gives several"],
        ["Heckler & Koch 9mm MP5K",60,4,-21,-84,-240,"A","5","15,30",425,-13,8,4.4,"Rate and rounds are our own; the article gives several"]],
      "Assault rifles": [
        ["Heckler & Koch G11, 4.7mm caseless",80,6,-9,-50,-100,"S","3","50",1000,X,18,7.93,""]],
      "Shotguns": [
        ["Heckler & Koch CAWS automatic shotgun",93,9,-5,-64,X,"S","3","10",1000,X,18,9.5,""]],
      "Military": [
        ["Heckler & Koch 7.62mm 21A1 GPMG",93,9,-1,-33,-93,"VS","9","50",925,X,21,18.28,""],
        ["Heckler & Koch 5.56mm 13 LMG",85,6,-6,-37,-97,"S","7","25",850,X,19,11.89,""],
        [".30 Browning MMG (USA)",94,1,-10,-35,-110,"BA","4","100,250",800,X,18,30.8,""],
        ["M-79 40mm grenade launcher",53,X,-45,-145,X,"BA","1","1",350,X,14,0,"Will not go off at point blank"],
        ["Mk-19 40mm grenade launcher",73,X,-38,-130,X,"BA","3","50",500,X,0,0,"Needs a mount or tripod. Will not go off at point blank"]] } };
  for (const src in SETS) for (const kind in SETS[src]) { const cat = `${src}: ${kind.toLowerCase()}`;
    for (const [name0, pwv, pb, s, m, l, ws, rate, ammo, cost, dec, hwv, lb, note] of SETS[src][kind]) { const name = R.ITEMS[name0] ? `${name0}, ${src}` : name0; (R.GEAR[cat] = R.GEAR[cat] || []).push([name]); R.ITEMS[name] = { name, cat, lo: lb, hi: lb, cost, note: note || '', src, kind };
      R.WEAPONS[name] = { cat: KIND[kind] || kind, spd: SP[ws][1], speed: SP[ws][0], pwv, rm: [pb, s, m, l], rate, per: 'phase', ammo, dec, hwv, half: /CAWS|Paint Pellet/.test(name) }; } }
  if (typeof module !== 'undefined') module.exports = R;
})();
