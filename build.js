const fs = require('fs');
const path = require('path');
const CleanCSS = require('clean-css');
const { minify } = require('terser');

// Alle erzeugten Dateien bekommen dieselben Zeilenenden wie der Rest des Projekts.
const L2 = (...a) => a.join('\r\n');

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
    const sub = html.match(/data-i18n="(brandpage\.subtitle\.[^"]+)">([^<]*)</);
    const logo = html.match(/class="brand-page-logo[^"]*" src="([^"]+)"/);
    const name = h1 ? h1[1].trim() : file.replace(/^marke-|\.html$/g, '');

    const fach = MARKENFACH[file] || ['other', 'device'];
    if (!MARKENFACH[file]) ohneFach.push(file);

    let count = 0;
    // Die ganze Karte lesen, nicht nur Name und Bild: die Geraeteseiten
    // brauchen auch die Beschreibung samt Uebersetzungsschluessel.
    const card = /<div class="mini-item-card"[^>]*data-product="([^"]*)"([\s\S]*?)<\/div>/g;
    let m;
    while ((m = card.exec(html))) {
      const innen = m[2];
      const bild = innen.match(/<img src="([^"]+)"/);
      if (!bild) continue;
      const text = innen.match(/<p(?: data-i18n="([^"]+)")?[^>]*>([\s\S]*?)<\/p>/);
      const geraet = { n: m[1], b: name, p: file, i: bild[1] };
      // "Auf Anfrage" ist keine Beschreibung, sondern ihr Fehlen.
      if (text && text[1] && text[1] !== 'shared.onRequest') {
        geraet.dk = text[1];
        geraet.d = ent(text[2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim());
      }
      devices.push(geraet);
      count++;
    }

    if (count) brands.push({ name, page: file, logo: logo ? logo[1] : null, count, g: fach[0], k: fach[1], sk: sub ? sub[1] : null, st: sub ? ent(sub[2].trim()) : '' });
  }

  if (ohneFach.length) console.log('devices.json : kein Fach fuer', ohneFach.join(', '), '- bitte MARKENFACH ergaenzen');
  return { brands, devices };
}

function writeDeviceIndex(index) {
  fs.mkdirSync('data', { recursive: true });
  const out = JSON.stringify(index);
  fs.writeFileSync(path.join('data', 'devices.json'), out);
  console.log('devices.json :', index.brands.length, 'Marken,', index.devices.length, 'Geraete,', out.length, 'bytes');
}

// Auf der Startseite standen Zahlen, die niemand nachgepflegt hat: "500+"
// exportierte Geraete und "Over 86 measurement and lab devices", waehrend
// die Seite 593 Geraete von 46 Marken auflistet. Statt sie erneut von Hand
// einzutragen, schreibt der Build sie bei jedem Lauf aus dem Katalog selbst.
// Die echten Zahlen sind ohnehin die besseren.
function syncBeraterZahlen(index) {
  const proFach = {};
  const fachVonSeite = Object.fromEntries(index.brands.map((m) => [m.page, m.g]));
  for (const d of index.devices) {
    const fach = fachVonSeite[d.p];
    proFach[fach] = (proFach[fach] || 0) + 1;
  }

  const datei = 'index.html';
  const vorher = fs.readFileSync(datei, 'utf8');
  let text = vorher, fehlen = [];
  for (const [fach, anzahl] of Object.entries(proFach)) {
    const muster = new RegExp('(data-value="' + fach + '"[\\s\\S]{0,400}?berater-option-count"[^>]*>)[^<]*(<)');
    if (!muster.test(text)) { fehlen.push(fach); continue; }
    text = text.replace(muster, '$1' + anzahl + '$2');
  }
  if (text !== vorher) fs.writeFileSync(datei, text);
  console.log('Berater      :', Object.keys(proFach).length, 'Faecher'
    + (fehlen.length ? ', ohne Platz im HTML: ' + fehlen.join(', ') : ''));
}

