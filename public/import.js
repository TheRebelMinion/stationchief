/* Make a mission from the PDF of an adventure, on the web site. The PDF is opened and read on this device and is never sent anywhere.
   The Admin checks the sections, and only then are they saved, in the Admin's own account, with nothing shown to players. */
(() => {
  const A = APP, T = MISSIONTEXT, $ = i => document.getElementById(i), { esc } = A, uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), here = p => new URL(p, document.baseURI).href;
  const KINDS = [['scene', 'Scene'], ['brief', 'Briefing'], ['goal', 'Objectives'], ['admin', 'Private notes'], ['Person', 'Person'], ['Place', 'Place'], ['Clue', 'Clue'], ['Item', 'Item'], ['Event', 'Event'], ['skip', 'Leave out']], RULES = [['o', 'Top Secret Original Edition'], ['s', 'Top Secret/S.I.'], ['n', 'Top Secret: New World Order']];
  let W = null, run = 0, slow = 0;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, safe = (t, n) => String(t || '').replace(/</g, '\u2039').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n), show = h => { $('impbody').innerHTML = h; }, wait = t => show(`<p role="status" id="impsay">${esc(t)}</p><div class="row"><button data-im="shut">Cancel</button></div>`), tell = t => { const s = $('impsay'); if (s) s.textContent = t; };
  function open(id) { const x = id ? A.allMissions().find(z => z.id === id) : null; shut(); W = { id: x ? x.id : '', into: x?.name || '' }; $('imph').textContent = x ? `Add scenes to ${x.name}` : 'Create a mission from a PDF'; start(); $('impd').showModal(); }
  function start(err) { show(`<p>Choose the PDF of a mission. Station Chief sorts its text into scenes, people and notes, and you check them before anything is saved.</p><p class="dim">The PDF stays on this device. What you keep goes into your own account, and players see none of it until you share it.</p>${err ? `<p class="warn" role="alert">${esc(err)}</p>` : ''}<div class="row"><button class="main" data-im="pick">Choose a PDF</button><button data-im="shut">Cancel</button></div>`); }
  function shut() { run++; W?.doc?.destroy(); rest(); W = null; $('impbody').innerHTML = ''; if ($('impd').open) $('impd').close(); }

  const rest = () => { for (const o of W?.crew || []) o.terminate().catch(() => {}); if (W) W.crew = []; };
  let learned = null; const learn = () => learned ??= fetch(here('ocr/words.txt')).then(r => { if (!r.ok) throw new Error('words'); return r.text(); }).then(T.use).catch(e => { console.error(e); learned = null; });   // without the word list it still reads, only less neatly

  /* ---- reading ---- */
  async function read(f) {
    const me = ++run; slow = 0; wait('Opening the PDF\u2026');
    try { const lib = await import(here('pdfjs/pdf.min.js')); lib.GlobalWorkerOptions.workerSrc = here('pdfjs/pdf.worker.min.js'); const doc = await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, useSystemFonts: true, standardFontDataUrl: here('pdfjs/fonts/') }).promise; if (me !== run) return doc.destroy(); W.doc = doc; W.lib = lib; } catch (e) { console.error(e); if (me === run) start(e?.name === 'PasswordException' ? 'That PDF is locked with a password, so it cannot be opened here.' : 'That PDF could not be opened. Is it the right file?'); return; }
    const doc = W.doc, meta = await doc.getMetadata().catch(() => null), pages = []; W.name = title(f.name, meta?.info?.Title); await learn();
    for (let n = 1; n <= doc.numPages; n++) { tell(`Reading page ${n} of ${doc.numPages}\u2026`); try { pages.push(await pageText(n)); } catch (e) { console.error(e); } if (me !== run) return; }
    const thin = pages.filter(p => p.count < 150); W.pages = pages; W.thin = thin.map(p => p.n);
    if (pages.reduce((t, p) => t + p.count, 0) < 220 * Math.max(1, pages.length) || thin.length > pages.length * .6) return scanned(); if (await photos()) return scanned(true); if (me === run) sort(pages);
  }
  const title = (file, info) => { const t = [info, file.replace(/\.pdf$/i, '')].map(s => String(s || '').replace(/[_]+/g, ' ').replace(/\s*(\(\d+\)|\{[^}]*\})\s*$/, '').replace(/^.*?top secret\W*(s\.?\/?i\.?|new world order|nwo)?\b\W*(\d{4}\W+)?/i, '').replace(/^[A-Z]{1,5}\d+\w*(\s*[-:]\s*|\s+)/, '').replace(/^\W+/, '').trim()).find(s => s.length > 3 && s.length < 70 && !/untitled|microsoft|\.(doc|indd|qx|pdf)|^\d+$|scan/i.test(s)); return safe(t || file.replace(/\.pdf$/i, ''), 60); };
  async function pageText(n) {
    const p = await W.doc.getPage(n), v = p.getViewport({ scale: 1 }), c = await p.getTextContent(), bold = {}; const t = Date.now(); try { if (slow < 6000) await p.getOperatorList(); } catch { /* only used to learn which fonts are bold */ } slow += Date.now() - t;
    for (const i of c.items) if (i.fontName && !(i.fontName in bold)) { let b = false; try { b = /bold|black|heavy|demi/i.test(p.commonObjs.get(i.fontName).name); } catch { /* not known */ } bold[i.fontName] = b; }
    const items = c.items.filter(i => i.str && Math.abs(i.transform[1]) < .01).map(i => ({ s: i.str, x: i.transform[4] - v.viewBox[0], y: v.height - (i.transform[5] - v.viewBox[1]), w: i.width, size: Math.abs(i.transform[3]), bold: bold[i.fontName] })); p.cleanup(); return { n, w: v.width, h: v.height, items, count: items.reduce((t, i) => t + i.s.trim().length, 0) };
  }
  async function picture(n, most) { const p = await W.doc.getPage(n), v = p.getViewport({ scale: 1 }), w = p.getViewport({ scale: most / Math.max(v.width, v.height) }), c = MAPS.canvas(w.width, w.height); await p.render({ canvasContext: c.getContext('2d'), viewport: w, background: '#fff' }).promise; p.cleanup(); return c; }

  /* ---- scans: pictures of pages, read letter by letter ---- */
  async function photos() {                                // a scan someone else already ran through a reader: whole-page pictures with hidden text
    const n = W.doc.numPages, O = W.lib.OPS; let hit = 0, seen = 0; for (const k of new Set([3, 5, 8].map(i => Math.min(n, i)))) { try { const p = await W.doc.getPage(k), v = p.getViewport({ scale: 1 }), l = await p.getOperatorList(); let t = null, big = false; l.fnArray.forEach((f, i) => { if (f === O.transform) t = l.argsArray[i]; else if ((f === O.paintImageXObject || f === O.paintInlineImageXObject) && t && Math.abs(t[0]) > v.width * .8 && Math.abs(t[3]) > v.height * .8) big = true; }); p.cleanup(); seen++; if (big) hit++; } catch (e) { console.error(e); } } return hit > seen / 2;
  }
  const hands = () => matchMedia('(pointer: coarse)').matches || navigator.deviceMemory < 4 ? 1 : Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
  function scanned(both) { const n = W.doc.numPages; show(`${both ? '<p><b>This PDF is a scan with text already added to it.</b> That text often has words broken or misread. Station Chief can read the pages again, which takes longer and is usually cleaner.</p>' : '<p><b>This PDF is a scan.</b> Its pages are pictures, so Station Chief has to read the letters from them. Expect several seconds a page, and check numbers against the book.</p>'}<div class="two"><div><label for="im-from">First page</label><input id="im-from" type="number" inputmode="numeric" min="1" max="${n}" value="1"></div><div><label for="im-to">Last page (of ${n})</label><input id="im-to" type="number" inputmode="numeric" min="1" max="${n}" value="${n}"></div></div><p class="dim">Leave out covers and maps to save time. Keep this page open while it reads.</p><p class="warn" role="alert" id="imperr"></p><div class="row"><button class="main" data-im="ocr">${both ? 'Read these pages again' : 'Read these pages'}</button>${both ? '<button data-im="asis">Use the text it has</button>' : ''}<button data-im="shut">Cancel</button></div>`); }
  const script = src => new Promise((ok, no) => { if (window.Tesseract) return ok(); const s = document.createElement('script'); s.src = here(src); s.onload = ok; s.onerror = no; document.head.append(s); });
  async function scan() {
    const a = Math.round($('im-from').value), b = Math.round($('im-to').value), max = W.doc.numPages; if (!(a >= 1 && b >= a && b <= max)) { $('imperr').textContent = `Use page numbers from 1 to ${max}, the smaller one first.`; return; }
    const me = ++run, pages = []; W.enough = false; show(`<p role="status" id="impsay">Getting ready to read\u2026</p><progress id="impbar" max="${b - a + 1}" value="0"></progress><div class="row"><button data-im="enough" id="impstop" disabled>Stop and use what it has read</button><button data-im="shut">Cancel</button></div>`);
    const crew = W.crew = [], count = b - a + 1, hire = async () => { const o = await Tesseract.createWorker('eng', 1, { workerPath: here('ocr/worker.min.js'), corePath: here('ocr/core.wasm.js'), langPath: here('ocr').replace(/\/$/, ''), workerBlobURL: false, gzip: false, cacheMethod: 'none', errorHandler: e => console.error(e) }); if (me !== run) { o.terminate(); return null; } crew.push(o); await o.setParameters({ tessedit_pageseg_mode: '3', user_defined_dpi: '210' }); return o; };   // 3: find the columns first
    let first; try { await script('ocr/tesseract.min.js'); first = await hire(); if (!first) return; } catch (e) { console.error(e); if (me === run) start('The part that reads scans could not start. Try again, or try another browser.'); return; }
    const t0 = Date.now(); let next = a, done = 0; const report = () => { const left = done ? Math.round((Date.now() - t0) / done * (count - done) / 1000) : 0; tell(`${done ? `${done} of ${count} ${count === 1 ? 'page' : 'pages'} read.` : `Reading the first of ${count} ${count === 1 ? 'page' : 'pages'}\u2026`}${left > 90 ? ` About ${Math.round(left / 60)} minutes left.` : left ? ` About ${Math.max(5, Math.ceil(left / 5) * 5)} seconds left.` : ''}`); }; report();
    const work = async o => { while (o && next <= b && !W?.enough && me === run) { const n = next++; try { const c = await picture(n, 2300), g = c.getContext('2d'), px = g.getImageData(0, 0, c.width, c.height), { boxes, titles } = PAGECLEAN.clean(px.data, c.width, c.height); g.putImageData(px, 0, 0); const { data } = await o.recognize(c, {}, { blocks: true }); if (me !== run) return; await bars(o, c, data, titles); await margins(o, c, data); if (me !== run) return; pages.push(scanPage(n, c, data, boxes)); } catch (e) { if (me !== run) return; console.error(e); } done++; report(); $('impbar').value = done; $('impstop').disabled = W.enough; } };
    await Promise.all([work(first), ...Array.from({ length: Math.min(hands(), count) - 1 }, () => hire().then(work).catch(e => console.error(e)))]); if (me !== run) return;
    rest(); pages.sort((p, q) => p.n - q.n); W.pages = pages; W.thin = pages.filter(p => p.count < 400).map(p => p.n); sort(pages);
  }
  /* titles printed white on black read best on their own */
  async function bars(o, c, data, titles) {
    const l = titles.filter(t => t.y1 - t.y0 > 24 && t.y1 - t.y0 < 260 && t.x1 - t.x0 > 120).slice(0, 12); if (!l.length) return; await o.setParameters({ tessedit_pageseg_mode: '6' });
    for (const t of l) {
      const e = 7, w = t.x1 - t.x0 - e * 2, h = t.y1 - t.y0 - e * 2, s = MAPS.canvas(w + 60, h + 60), g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); g.drawImage(c, t.x0 + e, t.y0 + e, w, h, 30, 30, w, h);
      const r = (await o.recognize(s, {}, { blocks: true })).data, lines = (r.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).filter(z => z.confidence > 40 && /\p{L}{2}/u.test(z.text)); if (!lines.length) continue;
      const dx = t.x0 + e - 30, dy = t.y0 + e - 30, mv = b => ({ x0: b.x0 + dx, x1: b.x1 + dx, y0: b.y0 + dy, y1: b.y1 + dy }); for (const z of lines) { z.bbox = mv(z.bbox); z.baseline = null; for (const q of z.words) q.bbox = mv(q.bbox); z.confidence = 90; }
      const inside = b => (b.x0 + b.x1) / 2 > t.x0 && (b.x0 + b.x1) / 2 < t.x1 && (b.y0 + b.y1) / 2 > t.y0 - 6 && (b.y0 + b.y1) / 2 < t.y1 + 6; for (const b of data.blocks || []) for (const p of b.paragraphs) p.lines = p.lines.filter(z => !inside(z.bbox)); (data.blocks ||= []).push({ paragraphs: [{ lines }] });
    }
    await o.setParameters({ tessedit_pageseg_mode: '3' });
  }
  /* Room numbers often hang alone in the margin, and the reader skips such small marks. Look again beside every line that opens like "KENNEL: A dog..." */
  async function margins(o, c, data) {
    const lines = (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)), want = lines.filter(l => /^\W{0,2}[A-Z][A-Z '\u2019&\/()-]{3,50}(:|$)/.test(l.text.trim()) && l.confidence > 60); if (!want.length) return; const seen = [];
    await o.setParameters({ tessedit_pageseg_mode: '7' });
    for (const l of want.slice(0, 40)) {
      const h = Math.max(16, l.bbox.y1 - l.bbox.y0), x1 = (l.words.find(z => /\p{L}/u.test(z.text)) || l.words[0]).bbox.x0 - Math.round(h * .15), x0 = Math.max(0, Math.round(x1 - h * 3.2)), y0 = Math.round(l.bbox.y0 - h * .2), w = x1 - x0, t = Math.round(h * 1.4); if (w < h * .6 || lines.some(q => q !== l && q.words.some(z => z.bbox.x1 > x0 && z.bbox.x0 < x1 && z.bbox.y1 > y0 + h * .4 && z.bbox.y0 < y0 + t - h * .4))) continue;
      const s = MAPS.canvas(w * 2 + 80, t * 2 + 40), g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, w, t, 40, 20, w * 2, t * 2); const px = g.getImageData(0, 0, s.width, s.height).data; let ink = 0; for (let i = 0; i < px.length; i += 16) if (px[i] < 110) ink++; if (ink < 12) continue;
      const r = (await o.recognize(s, {}, { text: true })).data, n = r.text.trim().replace(/\s+/g, '').replace(/^[^\dA-Z]+/, ''); if (/^(\d{1,3}[a-z]?(\/\d{1,3}[a-z]?)?|[A-Z]\d{1,2})[.,:]?$/.test(n) && r.confidence > 50) seen.push([l, n.replace(/,$/, '.'), x1 - h]);
    }
    await o.setParameters({ tessedit_pageseg_mode: '3' }); for (const [l, n, x] of seen) { if (!/[\p{L}\d]/u.test(l.words[0].text)) l.words.shift(); l.words.unshift({ text: n, confidence: 90, bbox: { x0: x, x1: x + h2(l), y0: l.bbox.y0, y1: l.bbox.y1 } }); }
  }
  const h2 = l => (l.bbox.y1 - l.bbox.y0) * .8;
  function scanPage(n, c, data, boxes = []) {                          // word by word, because a line may have run across two columns
    const k = 792 / c.height, items = [], ok = /^[("'\u201c]?(\p{Lu}?\p{Ll}{2,}|\p{Lu}\p{Ll}|\p{Lu}{3,}|\d+[.:)]?|\p{Lu}[\p{Lu}\dl]*[.:)]|I|a|of|to|in|on|at)["'\u2019\u201d.,:;!?)-]*$/u;
    for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) {
      const s = l.text.trim(), tall = l.bbox.y1 - l.bbox.y0, size = ((l.rowAttributes || {}).rowHeight || tall) * k * .75, z = l.baseline; const mx = (l.bbox.x0 + l.bbox.x1) / 2, my = (l.bbox.y0 + l.bbox.y1) / 2, box = 1 + boxes.findIndex(q => mx > q.x0 && mx < q.x1 && my > q.y0 && my < q.y1); if (!/^([A-Z]?\d{1,3}[a-z]?)[.,:]?$/.test(s) && (l.confidence < 50 || (s.match(/\p{L}|\d/gu) || []).length < Math.max(2, s.length * .5))) continue;
      for (const w of l.words) { if (w.confidence < 8 || !/[\p{L}\d.,;:!?'"()\/&*%$+\u2022\u2013\u2014\u2018-\u201d-]/u.test(w.text)) continue; const x = w.bbox.x0, y = z && z.x1 > z.x0 ? z.y0 + (z.y1 - z.y0) * (x - z.x0) / (z.x1 - z.x0) : l.bbox.y1; items.push({ s: w.text, x: x * k, y: y * k, w: (w.bbox.x1 - x) * k, size, box: box ? n * 100 + box : 0, good: w.confidence > 70 && ok.test(w.text) ? 1 : 0 }); }
    }
    return { n, w: c.width * k, h: 792, scan: true, items, count: items.reduce((t, i) => t + i.s.length + 1, 0) };
  }

  /* ---- checking ---- */
  function sort(pages) {
    const all = T.sections(pages); if (!all.length) return start('No text was found in that PDF.'); W.all = all; W.depths = T.depths(all); W.cut = (W.depths.find(d => d.n <= 120) || W.depths.at(-1)).cut; W.rules = T.rules(all); W.maps = new Set(); W.pick = pick(); review();
  }
  const pick = () => T.shorter(W.all, W.cut).map(z => ({ ...z, k: uid(), title: z.title || 'Opening text' }));
  const words = t => (t.match(/\S+/g) || []).length;
  function review() {
    const l = W.pick, x = W.id; show(`${x ? '' : `<div class="two"><div><label for="im-name">Mission name</label><input id="im-name" maxlength="60" autocomplete="off" value="${esc(W.name)}"></div><div><label for="im-rules">Rule set</label><select id="im-rules"><option value="">Choose a rule set</option>${RULES.map(([v, t]) => `<option value="${v}"${v === W.rules ? ' selected' : ''}>${t}</option>`).join('')}</select></div></div>`}
      ${W.depths.length > 1 ? `<div class="imdepth"><label for="im-cut">How to split it</label><select id="im-cut">${W.depths.map((d, i) => `<option value="${d.cut}"${d.cut === W.cut ? ' selected' : ''}>${d.n} sections${i ? '' : ', at every heading'}</option>`).join('')}</select><p class="dim">Changing this starts the list below again.</p></div>` : ''}
      <h3 id="imhead"></h3><p class="dim">Correct what each part is. \u201cBriefing\u201d is for the players, once you share it. Everything else stays private.</p><ol id="implist">${l.map(row).join('')}</ol>
      ${W.thin.length ? `<h3>Pages that look like maps or pictures</h3><p class="dim">Tick any to add under Maps and handouts. You can add other pages there later.</p><div id="impmaps">${W.thin.slice(0, 24).map(n => `<label class="pg" data-tp="${n}"><canvas width="150" height="195"></canvas><span><input type="checkbox" data-imap="${n}"> Page ${n}</span></label>`).join('')}</div>` : ''}
      <p class="warn" role="alert" id="imperr"></p><div class="row imgo"><button class="main" data-im="make">${x ? 'Add to the mission' : 'Create the mission'}</button><button data-im="shut">Cancel</button></div>`); head(); $('impd').scrollTop = 0; thumbs();
  }
  const row = (z, i) => `<li data-z="${z.k}" class="${z.kind === 'skip' ? 'out' : ''}"><div class="imrow"><select data-imf="kind" aria-label="What this is">${KINDS.map(([v, t]) => `<option value="${v}"${v === z.kind ? ' selected' : ''}>${t}</option>`).join('')}</select><input data-imf="title" aria-label="Title" maxlength="160" value="${esc(z.title)}"><button data-im="join|${z.k}"${i ? '' : ' disabled'}>Join to above</button></div><details data-zt="${z.k}"><summary>Page ${z.page}, ${plural(words(z.text), 'word')}: <span class="dim">${esc(z.text.slice(0, 90))}\u2026</span></summary></details></li>`;
  function head() { const c = {}; for (const z of W.pick) c[z.kind] = (c[z.kind] || 0) + 1; const n = (k, w, p) => c[k] ? `${c[k]} ${c[k] === 1 ? w : p || w + 's'}` : ''; $('imhead').textContent = [n('scene', 'scene'), n('Person', 'person', 'people'), n('skip', 'left out', 'left out')].filter(Boolean).join(', ') || plural(W.pick.length, 'section'); }
  async function thumbs() { const me = run; for (const n of W.thin.slice(0, 24)) { try { const c = await picture(n, 260); if (me !== run) return; const t = document.querySelector(`#impmaps [data-tp="${n}"] canvas`); if (!t) return; t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0); } catch (e) { if (me !== run) return; console.error(e); } } }

  /* ---- saving ---- */
  async function make() {
    const say = t => { $('imperr').textContent = t; }, x0 = W.id ? A.allMissions().find(z => z.id === W.id) : null, name = x0 ? x0.name : $('im-name').value.trim(), rules = x0 ? x0.rules : $('im-rules').value;
    if (!name) { say('Give the mission a name first.'); return $('im-name').focus(); } if (!rules) { say('Choose a rule set for this mission.'); return $('im-rules').focus(); } const keep = W.pick.filter(z => z.kind !== 'skip'); if (!keep.length) return say('Every part is set to \u201cLeave out.\u201d Keep at least one.');
    const x = x0 || { id: 'm' + uid(), kind: 'mission', name: safe(name, 60), notes: '', rules, notesOpen: false }, notes = [], admin = [], arr = k => x[k] = Array.isArray(x[k]) ? [...x[k]] : [], scenes = arr('scenes'), goals = arr('goals'), cards = arr('cards');
    for (const z of keep) {
      const t = safe(z.kind === 'scene' ? z.text : T.plain(z.text), 90000), name = safe(z.title, 160) || 'Untitled', far = `${name}\n${t}`;
      if (z.kind === 'scene') { const { say, rest } = T.aloud(t); scenes.push({ id: uid(), name, text: say.slice(0, 20000), note: rest.slice(0, 60000), who: [], done: false, page: z.page }); }
      else if (z.kind === 'brief') (x0 && x0.notesOpen === true ? admin : notes).push(x0 ? far : t); else if (z.kind === 'admin') admin.push(far);
      else if (z.kind === 'goal') { const l = t.split(/\n+/).map(s => s.replace(/^\s*([\u2022\u25cf\u25aa*-]|\d{1,2}[.)])\s*/, '').trim()).filter(Boolean); if (l.length <= 15 && l.every(s => s.length <= 300)) for (const s of l) goals.push({ id: uid(), text: s, done: false, open: false }); else admin.push(far); }
      else { if (t.length > 12000) admin.push(`${name}, continued\n${t.slice(12000)}`); cards.push({ id: uid(), kind: z.kind, name: name.slice(0, 120), text: t.slice(0, 12000), open: false }); }
    }
    const join = (a, b) => [a, ...b].filter(Boolean).join('\n\n'); let n = join(x.notes, notes); if (n.length > 12000) { const at = Math.max(n.lastIndexOf('\n', 12000), 8000); admin.unshift('Rest of the briefing\n' + n.slice(at).trim()); n = n.slice(0, at).trim(); } x.notes = n; x.admin = join(x.admin, admin).slice(0, 100000);
    if (JSON.stringify(x).length > 1200000) return say('That is more text than one mission can hold. Set some parts to \u201cLeave out.\u201d');
    if (x0) A.keep(x); else A.addMission(x); const id = x.id, pics = [...W.maps].sort((a, b) => a - b), jobs = []; if (pics.length) { say(''); for (const p of pics) { const c = await picture(p, 2600); jobs.push([`${safe(W.name, 60)}, page ${p}`, async () => c]); } }
    shut(); A.enter(id); A.draw(); $('hqscenes').scrollIntoView({ block: 'start' }); if (jobs.length) await MAPS.store(jobs);
  }

  const DO = { shut, pick: () => { $('imp-file').value = ''; $('imp-file').click(); }, ocr: scan, asis: () => sort(W.pages), enough: () => { W.enough = true; $('impstop').disabled = true; tell('Finishing the pages it has started\u2026'); }, make,
    join: k => { const l = W.pick, i = l.findIndex(z => z.k === k), up = l[i - 1], z = l[i]; if (!up) return; up.text += `\n\n${z.title}\n${z.text}`; l.splice(i, 1); const el = document.querySelector(`[data-z="${up.k}"]`); document.querySelector(`[data-z="${k}"]`).remove(); el.outerHTML = row(up, i - 1); document.querySelector(`[data-z="${up.k}"] [data-imf=title]`).focus(); head(); } };
  $('impd').addEventListener('click', e => { const b = e.target.closest('[data-im]'); if (!b || b.disabled) return; const [k, i] = b.dataset.im.split('|'); if (k === 'make') b.disabled = true; Promise.resolve(DO[k](i)).catch(x => { console.error(x); if ($('imperr')) $('imperr').textContent = 'Something went wrong. Try again.'; }).finally(() => { if (k === 'make') b.disabled = false; }); });
  $('impd').addEventListener('cancel', e => { e.preventDefault(); if (!W?.pick || confirm('Close without saving this mission?')) shut(); });
  $('impd').addEventListener('toggle', e => { const d = e.target; if (!d.dataset?.zt || !d.open || d.querySelector('textarea')) return; const z = W.pick.find(q => q.k === d.dataset.zt), t = document.createElement('textarea'); t.value = z.text; t.dataset.imf = 'text'; t.setAttribute('aria-label', 'Text'); d.append(t); }, true);
  $('impd').addEventListener('change', e => {
    const f = e.target; if (f.dataset.imap) { W.maps[f.checked ? 'add' : 'delete'](+f.dataset.imap); return; } if (f.id === 'im-name') { W.name = f.value; return; } if (f.id === 'im-rules') { W.rules = f.value; return; } if (f.id === 'im-cut') { W.cut = +f.value; W.pick = pick(); W.maps.clear(); review(); $('im-cut').focus(); return; }
    const li = f.closest('[data-z]'), z = li && W.pick.find(q => q.k === li.dataset.z); if (z && f.dataset.imf) { z[f.dataset.imf] = f.value; if (f.dataset.imf === 'kind') { li.classList.toggle('out', f.value === 'skip'); head(); } }
  });
  $('imp-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f && W) read(f); });
  window.IMPORT = { open, _: () => W };
})();
