/* Countdowns, counters and timers of a mission. The Admin works them at the top of the mission page; players see the ones that are shared, and nothing of what happens at the end. */
(() => {
  const A = APP, $ = i => document.getElementById(i), { esc, put } = A, uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), KIND = { down: 'Countdown', up: 'Counter', time: 'Timer' };
  const list = x => (Array.isArray(x?.clocks) ? x.clocks : []).filter(z => z && typeof z === 'object' && KIND[z.kind] && typeof z.id === 'string'), int = (v, lo, hi, or) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : or; };
  const now = () => window.CLOUD?.now ? CLOUD.now() : Date.now(), left = z => Math.max(0, z.end ? z.end - now() : +z.left || 0), on = () => !!window.CLOUD?.on(), mine = () => A.theMission();
  const face = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0'); return `${h ? h + ':' + p(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${p(s % 60)}`; };
  const max = z => int(z.max, 1, 999, 5), n = z => int(z.n, 0, max(z), 0), step = z => Array.isArray(z.steps) ? String(z.steps[n(z)] || '') : String(z.step || ''), ended = z => z.kind === 'time' ? !z.end && !(+z.left > 0) : z.kind === 'down' ? n(z) === 0 : n(z) === max(z);
  const word = z => z.kind === 'time' ? 'Time is up' : z.kind === 'down' ? 'Zero' : 'Full';
  let edit = null, sure = '', loud = true, rang = new Set(); try { loud = localStorage.getItem('clock-quiet') !== '1'; } catch {}

  /* ---- how one looks. A running timer is filled in by the ticker, so that the page need not be drawn again every second ---- */
  function dial(z) {
    if (z.kind === 'time') return `<p class="ckbig"${z.end ? ` data-ckend="${+z.end}"` : ''}>${z.end ? '' : face(+z.left || 0)}</p><p class="ckstep">${ended(z) ? 'Time is up' : z.end ? 'Running' : 'Stopped'}</p>`;
    const v = n(z), m = max(z); return `<p class="ckbig">${v}<small> of ${m}</small></p>${m <= 20 ? `<div class="ckpips" aria-hidden="true">${Array.from({ length: m }, (_, i) => `<i${i < v ? ' class="on"' : ''}></i>`).join('')}</div>` : ''}<p class="ckstep">${esc(step(z)) || (ended(z) ? word(z) : '')}</p>`;
  }
  const quiet = () => `<label class="chk cksound"><input type="checkbox" id="ck-loud" ${loud ? 'checked' : ''}><span>Sound when a timer ends</span></label>`;
  const guest = x => { const l = list(x); return l.length ? `<section class="sheet wide" id="brclocks"><h2>Countdowns and counters</h2><div class="cks">${l.map(z => `<article class="ck${ended(z) ? ' end' : ''}" data-ck1="${esc(z.id)}"><h3>${esc(z.name)}</h3>${dial(z)}</article>`).join('')}</div>${l.some(z => z.kind === 'time') ? quiet() : ''}</section>` : ''; };
  const b = (k, t, z, c = '', label = '') => `<button type="button" data-ckb="${k}|${esc(z.id)}" id="ck-${k}-${esc(z.id)}"${c ? ` class="${c}"` : ''}${label ? ` aria-label="${esc(label)}"` : ''}>${t}</button>`;
  function draw(x) {
    const l = list(x), sec = $('hqclocks'); sec.dataset.tab = l.length || edit ? 'over scene fight notes' : 'over fight'; sec.classList.toggle('none', !l.length);
    put('hq-clocks', `${l.length ? `<div class="cks">${l.map(z => { const e = ended(z); return `<article class="ck${e ? ' end' : ''}" data-ck1="${esc(z.id)}"><h3>${esc(z.name)}</h3>${dial(z)}<div class="row ckgo">${z.kind === 'time' ? `${e ? '' : z.end ? b('stop', 'Stop', z) : b('go', 'Start', z, 'main')}${b('min', '+1 min', z)}${b('less', '\u22121 min', z)}` : `${b('dec', '\u2212', z, '', `${z.name}, one less`)}${b('inc', '+', z, '', `${z.name}, one more`)}`}</div>${z.note && (e || edit?.id === z.id) ? `<p class="cknote"><b>What happens:</b> ${esc(z.note).replace(/\n/g, '<br>')}</p>` : ''}<p class="ckmeta">${[on() && (z.open === true ? 'Players see it' : 'Private'), z.each && 'Moves each fight round'].filter(Boolean).join('. ')}</p><div class="ckless">${b('reset', 'Reset', z, 'inlink')}${b('edit', 'Edit', z, 'inlink')}${b('drop', sure === z.id ? 'Delete for good?' : 'Delete', z, 'inlink')}</div></article>`; }).join('')}</div>` : ''}<div class="row ckadd"><button type="button" data-ckb="new|down" id="ck-new-down">Add a countdown</button><button type="button" data-ckb="new|up" id="ck-new-up">Add a counter</button><button type="button" data-ckb="new|time" id="ck-new-time">Add a timer</button></div>${l.some(z => z.kind === 'time') ? quiet() : ''}`);
    form(); tick();
  }
  function form() {
    const z = edit; if (!z) return put('hq-clockform', ''); const f = (i, t, v, x = '') => `<div><label for="ckf-${i}">${t}</label><input id="ckf-${i}" value="${esc(v ?? '')}" autocomplete="off" ${x}></div>`, N = 'inputmode="numeric" maxlength="3"', s = Math.round((+z.full || 0) / 1000);
    put('hq-clockform', `<div class="ckform"><h3>${z.fresh ? `New ${KIND[z.kind].toLowerCase()}` : `Edit ${esc(z.name)}`}</h3><p class="dim">${{ down: 'Goes from a number down to zero: turns until the train leaves, rounds until the bomb goes off.', up: 'Goes up from zero: the guards\u2019 alert level, clues found, strikes against the team.', time: 'Counts real minutes and seconds while you play.' }[z.kind]}</p><div class="hqform">${f('name', 'Name', z.name, 'maxlength="60"')}${z.kind === 'time' ? f('min', 'Minutes', Math.floor(s / 60), N) + f('sec', 'Seconds', s % 60, 'inputmode="numeric" maxlength="2"') : f('max', z.kind === 'down' ? 'Starts at' : 'Highest number', z.max, N)}</div>
      ${z.kind === 'up' ? `<label for="ckf-steps">Names of the steps, starting at 0, with commas between. You can leave this empty.</label><input id="ckf-steps" maxlength="600" autocomplete="off" placeholder="Calm, Suspicious, Searching, Alarm" value="${esc((z.steps || []).join(', '))}">` : ''}<label for="ckf-note">What happens at the end. Players never see this.</label><textarea id="ckf-note" maxlength="2000">${esc(z.note || '')}</textarea>
      ${z.kind === 'time' ? '' : `<label class="chk"><input type="checkbox" id="ckf-each" ${z.each ? 'checked' : ''}><span>${z.kind === 'down' ? 'Goes down' : 'Goes up'} by 1 at the start of each new fight round</span></label>`}${on() ? `<label class="chk"><input type="checkbox" id="ckf-open" ${z.open ? 'checked' : ''}><span>Players can see it</span></label>` : ''}<p class="warn" role="alert" id="ckf-say"></p><div class="row"><button type="button" class="main" data-ckb="save|">${z.fresh ? 'Add it' : 'Save'}</button><button type="button" data-ckb="cancel|">Cancel</button></div></div>`);
  }

  /* ---- what the buttons do ---- */
  const keep = () => { A.keep(mine()); A.draw(); }, of = i => list(mine()).find(z => z.id === i), note = (k, t, key) => OPLOG.note(mine().id, k, t, key);
  const told = z => `${z.name}: ${n(z)} of ${max(z)}${step(z) ? `, ${step(z)}` : ''}.`;
  function move(z, by) { const was = n(z); z.n = Math.min(max(z), Math.max(0, was + by)); if (z.n === was) return false; if (ended(z)) note('note', `${z.name} ${z.kind === 'down' ? 'reached zero' : 'reached the top'}.${z.note ? ' ' + z.note : ''}`); else note('change', told(z), 'clock' + z.id); return true; }
  const acts = {
    new: k => { edit = { id: uid(), kind: k, fresh: true, name: '', max: k === 'down' ? 10 : 5, full: 6e5, note: '', open: false }; A.draw(); $('ckf-name').focus(); $('hq-clockform').scrollIntoView({ block: 'nearest' }); },
    edit: i => { edit = JSON.parse(JSON.stringify(of(i))); delete A.cache['hq-clockform']; A.draw(); $('ckf-name').focus(); $('hq-clockform').scrollIntoView({ block: 'nearest' }); },
    cancel: () => { const i = edit; edit = null; A.draw(); $(i.fresh ? 'ck-new-' + i.kind : 'ck-edit-' + i.id)?.focus(); },
    save: () => {
      const z = edit, v = i => $('ckf-' + i)?.value.trim() ?? '', bad = (i, t) => { $('ckf-say').textContent = t; $('ckf-' + i).focus(); }; if (!v('name')) return bad('name', 'Give it a name first.'); const x = mine(), old = of(z.id), o = old || { id: z.id, kind: z.kind };
      if (z.kind === 'time') { const ms = (int(v('min'), 0, 999, 0) * 60 + int(v('sec'), 0, 59, 0)) * 1000; if (!ms) return bad('min', 'Enter a time longer than zero.'); if (!old || ms !== old.full) { o.left = ms; o.end = 0; } o.full = ms; }
      else { const m = int(v('max'), 1, 999, 0); if (!m) return bad('max', 'Enter a number from 1 to 999.'); const full = old && old.n === old.max; o.max = m; o.n = old ? Math.min(z.kind === 'down' && full ? m : n(old), m) : z.kind === 'down' ? m : 0; o.each = $('ckf-each').checked; if (z.kind === 'up') o.steps = v('steps') ? v('steps').split(',').map(s => s.trim().slice(0, 60)).slice(0, m + 1) : []; }
      o.name = v('name').slice(0, 60); o.note = v('note'); const was = !!old?.open; o.open = on() ? $('ckf-open').checked : !!o.open; if (!old) { x.clocks = [...list(x), o]; note('change', `${KIND[o.kind]} added: ${o.name}.`); } if (o.open !== was) note('change', o.open ? `The players can see ${o.name}.` : `${o.name} is hidden from the players.`); edit = null; keep(); $('ck-edit-' + o.id)?.focus();
    },
    drop: i => { if (sure !== i) { sure = i; A.draw(); $('ck-drop-' + i)?.focus(); return; } sure = ''; const x = mine(), z = of(i); x.clocks = list(x).filter(q => q !== z); note('change', `${KIND[z.kind]} removed: ${z.name}.`); if (edit?.id === i) edit = null; keep(); $('ck-new-down').focus(); },
    inc: i => { if (move(of(i), 1)) keep(); }, dec: i => { if (move(of(i), -1)) keep(); },
    reset: i => { const z = of(i); if (z.kind === 'time') { z.end = 0; z.left = +z.full || 6e5; rang.delete(i); } else z.n = z.kind === 'down' ? max(z) : 0; note('change', `${z.name} was reset.`); keep(); },
    go: i => { const z = of(i); z.end = Math.round(now() + left(z)); z.left = 0; rang.delete(i); note('change', `${z.name} started: ${face(left(z))}.`); keep(); $('ck-stop-' + i)?.focus(); },
    stop: i => { const z = of(i); z.left = Math.round(left(z)); z.end = 0; note('change', `${z.name} stopped at ${face(z.left)}.`); keep(); $('ck-go-' + i)?.focus(); },
    min: i => slide(i, 6e4), less: i => slide(i, -6e4),
  };
  function slide(i, by) { const z = of(i), t = Math.min(6e7, Math.max(0, left(z) + by)); rang.delete(i); if (z.end && t) z.end = Math.round(now() + t); else { z.end = 0; z.left = Math.round(t); if (!t) up(z); } keep(); }
  function up(z) { z.end = 0; z.left = 0; note('note', `Time is up: ${z.name}.${z.note ? ' ' + z.note : ''}`); }
  /* a new round of the fight moves the ones that follow it */
  function round(x) { for (const z of list(x)) if (z.each && z.kind !== 'time') move(z, z.kind === 'down' ? -1 : 1); }

  function bell() { if (!loud) return; try { const c = bell.c ||= new AudioContext(); c.resume?.(); [0, .35, .7].forEach(t => { const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t; o.type = 'square'; o.frequency.value = 880; g.gain.setValueAtTime(.12, s); g.gain.exponentialRampToValueAtTime(.001, s + .26); o.connect(g).connect(c.destination); o.start(s); o.stop(s + .27); }); } catch {} }
  function tick() {
    for (const e of document.querySelectorAll('[data-ckend]')) { const ms = Math.max(0, +e.dataset.ckend - now()), t = face(ms); if (e.textContent !== t) e.textContent = t; const box = e.closest('.ck'); box.classList.toggle('soon', ms > 0 && ms <= 10000); if (ms > 0) continue; const i = box.dataset.ck1; box.classList.add('end'); const s = box.querySelector('.ckstep'); if (s.textContent !== 'Time is up') s.textContent = 'Time is up'; if (!rang.has(i)) { rang.add(i); if (+e.dataset.ckend > now() - 5000) bell(); const z = $('hqclocks').contains(e) && of(i); if (z && z.end) { up(z); setTimeout(keep); } } }
  }
  setInterval(tick, 250);
  document.addEventListener('click', e => { const t = e.target.closest?.('[data-ckb]'); if (!t) { return; } e.stopImmediatePropagation(); const [k, i] = t.dataset.ckb.split('|'); if (k !== 'drop' && sure) { sure = ''; } acts[k](i); }, true);
  document.addEventListener('change', e => { if (e.target.id === 'ck-loud') { e.stopImmediatePropagation(); loud = e.target.checked; try { loud ? localStorage.removeItem('clock-quiet') : localStorage.setItem('clock-quiet', '1'); } catch {} if (loud) bell(); } else if (e.target.closest?.('#hqclocks')) e.stopImmediatePropagation(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('#hq-clockform input:not([type=checkbox])')) { e.preventDefault(); acts.save(); } }, true);
  window.CLOCKS = { draw, guest, round, tick, list, leave: () => { edit = null; sure = ''; } };
})();
