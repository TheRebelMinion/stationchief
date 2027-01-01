/* Each section of an agent's sheet folds up from its heading. What is folded is remembered in this browser, separately for each set of rules. */
(() => {
  const $ = i => document.getElementById(i), KEY = 'folded'; let shut = new Set(); try { shut = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...shut])); } catch {} }, parts = [];
  for (const [box, rule] of [['main .sheet:not(#id):not(#hench):not(#roster):not(#vill)', 'o'], ['.sibox:not(#simcalc)>.sheet', 's'], ['.nwbox:not(#nwcalc)>.sheet', 'n']]) for (const sec of document.querySelectorAll(box)) {
    if (rule === 'o' && sec.closest('.sibox,.nwbox,#hq,#lobby')) continue; const h = sec.querySelector('h2'); if (!h) continue; const name = h.textContent.trim(), top = h.parentElement === sec ? h : h.parentElement, b = document.createElement('button'); b.className = 'fold'; b.type = 'button'; b.setAttribute('aria-label', name); h.prepend(b); h.classList.add('foldh'); top.classList.add('foldt'); const p = { sec, b, h, rule: sec.classList.contains('both') ? 'b' : rule, key: `${rule}:${name}` }; parts.push(p); paint(p);
  }
  function paint(p) { const off = shut.has(p.key); p.sec.classList.toggle('shut', off); p.b.setAttribute('aria-expanded', String(!off)); p.h.title = off ? 'Show this section' : 'Fold this section'; }
  const set = (p, off) => { off ? shut.add(p.key) : shut.delete(p.key); paint(p); }, now = () => APP.ruleOf(APP.agent()), here = () => parts.filter(p => (p.rule === 'b' || p.rule === now()) && !p.sec.hidden);
  const bar = document.createElement('div'); bar.id = 'foldbar'; bar.className = 'both'; bar.innerHTML = '<button type="button" data-foldall="1">Collapse all</button><button type="button" data-foldall="">Expand all</button>'; $('id').after(bar);
  document.addEventListener('click', e => {
    const all = e.target.closest?.('[data-foldall]'); if (all) { e.stopImmediatePropagation(); for (const p of here()) set(p, !!all.dataset.foldall); save(); return; }
    if (document.documentElement.classList.contains('squad')) return; const h = e.target.closest?.('.foldh'), p = h && parts.find(z => z.h === h); if (!p) return; e.preventDefault(); e.stopImmediatePropagation(); set(p, !shut.has(p.key)); save();
  }, true);
  window.FOLD = { open: id => { const p = parts.find(z => z.sec.id === id); if (p && shut.has(p.key)) { set(p, false); save(); } } };
})();
