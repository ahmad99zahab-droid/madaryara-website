const fs = require('fs');
const path = require('path');
const CleanCSS = require('clean-css');
const { minify } = require('terser');

// The home page search used to look only at the 86 cards in its own catalogue
// section, so searching for a brand like Borosil or Merck answered "no devices
// found" even though the site lists hundreds of theirs. This walks the brand
// pages and writes an index the search can load, so every device on the site
// is findable from the home page. Generated on every build, so it cannot drift
// away from the pages it describes.
function buildDeviceIndex() {
  const brands = [];
  const devices = [];

  for (const file of fs.readdirSync('.').filter((f) => /^marke-.*\.html$/.test(f)).sort()) {
    const html = fs.readFileSync(file, 'utf8');

    const h1 = html.match(/<h1>([^<]+)<\/h1>/);
    const logo = html.match(/class="brand-page-logo[^"]*" src="([^"]+)"/);
    const name = h1 ? h1[1].trim() : file.replace(/^marke-|\.html$/g, '');

    let count = 0;
    const card = /<div class="mini-item-card"[^>]*data-product="([^"]*)"[\s\S]*?<img src="([^"]+)"/g;
    let m;
    while ((m = card.exec(html))) {
      devices.push({ n: m[1], b: name, p: file, i: m[2] });
      count++;
    }

    if (count) brands.push({ name, page: file, logo: logo ? logo[1] : null, count });
  }

  fs.mkdirSync('data', { recursive: true });
  const out = JSON.stringify({ brands, devices });
  fs.writeFileSync(path.join('data', 'devices.json'), out);
  console.log('devices.json :', brands.length, 'Marken,', devices.length, 'Geraete,', out.length, 'bytes');
}

// Zu ausgewaehlten Geraeten gibt es statt eines einzelnen Fotos eine ganze
// Bildserie rund um das Geraet: images/spin/<geraet>/01.webp, 02.webp …
// Diese Liste sagt der Seite, welche Geraete sich drehen lassen. Sie entsteht
// aus den vorhandenen Ordnern, damit ein neuer Ordner genuegt - niemand muss
// dafuer HTML anfassen. Der Ordnername ist der Geraetename in Kleinbuchstaben,
// jedes Zeichen ausser a-z und 0-9 wird zum Bindestrich:
// "Thermomac FDO Drying Oven" -> images/spin/thermomac-fdo-drying-oven/
function buildSpinIndex() {
  const root = path.join('images', 'spin');
  const sets = {};
  let skipped = 0;

  if (fs.existsSync(root)) {
    for (const dir of fs.readdirSync(root).sort()) {
      const full = path.join(root, dir);
      if (!fs.statSync(full).isDirectory()) continue;

      // Nach Zahl sortieren, nicht nach Text: sonst kaeme 10 vor 2.
      const frames = fs.readdirSync(full)
        .filter((f) => /\.(webp|avif|jpg|jpeg|png)$/i.test(f))
        .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
        .map((f) => 'images/spin/' + dir + '/' + f);

      if (frames.length < 6) {
        if (frames.length) {
          console.log('spin.json    :', dir, 'uebersprungen -', frames.length, 'Bilder, noetig sind 6');
          skipped++;
        }
        continue;
      }

      const set = { frames };

      // Dreht sich das Geraet andersherum als erwartet, genuegt eine
      // options.json mit { "reverse": true } im selben Ordner.
      const optFile = path.join(full, 'options.json');
      if (fs.existsSync(optFile)) {
        try {
          if (JSON.parse(fs.readFileSync(optFile, 'utf8')).reverse) set.reverse = true;
        } catch (err) {
          console.log('spin.json    :', dir, 'options.json unlesbar -', err.message);
        }
      }

      sets[dir] = set;
    }
  }

  fs.mkdirSync('data', { recursive: true });
  const out = JSON.stringify({ sets });
  fs.writeFileSync(path.join('data', 'spin.json'), out);
  const names = Object.keys(sets);
  console.log('spin.json    :', names.length, 'Geraete' + (skipped ? ', ' + skipped + ' unvollstaendig' : '') + ',', out.length, 'bytes');
}

async function run() {
  buildDeviceIndex();
  buildSpinIndex();

  const css = fs.readFileSync('css/style.css', 'utf8');
  const cssOut = new CleanCSS({}).minify(css);
  fs.writeFileSync('css/style.min.css', cssOut.styles);
  console.log('CSS:', css.length, '->', cssOut.styles.length, 'bytes');

  const jsFiles = ['theme.js', 'i18n.js', 'script.js'];
  for (const file of jsFiles) {
    const code = fs.readFileSync(path.join('js', file), 'utf8');
    const result = await minify(code, { compress: true, mangle: true });
    const outPath = path.join('js', file.replace('.js', '.min.js'));
    fs.writeFileSync(outPath, result.code);
    console.log(file, ':', code.length, '->', result.code.length, 'bytes');
  }
}

run();
