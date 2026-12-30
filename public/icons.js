/* Weapon icons, one generic silhouette per type. Drawn on a 72 x 32 grid, muzzle or point to the left. */
(function (root) {
  const f = d => `<path d="${d}"/>`, l = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round"/>`, c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, hole = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--paper)"/>`;
  const guard = (x, y) => l(`M${x} ${y}v3q0 3 3 3h6`, 2);
  const ART = {
    pistol: ['Pistol', f('M12 6h42q3 0 3 3v5H12z') + f('M41 14h14l5 16H47z') + guard(31, 14) + l('M15 4v2', 2)],
    revolver: ['Revolver', f('M6 8h28v5H6z') + f('M32 7h20v10H32z') + `<rect x="33" y="5" width="13" height="13" rx="3"/>` + l('M37 8v7M42 8v7', 1).replace('currentColor', 'var(--paper)') + f('M46 13h9q6 5 6 17H51q0-8-7-13z') + guard(33, 17) + l('M52 7l5-4', 3) + l('M8 6v2', 2)],
    derringer: ['Derringer', f('M20 7h22v4H20z') + f('M20 12h22v4H20z') + f('M42 7h8q9 6 10 19h-9q-1-6-9-10z') + l('M50 7l4-4', 3) + l('M39 16q0 4 5 5', 2)],
    mpistol: ['Machine pistol', f('M10 6h44q3 0 3 3v5H10z') + f('M40 14h13l3 11H44z') + f('M45 25h8l1 6h-7z') + guard(31, 14) + l('M20 14l1 8', 3)],
    smg: ['Submachine gun', f('M2 9h14v3H2z') + f('M14 6h32v10H14z') + f('M22 16h7l-2 15h-7z') + f('M39 16h8l3 11h-8z') + guard(30, 16) + l('M46 8h20v12', 3)],
    assault: ['Assault rifle', f('M1 10h16v2H1z') + f('M12 8h15v7H12z') + f('M26 7h23v8H26z') + f('M29 15h8q0 9-6 15l-6-3q4-5 4-12z') + f('M42 15h7l4 11h-7z') + f('M49 8h21v12l-15-6h-6z') + l('M6 6v5M30 5h14', 2)],
    rifle: ['Rifle', f('M1 11h33v3H1z') + f('M18 13h27v4H18z') + f('M34 10h13v5H34z') + f('M43 11h8l20 5v9l-22-8h-6z') + guard(37, 16) + l('M44 12l4 5', 2) + l('M4 9v2', 2)],
    sniper: ['Sniper rifle', f('M1 13h33v3H1z') + f('M18 15h27v4H18z') + f('M34 12h13v5H34z') + f('M43 13h8l20 4v10l-22-8h-6z') + f('M27 5h24v4H27z') + f('M24 4h5v6h-5zM49 4h5v6h-5z') + l('M34 9v3M44 9v3', 2) + guard(37, 18) + l('M20 19l-4 9M22 19l4 9', 2)],
    shotgun: ['Shotgun', f('M1 9h38v4H1z') + f('M4 14h32v3H4z') + `<rect x="14" y="13" width="15" height="7" rx="2"/>` + f('M36 8h14v9H36z') + f('M48 9l23 7v10l-23-9z') + guard(38, 17)],
    sawed: ['Sawed-off shotgun', f('M12 9h27v4H12z') + f('M14 14h22v3H14z') + `<rect x="18" y="13" width="13" height="7" rx="2"/>` + f('M36 8h14v9H36z') + f('M46 9q12 3 14 17h-9q-1-6-7-9z') + guard(37, 17)],
    machinegun: ['Machine gun', f('M1 9h26v4H1z') + f('M24 6h28v11H24z') + f('M52 8h7l3 9h-7z') + `<rect x="30" y="17" width="12" height="7" rx="1"/>` + l('M24 16l-10 14M25 16l3 14M47 17l8 13', 2.5) + l('M6 9v4M11 9v4M16 9v4', 1).replace('currentColor', 'var(--paper)')],
    flame: ['Flamethrower', f('M2 16q5-1 6-8 4 3 3 7 3-1 3-4 5 5 0 9-6 3-12-4z') + f('M17 12h22v5H17z') + l('M23 17l-1 7M34 17l2 7', 3) + l('M39 15q8 1 8 8 0 5 5 4', 2) + `<rect x="50" y="4" width="8" height="25" rx="4"/><rect x="60" y="4" width="8" height="25" rx="4"/>`],
    launcher: ['Launcher', `<rect x="4" y="7" width="30" height="10" rx="2"/>` + f('M34 9h12v7H34z') + f('M46 10l23 5v9l-23-8z') + f('M26 17h6l2 9h-6z') + guard(36, 16)],
    missile: ['Missile launcher', f('M1 14l9-5v10z') + `<rect x="12" y="8" width="52" height="12"/>` + f('M64 8l6-3v18l-6-3z') + f('M30 20h6l2 9h-6zM44 20h6l2 9h-6z') + l('M34 5h9', 3)],
    flare: ['Flare pistol', `<rect x="12" y="4" width="28" height="12" rx="2"/>` + f('M38 7h12l9 23H47l-6-14h-3z') + guard(31, 16) + l('M4 5l4 2M2 10h5M4 15l4-2', 2)],
    bow: ['Bow', l('M46 2Q14 16 46 30', 3) + l('M46 2L58 16L46 30', 1.5) + l('M10 16h48', 2) + f('M4 16l9-4v8z') + l('M58 16l6-4M58 16l6 4', 2)],
    crossbow: ['Crossbow', l('M22 2Q6 16 22 30', 3) + l('M22 2l16 14L22 30', 1.5) + f('M12 14h38v4H12z') + f('M48 13l20 3v8l-20-6z') + f('M4 16l8-3v6z') + l('M42 18l2 5', 2)],
    speargun: ['Speargun', l('M10 11h40', 2) + f('M2 11l10-4v8z') + f('M22 13h34v4H22z') + f('M48 17h8l4 12h-8z') + guard(39, 17)],
    dartgun: ['Dart gun', f('M18 8h34v5H18z') + f('M42 13h11l5 16H47z') + guard(32, 13) + l('M3 10h9', 2) + l('M12 7v6', 2) + `<rect x="38" y="4" width="12" height="3" rx="1"/>`],
    blowgun: ['Blowgun', l('M20 23L66 8', 5) + l('M3 28.500l9-3', 2) + l('M11 22l3 7', 2)],
    knife: ['Knife', f('M3 19Q16 9 42 11v9H12q-6 0-9-1z') + f('M42 8h3v15h-3z') + `<rect x="46" y="11" width="22" height="9" rx="4"/>`],
    stiletto: ['Stiletto', f('M2 16l42-3v6z') + f('M44 9h3v14h-3z') + `<rect x="47" y="13" width="20" height="6" rx="3"/>`],
    katar: ['Punch dagger', f('M2 16l38-10v20z') + l('M40 5h26M40 27h26', 3) + l('M50 5v22M57 5v22', 3)],
    sai: ['Sai', f('M2 16l46-2v4z') + l('M28 5q3 5 18 5M28 27q3-5 18-5M46 10v12', 2.5) + `<rect x="47" y="13" width="21" height="6" rx="3"/>`],
    sword: ['Sword', f('M1 16l5-3h45v6H6z') + f('M50 6h4v20h-4z') + `<rect x="54" y="13" width="12" height="6" rx="1"/>` + c(68, 16, 3.5)],
    foil: ['Fencing blade', l('M2 16h48', 2) + l('M50 6q-6 10 0 20M50 26q12 2 14-9', 3) + `<rect x="50" y="13.500" width="19" height="5" rx="2"/>`],
    axe: ['Axe', l('M16 16h52', 4) + f('M10 11q8 2 14 0v10q-1 8-14 10-6-10 0-20z') + f('M12 7h10v6H12z')],
    spear: ['Spear', l('M16 16h53', 3) + f('M1 16l12-7 6 7-6 7z')],
    club: ['Club', f('M5 9Q30 9 50 13v6Q30 23 5 23q-5-7 0-14z') + `<rect x="50" y="12.500" width="18" height="7" rx="3"/>`],
    staff: ['Staff', l('M4 28L68 4', 5)],
    nunchuka: ['Nunchuka', l('M6 27L28 6M44 6l22 21', 6) + l('M29 5q7-4 14 0', 2)],
    boomerang: ['Boomerang', l('M8 27Q30 2 36 5T64 27', 7)],
    star: ['Throwing star', f('M36 0l5 11 11 5-11 5-5 11-5-11-11-5 11-5z') + hole(36, 16, 3)],
    caltrop: ['Caltrops', l('M20 4v12L8 27M20 16l12 11M20 16l10-6', 3.5) + l('M52 7v10l-10 9M52 17l11 9M52 17l-9-5', 3)],
    whip: ['Whip', `<rect x="46" y="17" width="23" height="6" rx="3"/>` + l('M47 20Q28 26 24 15T36 6t6 9-16 12T4 22', 2.5)],
    cord: ['Garotte', l('M12 15q24 18 48 0', 1.5) + l('M8 7l6 14M64 7l-6 14', 5)],
    lasso: ['Lasso', `<ellipse cx="24" cy="12" rx="20" ry="9" fill="none" stroke="currentColor" stroke-width="3"/>` + l('M42 15q10 2 12 8t14 5', 3)],
    bola: ['Bola', l('M36 14L14 7M36 14l22-7M36 14v10', 2) + c(12, 7, 5) + c(60, 7, 5) + c(36, 26, 5)],
    net: ['Net', l('M10 4h52v24H10zM10 12h52M10 20h52M20 4v24M31 4v24M41 4v24M52 4v24', 2)],
    taser: ['Taser', f('M16 6h36v9H16z') + f('M40 15h12l4 15H45z') + guard(30, 15) + l('M12 7L8 11h4L7 16', 2.5)],
    device: ['Hand-held device', `<rect x="26" y="8" width="38" height="16" rx="5"/>` + f('M18 5l9 4v14l-9 4z') + l('M4 16h8M6 6l6 4M6 26l6-4', 2.5) + hole(46, 16, 3)],
    spray: ['Spray', `<rect x="36" y="10" width="17" height="21" rx="3"/><rect x="40" y="4" width="9" height="5" rx="1"/>` + l('M34 6L22 3M34 7H18M34 8l-12 4', 2)]
  };
  const RULES_ = [[/derringer/i, 'derringer'], [/revolver/i, 'revolver'], [/ball point/i, 'derringer'], [/machine pistol|Stechkin/i, 'mpistol'], [/flare/i, 'flare'], [/missile/i, 'missile'], [/grenade launcher/i, 'launcher'], [/gyrojet/i, 'pistol'], [/machine gun/i, 'machinegun'], [/flame ?thrower/i, 'flame'], [/sawed-off/i, 'sawed'], [/sniper/i, 'sniper'], [/crossbow/i, 'crossbow'], [/^bow$/i, 'bow'], [/speargun/i, 'speargun'], [/^spear/i, 'spear'], [/dart gun/i, 'dartgun'], [/blowgun/i, 'blowgun'], [/stiletto|switchblade/i, 'stiletto'], [/knife/i, 'knife'], [/katar/i, 'katar'], [/^sai$/i, 'sai'], [/sabre|foil/i, 'foil'], [/sword/i, 'sword'], [/^axe/i, 'axe'], [/billy|blackjack/i, 'club'], [/^bo,/i, 'staff'], [/nunchuka/i, 'nunchuka'], [/boomerang/i, 'boomerang'], [/shuriken/i, 'star'], [/caltrop/i, 'caltrop'], [/whip/i, 'whip'], [/garotte/i, 'cord'], [/lasso/i, 'lasso'], [/bola/i, 'bola'], [/^net/i, 'net'], [/taser|shock device/i, 'taser'], [/spray/i, 'spray'], [/light device|sound device/i, 'device']];
  const BY_CAT = { Pistols: 'pistol', 'Carbines and rifles': 'rifle', 'Submachine guns': 'smg', 'Assault rifles': 'assault', Shotguns: 'shotgun' };
  const kind = (name, cat) => (RULES_.find(r => r[0].test(name)) || [0, BY_CAT[cat]])[1];
  const svg = (name, cat) => { const a = ART[kind(name, cat)]; return a ? `<svg class="wi" viewBox="0 0 72 32" fill="currentColor" role="img" aria-label="${a[0]}">${a[1]}</svg>` : ''; };
  const I = { ART, kind, svg };
  if (typeof module !== 'undefined') module.exports = I; else root.ICONS = I;
})(typeof self !== 'undefined' ? self : this);
