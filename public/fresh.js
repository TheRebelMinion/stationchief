/* Says when a newer version of the site is ready, so nobody keeps working in an old open page. Nothing reloads by itself. */
(() => {
  const mine = /[\d.]+/.exec(document.getElementById('ver')?.textContent || '')?.[0]; if (!mine) return; let asked = Date.now(), put = '', bar;
  async function look() {
    if (document.hidden || Date.now() - asked < 60000) return; asked = Date.now(); let v; try { const r = await fetch('latest.txt?' + asked, { cache: 'no-store', credentials: 'omit' }); if (!r.ok) return; v = (await r.text()).trim(); } catch { return; }
    if (!/^\d+\.\d+$/.test(v) || v === mine || v === put) return; put = v; bar ||= make(); bar.querySelector('p').textContent = `Station Chief ${v} is ready. You are using ${mine}.`; bar.hidden = false;
  }
  function make() {
    const d = document.createElement('div'); d.id = 'fresh'; d.hidden = true; d.innerHTML = '<p role="status"></p><button class="go">Reload now</button><button class="later">Later</button>'; document.body.append(d);
    d.querySelector('.later').onclick = () => { d.hidden = true; };
    d.querySelector('.go').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Saving\u2026'; try { APP.saveOpen(); await Promise.race([APP.flush(), new Promise(ok => setTimeout(ok, 5000))]); } catch (x) { console.error(x); } location.reload(); }; return d;
  }
  setInterval(look, 300000); document.addEventListener('visibilitychange', look); addEventListener('focus', look);
  window.FRESH = { look: () => { asked = 0; return look(); } };
})();
