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
// Wer nicht weiss, wie das gesuchte Geraet heisst, kommt mit einem Suchfeld
// nicht weiter. Der Berater auf der Startseite fragt stattdessen nach dem
// Zweck - und dafuer braucht jedes Geraet ein Fach.
//
// 437 der 593 Geraete tragen als Beschreibung nur "Auf Anfrage", und viele
// Namen sind reine Modellnummern ("3NH YG60"). Aus dem einzelnen Geraet
// laesst sich also nichts ableiten. Was es gibt, ist die Zeile unter jedem
// Markennamen ("Colour & gloss measurement", "Laboratory glassware") - jede
// Marke hat ein klares Fach. Deshalb erbt das Geraet es von seiner Marke.
//
// gruppe = wofuer man es braucht, art = Geraet oder Material.
// Kommt eine Markenseite dazu, die hier fehlt, sagt der Build es beim
// naechsten Lauf; der Berater zeigt sie bis dahin unter "alles andere".
const MARKENFACH = {
  'marke-optika.html':              ['microscopy', 'device'],
  'marke-marienfeld-superior.html': ['microscopy', 'supply'],

  'marke-radwag.html':              ['weighing', 'device'],
  'marke-axis.html':                ['weighing', 'device'],
  'marke-ohaus.html':               ['weighing', 'device'],

  'marke-milwaukee.html':           ['liquids', 'device'],
  'marke-palintest.html':           ['liquids', 'device'],
  'marke-macherey-nagel.html':      ['liquids', 'supply'],
  'marke-hamilton.html':            ['liquids', 'device'],
  'marke-lactoscan.html':           ['liquids', 'device'],
  'marke-greinorm.html':            ['liquids', 'device'],
  'marke-atago.html':               ['liquids', 'device'],
  'marke-atc-refractometer.html':   ['liquids', 'device'],

  'marke-thermomac.html':           ['heat', 'device'],
  'marke-allsheng.html':            ['heat', 'device'],
  'marke-biobase.html':             ['heat', 'device'],

  'marke-qsonica.html':             ['prep', 'device'],
  'marke-rocker.html':              ['prep', 'device'],
  'marke-dukshin.html':             ['prep', 'device'],
  'marke-brand-gmbh.html':          ['prep', 'device'],

  'marke-merck-2.html':             ['chemicals', 'supply'],
  'marke-carlo-erba.html':          ['chemicals', 'supply'],
  'marke-kimyalab.html':            ['chemicals', 'supply'],
  'marke-biomatik.html':            ['chemicals', 'supply'],
  'marke-solvay.html':              ['chemicals', 'supply'],
  'marke-dycron.html':              ['chemicals', 'supply'],
  'marke-seficol.html':             ['chemicals', 'supply'],
  'marke-flash.html':               ['chemicals', 'supply'],
  'marke-across-bio.html':          ['chemicals', 'supply'],
  'marke-oxoid.html':               ['chemicals', 'supply'],

  'marke-borosil.html':             ['labware', 'supply'],
  'marke-simax.html':               ['labware', 'supply'],
  'marke-borox.html':               ['labware', 'supply'],
  'marke-bemis.html':               ['labware', 'supply'],
  'marke-tenty.html':               ['labware', 'supply'],
  'marke-baymax.html':              ['labware', 'supply'],
  'marke-schneider.html':           ['labware', 'supply'],
  'marke-gmd.html':                 ['labware', 'supply'],
  'marke-beyanlab.html':            ['labware', 'supply'],
  'marke-kirgen.html':              ['labware', 'supply'],

  'marke-az-instrument.html':       ['testing', 'device'],
  'marke-benetech.html':            ['testing', 'device'],
  'marke-elitech.html':             ['testing', 'device'],
  'marke-thermopro.html':           ['testing', 'device'],
  'marke-uni-t.html':               ['testing', 'device'],
  'marke-3nh.html':                 ['testing', 'device'],
};
function buildDeviceIndex() {
  const brands = [];
  const ohneFach = [];
  const devices = [];

  for (const file of fs.readdirSync('.').filter((f) => /^marke-.*\.html$/.test(f)).sort()) {
    const html = fs.readFileSync(file, 'utf8');

    const h1 = html.match(/<h1>([^<]+)<\/h1>/);
    const logo = html.match(/class="brand-page-logo[^"]*" src="([^"]+)"/);
    const name = h1 ? h1[1].trim() : file.replace(/^marke-|\.html$/g, '');

    const fach = MARKENFACH[file] || ['other', 'device'];
    if (!MARKENFACH[file]) ohneFach.push(file);

    let count = 0;
    const card = /<div class="mini-item-card"[^>]*data-product="([^"]*)"[\s\S]*?<img src="([^"]+)"/g;
    let m;
    while ((m = card.exec(html))) {
      devices.push({ n: m[1], b: name, p: file, i: m[2], g: fach[0], k: fach[1] });
      count++;
    }

    if (count) brands.push({ name, page: file, logo: logo ? logo[1] : null, count, g: fach[0], k: fach[1] });
  }

  fs.mkdirSync('data', { recursive: true });
  const out = JSON.stringify({ brands, devices });
  fs.writeFileSync(path.join('data', 'devices.json'), out);
  console.log('devices.json :', brands.length, 'Marken,', devices.length, 'Geraete,', out.length, 'bytes');
  if (ohneFach.length) console.log('devices.json : kein Fach fuer', ohneFach.join(', '), '- bitte MARKENFACH ergaenzen');
  return { brands: brands.length, devices: devices.length };
}

// Auf der Startseite standen Zahlen, die niemand nachgepflegt hat: "500+"
// exportierte Geraete und "Over 86 measurement and lab devices", waehrend
// die Seite 593 Geraete von 46 Marken auflistet. Statt sie erneut von Hand
// einzutragen, schreibt der Build sie bei jedem Lauf aus dem Katalog selbst.
// Die echten Zahlen sind ohnehin die besseren.
function syncZahlen(zahl) {
  const stellen = [
    ['index.html', new RegExp('(data-stat-auto="devices">)\\d+(<)'), zahl.devices],
    ['index.html', new RegExp('(data-stat-auto="brands">)\\d+(<)'), zahl.brands],
    ['js/i18n.js', new RegExp('(sub: ")\\d+( measurement and lab devices)'), zahl.devices],
    ['js/i18n.js', new RegExp('(sub: ")\\d+( \u062c\u0647\u0627\u0632 \u0642\u064a\u0627\u0633)'), zahl.devices],
  ];

  let geaendert = 0;
  for (const datei of [...new Set(stellen.map((s) => s[0]))]) {
    const vorher = fs.readFileSync(datei, 'utf8');
    let text = vorher;
    for (const [d, muster, wert] of stellen) {
      if (d !== datei) continue;
      if (!muster.test(text)) {
        console.log('Zahlen       : Stelle fehlt in ' + datei + ' - ' + muster.source);
        continue;
      }
      text = text.replace(muster, '$1' + wert + '$2');
    }
    if (text !== vorher) { fs.writeFileSync(datei, text); geaendert++; }
  }
  console.log('Zahlen       :', zahl.devices, 'Geraete,', zahl.brands, 'Marken'
    + (geaendert ? ' - ' + geaendert + ' Datei(en) nachgezogen' : ' - schon aktuell'));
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
  syncZahlen(buildDeviceIndex());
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