function syncZahlen(zahl) {
  const stellen = [
    ['index.html', new RegExp('(data-stat-auto="devices">)\\d+(<)'), zahl.devices],
    ['index.html', new RegExp('(data-stat-auto="brands">)\\d+(<)'), zahl.brands],
    ['index.html', new RegExp('(data-zaehler>)\\d+(<)'), zahl.devices],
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

// Bis jetzt lebte jedes Geraet nur als Kachel auf einer Markenseite. Wer bei
// Google nach "Optika B-292" suchte, fand hoechstens die Startseite, und wer
// einem Kunden ein Geraet schicken wollte, konnte nur die ganze Markenseite
// verlinken. Jedes Geraet bekommt deshalb eine eigene Adresse mit eigenem
// Titel, eigenem Bild und eigenem Knopf zur Anfrage.
//
// Die Seiten entstehen aus templates/geraet.html und werden bei jedem Build
// neu geschrieben. Von Hand aendern lohnt nicht - die Aenderung waere beim
// naechsten Lauf wieder weg. Was sich aendern soll, gehoert in die Vorlage
// oder auf die Markenseite.
const SEITE = 'https://www.madaryara.com/';

// Umlaute und Akzente werden zum Grundbuchstaben (Büchner -> buchner), sonst
// stand "b-chner" in der Adresse.
function slug(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Texte, die aus dem HTML der Markenseiten gelesen werden, tragen dort schon
// Entities (&amp;). Reicht man sie so weiter, kodiert escAttr sie ein zweites
// Mal, und in der Suchmaschine stand "Colour &amp;amp; gloss measurement".
// Also beim Lesen in Klartext zurueck, beim Schreiben genau einmal kodieren.
function ent(text) {
  const namen = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '\u2013', mdash: '\u2014' };
  return String(text)
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in namen ? namen[n.toLowerCase()] : m));
}

