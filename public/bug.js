/* Reporting a bug. On the web site it opens a small form here. The Claude version cannot keep anything from visitors, so its button opens the same form on the web site (report.html). */
(() => {
  const $ = i => document.getElementById(i), SITE = 'https://w4creations.com/stationchief/report.html', alone = document.documentElement.dataset.report === '1', errors = [], esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const note = t => { t = String(t || '').slice(0, 300); if (t && !/^Script error/.test(t) && errors[errors.length - 1] !== t) { errors.push(t); if (errors.length > 3) errors.shift(); } };
  addEventListener('error', e => { if (e.message) note(`${e.message} (${String(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno || 0})`); }); addEventListener('unhandledrejection', e => note(e.reason?.message || e.reason));
  const PAGES = ['Agent sheet', 'All agents', 'Villains', 'Villains, one villain', 'Henchmen', 'Ops Center, all missions', 'Ops Center, a mission', 'Mission briefing, as a player', 'Maps and handouts', 'Importing a PDF', 'Signing in or account', 'Backup and restore', 'Help or What\u2019s new', 'Somewhere else'];
  const where = () => { const c = document.documentElement.classList, h = i => $(i)?.textContent.trim() || ''; return c.contains('lobby') ? 'Ops Center, all missions' : c.contains('hq') ? $('brief') && !$('brief').hidden ? 'Mission briefing, as a player' : 'Ops Center, a mission' : c.contains('villains') ? $('vl-one')?.hidden === false ? 'Villains, one villain' : 'Villains' : c.contains('squad') ? 'Henchmen' : c.contains('agents') ? 'All agents' : 'Agent sheet'; };
  const facts = () => ({ page: where(), rules: $('rules')?.value && !document.documentElement.classList.contains('hq') ? $('rules').value : $('edname')?.textContent || '', version: ($('ver')?.textContent || '').replace('Version ', ''), from: window.STATION_SITE ? 'web site' : 'Claude version', errors: errors.join('\n') });
  function given() { const h = new URLSearchParams(location.hash.slice(1)), g = k => (h.get(k) || '').slice(0, 900); return { page: g('page'), rules: g('rules'), version: g('version'), from: 'Claude version', errors: g('errors') }; }
  let F = null;
  function form(box) {
    box.innerHTML = `<form id="bugform" novalidate>${F.facts.version ? `<p class="bugver">You are using version <b>${esc(F.facts.version)}</b>${F.facts.from === 'Claude version' ? ' on Claude' : ''}</p>` : ''}<label for="bug-page">Page with the problem</label><select id="bug-page">${[...new Set([F.facts.page, ...PAGES])].filter(Boolean).map(p => `<option value="${esc(p)}"${p === (F.page || F.facts.page) ? ' selected' : ''}>${esc(p)}${p === F.facts.page ? ' (where you were)' : ''}</option>`).join('')}</select><label for="bug-text">What went wrong?</label><textarea id="bug-text" maxlength="4000" placeholder="What you did, what you expected, and what happened instead">${esc(F.text || '')}</textarea><label for="bug-mail">Your email, only if you would like a reply</label><input id="bug-mail" type="email" autocomplete="email" maxlength="200" value="${esc(F.mail || '')}"><p hidden><label>Leave this empty<input id="bug-more" tabindex="-1" autocomplete="off"></label></p>
      <p class="dim">Also sent: the version and page above, and your browser type${F.facts.errors ? ', with the last error messages' : ''}. Your agents and missions are not sent.</p><p class="warn" role="alert" id="bugsay"></p><div class="row"><button class="main" type="submit">Send report</button>${alone ? '' : '<button type="button" id="bugno">Cancel</button>'}</div></form>`;
    $('bug-text').focus();
  }
  async function send() {
    const text = $('bug-text').value.trim(), mail = $('bug-mail').value.trim(), say = t => { $('bugsay').textContent = t; }; F.text = text; F.mail = mail; F.page = $('bug-page').value;
    if (text.length < 10) { say('Say a little more about what went wrong.'); return $('bug-text').focus(); } if (mail && !/^\S+@\S+\.\S+$/.test(mail)) { say('That email address does not look right. Fix it, or leave it empty.'); return $('bug-mail').focus(); }
    const b = $('bugform').querySelector('[type=submit]'); b.disabled = true; say('');
    try { const r = await fetch('api.php?a=bug', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Station-Chief': '1' }, body: JSON.stringify({ text, mail, more: $('bug-more').value, ...F.facts, page: F.page + (F.facts.page && F.page !== F.facts.page ? `, reported from ${F.facts.page}` : '') }) }), x = await r.json(); if (!r.ok) { b.disabled = false; return say(x.error || 'That did not go through. Try again in a moment.'); } }
    catch { b.disabled = false; return say('No connection to the server. Your words are still here, so try again in a moment.'); }
    const mine = F.box; F = null; mine.innerHTML = `<p role="status" tabindex="-1" id="bugdone"><b>Thank you. Your report was sent.</b></p><div class="row">${alone ? '<button class="main" type="button" id="bugagain">Report something else</button>' : '<button class="main" type="button" id="bugno">Close</button>'}</div>`; $('bugdone').focus();
  }
  function begin(box) { const f = alone ? given() : facts(); F = { facts: f, box, page: F?.facts.page === f.page ? F.page : f.page, text: F?.text, mail: F?.mail }; form(box); }
  document.addEventListener('submit', e => { if (e.target.id !== 'bugform') return; e.preventDefault(); e.stopImmediatePropagation(); send(); }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest?.('#bugbtn,#bugno,#bugagain'); if (!b) return; if (b.id === 'bugagain') return begin($('bugbody')); if (b.id === 'bugno') return $('bugd').close();
    if (!window.STATION_SITE) { b.href = `${SITE}#${new URLSearchParams(facts())}`; return; } e.preventDefault(); e.stopImmediatePropagation(); begin($('bugbody')); $('bugd').showModal(); $('bug-text').focus();
  }, true);
  for (const k of ['input', 'change', 'keydown']) document.addEventListener(k, e => { if (e.target.closest?.('#bugbody')) { e.stopImmediatePropagation(); if (F && e.target.id === 'bug-text') F.text = e.target.value; if (F && e.target.id === 'bug-mail') F.mail = e.target.value; if (F && e.target.id === 'bug-page') F.page = e.target.value; } }, true);
  if (alone) begin($('bugbody'));
})();
