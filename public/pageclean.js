/* Gets a scanned page ready for reading: grey boxes become white, white-on-black titles become black-on-white, and faint print is made darker.
   Also finds text set in a ruled box, which in most adventures is meant to be read aloud. Works on this device, on a copy of the page. */
(function () {
  /* largest (or smallest) value within n pixels, one direction at a time */
  function spread(a, w, h, n, big, m = n) {
    const go = (src, step, len, lines, lineStep, n) => { let cur = src, reach = 1; const pick = big ? Math.max : Math.min; while (reach < n) { const s = Math.min(reach, n - reach), out = new Uint8Array(cur.length); for (let l = 0; l < lines; l++) { let i = l * lineStep; for (let k = 0; k < len; k++, i += step) { const j = k + s < len ? i + s * step : l * lineStep + (len - 1) * step; const p = cur[i], q = cur[j]; out[i] = big ? (p > q ? p : q) : (p < q ? p : q); } } cur = out; reach += s; } const back = n >> 1, out = new Uint8Array(cur.length); for (let l = 0; l < lines; l++) for (let k = 0; k < len; k++) out[l * lineStep + k * step] = cur[l * lineStep + Math.max(0, k - back) * step]; return out; };
    return go(go(a, 1, w, h, w, n), w, h, w, 1, m);
  }
  const close = (a, w, h, n, m) => spread(spread(a, w, h, n, true, m), w, h, n, false, m), open = (a, w, h, n, m) => spread(spread(a, w, h, n, false, m), w, h, n, true, m);
  function clean(rgba, w, h) {
    const g = new Uint8Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
    const W = w >> 1, H = h >> 1, half = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0, n = 0; for (let dy = -1; dy < 3; dy++) for (let dx = -1; dx < 3; dx++) { const X = x * 2 + dx, Y = y * 2 + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) { t += g[Y * w + X]; n++; } } half[y * W + x] = t / n; }
    const back = close(half, W, H, 15); let dark = new Uint8Array(W * H); for (let i = 0; i < dark.length; i++) dark[i] = half[i] < 128 ? 1 : 0; dark = open(dark, W, H, 41, 3);   // solid bands above and below the letters of a dark box; print never leaves such a band
    const pad = 40, PW = W + pad * 2, PH = H + pad * 2; let big = new Uint8Array(PW * PH); for (let y = 0; y < H; y++) big.set(dark.subarray(y * W, y * W + W), (y + pad) * PW + pad); big = close(big, PW, PH, 45, 75); for (let y = 0; y < H; y++) dark.set(big.subarray((y + pad) * PW + pad, (y + pad) * PW + pad + W), y * W);
    const bright = l => { const v = Uint8Array.from(l, i => half[i]).sort(); return v[v.length * .95 | 0] > 200; };   // white letters on black, not black letters on grey
    const titles = [], flip = new Uint8Array(W * H), seen = new Uint8Array(W * H), stack = new Int32Array(W * H); for (let s = 0; s < dark.length; s++) if (dark[s] && !seen[s]) { let n = 0, top = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; stack[top++] = s; seen[s] = 1; const mine = []; while (top) { const i = stack[--top], x = i % W, y = (i - x) / W; mine.push(i); n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < dark.length && dark[j] && !seen[j]) { seen[j] = 1; stack[top++] = j; } } if (x1 - x0 > 50 && y1 - y0 > 14 && n > (x1 - x0) * (y1 - y0) * .75 && mine.reduce((t, i) => t + (half[i] < 128 ? 1 : 0), 0) > n * .5 && bright(mine)) { titles.push({ x0: x0 * 2, x1: x1 * 2, y0: y0 * 2, y1: y1 * 2 }); for (let y = y0; y <= y1; y++) flip.fill(1, y * W + x0, y * W + x1 + 1); } }
    const ink = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const r = Math.min(H - 1, y >> 1) * W; for (let x = 0; x < w; x++) { const i = y * w + x, k = r + Math.min(W - 1, x >> 1); let v = flip[k] ? 255 - (g[i] - 130) * 2.6 : (g[i] / Math.max(80, back[k]) - .3) / .55 * 255; v = v < 0 ? 0 : v > 255 ? 255 : v; ink[i] = v; const j = i * 4; rgba[j] = rgba[j + 1] = rgba[j + 2] = v; rgba[j + 3] = 255; } }
    return { boxes: boxes(ink, w, h), titles };
  }
  /* ruled boxes: one joined thin outline that runs along all four sides, even if the page was a little crooked */
  function boxes(a, w, h) {
    const W = w >> 1, H = h >> 1, on = new Uint8Array(W * H), out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * 2 * w + x * 2; on[y * W + x] = Math.min(a[i], a[i + 1], a[i + w], a[i + w + 1]) < 150 ? 1 : 0; }
    const stack = new Int32Array(W * H); for (let s = 0; s < on.length; s++) if (on[s] === 1) {
      let top = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; const mine = []; stack[top++] = s; on[s] = 2; while (top) { const i = stack[--top], x = i % W, y = (i - x) / W; mine.push(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (let dy = -2; dy < 3; dy++) for (let dx = -2; dx < 3; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (on[j] === 1) { on[j] = 2; stack[top++] = j; } } }
      const bw = x1 - x0, bh = y1 - y0; if (bw < W * .18 || bw > W * .92 || bh < 18 || bh > H * .7) continue; const near = 12, T = new Uint8Array(bw + 1), B = new Uint8Array(bw + 1), L = new Uint8Array(bh + 1), R = new Uint8Array(bh + 1); for (const i of mine) { const x = i % W, y = (i - x) / W; if (y - y0 < near) T[x - x0] = 1; if (y1 - y < near) B[x - x0] = 1; if (x - x0 < near) L[y - y0] = 1; if (x1 - x < near) R[y - y0] = 1; }
      if ([T, B, L, R].every(z => z.reduce((t, v) => t + v, 0) > z.length * .92)) out.push({ x0: x0 * 2, x1: x1 * 2, y0: y0 * 2, y1: y1 * 2 });
    } return out;
  }
  if (typeof module !== 'undefined') module.exports = { clean }; else window.PAGECLEAN = { clean };
})();