function escAttr(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Aus data/marken-farben.json, erzeugt von scratchpad/farben-ziehen.js aus
// den Logos selbst. Fehlt die Datei, bleibt alles beim Blau des Hauses.
const markenFarben = fs.existsSync('data/marken-farben.json')
  ? JSON.parse(fs.readFileSync('data/marken-farben.json', 'utf8'))
  : {};

// Schreibt die Markenregeln in css/style.css zwischen zwei Marken neu.
// Die Regeln stehen in derselben Datei wie alles andere, damit keine Seite
// ein zweites Stylesheet laden muss; ohne data-marke am <html> greift
// keine einzige davon.
function syncMarkenFarben() {
  const anfang = '/* >>> MARKENFARBEN - erzeugt von build.js, nicht von Hand aendern <<< */';
  const ende = '/* <<< MARKENFARBEN >>> */';
  const datei = 'css/style.css';
  const alt = fs.readFileSync(datei, 'utf8');
  const i = alt.indexOf(anfang), j = alt.indexOf(ende);
  if (i < 0 || j < 0) { console.log('Markenfarben : Marken fehlen in style.css - uebersprungen'); return; }

  const zeilen = [];
  for (const [seite, f] of Object.entries(markenFarben)) {
    const k = seite.slice(6, -5);
    zeilen.push(
      'html[data-marke="' + k + '"] {',
      '  --accent: ' + f.dunkel + ';',
      '  --accent-rgb: ' + f.dunkelRgb + ';',
      '  --accent-hover: ' + f.dunkelHover + ';',
      '  --accent2: ' + f.zweiDunkel + ';',
      '  --accent2-rgb: ' + f.zweiDunkelRgb + ';',
      '  --cta-1: ' + f.dunkel + ';',
      '  --cta-2: ' + f.ctaDunkel + ';',
      '  --accent-text: ' + f.textDunkel + ';',
      '}',
      'html[data-marke="' + k + '"][data-theme="light"] {',
      '  --accent: ' + f.hell + ';',
      '  --accent-rgb: ' + f.hellRgb + ';',
      '  --accent-hover: ' + f.hellHover + ';',
      '  --accent2: ' + f.zweiHell + ';',
      '  --accent2-rgb: ' + f.zweiHellRgb + ';',
      '  --accent-text: ' + f.textHell + ';',
      '}'
    );
  }
  const neu = alt.slice(0, i + anfang.length) + L2('', '', ...zeilen, '') + alt.slice(j);
  if (neu !== alt) fs.writeFileSync(datei, neu);
  console.log('Markenfarben :', Object.keys(markenFarben).length, 'Marken,', zeilen.length, 'Zeilen');
}

function buildDevicePages(index) {
  const vorlageDatei = path.join('templates', 'geraet.html');
  if (!fs.existsSync(vorlageDatei)) {
    console.log('Geraeteseiten: templates/geraet.html fehlt - uebersprungen');
    return [];
  }
  const vorlage = fs.readFileSync(vorlageDatei, 'utf8');
  const marken = new Map(index.brands.map((m) => [m.page, m]));

  // Zwei Geraete koennten denselben Namen tragen. Der zweite bekommt dann
  // eine Ziffer, damit keine Seite die andere ueberschreibt.
  const vergeben = new Map();
  for (const d of index.devices) {
    let name = slug(d.n) || slug(d.b + '-' + d.i);
    if (vergeben.has(name)) {
      let i = 2;
      while (vergeben.has(name + '-' + i)) i++;
      name = name + '-' + i;
    }
    vergeben.set(name, d);
    d.u = 'geraet-' + name + '.html';
  }

  const nachMarke = new Map();
  for (const d of index.devices) {
    if (!nachMarke.has(d.p)) nachMarke.set(d.p, []);
    nachMarke.get(d.p).push(d);
  }

  const geschrieben = [];
  for (const d of index.devices) {
    const marke = marken.get(d.p) || { name: d.b, page: d.p, sk: null, st: '', count: 0 };
    const model = d.n.startsWith(d.b) ? d.n.slice(d.b.length).trim() : d.n;
    const url = SEITE + d.u;
    const titel = d.n + ' \u2013 ' + marke.name + ' | Madar Yara Co.';
    // 437 Geraete haben keine eigene Beschreibung. Bisher teilten sich alle
    // einer Marke denselben Satz - 67 Borosil-Seiten mit identischer
    // Beschreibung, was die Suchmaschine als Doppel liest. Mit dem
    // Geraetenamen vorne ist jede Seite wieder eine eigene.
    const fach = marke.st.split('\u00b7')[0].trim();
    const text = d.d || (d.n + (fach ? ': ' + fach : '') + ' from ' + marke.name + '. Available on request from Madar Yara Co.');

    const daten = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: d.n,
      image: SEITE + d.i,
      brand: { '@type': 'Brand', name: marke.name },
      url,
    };
    if (d.d) daten.description = d.d;

    // Bis zu acht Nachbarn derselben Marke - das haelt den Besucher im
    // Sortiment und gibt der Seite Inhalt, der nicht auf jeder Seite gleich ist.
    const andere = (nachMarke.get(d.p) || []).filter((x) => x !== d).slice(0, 8);
    const karten = andere.map((x) => {
      const m2 = x.n.startsWith(x.b) ? x.n.slice(x.b.length).trim() : x.n;
      return L2(
        '        <div class="mini-item-card" data-reveal data-product="' + escAttr(x.n) + '">',
        '          <a class="mini-item-link" href="' + x.u + '">',
        '            <img src="' + x.i + '" alt="' + escAttr(x.n) + '" loading="lazy" width="160" height="160" />',
        '            <span class="item-name"><span class="item-brand">' + escAttr(x.b) + '</span> <span class="item-model">' + escAttr(m2 || x.n) + '</span></span>',
        '          </a>',
        '          <a href="' + x.u + '" class="btn-contact-card" data-i18n="shared.details">Details</a>',
        '        </div>');
    }).join('\r\n');

    const beschreibung = d.dk
      ? '        <p class="device-desc" data-i18n="' + d.dk + '">' + escAttr(d.d) + '</p>'
      : '        <p class="device-desc device-desc--none" data-i18n="geraet.onRequest">Specifications and price on request.</p>';

    const waText = 'Hello Madar Yara, I am interested in: ' + d.n + '.\n\n' + url;

    const seite = vorlage
      .split('{{TITLE}}').join(escAttr(titel))
      .split('{{DESC}}').join(escAttr(text))
      .split('{{URL}}').join(url)
      .split('{{OGIMAGE}}').join(SEITE + d.i)
      .split('{{JSONLD}}').join(JSON.stringify(daten))
      .split('{{BRANDPAGE}}').join(d.p)
      // Die Kennung faerbt die Seite in den Ton ihrer Marke. Marken ohne
      // eigene Farbe (einfarbige Logos, Gelbband) bekommen nichts und
      // bleiben beim Blau des Hauses.
      .split('{{MARKE}}').join(markenFarben[d.p] ? ' data-marke="' + d.p.slice(6, -5) + '"' : '')
      .split('{{BRAND}}').join(escAttr(marke.name))
      .split('{{MODEL}}').join(escAttr(model || d.n))
      .split('{{NAME}}').join(escAttr(d.n))
      .split('{{ALT}}').join(escAttr(d.n))
      .split('{{IMG}}').join(d.i)
      .split('{{SUBKEY}}').join(marke.sk || '')
      .split('{{SUBTEXT}}').join(escAttr(marke.st))
      .split('{{DESCBLOCK}}').join(beschreibung)
      .split('{{RELATED}}').join(karten)
      .split('{{WAHREF}}').join('https://wa.me/963988443962?text=' + encodeURIComponent(waText));

    // Nur schreiben, was sich geaendert hat: so bleibt git status ruhig und
    // OneDrive muss nicht 593 Dateien erneut hochladen.
    const alt = fs.existsSync(d.u) ? fs.readFileSync(d.u, 'utf8') : null;
    if (alt !== seite) fs.writeFileSync(d.u, seite);
    geschrieben.push(d.u);
  }

  // Geraeteseiten, die es nicht mehr gibt, verschwinden auch von der Platte.
  const sollen = new Set(geschrieben);
  let weg = 0;
  for (const datei of fs.readdirSync('.').filter((x) => /^geraet-.*\.html$/.test(x))) {
    if (!sollen.has(datei)) { fs.unlinkSync(datei); weg++; }
  }

  console.log('Geraeteseiten:', geschrieben.length, 'Seiten' + (weg ? ', ' + weg + ' veraltete geloescht' : ''));
  return geschrieben;
}

