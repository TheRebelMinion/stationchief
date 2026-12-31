/* Turns the text of a mission PDF into titled sections. It knows layout, not meaning: bigger or bolder lines are titles, columns are read one after the other,
   and lines that repeat on many pages are dropped. The Admin checks and corrects the result before anything is saved. */
(function () {
  const med = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; }, letters = t => (t.match(/\p{L}/gu) || []).length;
  /* pieces of text on one page: { s, x, y (from the top), w, size, bold } -> whole pieces of line */
  function join(items, apart = .95) {
    const l = items.filter(i => i.s.trim() && i.size > 3).sort((a, b) => a.y - b.y || a.x - b.x), rows = []; for (const i of l) { const r = rows.findLast(q => Math.abs(q.y - i.y) < Math.min(q.size, i.size) * .45); if (r && rows.indexOf(r) > rows.length - 12) r.l.push(i); else rows.push({ y: i.y, size: i.size, l: [i] }); }
    const out = []; for (const r of rows) { let c = null; for (const i of r.l.sort((a, b) => a.x - b.x)) { const gap = c ? i.x - (c.x + c.w) : 0; if (c && gap < Math.max(c.size, i.size) * apart) { c.k = (c.k || 1) + 1; c.good += i.good; c.s += (gap > c.size * .12 && !/\s$/.test(c.s) && !/^\s/.test(i.s) ? ' ' : '') + i.s; if (letters(i.s) > c.n) { c.n = letters(i.s); c.size = i.size; c.bold = i.bold; } c.w = Math.max(c.x + c.w, i.x + i.w) - c.x; } else { c = { ...i, n: letters(i.s) }; out.push(c); } } }
    for (const c of out) c.s = c.s.replace(/\s+/g, ' ').trim(); return out.filter(c => c.s);
  }
  /* reading order: split at empty columns first, then at the widest empty band */
  function rowsOf(l) {                                     // pieces that sit on one printed line belong together, left to right
    const rows = []; for (const z of [...l].sort((a, b) => a.y - b.y)) { const r = rows.at(-1); if (r && z.y - r[0].y < Math.min(z.size, r[0].size) * .5) r.push(z); else rows.push([z]); }
    return rows.map(r => { r.sort((a, b) => a.x - b.x); const c = { ...r[0] }; for (const z of r.slice(1)) { c.s += ' ' + z.s; c.w = z.x + z.w - c.x; c.k = (c.k || 1) + (z.k || 1); c.good += z.good; c.bold = c.bold && z.bold; } return c; });
  }
  function order(l, deep = 0) {
    if (l.length < 2 || deep > 40) return [rowsOf(l)]; const gaps = (a, b, least) => { const s = [...l].sort((p, q) => a(p) - a(q)); let end = b(s[0]), best = null; for (const z of s) { const g = a(z) - end; if (g > least && (!best || g > best.g)) best = { g, at: end + g / 2 }; end = Math.max(end, b(z)); } return best; }, body = med(l.map(z => z.size));
    const v = gaps(z => z.x, z => z.x + z.w, body * .8); if (v) { const L = l.filter(z => z.x < v.at), Q = l.filter(z => z.x >= v.at); if (Math.min(L.length, Q.length) > 2 || l.length < 5) return [...order(L, deep + 1), ...order(Q, deep + 1)]; }
    const h = gaps(z => z.y - z.size, z => z.y + z.size * .2, 0.5); if (h) return [...order(l.filter(z => z.y < h.at), deep + 1), ...order(l.filter(z => z.y >= h.at), deep + 1)]; return [rowsOf(l)];
  }
  const norm = s => s.toLowerCase().replace(/\d+/g, '#').replace(/[^a-z#]+/g, ''), RUN = /^(\d{1,3}|page \d+( of \d+)?|[ivx]{1,5})$/i;
  function clean(pages) {                                  // drop running heads, feet and page numbers
    const seen = {}; pages.forEach(p => { const ys = p.lines.map(l => l.y), top = Math.min(...ys), low = Math.max(...ys); p.edge = l => l.y < top + p.h * .035 || l.y > low - p.h * .035; for (const k of new Set(p.lines.filter(p.edge).map(l => norm(l.s)))) if (k) seen[k] = (seen[k] || 0) + 1; });
    const often = Math.max(3, pages.length * .15); for (const p of pages) p.lines = p.lines.filter(l => !(p.edge(l) && (RUN.test(l.s) || seen[norm(l.s)] >= often))); return pages;
  }
  const NUM = /^(?:(?:room|area|scene|encounter|part|chapter|act|section|location|stage)\s+)?(?:\d{1,3}[a-z]?|[A-Z]\d{0,2}|[IVX]{1,5})[.):\u2014-]\s*\p{Lu}/iu, CAPS = s => letters(s) > 3 && s === s.toUpperCase();
  function heads(pages) {
    const size = {}; let bold = 0, all = 0; for (const p of pages) for (const l of p.lines) { const k = Math.round(l.size * 2) / 2, n = l.s.length; size[k] = (size[k] || 0) + n; all += n; if (l.bold) bold += n; } const body = +(Object.entries(size).sort((a, b) => b[1] - a[1])[0] || [10])[0], useBold = bold < all * .3;
    for (const p of pages) p.lines.forEach((l, i) => { const big = p.scan ? 1.32 : 1.17, words = l.s.split(' ').length, t = l.s, full = /[.,;:]$/.test(t) && !NUM.test(t); l.r = l.size / body; l.head = l.sure !== false && letters(t) > 2 && !(p.scan && (full || /^\p{Ll}/u.test(t))) && words <= 14 && t.length < 90 && !/^[\u2022*\u25cf\u25aa\u201c"(]/.test(t) && (/^[^\p{Ll}]/u.test(t) || i && p.lines[i - 1].head && Math.abs(p.lines[i - 1].size - l.size) < .6) && (l.r >= big && !(full && l.r < 1.5) || useBold && l.bold && l.r >= .95 && !full && words <= 9 || CAPS(t) && words <= 9 && l.r >= (p.scan ? .7 : .97) && !full && letters(t) > 5 && letters(t) > t.length * .6); l.rank = Math.round((l.r + (l.bold && useBold ? .08 : 0) + (CAPS(t) ? .04 : 0)) * 20) / 20; });
    for (const p of pages) p.lines.forEach((l, i) => { const z = p.lines[i + 1]; if (l.head && (p.scan || l.r < 1.3) && z && !z.head && /^\p{Ll}/u.test(z.s) && z.y > l.y && z.y - l.y < l.size * 2) l.head = false; });   // the sentence goes on, so it was only bold
    const often = {}; for (const p of pages) for (const l of p.lines) if (l.head) often[norm(l.s)] = (often[norm(l.s)] || 0) + 1;   // a title used again and again is a label inside the text, and so is a row of abbreviations
    for (const p of pages) for (const l of p.lines) if (l.head && !NUM.test(l.s) && (often[norm(l.s)] > 3 || l.s.split(/[\s&]+/).every(w => w.length <= 4 && w === w.toUpperCase()) && !/\b(THE|A|IN|AT|ON|TO|OF)\b/.test(l.s))) { l.head = false; l.own = true; }
    for (const p of pages) for (const l of p.lines) if (l.key) { l.head = true; l.rank = 1; }
    return body;
  }
  function flow(lines, body) {                             // printed lines -> paragraphs
    let out = '', was = null; for (const l of lines) { if (!was) { out = l.s; was = l; continue; } const gap = l.y - was.y, near = gap > 0 && gap < body * 2.6 && Math.abs(l.x - was.x) < body * 8, bullet = /^([\u2022\u25cf\u25aa*-]|\d{1,2}[.)])\s/.test(l.s), short = was.w < (was.colw || was.w) * .72 && /[.!?:"\u201d)]$/.test(was.s), para = bullet || near && gap > (was.lead || body * 1.25) * 1.45 || near && l.x - was.x > body * .7 && /[.!?:"\u201d)]$/.test(was.s) || short;
      if (para || l.own || was.own) out += '\n' + (near && gap > (was.lead || body * 1.25) * 1.45 ? '\n' : '') + l.s; else if (/\p{Ll}[-\u00ad]$/u.test(out) && /^\p{Ll}/u.test(l.s)) out = out.replace(/[-\u00ad]$/, '') + l.s; else out += ' ' + l.s; was = l; }
    return out.replace(/\n{3,}/g, '\n\n').trim();
  }
  const STATS = { o: /\b(PS|CHM?|WP|CRG|COU|KN|COORD?|OFF|EV|LL)\b[ :=]*\d{1,3}/g, s: /\b(STR|INT|REF|WIL|CON|MOV|DEX)\b/g, n: /\b(Nerve|Suave|Pulse|Intellect|Reflex)\b[: ]*d\d/gi };
  function guess(z) {
    const t = z.title.toLowerCase(), x = z.text, w = x.split(/\s+/), real = w.filter(q => /^[("'\u2018\u201c]?\p{L}?[\p{Ll}'\u2019-]{2,}[.,;:!?)"\u201d]*$/u.test(q)).length, n = r => (x.match(r) || []).length; if (/^(abbreviations|key|legend)$/.test(t) || /\.{6}|(\. ){6}/.test(z.title) || n(/\.{6}|(\. ){6}/g) > 2) return 'skip'; if (new Set(x.match(/\b(PS|CH|WP?|CO|KN?|CD|OF|DP|EV|DA|DX|OB|LL|HTH|CRG)\b/g) || []).size > 7) return n(STATS.o) >= 4 ? 'Person' : 'admin'; if (w.length > 3 && real < w.length * .3 && !n(STATS.o) && !n(STATS.s) && !n(STATS.n)) return 'skip'; if (/credits|contents|copyright|open game|license|index$|about the author|playtest|product identity|trademark|acknowledg/.test(t) || /isbn|all rights reserved/i.test(x) && x.length < 1800) return 'skip';
    if (n(STATS.o) >= 4 || n(STATS.s) >= 5 || n(STATS.n) >= 3) return x.length < 2600 && !NUM.test(z.title) ? 'Person' : 'scene';   // a long section with figures in it is a place where that person is
    if (/players?.{0,12}(brief|introduc|backg|inform)|^(mission )?brief|agents?.{0,4} brief|orders$/.test(t)) return 'brief'; if (/admin|background|synopsis|overview|summary|^introduction|how to (use|run)|preparing|running the|foreword/.test(t)) return 'admin'; if (/objective|mission goals?$/.test(t)) return 'goal'; if (/handout|dossier|clue|rumou?r|letter|memo/.test(t)) return 'Clue'; return 'scene';
  }
  /* pages: [{ n, w, h, items, scan }] */
  function sections(pages) {
    for (const p of pages) { p.lines = order(join(p.items, p.scan ? 1.3 : .95)).flat(); if (p.scan) for (const l of p.lines) l.sure = l.good >= (l.k || 1) * .6; for (const l of p.lines) { l.p = p.n; } const cols = {}; for (const l of p.lines) { const k = Math.round(l.x / 12); (cols[k] = cols[k] || []).push(l.w); } for (const l of p.lines) l.colw = Math.max(...(cols[Math.round(l.x / 12)] || [l.w])); let q = null, ds = []; for (const l of p.lines) { if (q && l.y > q.y && l.y - q.y < l.size * 2) ds.push(l.y - q.y); q = l; } const lead = med(ds); for (const l of p.lines) l.lead = lead; }
    /* room keys set as "7. LOBBY: The lobby is..." */
    const KEY = /^(\d{1,3}[a-z]?[.,]\s*[A-Z][A-Z0-9 '\u2019&\/-]{2,45}?)\s*:\s*(.*)$/, keyed = pages.reduce((t, p) => t + p.lines.filter(l => KEY.test(l.s)).length, 0) > 3; if (keyed) for (const p of pages) p.lines = p.lines.flatMap(l => { const m = l.s.match(KEY); return m ? [{ ...l, s: m[1], key: true }, ...(m[2] ? [{ ...l, s: m[2] }] : [])] : [l]; });
    pages = clean(pages); const body = heads(pages), out = []; let cur = null, tl = null; const end = () => { if (cur) { cur.text = flow(cur.lines, body); delete cur.lines; out.push(cur); } cur = null; };
    for (const p of pages) for (const l of p.lines) { if (l.head) { if (cur && !cur.lines.length && tl && Math.abs(tl.size - l.size) < body * .12 && l.p === tl.p && l.y > tl.y && l.y - tl.y < l.size * 2.1 && !NUM.test(l.s)) { cur.title += ' ' + l.s; tl = l; continue; } end(); cur = { title: l.s, page: l.p, rank: l.rank, lines: [] }; tl = l; } else { cur ??= { title: '', page: l.p, rank: 0, lines: [] }; cur.lines.push(l); } } end();
    const res = []; for (const z of out) { const up = res.at(-1); if (up && z.title.length > 100) { up.text += `\n\n${z.title}${z.text ? '\n\n' + z.text : ''}`; continue; } if (up && z.text && z.text.length < 25 && !NUM.test(z.title)) { up.text += `\n\n${z.title}\n${z.text}`; continue; } z.title = z.title.replace(/\s+/g, ' ').replace(/[\s:.\u2014-]+$/, ''); if (z.text || z.title && /chapter|part|act\b/i.test(z.title)) res.push(z); }
    const list = res.filter(z => letters(z.text) > 1); for (const z of list) z.kind = guess(z); return list;
  }
  /* fewer, longer sections: smaller titles become part of the section they sit in. Figures for a person always stay on their own. */
  function shorter(list, cut) { const out = []; for (const z of list) { const up = out.at(-1); if (z.rank < cut && z.kind !== 'Person' && up && up.kind !== 'Person' && (z.kind === up.kind || z.kind === 'scene' && up.kind !== 'skip')) up.text += '\n\n' + (z.title ? z.title + '\n' : '') + z.text; else out.push({ ...z }); } return out; }
  function depths(list) { const cuts = [0, ...new Set(list.filter(z => z.rank).map(z => z.rank))].sort((a, b) => a - b), out = []; for (const c of cuts) { const n = shorter(list, c).length; if (!out.length || n < out.at(-1).n * .85 && n > 2) out.push({ cut: c, n }); } return out; }
  /* paragraphs printed wholly in quotation marks are words to read aloud */
  function aloud(t) { const say = [], rest = []; let on = false; for (const p of t.split(/\n+/)) { const s = p.trim(); if (!s) { if (!on) rest.push(''); continue; } const a = /^[\u201c"]/.test(s), z = /[\u201d"]$/.test(s), more = (s.match(/[\u201c\u201d"]/g) || []).length > 2; if (on || a && !more && (s.length > 140 || !z)) { say.push(s); on = !z; } else rest.push(s); } return on || !say.length ? { say: '', rest: t } : { say: say.join('\n\n').replace(/[\u201c\u201d"]/g, '').trim(), rest: rest.join('\n').replace(/\n{3,}/g, '\n\n').trim() }; }
  const whole = l => l.map(z => z.title + '\n' + z.text).join('\n');
  function rules(l) { const t = whole(l), n = r => (t.match(r) || []).length; const s = { n: n(STATS.n) + n(/new world order|n\.w\.o\./gi) * 4, s: n(/top secret ?\/ ?s\.? ?i/gi) * 3 + n(/\b(STR|REF|WIL|DEX)\b/g) + n(/fame and fortune|orion foundation|\bwebster/gi), o: n(/\b(HTH|life level|coordination|deactivation|willpower)\b/gi) + n(/\bTOP SECRET\b(?! ?\/)/g) + n(STATS.o) }, b = Object.entries(s).sort((a, c) => c[1] - a[1])[0]; return b[1] > 2 ? b[0] : ''; }
  const API = { sections, rules, join, order, guess, shorter, depths, aloud }; if (typeof module !== 'undefined') module.exports = API; else window.MISSIONTEXT = API;
})();
