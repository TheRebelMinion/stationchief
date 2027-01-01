/* What's new: a message from the site owner and a list of updates. It opens once for each person after something new is announced. On the web site the owner writes and edits it here; the Claude version shows the updates only. */
(() => {
  const $ = i => document.getElementById(i), A = APP, { esc } = A, SEEN = 'news-seen', site = () => !!window.STATION_SITE, owner = () => !!window.CLOUD?.who?.()?.owner; let N = null, asked = null, E = null, ask = 0, hush = false;
  const get = () => { try { return localStorage.getItem(SEEN); } catch { return null; } }, put = v => { try { localStorage.setItem(SEEN, String(v)); } catch {} };
  const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  /* plain text only: blank lines make paragraphs, lines that start with a dash make a list, and web addresses become links */
  const link = t => esc(t).replace(/\bhttps?:\/\/[^\s<>"]+[^\s<>".,;:!?)]/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  const show = t => String(t || '').split(/\n{2,}/).map(p => { const out = []; let li = []; const flush = () => { if (li.length) out.push(`<ul>${li.map(z => `<li>${z}</li>`).join('')}</ul>`); li = []; }; let txt = []; const say = () => { if (txt.length) out.push(`<p>${txt.join('<br>')}</p>`); txt = []; }; for (const l of p.split('\n')) { const m = /^\s*[-\u2022*]\s+(.+)$/.exec(l); if (m) { say(); li.push(link(m[1])); } else if (l.trim()) { flush(); txt.push(link(l)); } } say(); flush(); return out.join(''); }).join('');
  const local = () => { const l = window.UPDATES || [], n = l.length; return { list: l.map((u, i) => ({ id: u.key, kind: 'update', date: u.date, version: u.version, title: u.title, body: u.items.map(z => '- ' + z).join('\n'), stamp: u.quiet ? 0 : n - i })), seen: +(get() ?? 0) }; };
  async function fetchIt() { if (!site()) return local(); const r = await window.CLOUD.call('posts'); return { ...r, seen: r.seen ?? +(get() ?? 0) }; }
  const top = () => Math.max(0, ...N.list.map(p => p.stamp)), fresh = p => p.stamp > N.seen;

  /* once per visit: called when the app has loaded, and again after signing in or out */
  async function ready() {
    const me = window.CLOUD?.who?.()?.id || 0; if (asked === me) return; asked = me; const first = get() === null && !me && !A.people().length && !A.squads().length && !A.villains().length && !A.allMissions().length && !$('welcome').hidden;
    try { N = await fetchIt(); } catch (e) { asked = null; setTimeout(() => {}, 0); return; }
    if (asked !== me) return; if (first) { mark(); return; } if (!N.list.some(fresh)) return;
    const wait = () => { if (asked !== me) return; if (document.querySelector('dialog[open]') || document.hidden || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.value) return setTimeout(wait, 1500); open(); }; setTimeout(wait, 400);
  }
  function mark() { const t = top(); put(t); if (window.CLOUD?.on()) window.CLOUD.call('postseen', { stamp: t }).catch(() => {}); }
  function open() { E = null; ask = 0; draw(); if (!$('newsd').open) $('newsd').showModal(); $('newsd').scrollTop = 0; $('newsh').focus({ preventScroll: true }); mark(); }
  const btn = (k, t, c = '') => `<button type="button" data-nw="${k}"${c ? ` class="${c}"` : ''}>${t}</button>`;
  const tools = p => owner() ? `<div class="row ntools">${btn('edit|' + p.id, 'Edit')}${btn('drop|' + p.id, ask === p.id ? 'Delete for good?' : 'Delete')}</div>` : '';
  const item = p => `<li><p class="nwhen">${fresh(p) ? '<span class="nnew">New</span> ' : ''}${esc(day(p.date))}${p.kind === 'note' ? ', A Memo From the Director' : p.version ? `, version ${esc(p.version)}` : ''}</p><h4>${esc(p.title)}</h4>${show(p.body)}${tools(p)}</li>`;
  function draw() {
    if (E) return form(); const note = N.list.find(p => p.kind === 'note'), rest = N.list.filter(p => p !== note), at = $('newslist')?.scrollTop || 0;
    $('newsbody').innerHTML = `<h2 id="newsh" tabindex="-1">What\u2019s new</h2>${note ? `<div class="nnote memo"><p class="memoh">A Memo From the Director</p><h3>${esc(note.title)}</h3>${show(note.body)}<p class="nwhen">${esc(day(note.date))}</p>${tools(note)}</div>` : ''}${owner() ? `<div class="nown"><p class="dim">${note ? 'Only you see these buttons. A new memo takes this one\u2019s place, and this one moves to the change log.' : 'Only you see these buttons. Write a memo and everyone sees it once, the next time they visit.'}</p><div class="row">${btn('new|note', 'Write a memo')}${btn('new|update', 'Add an update')}</div></div>` : ''}
      <h3 id="newsup">Change log</h3>${rest.length ? `<ol id="newslist" tabindex="0" aria-labelledby="newsup">${rest.map(item).join('')}</ol>` : '<p class="dim">Nothing yet.</p>'}<div class="row">${btn('shut', 'Close', 'main')}</div>`; if ($('newslist')) $('newslist').scrollTop = at;
  }
  function form() {
    const note = E.kind === 'note'; $('newsbody').innerHTML = `<h2 id="newsh" tabindex="-1">${E.id ? (note ? 'Edit your memo' : 'Edit this update') : note ? 'Write a memo' : 'Add an update'}</h2><form id="newsform"><label for="wn-title">Heading</label><input id="wn-title" maxlength="120" autocomplete="off" value="${esc(E.title || '')}"><label for="wn-body">${note ? 'Memo' : 'What changed'}</label><textarea id="wn-body" maxlength="8000">${esc(E.body || '')}</textarea><p class="dim">Start a line with a dash to make a list. Web addresses become links.</p>
      <label class="chk"><input type="checkbox" id="wn-show" ${E.id ? '' : 'checked'}><span>${E.id ? 'Show it to everyone again' : 'Show it to everyone once, the next time they visit'}</span></label><h3>How it will look</h3><div class="nnote${note ? ' memo' : ''}" id="wn-see"></div><p class="warn" role="alert" id="wn-say"></p><div class="row"><button class="main" type="submit">Save</button>${btn('back', 'Cancel')}</div></form>`; look(); $('wn-title').focus();
  }
  const look = () => { $('wn-see').innerHTML = `${E.kind === 'note' ? '<p class="memoh">A Memo From the Director</p>' : ''}<h3>${esc($('wn-title').value || 'Heading')}</h3>${show($('wn-body').value) || '<p class="dim">Your words appear here.</p>'}`; };
  async function save() {
    E.title = $('wn-title').value.trim(); E.body = $('wn-body').value.trim(); const say = t => { $('wn-say').textContent = t; }; if (!E.title) { say('Give it a heading.'); return $('wn-title').focus(); } if (!E.body) { say('Write something first.'); return $('wn-body').focus(); }
    const b = $('newsform').querySelector('[type=submit]'); b.disabled = true; try { N = await window.CLOUD.call('postsave', { id: E.id || 0, kind: E.kind, title: E.title, body: E.body, version: E.version ?? (E.kind === 'update' ? $('ver').textContent.replace('Version ', '') : ''), show: $('wn-show').checked }); } catch (e) { b.disabled = false; return say(e.say || 'That was not saved. Try again in a moment.'); } E = null; draw(); mark(); $('newsh').focus({ preventScroll: true });
  }
  const acts = {
    shut: () => $('newsd').close(), back: () => { E = null; draw(); }, new: k => { E = { kind: k }; draw(); }, edit: i => { E = { ...N.list.find(p => String(p.id) === i) }; draw(); },
    drop: async i => { const p = N.list.find(z => String(z.id) === i); if (ask !== p.id) { ask = p.id; draw(); $('newsbody').querySelector(`[data-nw="drop|${i}"]`).focus(); return; } ask = 0; N = await window.CLOUD.call('postdrop', { id: p.id }); draw(); $('newsh').focus({ preventScroll: true }); },
  };
  document.addEventListener('click', async e => { const b = e.target.closest?.('[data-nw],[data-news]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); if (b.hasAttribute('data-news')) { b.disabled = true; try { N = await fetchIt(); open(); } catch { A.say('The news could not be opened. Try again in a moment.'); } b.disabled = false; return; } const [k, ...r] = b.dataset.nw.split('|'); try { await acts[k](...r); } catch (x) { A.say(x.say || 'That did not go through. Try again in a moment.'); } }, true);
  document.addEventListener('submit', e => { if (e.target.id !== 'newsform') return; e.preventDefault(); e.stopImmediatePropagation(); save(); }, true);
  for (const k of ['input', 'change']) document.addEventListener(k, e => { if (!e.target.closest?.('#newsbody')) return; e.stopImmediatePropagation(); if (/^wn-(title|body)$/.test(e.target.id)) look(); }, true);
  window.NEWS = { ready };
})();
