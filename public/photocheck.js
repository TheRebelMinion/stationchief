/* Photo check. Runs entirely in the visitor's browser with the open-source NSFWJS model; no picture leaves the device for checking.
   It loads only when someone picks a photo, and a photo that cannot be checked is refused. */
(function (root) {
  const CDN = 'https://cdn.jsdelivr.net/npm/', FILES = [
      [
          "@tensorflow/tfjs@4.22.0/dist/tf.min.js",
          "sha384-vE8hbVJ4lezako5rlvE7bY0BVzWlFhZncPlckrqNwcUQpVtgbENTgZ8TBbnPjZre"
      ],
      [
          "nsfwjs@4.3.0/dist/models/mobilenet_v2_mid/model.min.js",
          "sha384-8mvMUoivaB/nyzWJe4o/a9D6+bDym5iuQqAvQFNpc21vXtqOIF4jPsfze8QsDkxp"
      ],
      [
          "nsfwjs@4.3.0/dist/models/mobilenet_v2_mid/group1-shard1of2.min.js",
          "sha384-jdiXM9DZ1xtjbgoS4hO11UhSV5Ol4aQVa2QktQRHb6ISy1lpShlW6w3I3UaNTM83"
      ],
      [
          "nsfwjs@4.3.0/dist/models/mobilenet_v2_mid/group1-shard2of2.min.js",
          "sha384-30/tdhYxy6qML5wniHzYPmrgG4aDd2H+8xr3BjY6+qpUqdZiwC0rHQZW0bkNCQb5"
      ],
      [
          "nsfwjs@4.3.0/dist/browser/nsfwjs.min.js",
          "sha384-4jJm97An2ci/Rgpi7dIhM1QRZK4rdRGXtdv44IQ57XOaM1wC9u8BUInsLGzi1AEO"
      ]
  ];
  const script = ([path, integrity]) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = CDN + path; s.integrity = integrity; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => no(new Error('could not load ' + path)); document.head.append(s); });
  let model = null;
  const load = () => model = model || (async () => { for (const f of FILES) await script(f); return root.nsfwjs.load('MobileNetV2Mid', { type: 'graph' }); })().catch(e => { model = null; throw e; });
  // true when the picture looks explicit: mostly pornographic, or very probably a mix of explicit and suggestive
  function explicit(list) { const p = Object.fromEntries(list.map(x => [x.className, x.probability])), hard = (p.Porn || 0) + (p.Hentai || 0); return hard >= .35 || hard + (p.Sexy || 0) >= .9; }
  async function check(canvas) {
    const late = new Promise((ok, no) => setTimeout(no, 60000, new Error('photo check timed out')));
    return explicit(await Promise.race([load().then(m => m.classify(canvas)), late]));
  }
  root.PHOTOCHECK = { check, explicit };
})(self);
