/* Maps and handouts for a mission, on the web site. The Admin adds pictures or pages of a PDF, shares them when ready, pins people and places on them,
   and covers parts players have not found. What players may see is decided by the server (api.php); this page shows what it was sent. */
(() => {
  const A = APP, $ = i => document.getElementById(i), { esc, put } = A, uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), r4 = n => Math.round(Math.min(1, Math.max(0, n)) * 1e4) / 1e4, MOST = 2600, ROOM = 2900000;
  const list = x => Array.isArray(x?.maps) ? x.maps.filter(m => m && typeof m === 'object' && /^[0-9a-f]{32}$/.test(m.img)) : [], here = () => A.theMission(), one = id => list(here()).find(m => m.id === id), guest = () => !!here()?.guest;
  const url = m => `api.php?a=img&i=${m.img}${m.v ? '&v=' + encodeURIComponent(m.v) : ''}`, WORD = { m: 'Map', h: 'Handout' };
  let told = '', busy = false, sure = '';
  const keep = () => { A.keep(here()); A.draw(); }, say = t => { told = t; A.draw(); };

  /* ---- the section in the Ops Center, and on a player's page ---- */
  const thumb = m => `<button class="mapthumb" data-mp="open|${esc(m.id)}" aria-label="Open ${esc(m.name)}"><img src="${url(m)}" alt="" loading="lazy" width="${+m.w || 4}" height="${+m.h || 3}"></button>`;
  function draw(x) {
    put('hq-maps', `<p class="dim">Add pictures or pages from a PDF. Players see one only after you tick \u201cPlayers can see it.\u201d</p>${list(x).length ? `<div class="mapgrid">${list(x).map(m => `<article>${thumb(m)}<div class="mapinfo"><input id="mp-n-${esc(m.id)}" data-mpf="name|${esc(m.id)}" aria-label="Name" maxlength="100" value="${esc(m.name)}"><label class="chk"><input type="checkbox" id="mp-o-${esc(m.id)}" data-mpf="open|${esc(m.id)}" ${m.open === true ? 'checked' : ''}><span>Players can see it</span></label><p class="dim">${[WORD[m.kind] || 'Map', (n => n ? `${n} ${n === 1 ? 'pin' : 'pins'}` : '')((m.pins || []).length), (m.covers || []).length ? 'partly covered' : ''].filter(Boolean).join(', ')}</p><div class="row"><button data-mp="open|${esc(m.id)}">Open</button><button data-mp="drop|${esc(m.id)}">${sure === m.id ? 'Delete for good?' : 'Delete'}</button></div></div></article>`).join('')}</div>` : ''}
      <div class="row"><button class="main" data-mp="add"${busy ? ' disabled' : ''}>Add images or a PDF</button></div><p role="status">${esc(told)}</p>`); if ($('mapd').open) paint();
  }
  const cards = x => list(x).length ? `<section class="sheet wide"><h2>Maps and handouts</h2><div class="mapgrid">${list(x).map(m => `<article>${thumb(m)}<div class="mapinfo"><b>${esc(m.name)}</b><p class="dim">${WORD[m.kind] || 'Map'}</p></div></article>`).join('')}</div></section>` : '';
  const after = () => { if ($('mapd').open) paint(); };

  /* ---- bringing pictures in ---- */
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, blob = (c, t, q) => new Promise(ok => c.toBlob(ok, t, q));
  function fit(src, w, h, most = MOST) { const k = Math.min(1, most / Math.max(w, h)), c = canvas(w * k, h * k), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); return c; }
  async function pack(c) { const p = await blob(c, 'image/png'); if (p && p.size < 1300000) return p; for (const q of [.88, .78, .65, .5]) { const j = await blob(c, 'image/jpeg', q); if (j && j.size < ROOM) return j; } throw Object.assign(new Error('size'), { say: 'That picture is too large. Try a smaller one.' }); }
  async function send(c) {
    let bad; try { bad = await PHOTOCHECK.check(fit(c, c.width, c.height, 640)); } catch (e) { console.error(e); throw Object.assign(new Error('check'), { say: 'The picture could not be checked, so it was not added. Check your connection and try again.' }); }
    if (bad) throw Object.assign(new Error('explicit'), { say: 'That picture was not added because it looks explicit.' });
    let r, x; try { r = await fetch('api.php?a=upload', { method: 'POST', credentials: 'same-origin', headers: { 'X-Station-Chief': '1', 'Content-Type': 'application/octet-stream' }, body: await pack(c) }); x = await r.json(); } catch (e) { if (e.say) throw e; throw Object.assign(new Error('offline'), { say: 'No connection to the server. Try again in a moment.' }); }
    if (!r.ok) throw Object.assign(new Error('refused'), { say: x.error }); return x;
  }
  async function store(jobs) {                             // jobs: [name, () => canvas]
    const at = here().id; let n = 0, err = ''; busy = true; for (const [name, make] of jobs) { say(`Adding ${n + 1} of ${jobs.length}\u2026${n ? '' : ' The first picture can take a little while.'}`); try { const p = await send(await make()), x = A.allMissions().find(z => z.id === at); if (!x) break; x.maps = [...(Array.isArray(x.maps) ? x.maps : []), { id: uid(), img: p.img, w: p.w, h: p.h, name: name.slice(0, 100), kind: 'm', open: false, note: '', pins: [], covers: [] }]; A.keep(x); n++; } catch (e) { console.error(e); err = e.say || 'One picture could not be opened.'; } }
    busy = false; say(`${n ? `${n} ${n === 1 ? 'picture' : 'pictures'} added. Players cannot see ${n === 1 ? 'it' : 'them'} yet.` : ''} ${err}`.trim());
  }
  const bare = f => f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim() || 'Map';
  async function take(files) {
    const pics = [], pdfs = []; for (const f of files) (f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? pdfs : pics).push(f);
    if (pics.length) await store(pics.map(f => [bare(f), async () => { const u = URL.createObjectURL(f), i = new Image(); try { i.src = u; await i.decode(); return fit(i, i.naturalWidth, i.naturalHeight); } catch { throw Object.assign(new Error('unreadable'), { say: `${f.name} could not be opened as a picture. Try a JPEG or PNG.` }); } finally { URL.revokeObjectURL(u); } }]));
    if (pdfs.length) await pages(pdfs[0]); if (pdfs.length > 1) say('Add one PDF at a time, so you can choose its pages.');
  }

  /* ---- choosing pages of a PDF: it is read on this device, and only the chosen pages are sent ---- */
  let pdf = null, eye = null;
  async function pages(f) {
    say('Opening the PDF\u2026'); let lib; try { lib = await import(new URL('pdfjs/pdf.min.js', document.baseURI).href); lib.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.js', document.baseURI).href; pdf = { name: bare(f), on: new Set(), doc: await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, useSystemFonts: true, standardFontDataUrl: new URL('pdfjs/fonts/', document.baseURI).href }).promise }; }
    catch (e) { console.error(e); say(e?.name === 'PasswordException' ? 'That PDF is locked with a password, so it cannot be opened here.' : 'That PDF could not be opened.'); return; } say('');
    $('pdfh').textContent = pdf.name; $('pdfgrid').innerHTML = Array.from({ length: pdf.doc.numPages }, (_, i) => `<label class="pg" data-pg="${i + 1}"><canvas width="150" height="195"></canvas><span><input type="checkbox" data-pp="${i + 1}"> Page ${i + 1}</span></label>`).join(''); $('pdfjoin').checked = false; count(); $('pdfd').showModal(); $('pdfgrid').scrollTop = 0;
    eye?.disconnect(); eye = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { eye.unobserve(e.target); queue.push(+e.target.dataset.pg); work(); } }, { root: $('pdfgrid'), rootMargin: '300px' }); $('pdfgrid').querySelectorAll('.pg').forEach(p => eye.observe(p));
  }
  const queue = []; let working = false;
  async function work() { if (working) return; working = true; while (queue.length && pdf) { const n = queue.shift(); try { const c = await sheet(n, 260), t = $('pdfgrid').querySelector(`[data-pg="${n}"] canvas`); if (t) { t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0); } } catch (e) { console.error(e); } } working = false; }
  async function sheet(n, most) { const p = await pdf.doc.getPage(n), v = p.getViewport({ scale: 1 }), w = p.getViewport({ scale: most / Math.max(v.width, v.height) }), c = canvas(w.width, w.height); await p.render({ canvasContext: c.getContext('2d'), viewport: w, background: '#fff' }).promise; p.cleanup(); return c; }
  function count() { const n = pdf.on.size, j = $('pdfjoin').checked && n > 1; $('pdfgo').disabled = !n; $('pdfgo').textContent = !n ? 'Choose pages' : j ? `Join ${n} pages and add` : `Add ${n} ${n === 1 ? 'page' : 'pages'}`; }
  async function gather() {
    const l = [...pdf.on].sort((a, b) => a - b), name = pdf.name, one1 = $('pdfjoin').checked && l.length > 1; if (one1 && l.length > 6) { $('pdfsay').textContent = 'Join up to 6 pages at a time.'; return; } $('pdfd').close();
    const each = n => [`${name}, page ${n}`, () => sheet(n, MOST)]; await store(one1 ? [[`${name}, pages ${l.join(', ')}`, async () => { const cs = []; for (const n of l) cs.push(await sheet(n, 2000)); const h = Math.max(...cs.map(c => c.height)), c = canvas(cs.reduce((t, z) => t + z.width, 0), h), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, h); let x = 0; for (const z of cs) { g.drawImage(z, x, 0); x += z.width; } return fit(c, c.width, c.height); }]] : l.map(each)); shutPdf();
  }
  function shutPdf() { eye?.disconnect(); queue.length = 0; pdf?.doc.destroy(); pdf = null; $('pdfgrid').innerHTML = ''; }

  /* ---- the open map ---- */
  let V = null; const TOOL = { move: 'Drag the map to move it. Drag a pin to move the pin.', pin: 'Choose who or what to pin, then click the map.', cover: 'Drag across the part to hide from players.', clear: 'Drag across a covered part to show it again.' };
  function open(id) { V = { id, z: 1, x: 0, y: 0, tool: 'move', sel: '', who: 'n' }; $('mapd').showModal(); $('mapd').classList.toggle('guest', guest()); $('mapimg').removeAttribute('src'); paint(true); $('mapd').focus(); }
  const box = () => $('mapstage').getBoundingClientRect();
  function place() { const m = one(V.id); if (!m) return; const b = box(), w = +m.w || 4, h = +m.h || 3, k = Math.min(b.width / w, b.height / h); V.w = w * k * V.z; V.h = h * k * V.z; const far = (v, s, t) => s <= t ? (t - s) / 2 : Math.min(0, Math.max(t - s, v)); V.x = far(V.x, V.w, b.width); V.y = far(V.y, V.h, b.height); const s = $('mapsheet').style; s.width = V.w + 'px'; s.height = V.h + 'px'; s.transform = `translate(${V.x}px,${V.y}px)`; }
  function zoom(to, cx, cy) { const b = box(); cx ??= b.width / 2; cy ??= b.height / 2; const z = Math.min(12, Math.max(1, to)), k = z / V.z; V.x = cx - (cx - V.x) * k; V.y = cy - (cy - V.y) * k; V.z = z; place(); }
  const people = () => { const x = here(), team = A.people().filter(z => A.onMission(z) === x.id).map(z => ['a.' + z.id, A.label(z)]), crews = A.squads().filter(s => A.onMission(s) === x.id).map(s => [s.name, s.men.map(q => [`m.${s.id}.${q.id}`, q.name])]); return { team, crews }; };
  function live(p) { if (!p.ref) return { name: p.label, down: false }; const [k, i, j] = p.ref.split('.'); if (k === 'a') { const z = A.people().find(q => q.id === i); return z ? { name: A.label(z), down: !!A.facts(z).down } : { name: p.label, gone: true }; } const s = A.squads().find(q => q.id === i), q = s?.men.find(z => z.id === j); return q ? { name: q.name, down: !!A.manFacts(s, q)?.down } : { name: p.label, gone: true }; }
  let hold = false;
  function paint(first) {
    if (!V || hold) return; const m = one(V.id); if (!m) { $('mapd').close(); return; } const g = guest(), pins = Array.isArray(m.pins) ? m.pins : [], covers = Array.isArray(m.covers) ? m.covers : [], u = url(m), im = $('mapimg'); if (im.getAttribute('src') !== u) { im.src = u; im.alt = m.name; }
    $('mapname').textContent = m.name;
    put('mappins', (g ? '' : covers.map(c => `<div class="cover" style="left:${c.x * 100}%;top:${c.y * 100}%;width:${c.w * 100}%;height:${c.h * 100}%"></div>`).join('')) + pins.map(p => { const l = g ? { name: p.label } : live(p); return `<button class="pin k${esc(p.kind || 'n')}${l.down ? ' down' : ''}${V.sel === p.id ? ' sel' : ''}${!g && p.open !== true ? ' hush' : ''}" data-pin="${esc(p.id)}" style="left:${p.x * 100}%;top:${p.y * 100}%"><i></i><span>${esc(l.name)}</span></button>`; }).join(''));
    if (!g) {
      const { team, crews } = people(), sel = pins.find(p => p.id === V.sel), opt = (v, t) => `<option value="${esc(v)}"${V.who === v ? ' selected' : ''}>${esc(t)}</option>`, used = new Set(pins.map(p => p.ref));
      put('maptools', `<div class="row" role="group" aria-label="Tools">${[['move', 'Move'], ['pin', 'Add pin'], ['cover', 'Cover'], ['clear', 'Uncover']].map(([k, t]) => `<button data-mv="tool|${k}" aria-pressed="${V.tool === k}">${t}</button>`).join('')}</div><p class="dim">${TOOL[V.tool]}</p>
        ${V.tool === 'pin' ? `<label for="mz-who">Pin</label><select id="mz-who">${opt('n', 'A room, place or note')}${team.length ? `<optgroup label="Agents and NPCs">${team.map(([v, t]) => opt(v, t + (used.has(v) ? ' (on the map)' : ''))).join('')}</optgroup>` : ''}${crews.map(([n, l]) => l.length ? `<optgroup label="${esc(n)}">${l.map(([v, t]) => opt(v, t + (used.has(v) ? ' (on the map)' : ''))).join('')}</optgroup>` : '').join('')}</select>` : ''}${V.tool === 'cover' || V.tool === 'clear' ? `<div class="row"><button data-mv="all">Cover everything</button>${covers.length ? '<button data-mv="none">Uncover everything</button>' : ''}</div>` : ''}`);
      put('mapside', sel ? `<h3>${sel.ref ? esc(live(sel).name) : 'Pin'}</h3>${sel.ref ? '' : `<label for="mz-label">Label</label><input id="mz-label" data-mvf="label" maxlength="80" value="${esc(sel.label)}">`}<label for="mz-note">Private note</label><textarea id="mz-note" data-mvf="note" maxlength="2000">${esc(sel.note || '')}</textarea><label class="chk"><input type="checkbox" id="mz-open" data-mvf="open" ${sel.open === true ? 'checked' : ''}><span>Players can see this pin</span></label><div class="row"><button data-mv="unpin">Remove pin</button><button data-mv="done">Done</button></div>`
        : `<label for="mz-name">Name</label><input id="mz-name" data-mmf="name" maxlength="100" value="${esc(m.name)}"><label for="mz-kind">Type</label><select id="mz-kind" data-mmf="kind"><option value="m">Map</option><option value="h"${m.kind === 'h' ? ' selected' : ''}>Handout</option></select><label class="chk"><input type="checkbox" id="mz-mopen" data-mmf="open" ${m.open === true ? 'checked' : ''}><span>Players can see it</span></label><label for="mz-mnote">Private notes</label><textarea id="mz-mnote" data-mmf="note" maxlength="4000">${esc(m.note || '')}</textarea>${!pins.length && !covers.length ? '<div class="row"><button data-mv="turn">Turn the picture</button></div>' : ''}${pins.length ? `<h3>Pins</h3><ul class="pinlist">${pins.map(p => `<li><button data-mv="pick|${esc(p.id)}">${esc(live(p).name || 'Pin')}</button>${p.open === true ? '' : ' <span class="dim">hidden</span>'}</li>`).join('')}</ul>` : ''}`);
      $('mapstage').dataset.tool = V.tool;
    } if (first) place(); else place();
  }
  /* what is left of the covers after one part is opened again */
  const minus = (l, r) => l.flatMap(c => { const x1 = Math.max(c.x, r.x), y1 = Math.max(c.y, r.y), x2 = Math.min(c.x + c.w, r.x + r.w), y2 = Math.min(c.y + c.h, r.y + r.h); if (x1 >= x2 || y1 >= y2) return [c]; return [[c.x, c.y, c.w, y1 - c.y], [c.x, y2, c.w, c.y + c.h - y2], [c.x, y1, x1 - c.x, y2 - y1], [x2, y1, c.x + c.w - x2, y2 - y1]].filter(z => z[2] > .0005 && z[3] > .0005).map(([x, y, w, h]) => ({ x: r4(x), y: r4(y), w: r4(w), h: r4(h) })); });
  const at = e => { const b = box(); return [r4((e.clientX - b.left - V.x) / V.w), r4((e.clientY - b.top - V.y) / V.h)]; }, down = new Map(); let D = null;
  const stage = $('mapstage');
  stage.addEventListener('pointerdown', e => {
    if (e.button > 0) return; down.set(e.pointerId, [e.clientX, e.clientY]); try { stage.setPointerCapture(e.pointerId); } catch {} const pin = e.target.closest('.pin');
    if (down.size === 2) { const [p, q] = [...down.values()]; D = { k: 'pinch', d: Math.hypot(p[0] - q[0], p[1] - q[1]), z: V.z }; $('mapband').hidden = true; return; }
    const g = guest(), t = g ? 'move' : V.tool; D = pin && (t === 'move' || t === 'pin') ? { k: 'pin', id: pin.dataset.pin, el: pin } : t === 'move' ? { k: 'pan' } : t === 'pin' ? { k: 'pan', drop: true } : { k: t, from: at(e) }; Object.assign(D, { sx: e.clientX, sy: e.clientY, ox: V.x, oy: V.y, far: false });
  });
  stage.addEventListener('pointermove', e => {
    if (!down.has(e.pointerId) || !D) return; down.set(e.pointerId, [e.clientX, e.clientY]); if (D.k === 'pinch') { const [p, q] = [...down.values()], b = box(); if (q) zoom(D.z * Math.hypot(p[0] - q[0], p[1] - q[1]) / D.d, (p[0] + q[0]) / 2 - b.left, (p[1] + q[1]) / 2 - b.top); return; }
    if (Math.hypot(e.clientX - D.sx, e.clientY - D.sy) > 4) D.far = true; if (!D.far) return; hold = true;
    if (D.k === 'pan') { V.x = D.ox + e.clientX - D.sx; V.y = D.oy + e.clientY - D.sy; place(); } else if (D.k === 'pin') { if (guest()) return; const [x, y] = at(e); D.el.style.left = x * 100 + '%'; D.el.style.top = y * 100 + '%'; } else { const [x, y] = at(e), s = $('mapband').style, [u, v] = D.from; $('mapband').hidden = false; s.left = Math.min(x, u) * 100 + '%'; s.top = Math.min(y, v) * 100 + '%'; s.width = Math.abs(x - u) * 100 + '%'; s.height = Math.abs(y - v) * 100 + '%'; }
  });
  const up = e => {
    if (!down.delete(e.pointerId) || !D) return; const d = D; if (d.k === 'pinch') { if (!down.size) D = null; return; } D = null; hold = false; $('mapband').hidden = true; const m = one(V.id); if (!m || e.type === 'pointercancel') return paint(); if (guest()) return paint();
    if (d.k === 'pin') { const p = m.pins.find(z => z.id === d.id); if (p && d.far) { [p.x, p.y] = at(e); V.sel = p.id; keep(); } else { V.sel = d.id; paint(); } return; }
    if (d.drop && !d.far) { const [x, y] = at(e), b = box(); if (e.clientX - b.left < V.x || e.clientY - b.top < V.y || e.clientX - b.left > V.x + V.w || e.clientY - b.top > V.y + V.h) return; m.pins = Array.isArray(m.pins) ? m.pins : []; const ref = V.who === 'n' ? '' : V.who, old = ref && m.pins.find(z => z.ref === ref); if (old) { old.x = x; old.y = y; V.sel = old.id; } else { const p = { id: uid(), x, y, kind: ref ? ref[0] : 'n', ref, label: '', note: '', open: ref[0] === 'a' }; p.label = ref ? live(p).name : `Pin ${m.pins.filter(z => !z.ref).length + 1}`; m.pins.push(p); V.sel = p.id; if (m.pins.length > 300) m.pins.shift(); } keep(); if (!ref) $('mz-label')?.select(); return; }
    if ((d.k === 'cover' || d.k === 'clear') && d.far) { const [x, y] = at(e), [u, v] = d.from, r = { x: Math.min(x, u), y: Math.min(y, v), w: Math.abs(x - u), h: Math.abs(y - v) }; if (r.w > .002 && r.h > .002) { const left = minus(Array.isArray(m.covers) ? m.covers : [], r); m.covers = d.k === 'cover' ? [...left, { x: r4(r.x), y: r4(r.y), w: r4(r.w), h: r4(r.h) }] : left; if (m.covers.length > 1500) { m.covers = [{ x: 0, y: 0, w: 1, h: 1 }]; } keep(); } } else if (!d.far && V.sel) { V.sel = ''; paint(); }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('wheel', e => { e.preventDefault(); const b = box(); zoom(V.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX - b.left, e.clientY - b.top); }, { passive: false }); addEventListener('resize', () => { if ($('mapd').open) place(); });
  stage.addEventListener('keydown', e => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], b = e.target.closest?.('.pin'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); V.sel = b.dataset.pin; paint(); return; } if (!s) return; e.preventDefault(); const p = b && !guest() && one(V.id)?.pins.find(z => z.id === b.dataset.pin); if (p) { p.x = r4(p.x + s[0] * .005); p.y = r4(p.y + s[1] * .005); keep(); stage.querySelector(`[data-pin="${p.id}"]`)?.focus(); } else { V.x -= s[0] * 60; V.y -= s[1] * 60; place(); } });

  async function turn() { const m = one(V.id); $('mapsay').textContent = 'Turning\u2026'; try { const i = new Image(); i.src = url(m); await i.decode(); const c = canvas(i.naturalHeight, i.naturalWidth), g = c.getContext('2d'); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(i, 0, 0); const p = await send(c), n = one(V.id), old = n.img; n.img = p.img; n.w = p.w; n.h = p.h; keep(); await A.flush(); fetch('api.php?a=dropimage', { method: 'POST', credentials: 'same-origin', headers: { 'X-Station-Chief': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ img: old }) }); $('mapsay').textContent = ''; } catch (e) { console.error(e); $('mapsay').textContent = e.say || 'It could not be turned. Try again.'; } }
  const MV = {
    tool: k => { V.tool = k; V.sel = ''; paint(); }, pick: i => { V.sel = i; paint(); }, done: () => { V.sel = ''; paint(); }, unpin: () => { const m = one(V.id); m.pins = m.pins.filter(p => p.id !== V.sel); V.sel = ''; keep(); }, turn,
    all: () => { one(V.id).covers = [{ x: 0, y: 0, w: 1, h: 1 }]; V.tool = 'clear'; keep(); }, none: () => { one(V.id).covers = []; keep(); }, in: () => zoom(V.z * 1.5), out: () => zoom(V.z / 1.5), fit: () => { V.z = 1; place(); }, shut: () => $('mapd').close(),
  };
  const MP = {
    add: () => { $('mp-file').value = ''; $('mp-file').click(); }, open,
    drop: id => { if (sure !== id) { sure = id; A.draw(); return; } sure = ''; const x = here(), m = one(id); x.maps = x.maps.filter(z => z !== m); keep(); A.flush().then(() => fetch('api.php?a=dropimage', { method: 'POST', credentials: 'same-origin', headers: { 'X-Station-Chief': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ img: m.img }) })); },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-mp],[data-mv]'); if (!b) return; e.stopImmediatePropagation(); const [k, ...r] = (b.dataset.mp || b.dataset.mv).split('|'); if (k !== 'drop' && sure) { sure = ''; } if (!b.dataset.mp || k !== 'add') told = ''; Promise.resolve((b.dataset.mp ? MP : MV)[k](...r)).catch(x => { console.error(x); say(x.say || 'That did not work. Try again.'); });
    if (b.dataset.mv && !document.activeElement?.isConnected) stage.focus({ preventScroll: true });
  }, true);
  const share = (m, v) => { m.open = v; OPLOG.note(here().id, 'change', v ? `The players were shown ${m.name}.` : `${m.name} is hidden from the players again.`); };
  document.addEventListener('change', e => {
    const t = e.target, D1 = t.dataset || {}; if (t.id === 'mp-file') { e.stopImmediatePropagation(); if (t.files.length) take([...t.files]).catch(x => { console.error(x); busy = false; say(x.say || 'That could not be added.'); }); return; }
    if (D1.pp) { e.stopImmediatePropagation(); t.checked ? pdf.on.add(+D1.pp) : pdf.on.delete(+D1.pp); count(); return; } if (t.id === 'pdfjoin') { e.stopImmediatePropagation(); count(); return; }
    if (t.id === 'mz-who') { e.stopImmediatePropagation(); V.who = t.value; return; } const [f, i] = (D1.mpf || (D1.mmf ? D1.mmf + '|' + V.id : '')).split('|'), v = t.type === 'checkbox' ? t.checked : t.value;
    if (f) { e.stopImmediatePropagation(); const m = one(i); if (!m) return; if (f === 'open') share(m, v); else if (f === 'name') m.name = v.trim() || m.name; else m[f] = v; keep(); return; }
    if (D1.mvf) { e.stopImmediatePropagation(); const p = one(V.id)?.pins.find(z => z.id === V.sel); if (!p) return; if (D1.mvf === 'label') p.label = v.trim() || p.label; else p[D1.mvf] = v; keep(); }
  }, true);
  $('pdfgo').addEventListener('click', () => gather().catch(e => { console.error(e); busy = false; say('Those pages could not be added.'); shutPdf(); })); $('pdfno').addEventListener('click', () => $('pdfd').close()); $('pdfd').addEventListener('close', () => { if (!busy && $('pdfgrid').innerHTML && !$('pdfd').open) setTimeout(() => { if (!busy) shutPdf(); }); });
  $('mapd').addEventListener('close', () => { V = null; D = null; hold = false; down.clear(); $('mapsay').textContent = ''; });
  window.MAPS = { store, canvas, open, draw, cards, after, any: () => A.allMissions().some(m => !m.guest && list(m).length), _: { minus } };
})();
