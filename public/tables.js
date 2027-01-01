/* Text kept as lines of "| one | two |" is shown as a table. Everything else goes through the writer that is handed in. */
(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), ROW = /^\s*\|(.*)\|\s*$/;
  function table(rows) {
    const n = Math.max(...rows.map(r => r.length)), full = rows.map(r => [...r, ...Array(n - r.length).fill('')].map(c => c === '-' ? '' : c)), top = full.length > 2 && !full[0].some(c => /\d/.test(c)) && full.slice(1).some(r => /\d/.test(r[0])) || n > 5 && full[0].filter(c => /\d/.test(c)).length === 0, tight = n > 5, cell = (c, t) => `<${t}>${esc(c)}</${t}>`;
    return `<div class="rtwrap" tabindex="0" role="region" aria-label="Table"><table class="rtab${tight ? ' tight' : ''}">${top ? `<thead><tr>${full[0].map(c => c ? cell(c, 'th scope="col"').replace('</th scope="col">', '</th>') : '<td></td>').join('')}</tr></thead>` : ''}<tbody>${full.slice(top ? 1 : 0).map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(c => cell(c, 'td')).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function html(t, plain) {
    const out = []; let words = [], rows = []; const shut = () => { if (rows.length) { out.push(rows.length > 1 ? table(rows) : plain(`| ${rows[0].join(' | ')} |`)); rows = []; } }, say = () => { const s = words.join('\n'); if (s.trim()) out.push(plain(s.trim())); words = []; };
    const l = String(t ?? '').split('\n'); for (let i = 0; i < l.length; i++) { const m = ROW.exec(l[i]); if (m) { if (!rows.length) say(); rows.push(m[1].split('|').map(c => c.trim())); } else if (rows.length && !l[i].trim() && ROW.test(l[i + 1] || '')) continue; else { shut(); words.push(l[i]); } } shut(); say(); return out.join('');
  }
  window.TABLES = { html, has: t => /^\s*\|.*\|\s*$/m.test(t || '') };
})();