// Die Geraeteseiten sind nur dann etwas wert, wenn Google sie auch findet.
function buildSitemap(seiten) {
  const datei = 'sitemap.xml';
  if (!fs.existsSync(datei)) return;
  const alt = fs.readFileSync(datei, 'utf8');

  // Alles bisherige behalten, nur den Geraeteteil neu setzen.
  const ohne = alt.replace(/[ \t]*<url>\s*<loc>[^<]*\/geraet-[^<]*<\/loc>[\s\S]*?<\/url>\r?\n/g, '');
  // Eine Seite mit noindex gehoert nicht in die Sitemap - sonst sagt man der
  // Suchmaschine im selben Atemzug "nimm sie auf" und "nimm sie nicht auf".
  // Betrifft die Rechtsseiten, solange sie Entwuerfe sind; sobald dort das
  // noindex faellt, kommen sie hier von selbst wieder hinein.
  const gesperrt = (rel) => {
    const f = rel || 'index.html';
    return fs.existsSync(f) && /<meta name="robots" content="[^"]*noindex/.test(fs.readFileSync(f, 'utf8'));
  };
  const bereinigt = ohne.replace(/[ \t]*<url>\s*<loc>[^<]*?\/([^/<]*)<\/loc>[\s\S]*?<\/url>\r?\n/g,
    (ganz, rel) => (gesperrt(rel) ? '' : ganz));
  const datum = new Date().toISOString().slice(0, 10);
  const block = seiten.map((p) => [
    '  <url>',
    '    <loc>' + SEITE + p + '</loc>',
    '    <lastmod>' + datum + '</lastmod>',
    '    <changefreq>monthly</changefreq>',
    '    <priority>0.6</priority>',
    '  </url>',
  ].join('\r\n')).join('\r\n');

  const neu = bereinigt.replace('</urlset>', block + '\r\n</urlset>');
  if (neu !== alt) fs.writeFileSync(datei, neu);
  console.log('sitemap.xml  :', (neu.match(/<url>/g) || []).length, 'Adressen');
}

async function run() {
  const index = buildDeviceIndex();
  buildSitemap(buildDevicePages(index));   // vergibt zugleich jede Geraeteadresse
  writeDeviceIndex(index);
  syncBeraterZahlen(index);
  syncZahlen({ brands: index.brands.length, devices: index.devices.length });
  buildSpinIndex();
  syncMarkenFarben();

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
