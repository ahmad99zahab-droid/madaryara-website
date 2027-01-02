// ── DAS GERUEST DES HINTERGRUNDS ─────────────────────────────────────────────
// Die Startseite trug Wasser, Blasen und einen Schein am Zeiger; die anderen
// 644 Seiten nur zwei verwaschene Flecken. Statt 645 Dateien anzufassen -
// und bei jeder neuen Lage wieder - baut das Skript die fehlenden Lagen
// selbst. Die Grundfarbe bleibt im HTML (html { background: var(--bg) }),
// damit beim Laden nie eine weisse Flaeche aufblitzt; alles Weitere ist
// Schmuck und darf einen Wimpernschlag spaeter kommen.
//
// Dieser Abschnitt steht ganz oben, weil der Schein am Zeiger gleich in der
// naechsten Zeile nach seinem Element sucht.
(function () {
  const koerper = document.body;
  if (!koerper) return;

  // Die Lagen stehen in Stapelordnung: was spaeter kommt, liegt oben.
  // Vorhandenes wird nicht ersetzt, nur an die richtige Stelle gerueckt -
  // die Startseite bringt Wasser, Blasen und Schein schon mit.
  const lagen = ['bg-water', 'bg-kaustik', 'bg-staub', 'cursor-glow', 'bubbles', 'bg-korn'];
  let vorher = null;

  for (const name of lagen) {
    let el = document.querySelector('.' + name);
    if (!el) {
      el = document.createElement(name === 'bg-staub' ? 'canvas' : 'div');
      el.className = name;
      el.setAttribute('aria-hidden', 'true');
      // Die Blasen brauchen fuenfzehn Kinder: das Stilblatt gibt jedem ueber
      // nth-child seine Spur, Groesse und Dauer.
      if (name === 'bubbles') {
        for (let i = 0; i < 15; i++) el.appendChild(document.createElement('span'));
      }
    }
    if (vorher) vorher.after(el); else koerper.prepend(el);
    vorher = el;
  }
})();

// ── DER TAUCHGANG ────────────────────────────────────────────────────────────
// Wer nach unten rollt, taucht ab: Das Wasser wird dunkler, das Lichtnetz vom
// Beckenboden verblasst, und am Rand zeigt ein Tiefenmesser, wie weit unten
// man ist. Die dunkle Lage liegt zwischen Lichtnetz und Staub. So schwindet
// das Licht von oben, die leuchtenden Teilchen aber bleiben - wie Plankton in
// der Tiefe.
//
// Das Abdunkeln kostet beim Rollen nichts: Wo der Browser scrollgesteuerte
// Animationen kennt, rechnet der Compositor die Deckkraft selbst, ohne dass
// das Skript einen Finger ruehrt. Sonst schreibt das Skript sie einmal pro
// Bild. Der Tiefenmesser braucht in jedem Fall das Skript; er erscheint nur
// auf breiten Schirmen (ab 1280px), wo neben dem Inhalt Platz ist, und nur auf Seiten,
// die lang genug zum Tauchen sind - bei zwei Bildschirmhoehen waere jeder
// Meter ein Ruck.
(function () {
  const kaustik = document.querySelector('.bg-kaustik');
  if (!kaustik) return;
  const html = document.documentElement;

  const tiefe = document.createElement('div');
  tiefe.className = 'bg-tiefe';
  tiefe.setAttribute('aria-hidden', 'true');
  kaustik.after(tiefe);

  // Meter am Seitenende. Eine feste Zahl statt einer, die mit der Seite
  // waechst: so bedeutet "20 m" ueberall "halb unten".
  const TIEFSTE = 40;
  const selbst = !(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));

  const messer = document.createElement('div');
  messer.className = 'tiefenmesser';
  messer.setAttribute('aria-hidden', 'true');
  messer.innerHTML =
    '<span class="tiefenmesser-name" data-i18n="effekte.tiefe">Depth</span>' +
    '<span class="tiefenmesser-wert"><b>0</b><span data-i18n="effekte.meter">m</span></span>' +
    '<span class="tiefenmesser-spur">' +
      [0, 10, 20, 30, 40].map((m) => '<i style="top:' + (m / TIEFSTE * 100) + '%"></i>').join('') +
      '<span class="tiefenmesser-marke"></span>' +
    '</span>';
  document.body.appendChild(messer);
  const zahl = messer.querySelector('b');
  const marke = messer.querySelector('.tiefenmesser-marke');
  const spur = messer.querySelector('.tiefenmesser-spur');
  // Gemessen: Bei 1280px reichen Karten bis 52px an den Fensterrand. Der
  // Messer ist 34px breit und steht 6px vom Rand - darunter wird es eng.
  const breit = window.matchMedia('(min-width: 1280px)');

  let weg = 0, spurHoehe = 0, lang = false, geplant = false, meter = -1, sicht = null;

  // Nur hier wird gemessen - beim Laden, wenn die Seite waechst, und wenn
  // sich das Fenster aendert. Beim Rollen selbst wird nur noch gerechnet.
  function vermessen() {
    const h = html.scrollHeight;
    weg = Math.max(0, h - innerHeight);
    lang = h > innerHeight * 3;
    html.classList.toggle('taucht', lang);
    spurHoehe = spur.offsetHeight;
    planen();
  }

  function planen() {
    if (!geplant) { geplant = true; requestAnimationFrame(malen); }
  }

  function malen() {
    geplant = false;
    const f = lang && weg > 0 ? Math.min(1, Math.max(0, window.scrollY / weg)) : 0;
    if (selbst) tiefe.style.opacity = f.toFixed(3);
    if (!lang || !breit.matches) return;
    // Oben am Strand braucht niemand einen Tiefenmesser.
    const an = window.scrollY > 80;
    if (an !== sicht) { sicht = an; messer.classList.toggle('ist-sichtbar', an); }
    marke.style.transform = 'translateY(' + (f * spurHoehe).toFixed(1) + 'px)';
    const m = Math.round(f * TIEFSTE);
    if (m !== meter) { meter = m; zahl.textContent = m; }
  }

  addEventListener('scroll', planen, { passive: true });
  addEventListener('resize', vermessen, { passive: true });
  addEventListener('load', vermessen);
  if (breit.addEventListener) breit.addEventListener('change', vermessen);
  // Die Seite waechst noch, waehrend Bilder laden oder eine Markenseite
  // weitere Geraete aufklappt. Der Beobachter meldet sich auch einmal
  // sofort - das ist die erste Messung.
  if (window.ResizeObserver) new ResizeObserver(vermessen).observe(document.body);
  else vermessen();
})();

// ── LEISE KLAENGE, NUR AUF WUNSCH ────────────────────────────────────────────
// Kein einziger Ton ohne Zustimmung: Der Schalter steht auf aus, bis der
// Besucher ihn umlegt, und die Wahl bleibt gespeichert. Die Klaenge sind
// keine Dateien, sie entstehen mit Web Audio aus ein paar Sinustoenen - es
// gibt nichts zu laden, und leise sind sie von Natur aus.
//
// Ein Browser laesst Klang erst nach einer Geste des Besuchers zu. Deshalb
// entsteht der AudioContext in einem Klick oder Tastendruck, nie vorher. Ein
// Klang, den etwas anderes ausloest, faellt dann einfach weg, statt eine
// Warnung in die Konsole zu schreiben.
const Ton = (function () {
  const SCHLUESSEL = 'madaryara-ton';
  const AC = window.AudioContext || window.webkitAudioContext;
  let an = false;
  try { an = localStorage.getItem(SCHLUESSEL) === 'an'; } catch (e) { /* privat */ }
  let ctx = null, summe = null;

  function wecken() {
    if (!AC) return;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      summe = ctx.createGain();
      summe.gain.value = 0.5;
      // Ein weicher Tiefpass nimmt allen Klaengen die Schaerfe.
      const weich = ctx.createBiquadFilter();
      weich.type = 'lowpass';
      weich.frequency.value = 4800;
      summe.connect(weich);
      weich.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  // War der Ton vom letzten Besuch noch an, wartet er auf die erste Geste.
  const geste = () => { if (an) wecken(); };
  document.addEventListener('pointerdown', geste, { capture: true, passive: true });
  document.addEventListener('keydown', geste, { capture: true });

  // Ein Ton: Sinus (oder Dreieck), der von einer Hoehe zur anderen gleitet,
  // mit kurzem Anschlag und exponentiellem Ausklingen.
  function ton(t, o) {
    const osz = ctx.createOscillator(), g = ctx.createGain();
    osz.type = o.typ || 'sine';
    osz.frequency.setValueAtTime(o.von, t);
    if (o.bis) osz.frequency.exponentialRampToValueAtTime(o.bis, t + (o.gleiten || o.dauer));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.spitze, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dauer);
    osz.connect(g);
    g.connect(summe);
    osz.start(t);
    osz.stop(t + o.dauer + 0.03);
  }

  const KLAENGE = {
    // Ein Tropfen: ein Sinus, der in 70 ms steil nach oben zieht.
    tropfen: (t) => ton(t, { von: 380, bis: 1250, gleiten: 0.07, dauer: 0.18, spitze: 0.3 }),
    // Eintauchen: ein dumpfer Plopp, dann eine kleine Blase.
    eintauchen: (t) => {
      ton(t, { von: 180, bis: 520, gleiten: 0.09, dauer: 0.2, spitze: 0.3 });
      ton(t + 0.09, { von: 640, bis: 1500, gleiten: 0.05, dauer: 0.12, spitze: 0.11 });
    },
    auftauchen: (t) => ton(t, { von: 900, bis: 430, gleiten: 0.08, dauer: 0.14, spitze: 0.13 }),
    klick: (t) => ton(t, { typ: 'triangle', von: 1500, bis: 900, gleiten: 0.025, dauer: 0.05, spitze: 0.1 }),
    // Das Messgeraet meldet: Wert steht.
    piep: (t) => {
      ton(t, { von: 1870, dauer: 0.08, spitze: 0.06 });
      ton(t + 0.11, { von: 2490, dauer: 0.1, spitze: 0.05 });
    },
  };

  function spielen(name) {
    const k = KLAENGE[name];
    if (!an || !ctx || !k) return;
    if (ctx.state === 'running') { k(ctx.currentTime + 0.005); return; }
    // Steht der Context noch, weil die Geste eben erst kam, holt ihn die
    // Geste gleich zurueck. Kommt er nicht rasch, war es keine Geste - dann
    // lieber still als verspaetet.
    const start = performance.now();
    ctx.resume().then(() => {
      if (performance.now() - start < 200) k(ctx.currentTime + 0.005);
    }).catch(() => {});
  }

  function setzen(neu) {
    an = !!neu && !!AC;
    try { localStorage.setItem(SCHLUESSEL, an ? 'an' : 'aus'); } catch (e) { /* privat */ }
    if (an) { wecken(); spielen('tropfen'); }
    document.dispatchEvent(new CustomEvent('ton:change', { detail: { an } }));
  }

  return { spielen, setzen, moeglich: !!AC, get an() { return an; } };
})();

// ── LICHT, DAS DER NEIGUNG FOLGT ─────────────────────────────────────────────
// Auf dem Handy gibt es keinen Zeiger, der die Lampe fuehren koennte. Dafuer
// hat es einen Lagesensor: Wer das Telefon kippt, dem fliesst das Licht ueber
// die Karten zur tieferen Seite hin, wie Wasser in einer Schale. Das
// Lichtnetz im Hintergrund verschiebt sich dabei ein wenig gegen die Blasen -
// das gibt dem Bild Tiefe.
//
// Die Haltung, in der jemand das Telefon haelt, ist die Mitte. Sie wandert
// langsam mit, damit das Licht nicht schief haengen bleibt, wenn sich jemand
// anders hinsetzt. Android liefert die Lage ohne Nachfrage, iOS erst nach
// einem Tipp auf den Schalter - die Erlaubnis darf nur aus einer Geste heraus
// erfragt werden.
const Neigung = (function () {
  const SCHLUESSEL = 'madaryara-neigung';
  const Sensor = window.DeviceOrientationEvent;
  const mussFragen = !!Sensor && typeof Sensor.requestPermission === 'function';
  const moeglich = !!Sensor
    && window.matchMedia('(hover: none) and (pointer: coarse)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let wahl = null;
  try { wahl = localStorage.getItem(SCHLUESSEL); } catch (e) { /* privat */ }

  const kaustik = document.querySelector('.bg-kaustik');
  const blasen = document.querySelector('.bubbles');
  let an = false, verfuegbar = moeglich, mitte = null, signal = false, probe = 0, erlaubt = false;
  let zx = 0, zy = 0, x = 0, y = 0, laeuft = false;
  let geschrieben = { x: 0, y: 0 }, gemeldet = null;

  const klemmen = (v) => Math.max(-1, Math.min(1, v));

  function lesen(e) {
    if (e.beta == null || e.gamma == null) return;
    signal = true;
    // Quer gehalten tauschen die Achsen die Rollen.
    const w = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let gx = e.gamma, gy = e.beta;
    if (w === 90) { gx = e.beta; gy = -e.gamma; }
    else if (w === 270 || w === -90) { gx = -e.beta; gy = e.gamma; }
    else if (w === 180) { gx = -e.gamma; gy = -e.beta; }
    if (!mitte) mitte = { x: gx, y: gy };
    mitte.x += (gx - mitte.x) * 0.004;
    mitte.y += (gy - mitte.y) * 0.004;
    // Zwanzig Grad Kippen sind der volle Ausschlag.
    zx = klemmen((gx - mitte.x) / 20);
    zy = klemmen((gy - mitte.y) / 20);
    anstossen();
  }

  function anstossen() {
    if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
  }

  // Der Sensor zittert. Geglaettet wird hier, geschrieben nur, was sich
  // sichtbar aendert - ein halbes Pixel Hintergrund oder ein Hauch Lampe.
  function schritt() {
    laeuft = false;
    x += (zx - x) * 0.14;
    y += (zy - y) * 0.14;
    if (Math.abs(zx - x) < 0.003 && Math.abs(zy - y) < 0.003) { x = zx; y = zy; }
    else anstossen();

    if (Math.abs(x - geschrieben.x) > 0.02 || Math.abs(y - geschrieben.y) > 0.02 || (!x && !y)) {
      geschrieben = { x, y };
      if (kaustik) {
        kaustik.style.setProperty('--neig-x', (x * 16).toFixed(1) + 'px');
        kaustik.style.setProperty('--neig-y', (y * 16).toFixed(1) + 'px');
      }
      if (blasen) blasen.style.translate = (x * -26).toFixed(1) + 'px ' + (y * -26).toFixed(1) + 'px';
    }

    const melden = an || x || y ? { x, y } : null;
    if (melden && gemeldet && Math.abs(melden.x - gemeldet.x) < 0.01 && Math.abs(melden.y - gemeldet.y) < 0.01) return;
    if (!melden && !gemeldet) return;
    gemeldet = melden;
    window.dispatchEvent(new CustomEvent('madar:neigung', { detail: melden }));
  }

  function bescheid() {
    document.dispatchEvent(new CustomEvent('neigung:change', { detail: { an, verfuegbar } }));
  }

  function starten() {
    an = true; signal = false; mitte = null;
    addEventListener('deviceorientation', lesen);
    // Kommt in knapp zwei Sekunden kein Wert, fehlt der Sensor (oder, auf
    // iOS, die Erlaubnis aus einer frueheren Sitzung).
    clearTimeout(probe);
    probe = setTimeout(() => {
      if (signal) return;
      stoppen();
      // Ohne Erlaubnisfrage oder trotz Erlaubnis still: kein Sensor da.
      // Sonst fehlt nur die Erlaubnis, und der Schalter bleibt.
      if (!mussFragen || erlaubt) verfuegbar = false;
      bescheid();
    }, 1800);
    bescheid();
  }

  function stoppen() {
    an = false;
    clearTimeout(probe);
    removeEventListener('deviceorientation', lesen);
    zx = 0; zy = 0;
    anstossen();
  }

  function merken(w) {
    try { localStorage.setItem(SCHLUESSEL, w); } catch (e) { /* privat */ }
  }

  // Aus dem Klick auf den Schalter.
  function umschalten() {
    if (!verfuegbar) return;
    if (an) { stoppen(); merken('aus'); bescheid(); return; }
    merken('an');
    if (!mussFragen) { starten(); return; }
    Sensor.requestPermission()
      .then((s) => { if (s === 'granted') { erlaubt = true; starten(); } else { merken('aus'); bescheid(); } })
      .catch(() => bescheid());
  }

  // An, solange niemand es abgeschaltet hat. Fragen darf das Skript hier
  // nicht, nur lauschen: Android liefert dann sofort Werte, iOS nur, wenn
  // es in dieser Sitzung schon erlaubt wurde. Kommt nichts, steht der
  // Schalter auf aus und wartet auf einen Tipp. (Chrome kennt die
  // Erlaubnisfrage inzwischen auch - an ihr allein laesst sich iOS also
  // nicht erkennen.)
  if (moeglich && wahl !== 'aus') starten();

  return {
    umschalten,
    get an() { return an; },
    get verfuegbar() { return verfuegbar; },
  };
})();

// ── DIE SCHALTER FUER TON UND NEIGUNG ────────────────────────────────────────
// Neben der Sprachwahl, auf jeder Seite. Auf der Startseite ist die Leiste
// eines Handys schon voll; dort stehen dieselben Schalter mit Text im Menue.
(function () {
  const sprachwahl = document.querySelector('.lang-switch');
  if (!sprachwahl) return;

  const BILD = {
    ton: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
       + '<path class="e-fest" d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z"/>'
       + '<path class="e-an" d="M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>'
       + '<path class="e-aus" d="M16 9.6l4.8 4.8M20.8 9.6L16 14.4"/></svg>',
    neigung: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
       + '<rect class="e-fest" x="8.2" y="3.6" width="7.6" height="16.8" rx="2" transform="rotate(-16 12 12)"/>'
       + '<path class="e-an" d="M3.6 8.6a9.6 9.6 0 0 0 0 6.8M20.4 8.6a9.6 9.6 0 0 1 0 6.8"/></svg>',
  };
  const TEXT = { ton: 'Sound', neigung: 'Tilt light' };
  const ARIA = { ton: 'Sound effects', neigung: 'Tilt light: move the light by tilting the phone' };

  const knoepfe = [];
  function knopf(art, mitText) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'effekt-knopf' + (mitText ? ' mit-text' : '');
    b.dataset.effekt = art;
    b.setAttribute('aria-pressed', 'false');
    if (mitText) {
      b.innerHTML = BILD[art] + '<span data-i18n="effekte.' + art + '">' + TEXT[art] + '</span>';
    } else {
      b.innerHTML = BILD[art];
      b.setAttribute('aria-label', ARIA[art]);
      b.setAttribute('data-i18n-aria', 'effekte.' + art + 'Aria');
    }
    b.addEventListener('click', () => {
      if (art === 'ton') Ton.setzen(!Ton.an);
      else { Neigung.umschalten(); Ton.spielen('klick'); }
    });
    knoepfe.push(b);
    return b;
  }

  function reihe(mitText) {
    const teile = [];
    if (Ton.moeglich) teile.push(knopf('ton', mitText));
    if (Neigung.verfuegbar) teile.push(knopf('neigung', mitText));
    return teile;
  }

  const gruppe = document.createElement('div');
  gruppe.className = 'effekt-schalter';
  gruppe.append(...reihe(false));
  if (!gruppe.children.length) return;

  const thema = document.querySelector('nav .theme-toggle');
  if (thema) {
    // Eine Gruppe mit dem Themenschalter, damit die Leiste ihre Abstaende
    // behaelt: sie verteilt den Platz gleichmaessig auf ihre Kinder.
    const werkzeug = document.createElement('div');
    werkzeug.className = 'nav-werkzeug';
    thema.before(werkzeug);
    werkzeug.append(gruppe, thema);
    const liste = document.querySelector('nav ul');
    if (liste) {
      const li = document.createElement('li');
      li.className = 'nav-effekte';
      li.append(...reihe(true));
      liste.appendChild(li);
    }
  } else {
    // Unterseiten: Schalter und Sprachwahl bleiben beisammen, auch wenn
    // die Kopfzeile auf dem Handy umbricht.
    const kopf = document.createElement('div');
    kopf.className = 'kopf-werkzeug';
    sprachwahl.before(kopf);
    kopf.append(gruppe, sprachwahl);
  }

  function zeigen() {
    for (const b of knoepfe) {
      const art = b.dataset.effekt;
      const an = art === 'ton' ? Ton.an : Neigung.an;
      b.setAttribute('aria-pressed', an ? 'true' : 'false');
      if (art === 'neigung') b.hidden = !Neigung.verfuegbar;
      if (!b.classList.contains('mit-text')) {
        b.title = (window.i18n && window.i18n.t('effekte.' + art + 'Aria')) || ARIA[art];
      }
    }
  }
  document.addEventListener('ton:change', zeigen);
  document.addEventListener('neigung:change', zeigen);
  document.addEventListener('i18n:change', zeigen);
  zeigen();

  // Die wenigen Stellen, an denen es klingt, ausser dem Wasserlabor.
  document.addEventListener('details:open', () => Ton.spielen('tropfen'));
  document.querySelectorAll('.theme-toggle, .lang-switch button').forEach((k) =>
    k.addEventListener('click', () => Ton.spielen('klick')));
})();

// Mouse/touch-following glow across the whole page
// (plus a second local glow layered above the hero's own opaque background,
// since the fixed page-wide glow would otherwise be hidden behind it)
const cursorGlow = document.querySelector('.cursor-glow');
const heroEl = document.querySelector('.hero');
const heroGlow = document.querySelector('.hero-glow');

// Eine Maus meldet bis zu 125 Bewegungen je Sekunde, der Bildschirm zeigt 60
// Bilder. Gemalt wird deshalb hoechstens einmal pro Bild. Die Masse der
// Hero-Flaeche wird gemerkt und nur verworfen, wenn sie sich aendern kann -
// sie bei jeder Bewegung neu zu messen zwang den Browser jedes Mal zu einem
// vollstaendigen Neuberechnen des Layouts.
let glowX = 0, glowY = 0, glowQueued = false, heroBox = null;

function moveGlow(clientX, clientY) {
  glowX = clientX;
  glowY = clientY;
  if (!glowQueued) {
    glowQueued = true;
    requestAnimationFrame(paintGlow);
  }
}

function paintGlow() {
  glowQueued = false;

  if (cursorGlow) {
    cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
    cursorGlow.classList.add('visible');
  }

  if (heroEl && heroGlow) {
    if (!heroBox) heroBox = heroEl.getBoundingClientRect();
    const rect = heroBox;
    const insideHero = glowX >= rect.left && glowX <= rect.right && glowY >= rect.top && glowY <= rect.bottom;
    if (insideHero) {
      heroGlow.style.transform =
        `translate3d(${glowX - rect.left}px, ${glowY - rect.top}px, 0) translate(-50%, -50%)`;
      heroGlow.classList.add('visible');
    } else {
      heroGlow.classList.remove('visible');
    }
  }
}

function hideGlow() {
  if (cursorGlow) cursorGlow.classList.remove('visible');
  if (heroGlow) heroGlow.classList.remove('visible');
}

if (cursorGlow || heroGlow) {
  // Beim Scrollen und bei Groessenaenderungen wandert die Hero-Flaeche, das
  // gemerkte Mass ist dann hinfaellig.
  const forgetHeroBox = () => { heroBox = null; };
  window.addEventListener('scroll', forgetHeroBox, { passive: true });
  window.addEventListener('resize', forgetHeroBox);

  document.addEventListener('mousemove', e => moveGlow(e.clientX, e.clientY), { passive: true });
  document.addEventListener('mouseleave', hideGlow);

  document.addEventListener('touchstart', moveGlowToTouch, { passive: true });
  document.addEventListener('touchmove', moveGlowToTouch, { passive: true });
  document.addEventListener('touchend', hideGlow);

  function moveGlowToTouch(e) {
    const touch = e.touches[0];
    if (!touch) return;
    moveGlow(touch.clientX, touch.clientY);
  }
}

// Animated count-up stats
function animateCount(el, target, suffix, duration = 1200) {
  const start = performance.now();
  function step(now) {
    // Der erste Zeitstempel kann minimal vor dem Start liegen; ohne die untere
    // Schranke zaehlte die Zahl fuer einen Moment ins Minus.
    const progress = Math.min(Math.max((now - start) / duration, 0), 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = target + suffix;
  }
  requestAnimationFrame(step);
}

const statsEl = document.querySelector('.stats');

if (statsEl) {
  // Die Zahlen zaehlen von 0 hoch, sobald der Streifen zu sehen ist. Lief das
  // zweimal an, las der zweite Lauf die bereits auf 0 gesetzte Zahl als Ziel
  // und zaehlte von 0 auf 0 - der Besucher sah dann dauerhaft "0+ exportierte
  // Geraete". Deshalb merkt sich jede Zahl, dass sie schon gelaufen ist, und
  // der Beobachter wird abgeschaltet, bevor gezaehlt wird.
  const statObserver = new IntersectionObserver((entries, obs) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    obs.disconnect();

    statsEl.querySelectorAll('.stat-num').forEach(el => {
      if (el.dataset.counted) return;
      const match = el.textContent.trim().match(/^(\d+)(.*)$/);
      if (!match) return;
      el.dataset.counted = '1';
      const target = parseInt(match[1], 10);
      const suffix = match[2];
      el.textContent = `0${suffix}`;
      animateCount(el, target, suffix);
    });
  }, { threshold: 0.4 });

  statObserver.observe(statsEl);
}

// Mouse tilt effect on cards and buttons
const tiltSelector = '.product-card, .why-card, .testimonial-card, .btn-primary, .btn-outline, .nav-btn, .form-submit';
const TILT_STRENGTH = 8;

// Knoepfe sind klein genug, dass man den Zeiger knapp verfehlt. Sie ruecken
// deshalb ein Stueck auf ihn zu, solange er darueber steht - der Klick
// fuehlt sich dadurch an, als wuerde er erwartet. Karten bleiben stehen:
// ein wanderndes Textfeld liest sich schlecht.
const MAGNET_SELEKTOR = '.btn-primary, .btn-outline, .nav-btn, .form-submit';
const MAGNET_KRAFT = 0.22;      // Anteil des Abstands zur Mitte
const MAGNET_GRENZE = 9;        // Pixel, mehr loest den Knopf vom Text ringsum

document.querySelectorAll(tiltSelector).forEach(el => {
  const lift = getComputedStyle(el).getPropertyValue('--tilt-lift').trim() || '0px';
  const magnetisch = el.matches(MAGNET_SELEKTOR);
  let rafId = null;
  let pendingClientX = 0;
  let pendingClientY = 0;

  const applyTilt = () => {
    rafId = null;
    // Measured fresh every frame (not cached on enter) so it stays correct
    // even if the card's height changes mid-hover, e.g. via "Mehr Details".
    const rect = el.getBoundingClientRect();
    const x = (pendingClientX - rect.left) / rect.width - 0.5;
    const y = (pendingClientY - rect.top) / rect.height - 0.5;
    let zug = '';
    if (magnetisch) {
      const mx = Math.max(-MAGNET_GRENZE, Math.min(MAGNET_GRENZE, x * rect.width * MAGNET_KRAFT));
      const my = Math.max(-MAGNET_GRENZE, Math.min(MAGNET_GRENZE, y * rect.height * MAGNET_KRAFT));
      zug = ` translate(${mx.toFixed(1)}px, ${my.toFixed(1)}px)`;
    }
    el.style.transform = `perspective(600px) translateY(${lift})${zug} rotateY(${x * TILT_STRENGTH}deg) rotateX(${-y * TILT_STRENGTH}deg)`;
  };

  el.addEventListener('mouseenter', () => {
    // Speed up just the transform transition for 1:1 tracking; other
    // hover transitions (box-shadow, border-color, …) keep their own timing.
    el.style.transitionDuration = '0.1s';
    el.style.transitionTimingFunction = 'linear';
  });

  el.addEventListener('mousemove', e => {
    pendingClientX = e.clientX;
    pendingClientY = e.clientY;
    if (rafId === null) rafId = requestAnimationFrame(applyTilt);
  });

  el.addEventListener('mouseleave', () => {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    // Zurueck an den Platz gleiten, nicht springen: die 0.1s von oben
    // waeren dafuer zu knapp.
    if (magnetisch) {
      el.style.transitionDuration = '0.32s';
      el.style.transitionTimingFunction = 'cubic-bezier(0.22, 1.2, 0.36, 1)';
      el.style.transform = '';
      setTimeout(() => {
        if (!el.matches(':hover')) { el.style.transitionDuration = ''; el.style.transitionTimingFunction = ''; }
      }, 340);
      return;
    }
    el.style.transitionDuration = '';
    el.style.transitionTimingFunction = '';
    el.style.transform = '';
  });
});

// Water ripple effect on buttons
const rippleSelector = '.btn-primary, .btn-outline, .nav-btn, .form-submit, .btn-datasheet, .back-to-top, .whatsapp-btn';

document.querySelectorAll(rippleSelector).forEach(el => {
  el.addEventListener('click', e => {
    const rect = el.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height) * 2;
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    el.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
});

// Product card "more details" toggle
document.querySelectorAll('.product-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.product-card');
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!expanded));
    card.classList.toggle('details-open', !expanded);
    const label = btn.querySelector('span');
    if (label && window.i18n) {
      label.textContent = window.i18n.t(expanded ? 'product.moreDetails' : 'product.lessDetails');
    }
  });
});

// Re-sync "more/less details" labels on language switch, since their text is
// set dynamically above and not via data-i18n (which would ignore the toggle state).
document.addEventListener('i18n:change', () => {
  if (!window.i18n) return;
  document.querySelectorAll('.product-toggle').forEach(btn => {
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    const label = btn.querySelector('span');
    if (label) label.textContent = window.i18n.t(expanded ? 'product.lessDetails' : 'product.moreDetails');
  });
});

// Brand catalog table toggle
document.querySelectorAll('.catalog-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const wrap = btn.closest('.catalog-wrap');
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!expanded));
    wrap.classList.toggle('open', !expanded);
  });
});

// FAQ accordion
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!expanded));
    item.classList.toggle('open', !expanded);
  });
});

// ── BRAND PAGE: BATCHES AND SEARCH ──
// A brand page can list close to a hundred devices in one flat grid, which
// reads as a wall. Long pages show a first batch and hand the rest over on a
// button, and carry a search box for finding a model number directly.
//
// This runs before the scroll reveal below so cards past the first batch are
// already hidden when the observer starts watching them: a hidden card never
// intersects, so it keeps its animation for when it is actually shown.
//
// The hiding is done here rather than in the HTML on purpose. The markup still
// carries every device, so search engines see the full list and a visitor
// without JavaScript gets the whole grid instead of twenty devices and a
// button that does nothing.
(function () {
  const grid = document.querySelector('.brand-page-grid');
  if (!grid) return;

  const cards = [...grid.querySelectorAll('.mini-item-card')];
  const moreWrap = document.querySelector('.brand-page-more');
  const moreBtn = moreWrap && moreWrap.querySelector('.brand-more-btn');
  const moreCount = moreBtn && moreBtn.querySelector('.brand-more-count');
  const searchWrap = document.querySelector('.brand-page-search');
  const input = searchWrap && searchWrap.querySelector('.brand-search-input');
  const clearBtn = searchWrap && searchWrap.querySelector('.brand-search-clear');
  const status = searchWrap && searchWrap.querySelector('.brand-search-status');

  const BATCH = 20;
  let shown = moreBtn ? BATCH : cards.length;

  function applyBatch() {
    // while a search is running every match is shown, however far down the
    // list it sits, so a model number is always findable
    const searching = !!(input && input.value.trim());
    cards.forEach((card, i) => {
      card.classList.toggle('is-beyond-batch', !searching && i >= shown);
    });
    if (!moreWrap) return;
    const left = cards.length - shown;
    moreWrap.hidden = searching || left <= 0;
    if (moreCount) moreCount.textContent = left > 0 ? `(${left})` : '';
  }

  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      shown = Math.min(shown + BATCH, cards.length);
      applyBatch();
    });
  }

  function runSearch() {
    const raw = input.value.trim();
    const query = raw.toLowerCase();
    clearBtn.hidden = raw.length === 0;

    let hits = 0;
    cards.forEach(card => {
      const match = !query || card.textContent.toLowerCase().includes(query);
      card.classList.toggle('is-filtered-out', !match);
      if (match) hits++;
    });

    applyBatch();

    if (!query) { status.hidden = true; return; }
    status.hidden = false;
    const t = (window.i18n && window.i18n.t) || (() => undefined);
    const tpl = hits === 0 ? t('katalog.statusNone')
      : hits === 1 ? t('katalog.statusOne')
      : t('katalog.statusMany');
    status.textContent = (tpl || '{n} / {q}').replace('{n}', hits).replace('{q}', raw);
  }

  if (input) {
    input.addEventListener('input', runSearch);
    clearBtn.addEventListener('click', () => {
      input.value = '';
      runSearch();
      input.focus();
    });
    // keep the status line in step when the language is switched
    document.addEventListener('i18n:change', () => {
      if (status && !status.hidden) runSearch();
    });
  }

  applyBatch();
})();

// Scroll reveal - plays once per element, staggered per group.
// A short group counts up and then holds, so an intro reads top to bottom. A
// long group (a device grid, the brand strip) repeats the count instead, which
// ripples across each row rather than delaying the far end of the grid by half
// a second more than its start.
const revealElements = [...document.querySelectorAll('[data-reveal]')];
const revealOrder = new Map();
const groupSize = new Map();
revealElements.forEach(el => {
  const parent = el.parentElement;
  const index = groupSize.get(parent) || 0;
  revealOrder.set(el, index);
  groupSize.set(parent, index + 1);
});
revealElements.forEach(el => {
  const index = revealOrder.get(el);
  const long = (groupSize.get(el.parentElement) || 1) > 6;
  el.style.setProperty('--reveal-index', long ? index % 5 : Math.min(index, 3));
});

// Reveal once and then stop watching. Toggling on isIntersecting used to hide
// everything again as it left the viewport, so scrolling back up replayed the
// whole animation and a long grid looked empty for over a second at a time.
// The small bottom margin starts a card just before it is scrolled to, so the
// animation is actually seen without a card ever sitting blank in view.
// Ein Beobachter meldet nur, was er in einem fertig gezeichneten Bild sieht.
// Wird schnell gescrollt - oder ist der Rechner einen Moment beschaeftigt -,
// liegen zwischen zwei Meldungen schon mal ueber tausend Pixel, und alles, was
// in dieser Luecke vorbeizog, waere nie eingeblendet worden: Auf der
// Startseite blieben so bis zu 96 Stellen dauerhaft durchsichtig, also leer.
// Deshalb wird mit jedem Treffer auch alles nachgeholt, was im Dokument davor
// steht - was weiter oben steht, hat der Besucher bereits passiert.
const revealPlatz = new Map();
revealElements.forEach((el, i) => revealPlatz.set(el, i));
let revealBisHier = -1;

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    let bis = -1;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const platz = revealPlatz.get(entry.target);
      if (platz > bis) bis = platz;
    }
    if (bis < 0) return;

    for (let i = revealBisHier + 1; i <= bis; i++) {
      const el = revealElements[i];
      if (!el.classList.contains('visible')) {
        el.classList.add('visible');
        observer.unobserve(el);
      }
    }
    if (bis > revealBisHier) revealBisHier = bis;
  }, { threshold: 0.05, rootMargin: '0px 0px 80px 0px' });

  revealElements.forEach(el => revealObserver.observe(el));
} else {
  // Without the observer nothing would ever get the class, leaving the page
  // blank, so show everything straight away.
  revealElements.forEach(el => el.classList.add('visible'));
}

// Back to top button
const backToTop = document.querySelector('.back-to-top');

if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Navbar scrolled state
const nav = document.querySelector('nav');
const scrollProgressBar = document.querySelector('.scroll-progress-bar');
// Auch hier: einmal pro Bild statt einmal pro Scroll-Ereignis. Die Hoehe des
// Dokuments wird gemerkt und nur zweimal je Sekunde nachgemessen - sie zu
// lesen kostet ein vollstaendiges Layout, sie aendert sich aber nur, wenn
// Inhalt dazukommt (Bilder, "Mehr anzeigen", Suchtreffer).
let scrollQueued = false, scrollSpanne = 0, zuletztGemessen = -1e9;

function messeSpanne() {
  scrollSpanne = document.documentElement.scrollHeight - window.innerHeight;
}

function paintScroll(now) {
  scrollQueued = false;
  if (now - zuletztGemessen > 500) {
    messeSpanne();
    zuletztGemessen = now;
  }
  const y = window.scrollY;
  if (nav) nav.classList.toggle('scrolled', y > 20);
  if (backToTop) backToTop.classList.toggle('visible', y > 500);
  if (scrollProgressBar) {
    const pct = scrollSpanne > 0 ? (y / scrollSpanne) * 100 : 0;
    scrollProgressBar.style.width = `${pct}%`;
  }
}

const onScroll = () => {
  if (!scrollQueued) {
    scrollQueued = true;
    requestAnimationFrame(paintScroll);
  }
};
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => { zuletztGemessen = -1e9; onScroll(); });
paintScroll(performance.now());

// Mobile menu toggle
const navToggle = document.querySelector('.nav-toggle');
const navList = document.querySelector('nav ul');

if (navToggle && navList) {
  const closeNav = () => {
    navToggle.classList.remove('open');
    navList.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  };

  navToggle.addEventListener('click', () => {
    const isOpen = navToggle.classList.toggle('open');
    navList.classList.toggle('open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navList.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeNav);
  });

  document.addEventListener('click', (e) => {
    if (!navList.classList.contains('open')) return;
    if (!e.target.closest('nav')) closeNav();
  });
}

// Active nav link based on visible section
const sections = document.querySelectorAll('section[id], div[id]');
const navLinks = document.querySelectorAll('nav ul a[href^="#"]');

const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
      });
    }
  });
}, { rootMargin: '-40% 0px -50% 0px' });

sections.forEach(section => sectionObserver.observe(section));

// Contact form: submits via Formspree (server-side delivery to sales@madaryara.com).
// ACTIVATION: Sign up free at https://formspree.io, create a form for sales@madaryara.com,
// and replace FORMSPREE_ID below with your form ID (e.g. "xpwzgkda").
const FORMSPREE_ID = 'YOUR_FORM_ID';
const FORMSPREE_URL = `https://formspree.io/f/${FORMSPREE_ID}`;
const FALLBACK_EMAIL = 'sales@madaryara.com';
const contactForm = document.querySelector('.contact-form');

if (FORMSPREE_ID === 'YOUR_FORM_ID') {
  console.warn('Contact form: Formspree is not configured, using the mailto fallback. Set FORMSPREE_ID in js/script.js to deliver messages server-side.');
}

if (contactForm) {
  const submitBtn = contactForm.querySelector('.form-submit');
  const successMsg = contactForm.querySelector('.form-success');
  const requiredFields = contactForm.querySelectorAll('input[required]:not([type="checkbox"]), textarea[required]');
  const consentField = contactForm.querySelector('[name="consent"]');
  const t = key => (window.i18n ? window.i18n.t(key) : key);

  submitBtn.addEventListener('click', async e => {
    e.preventDefault();
    let valid = true;

    requiredFields.forEach(field => {
      const empty = !field.value.trim();
      field.classList.toggle('error', empty);
      if (empty) valid = false;
    });

    if (consentField) {
      consentField.classList.toggle('error', !consentField.checked);
      if (!consentField.checked) valid = false;
    }

    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = t('form.sending') || 'Sending…';

    const data = new FormData(contactForm);
    data.append('_subject', 'New message from madaryara.com');

    // If Formspree not yet activated, fall back to mailto
    if (FORMSPREE_ID === 'YOUR_FORM_ID') {
      const firstName = contactForm.querySelector('[name="firstName"]').value.trim();
      const lastName = contactForm.querySelector('[name="lastName"]').value.trim();
      const email = contactForm.querySelector('[name="email"]').value.trim();
      // Das Auswahlfeld heisst "product"; hier stand "interest", ein Name, den
      // das Formular nicht kennt - das ausgewaehlte Geraet fehlte damit in
      // jeder Mail, obwohl der Besucher es ausgesucht hatte.
      const interest = (contactForm.querySelector('[name="product"]') || {}).value || '';
      const message = contactForm.querySelector('[name="message"]').value.trim();
      // Die Mail geht an die Firma, und die liest Arabisch und Englisch.
      const subject = encodeURIComponent(`Website enquiry${interest ? ' – ' + interest : ''}`);
      const body = encodeURIComponent(`Name: ${firstName} ${lastName}\nEmail: ${email}${interest ? '\nProduct: ' + interest : ''}\n\n${message}`);
      setTimeout(() => { window.location.href = `mailto:${FALLBACK_EMAIL}?subject=${subject}&body=${body}`; }, 200);
      submitBtn.disabled = false;
      submitBtn.textContent = t('form.submit') || 'Send Message';
      if (successMsg) successMsg.classList.add('visible');
      return;
    }

    try {
      const res = await fetch(FORMSPREE_URL, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (res.ok) {
        if (successMsg) successMsg.classList.add('visible');
        contactForm.reset();
      } else {
        const err = await res.json().catch(() => ({}));
        alert((err.errors || [{ message: 'Error sending message.' }]).map(e => e.message).join(', '));
      }
    } catch {
      alert('Network error – please try again or email us directly at ' + FALLBACK_EMAIL);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = t('form.submit') || 'Send Message';
    }
  });

  if (consentField) {
    consentField.addEventListener('change', () => consentField.classList.remove('error'));
  }

  requiredFields.forEach(field => {
    field.addEventListener('input', () => field.classList.remove('error'));
  });
}

// Site-wide privacy consent banner – shown again after the consent expires
const COOKIE_CONSENT_KEY = 'madaryara-consent-accepted';
const COOKIE_CONSENT_MAX_AGE = 180 * 24 * 60 * 60 * 1000; // 180 days
const cookieConsent = document.getElementById('cookieConsent');
const cookieAccept = document.getElementById('cookieAccept');

if (cookieConsent && cookieAccept) {
  const acceptedAt = parseInt(localStorage.getItem(COOKIE_CONSENT_KEY), 10);
  const isStillValid = acceptedAt && (Date.now() - acceptedAt) < COOKIE_CONSENT_MAX_AGE;

  if (!isStillValid) {
    cookieConsent.hidden = false;
    requestAnimationFrame(() => {
      cookieConsent.classList.add('visible');
      document.body.classList.add('cookie-consent-active');
    });
  }

  cookieAccept.addEventListener('click', () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, String(Date.now()));
    cookieConsent.classList.remove('visible');
    document.body.classList.remove('cookie-consent-active');
    setTimeout(() => { cookieConsent.hidden = true; }, 400);
  });
}



// ── SCROLL NAV BUTTONS (horizontal-scroll rows: catalog categories + brand spotlights) ──
document.querySelectorAll('.scroll-wrap').forEach(wrap => {
  const row = wrap.querySelector('.catalog-scroll-row, .products-scroll');
  const nextBtn = wrap.querySelector('.scroll-nav-btn:not(.scroll-nav-btn--left)');
  const prevBtn = wrap.querySelector('.scroll-nav-btn--left');
  if (!row || !nextBtn) return;

  // In a right-to-left row the browser reports scrollLeft as 0 at the start
  // (the right edge) and counts down into negative numbers from there, so the
  // raw value cannot be compared against scrollWidth the way it can in LTR.
  // Working with the distance travelled keeps both directions on one scale.
  const isRTL = () => getComputedStyle(row).direction === 'rtl';
  const travelled = () => Math.abs(row.scrollLeft);
  const maxTravel = () => row.scrollWidth - row.clientWidth;

  function updateVisibility() {
    const atStart = travelled() <= 4;
    const atEnd = travelled() >= maxTravel() - 4;
    nextBtn.classList.toggle('is-hidden', atEnd);
    if (prevBtn) prevBtn.classList.toggle('is-hidden', atStart);
  }

  // "Next" means further along the row, which is leftwards when the page is
  // in Arabic; a positive step would push against the edge and move nothing.
  function page(forward) {
    const step = row.clientWidth * 0.8 * (forward ? 1 : -1) * (isRTL() ? -1 : 1);
    row.scrollBy({ left: step, behavior: 'smooth' });
  }

  nextBtn.addEventListener('click', () => page(true));
  if (prevBtn) prevBtn.addEventListener('click', () => page(false));

  row.addEventListener('scroll', updateVisibility, { passive: true });
  // switching language flips the direction and resets the row
  new MutationObserver(updateVisibility)
    .observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  updateVisibility();
});

// ── IMAGE LIGHTBOX (click any product/device photo to view it enlarged) ──
(function () {
  const selector = '.catalog-card-img img, .mini-item-card img, .product-img-wrap img';
  const targets = document.querySelectorAll(selector);
  if (targets.length === 0) return;

  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  const zu = (window.i18n && window.i18n.t && window.i18n.t('shared.close')) || 'Close';
  lightbox.innerHTML = '<button class="lightbox-close" type="button" aria-label="' + zu + '">&times;</button><img class="lightbox-img" alt="" />';
  document.body.appendChild(lightbox);
  const lightboxImg = lightbox.querySelector('.lightbox-img');

  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.classList.add('visible');
  }

  function closeLightbox() {
    lightbox.classList.remove('visible');
  }

  targets.forEach(img => {
    img.classList.add('is-zoomable');
    img.addEventListener('click', () => openLightbox(img.dataset.stillSrc || img.currentSrc || img.src, img.alt));
  });

  document.addEventListener('i18n:change', () => {
    const b = lightbox.querySelector('.lightbox-close');
    const wort = window.i18n && window.i18n.t ? window.i18n.t('shared.close') : null;
    if (b && wort) b.setAttribute('aria-label', wort);
  });

  lightbox.addEventListener('click', e => {
    if (e.target === lightbox || e.target.closest('.lightbox-close')) closeLightbox();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLightbox();
  });
})();

// ── KATALOG SEARCH (live filter across all categories + every brand device) ──
// The catalogue section on this page holds 86 cards. The site itself lists 593
// devices across 46 brand pages, so searching a brand name used to answer "no
// devices found" for Borosil, Merck or Palintest. The index written by
// build.js covers all of them; it is fetched the first time someone types, so
// a visitor who never searches never pays for it. If it cannot be loaded the
// search still works exactly as before, over the catalogue alone.
(function () {
  const input = document.getElementById('catalogSearch');
  const clearBtn = document.getElementById('catalogSearchClear');
  const status = document.getElementById('catalogSearchStatus');
  const resultsGrid = document.getElementById('searchResultsGrid');
  const flagshipGrid = document.getElementById('flagshipProductsGrid');
  if (!input) return;

  const categories = document.querySelectorAll('#katalog .catalog-category');
  const allCards = Array.from(document.querySelectorAll('#katalog .catalog-card'));

  const MAX_DEVICE_RESULTS = 18;
  let index = null;             // { brands, devices } once loaded
  let indexState = 'idle';      // idle | loading | ready | failed

  function loadIndex() {
    if (indexState !== 'idle') return;
    indexState = 'loading';
    fetch('data/devices.json')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(data => {
        index = data;
        indexState = 'ready';
        if (input.value.trim()) runFilter();   // the query typed while it loaded
      })
      .catch(() => { indexState = 'failed'; });
  }

  function t(key, fallback) {
    const v = window.i18n && window.i18n.t ? window.i18n.t(key) : undefined;
    return v !== undefined ? v : fallback;
  }

  function jumpToCatalogCard(card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('search-jump-highlight');
    requestAnimationFrame(() => card.classList.add('search-jump-highlight'));
    setTimeout(() => card.classList.remove('search-jump-highlight'), 1500);
  }

  function findInIndex(query) {
    if (!index) return { brands: [], devices: [] };
    const brands = index.brands.filter(b => b.name.toLowerCase().includes(query));
    const hit = new Set(brands.map(b => b.page));
    const devices = index.devices.filter(d =>
      d.n.toLowerCase().includes(query) || (hit.has(d.p) && brands.length === 1)
    );
    return { brands, devices };
  }

  function brandCard(b) {
    const a = document.createElement('a');
    a.className = 'search-brand-card';
    a.href = b.page;
    const logo = b.logo
      ? `<span class="brand-logo-card"><img class="brand-logo-square" src="${b.logo}" alt="" loading="lazy" /></span>`
      : '';
    a.innerHTML = `${logo}
      <span class="search-brand-name">${b.name}</span>
      <span class="search-brand-count">${b.count}</span>
      <span class="search-brand-go">${t('shared.viewAllDevices', 'View All Devices →')}</span>`;
    return a;
  }

  function deviceCard(d) {
    // the stored name starts with the brand, so the model is what follows it
    const model = d.n.toLowerCase().startsWith(d.b.toLowerCase())
      ? d.n.slice(d.b.length).trim()
      : d.n;
    const a = document.createElement('a');
    a.className = 'mini-item-card search-device-card';
    a.href = d.u || d.p;
    a.innerHTML = `<img src="${d.i}" alt="${d.n}" loading="lazy" width="160" height="160" />
      <span class="item-name"><span class="item-brand">${d.b}</span> <span class="item-model">${model || d.n}</span></span>
      <span class="search-device-go">${t('shared.details', 'Details')} →</span>`;
    return a;
  }

  function renderResults(query) {
    if (!resultsGrid || !flagshipGrid) return { catalog: 0, devices: 0, brands: 0 };

    if (!query) {
      resultsGrid.hidden = true;
      resultsGrid.innerHTML = '';
      flagshipGrid.hidden = false;
      return { catalog: 0, devices: 0, brands: 0 };
    }

    flagshipGrid.hidden = true;
    const catalogHits = allCards.filter(card => card.textContent.toLowerCase().includes(query));
    const { brands, devices } = findInIndex(query);

    resultsGrid.innerHTML = '';

    if (catalogHits.length === 0 && brands.length === 0 && devices.length === 0) {
      resultsGrid.innerHTML = `<div class="search-results-empty">${t('katalog.noSuggestions', 'No devices found.')}</div>`;
      resultsGrid.hidden = false;
      return { catalog: 0, devices: 0, brands: 0 };
    }

    // a matching brand comes first: it is the shortest way to all its devices
    brands.slice(0, 4).forEach(b => resultsGrid.appendChild(brandCard(b)));

    catalogHits.forEach(originalCard => {
      const clone = originalCard.cloneNode(true);
      clone.classList.remove('search-hidden');
      clone.classList.add('is-clickable');
      clone.addEventListener('click', e => {
        if (e.target.closest('.catalog-card-footer')) return;
        jumpToCatalogCard(originalCard);
      });
      resultsGrid.appendChild(clone);
    });

    devices.slice(0, MAX_DEVICE_RESULTS).forEach(d => resultsGrid.appendChild(deviceCard(d)));
    resultsGrid.hidden = false;
    return { catalog: catalogHits.length, devices: devices.length, brands: brands.length };
  }

  function runFilter() {
    const query = input.value.trim().toLowerCase();
    clearBtn.hidden = query.length === 0;
    if (query) loadIndex();

    const counts = renderResults(query);

    if (!query) {
      categories.forEach(cat => {
        cat.classList.remove('search-hidden');
        cat.querySelectorAll('.catalog-card').forEach(card => card.classList.remove('search-hidden'));
      });
      status.hidden = true;
      return;
    }

    categories.forEach(cat => {
      let matchesInCategory = 0;
      cat.querySelectorAll('.catalog-card').forEach(card => {
        const matches = card.textContent.toLowerCase().includes(query);
        card.classList.toggle('search-hidden', !matches);
        if (matches) matchesInCategory++;
      });
      cat.classList.toggle('search-hidden', matchesInCategory === 0);
    });

    // a device found through a brand page counts just as much as one in the
    // catalogue section, so the visitor is told what the site really holds
    const total = counts.catalog + counts.devices;
    status.hidden = false;
    const q = input.value.trim();
    if (total === 0) {
      status.textContent = t('katalog.statusNone', 'No devices found for “{q}”.').replace('{q}', q);
    } else {
      const tpl = total === 1
        ? t('katalog.statusOne', '{n} device found for “{q}”.')
        : t('katalog.statusMany', '{n} devices found for “{q}”.');
      status.textContent = tpl.replace('{n}', total).replace('{q}', q);
    }
  }

  input.addEventListener('input', runFilter);
  document.addEventListener('i18n:change', () => {
    if (!status.hidden) runFilter();
  });
  clearBtn.addEventListener('click', () => {
    input.value = '';
    runFilter();
    input.focus();
  });
})();

// ── MARKEN-FINDER (Suche über dem Markenstreifen) ──
// Der Besucher weiß, welches Gerät er braucht, aber nicht, welche der 46
// Marken es führt. Dieses Feld dreht die Richtung um: Er tippt den Gerätetyp,
// bekommt sofort Vorschläge, und ein Klick darauf zeigt alle passenden Geräte.
//
// Die Gerätenamen selbst sind fast nur Marke + Modellnummer ("Borosil
// 4980029") - nach "Mikroskop" zu suchen würde darin nie etwas finden. Der
// Gerätetyp steht stattdessen in der Kategoriezeile jeder Kachel, und die ist
// übersetzt. Deshalb liest der Finder die Typen aus dem DOM statt aus dem
// Index: So sucht ein arabischer Besucher auf Arabisch.
(function () {
  const input = document.getElementById('brandFinderInput');
  if (!input) return;

  const finder = input.closest('.brand-finder');
  const clearBtn = finder.querySelector('.brand-finder-clear');
  const suggestBox = document.getElementById('brandFinderSuggest');
  const status = finder.querySelector('.brand-finder-status');
  const results = document.getElementById('brandFinderResults');
  const resultsTitle = results.querySelector('.brand-finder-results-title');
  const resultsGrid = results.querySelector('.brand-finder-grid');
  const moreWrap = results.querySelector('.brand-finder-more');
  const moreBtn = moreWrap.querySelector('.brand-more-btn');
  const moreCount = moreWrap.querySelector('.brand-more-count');

  const BATCH = 20;
  const MAX_SUGGESTIONS = 8;
  const MAX_DEVICE_SUGGESTIONS = 3;

  function t(key, fallback) {
    const v = window.i18n && window.i18n.t ? window.i18n.t(key) : undefined;
    return v !== undefined ? v : fallback;
  }

  // Arabisch wird auf vielerlei Art geschrieben: mit und ohne Hamza, mit
  // Vokalzeichen, mit Dehnungsstrich. Ohne diese Angleichung findet
  // "اجهزة" nichts, obwohl auf der Seite "أجهزة" steht.
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0640\u0670]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u200E\u200F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Wonach Leute suchen und was auf der Seite steht, ist selten dasselbe Wort:
  // "ميكروسكوب" (so sagt man es) gegen "مجاهر" (so steht es da), "scale"
  // gegen "balance". Jede Zeile ist eine Gruppe gleichbedeutender Wörter; wird
  // eines getippt, wird auch nach den anderen gesucht.
  const SYNONYMS = [
    ['microscope', 'مجهر', 'مجاهر', 'ميكروسكوب', 'مايكروسكوب'],
    ['balance', 'scale', 'ميزان', 'موازين', 'بالانس', 'حساسه'],
    ['oven', 'فرن', 'افران', 'اوفن'],
    ['incubator', 'حاضنه', 'حاضنات', 'حضانه', 'انكوباتور'],
    ['centrifuge', 'طرد مركزي', 'سنتريفيوج', 'سنترفيوج'],
    ['glassware', 'glass', 'زجاجيات', 'زجاج', 'قزاز'],
    ['chemical', 'كيماويات', 'كيميائيه', 'كيمياء'],
    ['thermometer', 'temperature', 'حراره', 'ترمومتر', 'تيرمومتر'],
    ['pipette', 'tips', 'ماصات', 'ماصه', 'بيبيت'],
    ['distiller', 'distilled', 'تقطير', 'مقطر'],
    ['refractometer', 'انكسار', 'رفراكتوميتر'],
    ['autoclave', 'steriliser', 'sterilizer', 'تعقيم', 'اوتوكلاف'],
    ['pump', 'مضخات', 'مضخه'],
    ['water bath', 'حمام مائي', 'حمامات مائيه', 'بانيو'],
    ['culture media', 'agar', 'اوساط زراعه', 'اجار', 'ميديا'],
    ['gloves', 'قفازات', 'كفوف'],
    ['ph', 'حموضه', 'بي اتش'],
    ['conductivity', 'توصيليه', 'موصليه'],
    ['oxygen', 'اكسجين', 'اوكسجين'],
    ['hydrometer', 'density', 'هيدروميتر', 'كثافه'],
    ['shaker', 'هزاز', 'هزازات', 'رجاج'],
    ['photometer', 'قياس ضوئي', 'فوتومتر'],
    ['strips', 'شرائط', 'شريط فحص'],
    ['goggles', 'نظارات', 'حمايه', 'سلامه'],
    ['homogeniser', 'homogenizer', 'مجانسات', 'مجانس'],
    ['suture', 'خيوط جراحيه', 'خياطه'],
    ['colour', 'color', 'gloss', 'الوان', 'لون', 'لمعان'],
    ['milk', 'حليب', 'لبن'],
    ['burette', 'سحاحات', 'سحاحه', 'بيوريت'],
    ['logger', 'مسجلات', 'مسجل بيانات'],
    ['tachometer', 'speed', 'سرعه', 'تاكومتر'],
    ['flavouring', 'flavour', 'نكهات', 'نكهه'],
    ['parafilm', 'film', 'افلام', 'بارافيلم'],
    ['marker', 'pens', 'اقلام', 'قلم', 'ماركر'],
    ['moisture', 'رطوبه'],
    ['reagent', 'buffer', 'كواشف', 'كاشف', 'محاليل منظمه'],
    ['vacuum', 'تفريغ', 'فاكيوم'],
    ['consumables', 'مستهلكات'],
    ['slides', 'هيماتوكريت', 'شرائح'],
    ['water analysis', 'تحليل المياه', 'مياه']
  ].map(group => group.map(norm));

  function expand(query) {
    const out = [query];
    SYNONYMS.forEach(group => {
      if (group.some(term => term.indexOf(query) === 0 || query.indexOf(term) === 0)) {
        group.forEach(term => { if (out.indexOf(term) < 0) out.push(term); });
      }
    });
    return out;
  }

  function hits(haystack, queries) {
    const h = norm(haystack);
    return queries.some(q => q && h.indexOf(q) >= 0);
  }

  // ── Die Kacheln und die Gerätetypen daraus ──
  const tiles = Array.from(document.querySelectorAll('#markenstreifen .brand-tile')).map(el => {
    const link = el.querySelector('a[href]');
    const nameEl = el.querySelector('.brand-tile-name');
    return {
      el: el,
      name: nameEl ? nameEl.textContent.trim() : '',
      page: link ? link.getAttribute('href') : '',
      catEl: el.querySelector('.brand-tile-cat')
    };
  });

  let types = [];
  function buildTypes() {
    const map = new Map();
    tiles.forEach(tile => {
      const text = tile.catEl ? tile.catEl.textContent.trim() : '';
      if (!text) return;
      // "Ovens, water baths & incubators" sind drei Typen, nicht einer; im
      // Arabischen hängt das "و" am nächsten Wort ("حمامات وحاضنات").
      text.split(/\s*[&,/]\s*|\s+and\s+|\s+و(?=\S)/)
        .map(part => part.replace(/^و/, '').trim())
        .filter(part => norm(part).length > 2)
        .forEach(part => {
          const key = norm(part);
          if (!map.has(key)) map.set(key, { label: part, pages: new Set() });
          map.get(key).pages.add(tile.page);
        });
    });
    types = Array.from(map.values());
  }
  buildTypes();

  // ── Der Geräteindex, erst beim ersten Tippen ──
  let index = null;
  let indexState = 'idle';   // idle | loading | ready | failed

  function loadIndex() {
    if (indexState !== 'idle') return;
    indexState = 'loading';
    fetch('data/devices.json')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(data => {
        index = data;
        indexState = 'ready';
        if (input.value.trim()) run();          // was während des Ladens getippt wurde
      })
      .catch(() => { indexState = 'failed'; });
  }

  function devicesOfPages(pages) {
    if (!index) return [];
    return index.devices.filter(d => pages.has(d.p));
  }

  function countOfPages(pages) {
    if (!index) return null;
    let n = 0;
    index.brands.forEach(b => { if (pages.has(b.page)) n += b.count; });
    return n;
  }

  // ── Vorschläge ──
  function bildFuer(s) {
    if (s.kind === 'device' && s.device) return { art: 'foto', quelle: s.device.i };
    if (s.kind === 'brand') {
      const kachel = tiles.find(t => s.pages.has(t.page));
      const logo = kachel && kachel.el.querySelector('img');
      if (logo) return { art: 'logo', quelle: logo.getAttribute('src') };
    }
    if (s.kind === 'type') {
      const erstes = devicesOfPages(s.pages)[0];
      if (erstes) return { art: 'foto', quelle: erstes.i };
      const kachel = tiles.find(t => s.pages.has(t.page));
      const logo = kachel && kachel.el.querySelector('img');
      if (logo) return { art: 'logo', quelle: logo.getAttribute('src') };
    }
    return null;
  }

  function buildSuggestions(queries) {
    const list = [];

    // Gerätetyp zuerst: Danach sucht jemand, der noch keine Marke kennt.
    types.forEach(type => {
      if (!hits(type.label, queries)) return;
      list.push({
        kind: 'type',
        label: type.label,
        badge: t('markenstreifen.groupType', 'Device type'),
        count: countOfPages(type.pages),
        pages: type.pages
      });
    });

    tiles.forEach(tile => {
      if (!hits(tile.name, queries)) return;
      const pages = new Set([tile.page]);
      list.push({
        kind: 'brand',
        label: tile.name,
        badge: t('markenstreifen.groupBrand', 'Brand'),
        count: countOfPages(pages),
        pages: pages
      });
    });

    if (index) {
      let added = 0;
      for (let i = 0; i < index.devices.length && added < MAX_DEVICE_SUGGESTIONS; i++) {
        const d = index.devices[i];
        if (!hits(d.n, queries)) continue;
        // Eine Marke, die schon als Vorschlag dasteht, nicht noch einmal über
        // ihre Geräte wiederholen.
        if (list.some(s => s.kind === 'brand' && s.pages.has(d.p))) continue;
        list.push({
          kind: 'device',
          label: d.n,
          badge: t('markenstreifen.groupDevice', 'Device'),
          count: null,
          device: d,
          queries: queries
        });
        added++;
      }
    }

    return list.slice(0, MAX_SUGGESTIONS);
  }

  function markMatch(label, queries) {
    const span = document.createElement('span');
    span.className = 'brand-finder-option-label';
    // Hervorgehoben wird nur, was wortwoertlich im Text steht: Die
    // Angleichung oben entfernt Zeichen, ihre Stellen passen also nicht
    // zurueck auf das Original. Lieber keine Markierung als eine falsche.
    const hay = label.toLowerCase();
    let at = -1;
    let len = 0;
    for (let i = 0; i < queries.length && at < 0; i++) {
      const q = queries[i];
      if (!q) continue;
      const found = hay.indexOf(q);
      if (found >= 0) { at = found; len = q.length; }
    }
    if (at < 0) {
      span.textContent = label;
      return span;
    }
    span.appendChild(document.createTextNode(label.slice(0, at)));
    const hit = document.createElement('mark');
    hit.textContent = label.slice(at, at + len);
    span.appendChild(hit);
    span.appendChild(document.createTextNode(label.slice(at + len)));
    return span;
  }

  let suggestions = [];
  let activeIndex = -1;

  function renderSuggestions(list, queries) {
    suggestions = list;
    activeIndex = -1;
    suggestBox.innerHTML = '';
    if (!list.length) {
      suggestBox.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    list.forEach((s, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'brand-finder-option';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');
      btn.dataset.index = String(i);
      const bild = bildFuer(s);
      if (bild) {
        const huelle = document.createElement('span');
        huelle.className = 'brand-finder-option-bild brand-finder-option-bild--' + bild.art;
        const img = document.createElement('img');
        img.src = bild.quelle;
        img.alt = '';
        img.loading = 'lazy';
        img.width = 36;
        img.height = 36;
        // Ein fehlendes Bild soll keine leere Luecke hinterlassen.
        img.addEventListener('error', () => huelle.remove());
        huelle.appendChild(img);
        btn.appendChild(huelle);
      }
      btn.appendChild(markMatch(s.label, queries));
      const badge = document.createElement('span');
      badge.className = 'brand-finder-option-kind';
      badge.textContent = s.badge;
      btn.appendChild(badge);
      if (s.count) {
        const c = document.createElement('span');
        c.className = 'brand-finder-option-count';
        c.textContent = String(s.count);
        btn.appendChild(c);
      }
      btn.addEventListener('click', () => pick(i));
      li.appendChild(btn);
      suggestBox.appendChild(li);
    });
    const hint = document.createElement('li');
    hint.className = 'brand-finder-hint';
    hint.setAttribute('role', 'presentation');
    hint.textContent = t('markenstreifen.hint', 'Pick a suggestion to see every matching device.');
    suggestBox.appendChild(hint);
    suggestBox.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function closeSuggestions() {
    suggestBox.hidden = true;
    suggestBox.innerHTML = '';
    suggestions = [];
    activeIndex = -1;
    input.setAttribute('aria-expanded', 'false');
  }

  function setActive(next) {
    const options = suggestBox.querySelectorAll('.brand-finder-option');
    if (!options.length) return;
    if (activeIndex >= 0 && options[activeIndex]) {
      options[activeIndex].classList.remove('is-active');
      options[activeIndex].setAttribute('aria-selected', 'false');
    }
    activeIndex = (next + options.length) % options.length;
    options[activeIndex].classList.add('is-active');
    options[activeIndex].setAttribute('aria-selected', 'true');
    options[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  // ── Ergebnisraster ──
  let resultDevices = [];
  let shown = 0;
  let resultLabel = '';

  function deviceCard(d) {
    const model = d.n.toLowerCase().indexOf(d.b.toLowerCase()) === 0
      ? d.n.slice(d.b.length).trim()
      : d.n;
    const a = document.createElement('a');
    a.className = 'mini-item-card brand-finder-device';
    a.href = d.u || d.p;

    const img = document.createElement('img');
    img.src = d.i;
    img.alt = d.n;
    img.loading = 'lazy';
    img.width = 160;
    img.height = 160;
    a.appendChild(img);

    const name = document.createElement('span');
    name.className = 'item-name';
    const brand = document.createElement('span');
    brand.className = 'item-brand';
    brand.textContent = d.b;
    const mdl = document.createElement('span');
    mdl.className = 'item-model';
    mdl.textContent = model || d.n;
    name.appendChild(brand);
    name.appendChild(document.createTextNode(' '));
    name.appendChild(mdl);
    a.appendChild(name);

    const go = document.createElement('span');
    go.className = 'search-device-go';
    go.textContent = t('shared.details', 'Details') + ' →';
    a.appendChild(go);
    return a;
  }

  function paintTitle() {
    resultsTitle.textContent = t('markenstreifen.resultsFor', 'Matching devices for “{q}”')
      .replace('{q}', resultLabel);
  }

  function paintBatch() {
    const next = resultDevices.slice(shown, shown + BATCH);
    next.forEach(d => resultsGrid.appendChild(deviceCard(d)));
    shown += next.length;
    const left = resultDevices.length - shown;
    moreWrap.hidden = left <= 0;
    moreCount.textContent = left > 0 ? '(' + left + ')' : '';
  }

  function showResults(label, devices) {
    resultDevices = devices;
    resultLabel = label;
    shown = 0;
    resultsGrid.innerHTML = '';
    paintTitle();
    paintBatch();
    results.hidden = false;
    const fragenTreffer = document.querySelector('#berater .berater-results');
    if (fragenTreffer) fragenTreffer.hidden = true;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function hideResults() {
    results.hidden = true;
    resultsGrid.innerHTML = '';
    resultDevices = [];
    shown = 0;
  }

  function pick(i) {
    const s = suggestions[i];
    if (!s) return;
    closeSuggestions();
    if (indexState === 'failed') {
      // Ohne Index kann nichts gezeigt werden - dann wenigstens hinführen.
      const page = s.device ? s.device.p : Array.from(s.pages)[0];
      if (page) window.location.href = page;
      return;
    }
    if (s.kind === 'device') {
      // "Ähnlich" heißt hier: alles, was auf dieselbe Eingabe passt, über alle
      // Marken hinweg - nicht nur das eine angeklickte Gerät.
      const similar = index.devices.filter(d => hits(d.n, s.queries));
      showResults(input.value.trim(), similar.length ? similar : [s.device]);
    } else {
      showResults(s.label, devicesOfPages(s.pages));
    }
    input.value = s.kind === 'device' ? input.value : s.label;
    clearBtn.hidden = !input.value;
    filterTiles(expand(norm(input.value)));
  }

  function filterTiles(queries) {
    let visible = 0;
    tiles.forEach(tile => {
      const cat = tile.catEl ? tile.catEl.textContent : '';
      const match = hits(tile.name, queries) || hits(cat, queries);
      tile.el.classList.toggle('is-finder-hidden', !match);
      if (match) visible++;
    });
    return visible;
  }

  function resetTiles() {
    tiles.forEach(tile => tile.el.classList.remove('is-finder-hidden'));
  }

  function run() {
    const raw = input.value.trim();
    const query = norm(raw);
    clearBtn.hidden = raw.length === 0;

    if (!query) {
      closeSuggestions();
      resetTiles();
      status.hidden = true;
      hideResults();
      return;
    }

    loadIndex();
    const queries = expand(query);
    const visible = filterTiles(queries);
    const list = buildSuggestions(queries);
    renderSuggestions(list, queries);

    status.hidden = false;
    if (!visible && !list.length) {
      status.textContent = t('markenstreifen.noHits',
        'Nothing found for “{q}”. Try a device type such as “pH” or “microscope”.')
        .replace('{q}', raw);
    } else {
      status.textContent = t('markenstreifen.brandsLeft', '{n} of 46 brands match')
        .replace('{n}', visible);
    }
  }

  input.addEventListener('input', run);
  input.addEventListener('focus', () => { if (input.value.trim() && !suggestions.length) run(); });

  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIndex - 1); }
    else if (e.key === 'Enter') {
      if (suggestions.length) { e.preventDefault(); pick(activeIndex >= 0 ? activeIndex : 0); }
    } else if (e.key === 'Escape') { closeSuggestions(); }
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    run();
    input.focus();
  });

  moreBtn.addEventListener('click', paintBatch);

  document.addEventListener('click', e => {
    if (!finder.contains(e.target)) closeSuggestions();
  });

  // Beim Sprachwechsel ändern sich die Kategorietexte der Kacheln, also auch
  // die Gerätetypen, nach denen gesucht werden kann.
  document.addEventListener('i18n:change', () => {
    buildTypes();
    if (!results.hidden) {
      paintTitle();
      resultsGrid.querySelectorAll('.search-device-go').forEach(el => {
        el.textContent = t('shared.details', 'Details') + ' →';
      });
    }
    if (input.value.trim()) run();
  });
})();

// ── WHATSAPP AUS DEM FORMULAR ──
// Wer das Formular sieht, hat sich schon entschieden zu schreiben - nur
// vielleicht nicht per Mail. Der Knopf daneben nimmt mit, was bereits
// eingetippt wurde, damit niemand es zweimal schreibt.
//
// Der href wird bei jeder Aenderung neu gesetzt, nicht erst beim Klick: so
// stimmt auch, was beim Kopieren des Links oder beim Oeffnen in einem neuen
// Tab herauskommt. Ohne Skript bleibt der Link im HTML und fuehrt immer noch
// zur richtigen Nummer, nur ohne vorformulierten Text.
(function () {
  const link = document.getElementById('formWhatsapp');
  if (!link) return;
  const form = link.closest('.contact-form');
  if (!form) return;

  const base = link.getAttribute('href');
  const val = sel => {
    const el = form.querySelector(sel);
    return el && el.value ? el.value.trim() : '';
  };
  const t = (key, fallback) => {
    const v = window.i18n && window.i18n.t ? window.i18n.t(key) : undefined;
    return v !== undefined ? v : fallback;
  };

  function build() {
    const name = [val('[name="firstName"]'), val('[name="lastName"]')].filter(Boolean).join(' ');
    const device = val('[name="product"]');
    const message = val('[name="message"]');
    const text = t('form.whatsappText', 'Hello Madar Yara,{name}{device}{message}')
      .replace('{name}', name ? t('form.whatsappName', ' this is {n}.').replace('{n}', name) : '')
      .replace('{device}', device ? t('form.whatsappDevice', ' I am interested in: {d}.').replace('{d}', device) : '')
      .replace('{message}', message ? '\n\n' + message : '');
    link.setAttribute('href', base + '?text=' + encodeURIComponent(text));
  }

  build();
  form.addEventListener('input', build);
  form.addEventListener('change', build);
  document.addEventListener('i18n:change', build);
})();

// ── BERATER: DREI FRAGEN ZUM PASSENDEN GERAET ───────────────────────
// Suchfelder helfen nur dem, der den Namen schon kennt. Hier klickt man sich
// in drei Schritten zum Geraet: wofuer, welche Art, welche Marke. Nach jedem
// Schritt stehen nur noch die Antworten zur Wahl, zu denen es auch wirklich
// Geraete gibt - samt Anzahl. Eine Sackgasse ist damit ausgeschlossen.
(function () {
  const wurzel = document.querySelector('#berater .berater');
  if (!wurzel) return;

  const STAPEL = 12;
  const panels = {
    1: wurzel.querySelector('[data-panel="1"]'),
    2: wurzel.querySelector('[data-panel="2"]'),
    3: wurzel.querySelector('[data-panel="3"]'),
  };
  const schiene = [...wurzel.querySelectorAll('.berater-rail-step')];
  const ergebnis = wurzel.querySelector('.berater-results');
  const raster = wurzel.querySelector('.berater-grid');
  const kopf = wurzel.querySelector('.berater-result-head');
  const mehr = wurzel.querySelector('.berater-more');
  const mehrZahl = mehr && mehr.querySelector('.brand-more-count');
  const vonVorn = wurzel.querySelector('.berater-reset');
  const zaehlFeld = wurzel.querySelector('[data-zaehler]');
  const bitteRuhig = window.matchMedia('(prefers-reduced-motion: reduce)');
  const markenFeld = panels[3].querySelector('.berater-options--brands');

  const t = (key, fallback) => {
    const v = window.i18n && window.i18n.t ? window.i18n.t(key) : undefined;
    return v !== undefined ? v : fallback;
  };

  let index = null;
  let laden = null;
  const wahl = { g: null, k: null, p: null };
  let gezeigt = STAPEL;

  function ladeIndex() {
    if (laden) return laden;
    laden = fetch('data/devices.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((d) => { index = d; return d; })
      .catch(() => { laden = null; return null; });
    return laden;
  }

  // Der Index wiegt rund 110 KB. Geholt wird er erst beim ersten Klick auf
  // eine Antwort - die Zahlen an den acht Faechern schreibt der Build schon
  // ins HTML, also sieht man sie auch vorher. Wer den Berater nur
  // ueberscrollt, laedt gar nichts.
  let geweckt = false;
  function wecken() {
    if (geweckt) return laden || Promise.resolve(index);
    geweckt = true;
    wurzel.classList.add('is-loading');
    return ladeIndex().then((d) => { wurzel.classList.remove('is-loading'); return d; });
  }

  const passt = (d) => (!wahl.g || fachVon(d) === wahl.g)
    && (!wahl.k || wahl.k === 'any' || artVon(d) === wahl.k)
    && (!wahl.p || d.p === wahl.p);

  function treffer() { return index ? index.devices.filter(passt) : []; }

  // Die Zahl an jeder Antwort ist das Ergebnis, das diese Antwort braechte -
  // deshalb wird sie mit den bisherigen Antworten gerechnet, nicht pauschal.
  // Das Fach steht an der Marke, nicht an jedem einzelnen Geraet: 593 mal
  // dasselbe Wort mitzuschicken waere Verschwendung.
  let fachVonSeite = null, artVonSeite = null;
  function faecherLesen() {
    if (fachVonSeite || !index) return;
    fachVonSeite = new Map(index.brands.map((m) => [m.page, m.g]));
    artVonSeite = new Map(index.brands.map((m) => [m.page, m.k]));
  }
  const fachVon = (d) => fachVonSeite && fachVonSeite.get(d.p);
  const artVon = (d) => artVonSeite && artVonSeite.get(d.p);

  function zaehlerSetzen() {
    if (!index) return;
    faecherLesen();
    panels[2].querySelectorAll('.berater-option').forEach((b) => {
      const art = b.dataset.value;
      const n = index.devices.filter((d) => fachVon(d) === wahl.g && (art === 'any' || artVon(d) === art)).length;
      b.querySelector('.berater-option-count').textContent = n || '';
      b.disabled = n === 0;
    });
  }

  function markenSetzen() {
    if (!index) return;
    const zaehler = new Map();
    faecherLesen();
    index.devices.forEach((d) => {
      if (fachVon(d) !== wahl.g) return;
      if (wahl.k && wahl.k !== 'any' && artVon(d) !== wahl.k) return;
      zaehler.set(d.p, (zaehler.get(d.p) || 0) + 1);
    });

    const knopf = (wert, beschriftung, anzahl) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'berater-option';
      b.dataset.value = wert;
      b.innerHTML = '<span class="berater-option-text"></span><span class="berater-option-count" aria-hidden="true"></span>';
      b.querySelector('.berater-option-text').textContent = beschriftung;
      b.querySelector('.berater-option-count').textContent = anzahl;
      return b;
    };

    markenFeld.innerHTML = '';
    const alle = knopf('', t('berater.anyBrand', 'Any brand'), [...zaehler.values()].reduce((a, b) => a + b, 0));
    alle.classList.add('berater-option--any');
    markenFeld.appendChild(alle);

    index.brands
      .filter((m) => zaehler.has(m.page))
      .sort((a, b) => zaehler.get(b.page) - zaehler.get(a.page) || a.name.localeCompare(b.name))
      .forEach((m) => markenFeld.appendChild(knopf(m.page, m.name, zaehler.get(m.page))));
  }

  // Der Zaehler oben sagt, wie viele Geraete nach den bisherigen Antworten
  // noch uebrig sind. Er zaehlt sichtbar dorthin statt zu springen: so sieht
  // man, dass jede Antwort die Auswahl wirklich enger macht.
  let zaehlWert = null, zaehlUhr = null;

  function zaehlerZeigen() {
    if (!zaehlFeld || !index) return;
    const ziel = (!wahl.g && !wahl.k && !wahl.p) ? index.devices.length : treffer().length;
    if (zaehlWert === null) {
      zaehlWert = Number(String(zaehlFeld.textContent).replace(/\D/g, '')) || ziel;
    }
    if (ziel === zaehlWert) return;
    if (zaehlUhr) { cancelAnimationFrame(zaehlUhr); zaehlUhr = null; }
    if (bitteRuhig.matches) {
      zaehlFeld.textContent = String(ziel);
      zaehlWert = ziel;
      return;
    }
    const start = zaehlWert, DAUER = 620, t0 = performance.now();
    zaehlFeld.classList.add('zaehlt');
    const lauf = (jetzt) => {
      const teil = Math.min(1, (jetzt - t0) / DAUER);
      const weich = 1 - Math.pow(1 - teil, 3);
      zaehlFeld.textContent = String(Math.round(start + (ziel - start) * weich));
      if (teil < 1) { zaehlUhr = requestAnimationFrame(lauf); return; }
      zaehlUhr = null;
      zaehlWert = ziel;
      zaehlFeld.classList.remove('zaehlt');
    };
    zaehlUhr = requestAnimationFrame(lauf);
  }

  // ── Die Antwort traegt das Ergebnis ─────────────────────────────────
  // Woher die Karten kommen, soll man sehen: sie steigen aus dem Knopf auf,
  // den man gerade gedrueckt hat, und verteilen sich von dort ins Raster.
  // Ohne diese Spur erscheinen sie einfach irgendwo unter der Karte.
  let knopfKasten = null;

  function ausKnopfAufsteigen(karten) {
    const start = knopfKasten;
    knopfKasten = null;
    if (!start || bitteRuhig.matches || !karten.length) return;
    if (typeof karten[0].animate !== 'function') return;
    const mx = start.left + start.width / 2;
    const my = start.top + start.height / 2;
    karten.forEach((k, i) => {
      const r = k.getBoundingClientRect();
      if (!r.width) return;
      const dx = mx - (r.left + r.width / 2);
      const dy = my - (r.top + r.height / 2);
      // Sehr weite Wege wirken wie ein Sprung quer ueber den Schirm; dann
      // genuegt ein kurzes Aufsteigen an Ort und Stelle.
      const weit = Math.abs(dx) > 900 || Math.abs(dy) > 900;
      k.animate([
        { transform: weit ? 'translateY(26px) scale(0.92)'
                          : 'translate(' + Math.round(dx) + 'px, ' + Math.round(dy) + 'px) scale(0.12)',
          opacity: 0 },
        { transform: 'none', opacity: 1 },
      ], {
        duration: 520,
        delay: Math.min(i, 11) * 38,
        easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)',
        fill: 'backwards',
      });
    });
  }

  // Der gewaehlte Knopf steigt zur naechsten Frage auf, die anderen treten
  // beiseite. Erst danach wird der Schritt gewechselt - sonst springt die
  // Karte, waehrend die Knoepfe noch unterwegs sind.
  const WEGZEIT = 300;

  function knoepfeVerabschieden(panel, gewaehlt) {
    if (bitteRuhig.matches) return Promise.resolve();
    const alle = [].slice.call(panel.querySelectorAll('.berater-option'));
    if (!alle.length || typeof alle[0].animate !== 'function') return Promise.resolve();
    const reihe = alle.indexOf(gewaehlt);
    alle.forEach((b, i) => {
      if (b === gewaehlt) return;
      const seite = i < reihe ? -1 : 1;
      b.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translate(' + (seite * 14) + 'px, 10px) scale(0.94)', opacity: 0 },
      ], { duration: WEGZEIT, delay: Math.abs(i - reihe) * 16, easing: 'ease-in', fill: 'forwards' });
    });
    if (gewaehlt) {
      gewaehlt.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(-16px) scale(1.04)', opacity: 0 },
      ], { duration: WEGZEIT + 60, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    }
    return new Promise((fertig) => setTimeout(fertig, WEGZEIT + 40));
  }

  function panelAuftreten(nr) {
    const panel = panels[nr];
    if (!panel || bitteRuhig.matches || typeof panel.animate !== 'function') return;
    panel.animate([
      { transform: 'translateY(14px)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ], { duration: 340, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' });
  }

  function schritt(nr) {
    [1, 2, 3].forEach((i) => {
      panels[i].hidden = i !== nr;
      // fill:forwards haelt die Knoepfe sonst fuer immer beiseite.
      if (i === nr && panels[i].getAnimations) {
        panels[i].querySelectorAll('.berater-option').forEach((b) => {
          b.getAnimations().forEach((a) => a.cancel());
        });
      }
    });
    schiene.forEach((li) => {
      const i = Number(li.dataset.rail);
      li.classList.toggle('is-active', i === nr);
      li.classList.toggle('is-done', i < nr);
    });
  }

  function karte(d) {
    const el = document.createElement('div');
    el.className = 'mini-item-card';
    el.setAttribute('data-product', d.n);
    const model = d.n.startsWith(d.b) ? d.n.slice(d.b.length).trim() : d.n;
    const img = document.createElement('img');
    img.src = d.i; img.alt = d.n; img.loading = 'lazy'; img.width = 160; img.height = 160;
    const name = document.createElement('span');
    name.className = 'item-name';
    name.innerHTML = '<span class="item-brand"></span> <span class="item-model"></span>';
    name.querySelector('.item-brand').textContent = d.b;
    name.querySelector('.item-model').textContent = model || d.n;
    const link = document.createElement('a');
    link.className = 'btn-contact-card';
    link.href = d.u || d.p;
    link.textContent = t('shared.details', 'Details') + ' \u2192';
    el.appendChild(img); el.appendChild(name); el.appendChild(link);
    return el;
  }

  function zeigen() {
    const liste = treffer();
    ergebnis.hidden = false;
    const sucheTreffer = document.getElementById('brandFinderResults');
    if (sucheTreffer) sucheTreffer.hidden = true;
    raster.innerHTML = '';
    const neue = liste.slice(0, gezeigt).map((d) => {
      const k = karte(d);
      raster.appendChild(k);
      return k;
    });
    ausKnopfAufsteigen(neue);

    // Der WhatsApp-Baustein haengt seinen Knopf an jede neue Karte.
    document.dispatchEvent(new CustomEvent('cards:added', { detail: { root: raster } }));

    const rest = liste.length - gezeigt;
    if (mehr) {
      mehr.hidden = rest <= 0;
      if (mehrZahl) mehrZahl.textContent = rest > 0 ? '(' + rest + ')' : '';
    }
    kopf.textContent = liste.length
      ? t('berater.resultHead', '{n} devices fit \u2013 ask for a quote on any of them').replace('{n}', liste.length)
      : t('berater.resultNone', 'Nothing fits that combination \u2013 try another answer.');
  }

  wurzel.addEventListener('click', (e) => {
    const option = e.target.closest('.berater-option');
    if (option && !option.disabled) {
      const panel = option.closest('.berater-panel');
      const nr = Number(panel.dataset.panel);
      panel.querySelectorAll('.berater-option').forEach((b) => b.classList.remove('is-chosen'));
      option.classList.add('is-chosen');

      // Nur der letzte Knopf bringt Karten hervor, also wird auch nur er
      // gemessen - und jetzt, denn gleich raeumt er das Feld. Ein aelterer
      // Kasten wuerde die Karten sonst aus der falschen Ecke steigen lassen.
      knopfKasten = nr === 3 ? option.getBoundingClientRect() : null;

      const beiseite = nr === 3 ? Promise.resolve() : knoepfeVerabschieden(panel, option);
      Promise.all([wecken(), beiseite]).then(() => {
        if (nr === 1) {
          wahl.g = option.dataset.value; wahl.k = null; wahl.p = null;
          zaehlerSetzen(); schritt(2); panelAuftreten(2); ergebnis.hidden = true;
        } else if (nr === 2) {
          wahl.k = option.dataset.value; wahl.p = null;
          markenSetzen(); schritt(3); panelAuftreten(3); ergebnis.hidden = true;
        } else {
          wahl.p = option.dataset.value || null; gezeigt = STAPEL; zeigen();
        }
        zaehlerZeigen();
      });
      return;
    }

    const zurueck = e.target.closest('.berater-back');
    if (zurueck) {
      const nr = Number(zurueck.closest('.berater-panel').dataset.panel);
      if (nr === 3) { wahl.k = null; wahl.p = null; }
      else { wahl.g = null; wahl.k = null; wahl.p = null; }
      ergebnis.hidden = true;
      schritt(nr - 1);
      zaehlerZeigen();
      return;
    }

    if (e.target.closest('.berater-more')) { gezeigt += STAPEL; zeigen(); return; }

    if (e.target.closest('.berater-reset')) {
      wahl.g = wahl.k = wahl.p = null;
      gezeigt = STAPEL;
      ergebnis.hidden = true;
      wurzel.querySelectorAll('.berater-option').forEach((b) => b.classList.remove('is-chosen'));
      schritt(1);
      zaehlerZeigen();
      wurzel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Markennamen bleiben gleich, aber "Beliebige Marke", die Kopfzeile und die
  // Beschriftung auf den Karten wechseln mit der Sprache.
  document.addEventListener('i18n:change', () => {
    if (!panels[3].hidden || wahl.k) markenSetzen();
    if (!ergebnis.hidden) zeigen();
  });
})();

// ── WHATSAPP JE GERAET ────────────────────────────────────────────
// Wer auf einer Markenseite ein Geraet gefunden hat, musste bisher zur
// Startseite zurueck, das Kontaktformular suchen und den Geraetenamen selbst
// eintippen. Hier bekommt jede Geraetekarte und das Detailfenster einen
// WhatsApp-Knopf, in dem Name, Marke und Seitenadresse schon in der Nachricht
// stehen - ein Tippen genuegt. Die Knoepfe entstehen in JavaScript und nicht
// im HTML, weil es 593 Karten auf 46 Seiten sind und die Nachricht ohnehin
// erst im Browser zusammengesetzt werden kann (Sprache, Adresse).
(function () {
  const NUMMER = '963988443962';
  const grids = document.querySelectorAll('.category-items-grid');
  const overlay = document.getElementById('detailsOverlay');
  if (!grids.length && !overlay) return;

  const t = (key, fallback) => {
    const v = window.i18n && window.i18n.t ? window.i18n.t(key) : undefined;
    return v !== undefined ? v : fallback;
  };

  function nameVon(card) {
    const d = card.getAttribute('data-product');
    if (d && d.trim()) return d.trim();
    const n = card.querySelector('.item-name') || card.querySelector('h3');
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  // Dieselbe Satzvorlage wie im Kontaktformular, damit beide Wege gleich
  // klingen. Die Seitenadresse haengt hinten dran: so sieht der Verkaeufer
  // sofort, von welcher Markenseite die Anfrage kommt.
  function linkFuer(name) {
    const adresse = location.href.split('#')[0];
    const text = t('form.whatsappText', 'Hello Madar Yara,{name}{device}{message}')
      .replace('{name}', '')
      .replace('{device}', name ? t('form.whatsappDevice', ' I am interested in: {d}.').replace('{d}', name) : '')
      .replace('{message}', adresse.startsWith('http') ? '\n\n' + adresse : '');
    return 'https://wa.me/' + NUMMER + '?text=' + encodeURIComponent(text);
  }

  const GLYPHE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    + '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.17c-.24.68-1.42 1.3-1.95 1.35-.52.05-1 .24-3.37-.7-2.85-1.12-4.65-4.03-4.79-4.22-.14-.19-1.14-1.51-1.14-2.88s.72-2.05.98-2.33c.26-.28.56-.35.75-.35.19 0 .37 0 .54.01.17.01.4-.07.63.48.24.57.8 1.96.87 2.1.07.14.12.31.02.5-.09.19-.14.31-.28.47-.14.17-.3.37-.42.5-.14.14-.29.29-.12.57.17.28.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.28.14.45.12.61-.07.17-.19.7-.82.89-1.1.19-.28.37-.23.63-.14.26.1 1.65.78 1.93.92.28.14.47.21.54.33.07.11.07.66-.17 1.34z"/>'
    + '</svg>';

  // Die Karte hat schon einen "Kontakt"-Knopf ueber die ganze Breite. Beide
  // kommen in eine Reihe, sonst waechst jede Karte um eine Knopfhoehe.
  function ruesteKarte(card) {
    if (card.dataset.waReady) return;
    // Die Treffer der Katalog- und der Markensuche tragen zwar dieselbe
    // Klasse, sind aber selbst ein <a> auf die Markenseite. Ein Link im Link
    // ist nicht erlaubt und klappt in keinem Browser zuverlaessig - solche
    // Karten fuehren weiter auf die Markenseite, wo der Knopf dann steht.
    if (card.tagName === 'A' || card.closest('a')) return;
    const kontakt = card.querySelector('.btn-contact-card') || card.querySelector('a.btn-details-card');
    if (!kontakt) return;
    card.dataset.waReady = '1';

    const name = nameVon(card);
    const wa = document.createElement('a');
    wa.className = 'btn-wa-card';
    wa.href = linkFuer(name);
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.innerHTML = GLYPHE;
    wa.dataset.waName = name;

    const reihe = document.createElement('div');
    reihe.className = 'card-actions';
    kontakt.parentNode.insertBefore(reihe, kontakt);
    reihe.appendChild(kontakt);
    reihe.appendChild(wa);
    beschrifte(wa);
  }

  function beschrifte(wa) {
    const name = wa.dataset.waName || '';
    const vorlage = t('shared.waCardAria', 'Ask about {d} on WhatsApp');
    wa.setAttribute('aria-label', name ? vorlage.replace('{d}', name) : t('shared.waQuote', 'Quote via WhatsApp'));
    wa.setAttribute('title', wa.getAttribute('aria-label'));
  }

  const durchsuche = (w) => (w || document).querySelectorAll('.mini-item-card').forEach(ruesteKarte);
  durchsuche();

  // Der Berater baut seine Trefferkarten erst nach den drei Fragen. Er sagt
  // hier Bescheid, statt dass hier staendig der ganze Baum beobachtet wird.
  document.addEventListener('cards:added', (e) => durchsuche(e.detail && e.detail.root));

  // Auf einer Geraeteseite steht der grosse Knopf schon im HTML - er soll
  // auch ohne JavaScript funktionieren. Hier wird nur noch die Sprache
  // seiner Nachricht nachgezogen.
  const seitenKnopf = document.querySelector('[data-wa-device]');
  if (seitenKnopf) seitenKnopf.dataset.waName = seitenKnopf.getAttribute('data-wa-device');

  // Im Detailfenster steht der Knopf gross neben "Kontakt": dort ist die
  // Kaufabsicht am groessten, weil man das Geraet gerade gross ansieht.
  let fensterKnopf = null;
  if (overlay) {
    const cta = overlay.querySelector('.details-cta');
    if (cta) {
      fensterKnopf = document.createElement('a');
      fensterKnopf.className = 'details-wa';
      fensterKnopf.target = '_blank';
      fensterKnopf.rel = 'noopener';
      fensterKnopf.innerHTML = GLYPHE + '<span class="details-wa-text"></span>';
      cta.parentNode.insertBefore(fensterKnopf, cta.nextSibling);
    }
  }

  function fensterSetzen(name) {
    if (!fensterKnopf) return;
    fensterKnopf.dataset.waName = name || '';
    fensterKnopf.href = linkFuer(name);
    fensterKnopf.querySelector('.details-wa-text').textContent = t('shared.waQuote', 'Quote via WhatsApp');
    beschrifte(fensterKnopf);
  }

  document.addEventListener('details:open', (e) => {
    fensterSetzen(e.detail && e.detail.card ? nameVon(e.detail.card) : '');
  });

  // Beim Sprachwechsel aendert sich der Satz in der Nachricht, nicht nur die
  // Beschriftung - deshalb werden auch die Adressen neu gebaut.
  document.addEventListener('i18n:change', () => {
    if (seitenKnopf) {
      seitenKnopf.href = linkFuer(seitenKnopf.dataset.waName);
      beschrifte(seitenKnopf);
    }
    document.querySelectorAll('.btn-wa-card').forEach((wa) => {
      wa.href = linkFuer(wa.dataset.waName || '');
      beschrifte(wa);
    });
    if (fensterKnopf && fensterKnopf.dataset.waName !== undefined) fensterSetzen(fensterKnopf.dataset.waName);
  });
})();

// ── LUPE UEBER GERAETEFOTOS ───────────────────────────────────
// Die Fotos stehen auf den Karten 160 Pixel breit, die Dateien dahinter sind
// oft 700 bis 1200. Alles, was ein Kaeufer eigentlich sehen will - die
// Beschriftung am Display, der Anschluss auf der Rueckseite - steckt in
// dieser Reserve. Der Zeiger wird deshalb ueber einem Foto zur Lupe und
// zeigt den Ausschnitt darunter in doppelter Groesse.
//
// Nur mit Maus: auf einem Finger gibt es keinen Zeiger, dort bleibt der
// Lichtkasten der Weg zum grossen Bild.
(function () {
  const AUSWAHL = '.mini-item-card img, .catalog-card-img img, .device-photo img, .details-img-inner img';
  const GROESSE = 190;        // Durchmesser der Lupe in Pixeln
  const ZOOM = 2.1;
  const MINDESTBREITE = 320;  // darunter lohnt die Vergroesserung nicht

  const mitMaus = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 820px)');
  const bitteRuhig = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!mitMaus.matches || bitteRuhig.matches) return;

  let lupe = null, aktuell = null, ueber = null, form = null;
  let offen = false, x = 0, y = 0, imFenster = false, rollTimer = 0, nachTimer = 0;
  // Die Lupe hat einen Rand, und ihr Hintergrund beginnt innerhalb davon.
  // Die Mitte fuer den Ausschnitt liegt also um die Randbreite naeher am
  // Ursprung als die Mitte des ganzen Kreises - sonst sass das Bild 2px
  // schraeg versetzt. Gemessen einmal nach dem Bauen.
  let halb = GROESSE / 2, mitte = GROESSE / 2;
  // Dateien, die zu klein sind, merkt sie sich nach Adresse, nicht nach
  // Element: das Detailfenster zeigt in demselben <img> nacheinander
  // verschiedene Geraete.
  const zuKlein = new Set();
  const wartet = new WeakSet();     // Fotos, auf deren load schon jemand wartet

  function bauen() {
    if (lupe) return lupe;
    lupe = document.createElement('div');
    lupe.className = 'lupe';
    lupe.setAttribute('aria-hidden', 'true');
    lupe.style.width = GROESSE + 'px';
    lupe.style.height = GROESSE + 'px';
    document.body.appendChild(lupe);
    halb = lupe.offsetWidth / 2;
    mitte = halb - lupe.clientLeft;
    return lupe;
  }

  function taugt(img) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    const adresse = img.currentSrc || img.src;
    if (zuKlein.has(adresse)) return false;
    if (img.naturalWidth < MINDESTBREITE) { zuKlein.add(adresse); return false; }
    const r = img.getBoundingClientRect();
    // Lohnt nur, wenn die Datei deutlich mehr hergibt als das, was zu sehen ist.
    return r.width > 40 && img.naturalWidth > r.width * 1.4;
  }

  // Wo im Rahmen das Foto wirklich steht. Die Karten geben dem Bild einen
  // Innenabstand und object-fit: contain - das Foto ist kleiner als sein
  // Rahmen und sitzt in der Mitte. Bisher wurde die Datei ueber den ganzen
  // Rahmen gespannt: auf den breiten Katalogkarten war die Vergroesserung
  // verzerrt und zeigte eine andere Stelle als die unter dem Zeiger.
  function formLesen(img) {
    const cs = getComputedStyle(img);
    const pos = cs.objectPosition.split(' ');
    const anteil = (v) => (v && v.endsWith('%') ? parseFloat(v) / 100 : 0.5);
    return {
      fit: cs.objectFit,
      l: parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth),
      r: parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth),
      o: parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth),
      u: parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth),
      px: anteil(pos[0]), py: anteil(pos[1] || pos[0]),
    };
  }

  // In jedem Bild neu gemessen: die Karte hebt sich beim Drueberfahren um
  // 5px, das Katalogfoto waechst um 4 %. Ein einmal beim Hineinfahren
  // gemessener Rahmen lag danach daneben.
  function bildflaeche(img) {
    const r = img.getBoundingClientRect();
    const s = img.offsetWidth ? r.width / img.offsetWidth : 1;   // Vergroesserung durch transform
    const f = form;
    const kl = r.left + f.l * s, ko = r.top + f.o * s;
    const kb = r.width - (f.l + f.r) * s, kh = r.height - (f.o + f.u) * s;
    const nw = img.naturalWidth, nh = img.naturalHeight;
    const drin = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    let b = kb, h = kh;                                          // fill: gestreckt wie angezeigt
    if (f.fit === 'contain' || f.fit === 'scale-down' || f.fit === 'cover') {
      let m = f.fit === 'cover' ? Math.max(kb / nw, kh / nh) : Math.min(kb / nw, kh / nh);
      if (f.fit === 'scale-down') m = Math.min(m, s);
      b = nw * m; h = nh * m;
    } else if (f.fit === 'none') { b = nw * s; h = nh * s; }
    return { left: kl + (kb - b) * f.px, top: ko + (kh - h) * f.py, width: b, height: h, drin };
  }

  function malen() {
    offen = false;
    if (!aktuell) return;
    const k = bildflaeche(aktuell);
    // Das Foto kann unter dem Zeiger wegruecken, ohne dass die Maus sich
    // bewegt - die Karte hebt sich beim Drueberfahren um 5px. Stand der Zeiger
    // am unteren Rand, lag er danach neben dem Foto, und die Lupe blieb offen.
    if (!k.drin) { schliessen(); return; }
    // Der Punkt unter dem Zeiger bleibt unter dem Zeiger, nur groesser.
    const px = (x - k.left) / k.width;
    const py = (y - k.top) / k.height;
    const b = k.width * ZOOM;
    const h = k.height * ZOOM;
    lupe.style.backgroundSize = b + 'px ' + h + 'px';
    lupe.style.backgroundPosition = (mitte - px * b) + 'px ' + (mitte - py * h) + 'px';
    lupe.style.transform = 'translate3d(' + (x - halb) + 'px, ' + (y - halb) + 'px, 0)';
  }

  function anstossen() {
    if (!offen) { offen = true; requestAnimationFrame(malen); }
  }

  function oeffnen(img) {
    aktuell = img;
    form = formLesen(img);
    bauen();
    lupe.style.backgroundImage = 'url("' + (img.currentSrc || img.src).replace(/"/g, '%22') + '")';
    lupe.classList.add('visible');
    malen();
    // Wenn die Karte sich fertig gehoben hat, einmal nachsehen, ob der Zeiger
    // noch auf dem Foto steht (auch wenn die Maus stillhaelt).
    clearTimeout(nachTimer);
    nachTimer = setTimeout(() => {
      if (!aktuell || !imFenster) return;
      pruefen(document.elementFromPoint(x, y));
      if (aktuell) anstossen();
    }, 380);
  }

  function schliessen() {
    if (!aktuell) return;
    aktuell = null; form = null;
    if (lupe) lupe.classList.remove('visible');
  }

  // Welches Foto liegt unter dem Zeiger? Bisher oeffnete nur das Hineinfahren
  // die Lupe. War sie einmal zu - nach einem Dreh am Mausrad, oder weil das
  // Foto noch lud -, blieb sie zu, bis die Maus das Foto verlassen hatte und
  // wiederkam. Fuer den Besucher hing die Lupe. Jetzt entscheidet jede
  // Bewegung neu, und das kostet nur ein closest().
  function pruefen(ziel) {
    const img = ziel && ziel.closest ? ziel.closest(AUSWAHL) : null;
    ueber = img;
    if (img === aktuell) return;
    if (img && taugt(img)) { oeffnen(img); return; }
    schliessen();
    // Laedt das Foto noch, geht die Lupe auf, sobald es da ist - wenn die
    // Maus dann noch darauf steht.
    if (img && !img.complete && !wartet.has(img)) {
      wartet.add(img);
      img.addEventListener('load', () => {
        wartet.delete(img);
        if (ueber === img && !aktuell && taugt(img)) oeffnen(img);
      }, { once: true });
    }
  }

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; imFenster = true;
    pruefen(e.target);
    if (aktuell) anstossen();
  }, { passive: true });

  // Verlaesst die Maus das Fenster, kommt keine Bewegung mehr, die schliessen
  // koennte - also hier.
  document.addEventListener('pointerout', (e) => {
    if (e.relatedTarget) return;
    imFenster = false; ueber = null; schliessen();
  }, true);

  // Beim Rollen wandert das Foto unter dem stillstehenden Zeiger weg. Waehrend
  // des Rollens ist die Lupe zu; steht die Seite wieder, schaut sie nach, was
  // jetzt unter dem Zeiger liegt, und geht von selbst wieder auf.
  window.addEventListener('scroll', () => {
    schliessen();
    clearTimeout(rollTimer);
    rollTimer = setTimeout(() => {
      if (imFenster) pruefen(document.elementFromPoint(x, y));
    }, 140);
  }, { passive: true });
  window.addEventListener('resize', schliessen);
  window.addEventListener('blur', () => { imFenster = false; schliessen(); });
  // Der Lichtkasten und das Detailfenster legen sich darueber.
  document.addEventListener('details:open', schliessen);
})();

// ── MARKENWAND MIT TIEFE ────────────────────────────────────
// Die Wand neigt sich dorthin, wo der Zeiger steht, als saehe man sie leicht
// von der Seite. Nur waehrend der Zeiger wirklich darueber ist: sonst traegt
// die Seite beim Scrollen eine zusaetzliche Ebene mit 46 Kacheln herum.
(function () {
  const wand = document.querySelector('.brand-wall');
  if (!wand) return;
  const streifen = wand.querySelector('.brand-strip');
  if (!streifen) return;

  const NEIGUNG = 4.5;        // Grad - mehr, und die Markennamen verziehen sich
  const grossGenug = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  const bitteRuhig = window.matchMedia('(prefers-reduced-motion: reduce)');

  let x = 0, y = 0, offen = false, kasten = null;

  function malen() {
    offen = false;
    if (!kasten) kasten = wand.getBoundingClientRect();
    const nx = (x - kasten.left) / kasten.width - 0.5;
    const ny = (y - kasten.top) / kasten.height - 0.5;
    streifen.style.transform = 'rotateY(' + (nx * NEIGUNG).toFixed(2) + 'deg) rotateX('
      + (-ny * NEIGUNG).toFixed(2) + 'deg)';
  }

  function bewegen(e) {
    x = e.clientX; y = e.clientY;
    if (!offen) { offen = true; requestAnimationFrame(malen); }
  }

  function an() {
    kasten = wand.getBoundingClientRect();
    wand.classList.add('is-tilting');
    wand.addEventListener('pointermove', bewegen, { passive: true });
  }

  function aus() {
    wand.removeEventListener('pointermove', bewegen);
    wand.classList.remove('is-tilting');
    streifen.style.transform = '';
    kasten = null;
  }

  // Beim Scrollen und bei Groessenaenderung stimmt der gemerkte Kasten nicht mehr.
  const vergessen = () => { kasten = null; };

  function entscheiden() {
    aus();
    wand.removeEventListener('pointerenter', an);
    wand.removeEventListener('pointerleave', aus);
    window.removeEventListener('scroll', vergessen);
    window.removeEventListener('resize', vergessen);
    if (!grossGenug.matches || bitteRuhig.matches) return;
    wand.addEventListener('pointerenter', an);
    wand.addEventListener('pointerleave', aus);
    window.addEventListener('scroll', vergessen, { passive: true });
    window.addEventListener('resize', vergessen);
  }

  entscheiden();
  grossGenug.addEventListener('change', entscheiden);
  bitteRuhig.addEventListener('change', entscheiden);
})();

// ── DAS FOTO FLIEGT MIT ────────────────────────────────────────
// Bisher erschien das Detailfenster aus dem Nichts, und man musste das
// Geraet darin erst wiederfinden. Jetzt waechst genau das Foto, auf das man
// gerade geklickt hat, von seinem Platz auf der Karte in das Fenster hinein -
// der Blick bleibt die ganze Zeit am selben Geraet.
//
// Gemessen wird in der Abfangphase des Klicks: danach versteckt das Fenster
// die Bildlaufleiste, und alles auf der Seite rutscht um deren Breite zur
// Seite - die Karte waere dann nicht mehr dort, wo man sie geklickt hat.
(function () {
  const overlay = document.getElementById('detailsOverlay');
  if (!overlay) return;
  const ziel = overlay.querySelector('#detailsImg');
  if (!ziel || !ziel.animate) return;

  const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start = null;

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.btn-details-card')) return;
    const card = e.target.closest('.mini-item-card') || e.target.closest('.catalog-card');
    const bild = card && (card.querySelector('.catalog-card-img img') || card.querySelector('img'));
    start = bild ? bild.getBoundingClientRect() : null;
  }, true);

  document.addEventListener('details:open', () => {
    const von = start;
    start = null;
    if (!von || ruhig || von.width < 4) return;

    // Zwei Bilder warten: eines, bis das Fenster seinen Platz hat, das zweite,
    // bis das Bild darin seine endgueltige Groesse kennt.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const nach = ziel.getBoundingClientRect();
      if (!nach.width || !nach.height) return;

      const flug = document.createElement('img');
      flug.src = ziel.currentSrc || ziel.src;
      flug.alt = '';
      flug.className = 'foto-flug';
      flug.style.width = nach.width + 'px';
      flug.style.height = nach.height + 'px';
      flug.style.left = nach.left + 'px';
      flug.style.top = nach.top + 'px';
      document.body.appendChild(flug);

      // Von der Karte aus gerechnet: dieselbe Mitte, dieselbe Groesse.
      const sx = von.width / nach.width;
      const sy = von.height / nach.height;
      const dx = (von.left + von.width / 2) - (nach.left + nach.width / 2);
      const dy = (von.top + von.height / 2) - (nach.top + nach.height / 2);

      ziel.style.opacity = '0';
      const lauf = flug.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.85 },
        { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
      ], { duration: 380, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });

      const aufraeumen = () => { ziel.style.opacity = ''; flug.remove(); };
      lauf.addEventListener('finish', aufraeumen);
      lauf.addEventListener('cancel', aufraeumen);
      // Falls das Fenster waehrend des Flugs geschlossen wird.
      document.addEventListener('details:close', () => lauf.cancel(), { once: true });
    }));
  });
})();

// ── UEBERGANG VON SEITE ZU SEITE ───────────────────────────────
// Zwischen zwei Seiten blitzte bisher kurz Weiss auf. Mit @view-transition im
// Stylesheet blendet der Browser stattdessen hinueber. Wer auf ein Geraet
// klickt, soll ausserdem sehen, wie dessen Foto auf die neue Seite mitgeht:
// dafuer tragen das Foto hier und das grosse Foto der Geraeteseite denselben
// Namen. Browser ohne diese Technik laden einfach wie bisher.
(function () {
  if (!document.startViewTransition) return;
  const NAME = 'geraet-foto';
  let gesetzt = null;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const ziel = link.getAttribute('href') || '';
    if (!/^geraet-[^/]*\.html$/.test(ziel)) return;

    const card = link.closest('.mini-item-card');
    const bild = card && card.querySelector('img');
    if (!bild) return;

    if (gesetzt) gesetzt.style.viewTransitionName = '';
    bild.style.viewTransitionName = NAME;
    gesetzt = bild;
  }, true);

  // Kommt der Besucher ueber den Zurueck-Knopf wieder, darf der Name nicht
  // mehr auf dem alten Bild liegen - zwei Elemente mit demselben Namen
  // schalten den Uebergang ab.
  window.addEventListener('pageshow', () => {
    if (gesetzt) { gesetzt.style.viewTransitionName = ''; gesetzt = null; }
  });
})();

// ── RUHE FUER ANIMATIONEN AUSSERHALB DES BILDES ──────────────────────────────
// Rund 130 Elemente der Startseite animieren ohne Ende: Blasen, Punkte auf der
// Weltkarte, die Laborgrafik, Farbflecken. Der Browser rechnet und malt sie
// auch dann in jedem Bild, wenn sie weit ausserhalb des Bildschirms liegen -
// das war der Hauptgrund, warum das Scrollen stockte. Hier bekommt jedes
// solche Element eine Klasse, sobald es den Blickbereich verlaesst, und die
// Animation haelt an der Stelle an, an der sie gerade steht.
(function () {
  if (!('IntersectionObserver' in window)) return;

  function suchen() {
    const treffer = [];
    for (const el of document.querySelectorAll('body *')) {
      for (const teil of ['', '::before', '::after']) {
        const stil = getComputedStyle(el, teil || undefined);
        const name = stil.animationName;
        if (!name || name === 'none') continue;
        if (!stil.animationIterationCount.split(', ').some(v => v === 'infinite')) continue;
        treffer.push(el);
        break;
      }
    }
    if (!treffer.length) return;

    // Ein wenig Vorlauf, damit nichts erst mitten im Bild anspringt.
    const beobachter = new IntersectionObserver(eintraege => {
      for (const e of eintraege) e.target.classList.toggle('anim-rest', !e.isIntersecting);
    }, { rootMargin: '200px 0px' });
    treffer.forEach(el => beobachter.observe(el));
  }

  // Die Suche geht einmal ueber alle Elemente der Seite. Das hat Zeit bis
  // nach dem Laden.
  if (window.requestIdleCallback) window.requestIdleCallback(suchen, { timeout: 2500 });
  else setTimeout(suchen, 900);
})();

// ── CANVAS VISIBILITY GATE ──
// Hero canvases drew continuously for the whole visit, including while the
// visitor was far down the page or the tab was hidden. This keeps a loop
// running only while its canvas is actually on screen.
function runWhileVisible(canvas, drawFrame) {
  let rafId = null, timerId = null;
  let onScreen = false;
  const ABSTAND = 1000 / 30;   // 30 Bilder je Sekunde reichen fuer Teilchen

  // Bisher bat die Schleife in jedem Bild um das naechste und liess dann
  // jedes zweite aus. Aber schon die Bitte laesst den Browser ein ganzes Bild
  // bauen - Sichtbarkeit aller beobachteten Elemente pruefen, Stil, Ebenen
  // an die Grafikkarte geben. Die Startseite arbeitete so auch im Stillstand
  // ohne Pause, auf einem schwachen Handy fast ununterbrochen. Jetzt wartet
  // ein Zeitgeber die Luecke ab, und gebeten wird nur um Bilder, die auch
  // gezeichnet werden.
  function frame() {
    rafId = null;
    if (!onScreen || document.hidden) return;
    drawFrame();
    // Etwas kuerzer als der Abstand: das naechste Bild des Bildschirms
    // kommt ohnehin noch dazu.
    timerId = setTimeout(() => { timerId = null; rafId = requestAnimationFrame(frame); }, ABSTAND - 8);
  }
  function start() { if (rafId === null && timerId === null && onScreen && !document.hidden) rafId = requestAnimationFrame(frame); }
  function stop() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    if (timerId !== null) { clearTimeout(timerId); timerId = null; }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      onScreen = es[0].isIntersecting;
      onScreen ? start() : stop();
    }, { threshold: 0 }).observe(canvas);
  } else {
    onScreen = true;                       // no observer: behave as before
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  start();
}

// ── VISUAL ENHANCEMENTS ──────────────────────────────────────────────────────

// ── 1. PARTICLE CANVAS (hero background network) ──
(function () {
  const canvas = document.getElementById('hero-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, pts;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function init() {
    resize();
    const count = Math.floor((W * H) / 14000);
    pts = Array.from({ length: count }, () => ({
      x: rand(0, W), y: rand(0, H),
      vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3),
      r: rand(1.5, 3)
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const accentColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent').trim() || '#6366f1';

    pts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.7;
      ctx.fill();
    });

    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 110) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = accentColor;
          ctx.globalAlpha = (1 - d / 110) * 0.35;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  window.addEventListener('resize', () => { resize(); init(); });
  init();
  runWhileVisible(canvas, draw);
})();

// ── 2. TYPEWRITER EFFECT (hero) ──
(function () {
  const el = document.getElementById('hero-typewriter');
  if (!el) return;

  const wordsByLang = {
    en: ['Microscopes', 'pH Meters', 'Drying Ovens', 'Refractometers', 'Lab Balances', 'DO Meters'],
    ar: ['ميكروسكوبات', 'أجهزة pH', 'أفران تجفيف', 'مقاييس انكسار', 'موازين دقيقة', 'أجهزة أكسجين']
  };

  function getWords() {
    const lang = window.currentLang || 'en';
    return wordsByLang[lang] || wordsByLang['en'];
  }

  let wi = 0, ci = 0, deleting = false, timer;

  function type() {
    const words = getWords();
    const word = words[wi];
    el.textContent = deleting ? word.slice(0, ci--) : word.slice(0, ++ci);

    if (!deleting && ci === word.length) {
      timer = setTimeout(() => { deleting = true; type(); }, 1800);
    } else if (deleting && ci === 0) {
      deleting = false;
      wi = (wi + 1) % words.length;
      timer = setTimeout(type, 300);
    } else {
      timer = setTimeout(type, deleting ? 45 : 90);
    }
  }

  document.addEventListener('i18n:change', () => {
    clearTimeout(timer);
    ci = 0; deleting = false;
    wi = (wi + 1) % getWords().length;
    type();
  });

  setTimeout(type, 800);
})();

// ── DER HERO: MIKROSKOP, TROPFEN UND EINE SIMULIERTE ANALYSE ──────────────
// Das Mikroskop ist das echte Produktfoto, freigestellt. Raeumlich wird es,
// ohne dass das Foto veraendert wird: Es kippt leicht zum Zeiger hin (auf dem
// Handy zur Neigung), und Glanz, Schatten und Halo wandern dabei mit.
//
// Der Tropfen startet eine Vorfuehrung: Licht an, scharfstellen, abtasten,
// Ergebnis. Alle Zahlen darin zaehlen nur die Teilchen, die dieses Skript
// selbst in das Sichtfeld malt - gemessen wird nichts, und das Panel sagt
// das in beiden Sprachen ausdruecklich.
(function () {
  const buehne = document.querySelector('.hero-buehne');
  if (!buehne) return;
  const hero = buehne.closest('.hero') || buehne;
  const szene = buehne.querySelector('.mikro-szene');
  const kipp = buehne.querySelector('.mikro-kipp');
  const ziel = buehne.querySelector('.mikro-ziel');
  const tropfen = buehne.querySelector('.tropfen');
  const tSchatten = buehne.querySelector('.tropfen-schatten');
  const hinweis = buehne.querySelector('.tropfen-hinweis');
  const panel = buehne.querySelector('.analyse-panel');
  if (!szene || !kipp || !ziel || !tropfen || !panel) return;
  const status = panel.querySelector('.ap-status');
  const balken = panel.querySelector('.ap-fortschritt i');
  const werte = panel.querySelector('.ap-werte');
  const anzahl = panel.querySelector('.ap-anzahl');
  const zeilen = [...panel.querySelectorAll('.ap-verteilung p')];
  const neuKnopf = panel.querySelector('.ap-neu');
  const sicht = panel.querySelector('.ap-ansicht');
  const molFlaeche = panel.querySelector('.ap-molekuel canvas');

  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const grob = matchMedia('(pointer: coarse)');
  const t = (k, ersatz) => (window.i18n && window.i18n.t && window.i18n.t('hero.lab.' + k)) || ersatz;
  const ton = (name) => { if (typeof Ton !== 'undefined') Ton.spielen(name); };

  // Auf dem Handy wird nicht geklickt, sondern getippt.
  if (hinweis && grob.matches) {
    hinweis.setAttribute('data-i18n', 'hero.lab.hinweisTouch');
    hinweis.textContent = 'Drag the drop onto the slide – or tap it';
  }

  // Eine Ansage fuer Bildschirmleser, unabhaengig vom Panel: Was erst
  // sichtbar wird, wuerde sonst oft gar nicht vorgelesen.
  const ansage = document.createElement('p');
  ansage.className = 'hero-ansage';
  ansage.setAttribute('aria-live', 'polite');
  buehne.appendChild(ansage);
  const sagen = (text) => { ansage.textContent = ''; setTimeout(() => { ansage.textContent = text; }, 40); };

  // ── Kippen ───────────────────────────────────────────────────────────
  // Gerechnet wird pro Bild nur, solange sich etwas bewegt: Steht der Zeiger
  // still, kommt die Neigung zur Ruhe und die Schleife endet.
  let zx = 0, zy = 0, x = 0, y = 0, laeuft = false, box = null, ziehend = false;
  const vergessen = () => { box = null; };
  addEventListener('scroll', vergessen, { passive: true });
  addEventListener('resize', vergessen);

  function schreiben() {
    kipp.style.transform = (x || y)
      ? 'rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 8).toFixed(2) + 'deg)'
      : '';
    buehne.style.setProperty('--zx', x.toFixed(3));
    buehne.style.setProperty('--zy', y.toFixed(3));
  }
  function schritt() {
    laeuft = false;
    x += (zx - x) * 0.09;
    y += (zy - y) * 0.09;
    if (Math.abs(zx - x) < 0.002 && Math.abs(zy - y) < 0.002) { x = zx; y = zy; }
    else anstossen();
    schreiben();
  }
  function anstossen() { if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } }
  function zielen(nx, ny) {
    if (ruhig.matches) return;
    zx = Math.max(-1, Math.min(1, nx));
    zy = Math.max(-1, Math.min(1, ny));
    anstossen();
  }

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || ziehend) return;
    if (!box) box = szene.getBoundingClientRect();
    zielen((e.clientX - (box.left + box.width / 2)) / (innerWidth * 0.45),
           (e.clientY - (box.top + box.height * 0.5)) / (innerHeight * 0.6));
  }, { passive: true });
  hero.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !ziehend) zielen(0, 0); });
  // Auf dem Handy: dieselbe Neigung, die auch das Licht der Seite lenkt.
  addEventListener('madar:neigung', (e) => {
    const d = e.detail;
    if (ziehend) return;
    d ? zielen(d.x, d.y) : zielen(0, 0);
  });
  ruhig.addEventListener('change', () => { if (ruhig.matches) { zx = zy = x = y = 0; schreiben(); } });

  // ── Der Zustand ──────────────────────────────────────────────────────
  // bereit -> fliegt -> laeuft -> fertig -> (Wiederholen) -> bereit
  let zustand = 'bereit';
  let uhren = [];
  let phaseSchluessel = '';
  let fokusMitnehmen = false;
  let lage = [0, 0];               // aktuelle Verschiebung des Tropfens
  function setzen(z) { zustand = z; buehne.dataset.zustand = z; }
  function spaeter(ms, fn) { uhren.push(setTimeout(fn, ms)); }
  function uhrenAus() { uhren.forEach(clearTimeout); uhren = []; }

  function zielPunkt() {
    const r = ziel.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  // Der Punkt, mit dem der Tropfen aufsetzt: unten in der Mitte.
  function kontakt() {
    const r = tropfen.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.9 };
  }
  function fangRadius() { return Math.max(42, szene.offsetWidth * 0.13); }

  function verschieben(dx, dy) {
    lage = [dx, dy];
    tropfen.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
    // Der Schatten bleibt am Boden: Er folgt nur seitlich und wird kleiner,
    // je hoeher der Tropfen darueber schwebt.
    if (tSchatten) {
      const s = Math.max(0.4, Math.min(1.5, 1 + dy / (szene.offsetHeight * 1.1)));
      tSchatten.style.transform = 'translateX(' + dx.toFixed(1) + 'px) scale(' + s.toFixed(2) + ')';
    }
  }

  // ── Ziehen ───────────────────────────────────────────────────────────
  let zug = null, gezogenAm = 0, nah = false;
  tropfen.addEventListener('pointerdown', (e) => {
    if (zustand !== 'bereit' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    zug = { id: e.pointerId, sx: e.clientX, sy: e.clientY, aktiv: false };
    try { tropfen.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
  });
  tropfen.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const dx = e.clientX - zug.sx, dy = e.clientY - zug.sy;
    if (!zug.aktiv) {
      if (Math.hypot(dx, dy) < 6) return;
      zug.aktiv = true;
      ziehend = true;
      zug.ziel = zielPunkt();
      zug.k0 = kontakt();
      buehne.classList.add('ist-ziehen');
    }
    verschieben(dx, dy);
    const jetztNah = Math.hypot(zug.k0.x + dx - zug.ziel.x, zug.k0.y + dy - zug.ziel.y) < fangRadius();
    if (jetztNah !== nah) { nah = jetztNah; buehne.classList.toggle('ist-nah', nah); }
  });
  function loslassen(e, abbruch) {
    if (!zug || e.pointerId !== zug.id) return;
    const war = zug;
    zug = null;
    if (!war.aktiv) return;            // nur getippt - das erledigt 'click'
    gezogenAm = performance.now();
    ziehend = false;
    buehne.classList.remove('ist-ziehen', 'ist-nah');
    const traf = nah && !abbruch;
    nah = false;
    traf ? landen(true) : zurueck();
  }
  tropfen.addEventListener('pointerup', (e) => loslassen(e, false));
  tropfen.addEventListener('pointercancel', (e) => loslassen(e, true));
  tropfen.addEventListener('lostpointercapture', (e) => loslassen(e, true));
  tropfen.addEventListener('click', () => {
    if (zustand !== 'bereit' || performance.now() - gezogenAm < 400) return;
    landen(false);
  });

  function zurueck() {
    const [dx, dy] = lage;
    verschieben(0, 0);
    if (!ruhig.matches && (dx || dy)) {
      tropfen.animate(
        [{ transform: 'translate3d(' + dx + 'px,' + dy + 'px,0)' }, { transform: 'translate3d(0,0,0)' }],
        { duration: 480, easing: 'cubic-bezier(0.3, 1.45, 0.5, 1)' });
    }
  }

  // ── Landen und die Vorfuehrung ───────────────────────────────────────
  function landen(vomZiehen) {
    setzen('fliegt');
    fokusMitnehmen = document.activeElement === tropfen;
    // Platz fuer das Panel sofort, solange es noch als Folge der Eingabe
    // gilt (siehe CSS).
    buehne.classList.add('ist-belegt');
    const k = kontakt(), z = zielPunkt();
    const [dx0, dy0] = lage;
    const dx1 = dx0 + (z.x - k.x), dy1 = dy0 + (z.y - k.y);
    const ende = 'translate3d(' + dx1.toFixed(1) + 'px,' + dy1.toFixed(1) + 'px,0) scale(0.4)';
    if (ruhig.matches) { tropfen.style.transform = ende; aufgesetzt(); return; }
    const mx = (dx0 + dx1) / 2, my = Math.min(dy0, dy1) - (vomZiehen ? 12 : 70);
    const flug = tropfen.animate([
      { transform: 'translate3d(' + dx0 + 'px,' + dy0 + 'px,0) scale(1)' },
      { transform: 'translate3d(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px,0) scale(0.8)', offset: 0.5 },
      { transform: ende },
    ], { duration: vomZiehen ? 300 : 720, easing: 'cubic-bezier(0.45, 0.05, 0.55, 0.95)' });
    tropfen.style.transform = ende;
    flug.onfinish = aufgesetzt;
  }

  function aufgesetzt() {
    if (zustand !== 'fliegt') return;
    setzen('laeuft');
    buehne.classList.add('ist-probe');
    ton('tropfen');
    sagen(t('gelandet', 'Drop placed on the slide. The simulation is running.'));
    spaeter(240, () => buehne.classList.add('ist-aktiv', 'licht-an'));
    spaeter(480, oeffnen);
    spaeter(520, () => phase('phaseLicht', 0.2));
    spaeter(1400, () => { phase('phaseFokus', 0.52); buehne.classList.add('ist-scan'); });
    spaeter(2400, () => phase('phaseScan', 0.84));
    spaeter(3700, fertig);
  }

  function oeffnen() {
    panel.hidden = false;
    void panel.offsetWidth;            // erst zeigen, dann einblenden
    panel.classList.add('ist-offen');
    sim.starten();
    if (fokusMitnehmen) neuKnopf.focus({ preventScroll: true });
    // Auf dem Handy liegt das Panel unter dem Geraet und damit oft unter
    // dem Rand des Bildschirms. Dann ein Stueck nachrollen - der Besucher
    // hat gerade selbst getippt, er erwartet, dass etwas passiert.
    const r = panel.getBoundingClientRect();
    const luecke = r.bottom - innerHeight + 12;
    if (luecke > 0 && r.top - luecke > 60) scrollBy({ top: luecke, behavior: ruhig.matches ? 'auto' : 'smooth' });
  }
  function schliessen() {
    panel.classList.remove('ist-offen');
    setTimeout(() => { if (!panel.classList.contains('ist-offen')) panel.hidden = true; }, ruhig.matches ? 0 : 420);
  }

  function phase(schluessel, anteil) {
    phaseSchluessel = schluessel;
    status.textContent = t(schluessel, '');
    balken.style.setProperty('--p', anteil);
    sim.phase(schluessel);
  }

  function fertig() {
    setzen('fertig');
    buehne.classList.remove('ist-scan');
    phase('fertig', 1);
    const n = sim.zaehlen();
    const summe = n.klein + n.mittel + n.gross;
    const groesste = Math.max(n.klein, n.mittel, n.gross, 1);
    werte.hidden = false;
    [n.klein, n.mittel, n.gross].forEach((wert, i) => {
      const z = zeilen[i];
      if (!z) return;
      z.querySelector('em').textContent = wert;
      // Erst im naechsten Bild setzen, damit der Balken sichtbar waechst.
      requestAnimationFrame(() => z.querySelector('b').style.setProperty('--w', (wert / groesste).toFixed(3)));
    });
    hochzaehlen(anzahl, summe);
    ton('piep');
    // Nach einer Weile steht das Bild still - es soll niemandem den Akku leeren.
    spaeter(15000, () => sim.anhalten());
  }

  function hochzaehlen(el, ziel) {
    if (ruhig.matches) { el.textContent = ziel; return; }
    const start = performance.now();
    (function bild(jetzt) {
      const f = Math.min(1, (jetzt - start) / 700);
      el.textContent = Math.round(ziel * (1 - Math.pow(1 - f, 3)));
      if (f < 1 && zustand === 'fertig') requestAnimationFrame(bild);
      else if (zustand === 'fertig') el.textContent = ziel;
    })(start);
  }

  function zuruecksetzen() {
    uhrenAus();
    ton('klick');
    const mitFokus = panel.contains(document.activeElement);
    schliessen();
    sim.anhalten();
    buehne.classList.remove('licht-an', 'ist-scan', 'ist-aktiv', 'ist-probe', 'ist-belegt');
    werte.hidden = true;
    zeilen.forEach((z) => { z.querySelector('b').style.removeProperty('--w'); z.querySelector('em').textContent = '–'; });
    anzahl.textContent = '–';
    status.textContent = '';
    phaseSchluessel = '';
    balken.style.setProperty('--p', 0);
    verschieben(0, 0);
    setzen('bereit');
    if (!ruhig.matches) {
      buehne.classList.remove('ist-neu');
      void buehne.offsetWidth;
      buehne.classList.add('ist-neu');
      setTimeout(() => buehne.classList.remove('ist-neu'), 800);
    }
    if (mitFokus) tropfen.focus({ preventScroll: true });
    sagen(t('zurueck', 'Simulation reset. The drop is back.'));
  }
  neuKnopf.addEventListener('click', zuruecksetzen);

  document.addEventListener('i18n:change', () => {
    if (phaseSchluessel) status.textContent = t(phaseSchluessel, '');
  });

  // ── Das simulierte Sichtfeld ─────────────────────────────────────────
  // Dunkelfeld wie im echten Mikroskop: dunkler Grund, die Teilchen leuchten.
  // Drei Groessen, zufaellig gestreut; gezaehlt wird am Ende genau, was
  // gemalt wurde.
  const sim = (function () {
    const ctx = sicht.getContext('2d');
    const mctx = molFlaeche ? molFlaeche.getContext('2d') : null;
    const S = sicht.width, R = S / 2;
    const kannUnschaerfe = 'filter' in ctx;
    let teile = [], art = '', seit = 0, an = false, rafId = null, uhr = null, sichtbar = true;

    function zufall(a, b) { return a + Math.random() * (b - a); }
    function imKreis(rand) {
      const w = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (R - rand);
      return [R + Math.cos(w) * r, R + Math.sin(w) * r];
    }
    function erzeugen() {
      teile = [];
      const n = { gross: 2 + Math.floor(Math.random() * 4), mittel: 5 + Math.floor(Math.random() * 5), klein: 14 + Math.floor(Math.random() * 9) };
      for (const typ of ['gross', 'mittel', 'klein']) {
        for (let i = 0; i < n[typ]; i++) {
          const r = typ === 'gross' ? zufall(15, 24) : typ === 'mittel' ? zufall(8, 12) : zufall(1.6, 3.2);
          const [px, py] = imKreis(r + 8);
          teile.push({
            typ, r, x: px, y: py,
            vx: zufall(-0.25, 0.25), vy: zufall(-0.25, 0.25),
            w: Math.random() * Math.PI, dw: zufall(-0.006, 0.006),
            kern: [zufall(-0.25, 0.25), zufall(-0.2, 0.2)],
            koerner: [[zufall(-0.5, 0.5), zufall(-0.4, 0.4)], [zufall(-0.5, 0.5), zufall(-0.4, 0.4)], [zufall(-0.5, 0.5), zufall(-0.4, 0.4)]],
            gefunden: false,
          });
        }
      }
    }

    function bewegen() {
      for (const p of teile) {
        p.vx += (Math.random() - 0.5) * 0.03;
        p.vy += (Math.random() - 0.5) * 0.03;
        p.vx *= 0.98; p.vy *= 0.98;
        p.x += p.vx; p.y += p.vy; p.w += p.dw;
        const dx = p.x - R, dy = p.y - R, d = Math.hypot(dx, dy), grenze = R - p.r - 4;
        if (d > grenze) { p.x = R + dx / d * grenze; p.y = R + dy / d * grenze; p.vx -= dx / d * 0.2; p.vy -= dy / d * 0.2; }
      }
    }

    function zeichnen(jetzt) {
      const dauer = jetzt - seit;
      // Helligkeit: beim Einschalten kommt das Licht langsam.
      const hell = art === 'phaseLicht' ? Math.min(1, dauer / 700) : art ? 1 : 0;
      // Schaerfe: erst beim Scharfstellen wird das Bild klar.
      const unscharf = art === 'phaseLicht' ? 7 : art === 'phaseFokus' ? Math.max(0, 7 * (1 - dauer / 850)) : 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, S, S);
      ctx.save();
      ctx.beginPath(); ctx.arc(R, R, R, 0, Math.PI * 2); ctx.clip();
      const g = ctx.createRadialGradient(R, R * 0.9, 0, R, R, R);
      g.addColorStop(0, 'rgba(22,58,110,' + (0.25 + 0.75 * hell) + ')');
      g.addColorStop(0.65, 'rgba(8,24,54,' + (0.3 + 0.7 * hell) + ')');
      g.addColorStop(1, '#01040c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);

      if (kannUnschaerfe && unscharf > 0.3) ctx.filter = 'blur(' + unscharf.toFixed(1) + 'px)';
      ctx.globalAlpha = 0.15 + 0.85 * hell;
      for (const p of teile) malen(p);
      ctx.filter = 'none';
      ctx.globalAlpha = 1;

      // Abtasten: Eine Linie faehrt von oben nach unten, was sie passiert,
      // wird markiert.
      if (art === 'phaseScan') {
        const zeile = Math.min(S, (dauer / 1200) * S);
        for (const p of teile) if (p.y < zeile) p.gefunden = true;
        const lg = ctx.createLinearGradient(0, zeile - 26, 0, zeile);
        lg.addColorStop(0, 'rgba(34,211,238,0)');
        lg.addColorStop(1, 'rgba(34,211,238,0.35)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, zeile - 26, S, 26);
        ctx.fillStyle = 'rgba(200,250,255,0.9)';
        ctx.fillRect(0, zeile - 1, S, 1.5);
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(34,211,238,0.85)';
      for (const p of teile) {
        if (!p.gefunden || p.typ === 'klein') continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(34,211,238,0.9)';
      for (const p of teile) if (p.gefunden && p.typ === 'klein') ctx.fillRect(p.x + p.r + 2, p.y - 0.5, 4, 1);

      // Fadenkreuz mit Teilung
      ctx.strokeStyle = 'rgba(180,230,255,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, R); ctx.lineTo(S, R); ctx.moveTo(R, 0); ctx.lineTo(R, S);
      for (let i = -8; i <= 8; i++) { const sx = R + i * 16; ctx.moveTo(sx, R - (i % 4 ? 3 : 6)); ctx.lineTo(sx, R + (i % 4 ? 3 : 6)); }
      ctx.stroke();
      ctx.restore();

      // Der Rand des Sichtfelds: innen dunkel, wie durch ein Okular.
      const v = ctx.createRadialGradient(R, R, R * 0.72, R, R, R);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.75)');
      ctx.fillStyle = v;
      ctx.beginPath(); ctx.arc(R, R, R, 0, Math.PI * 2); ctx.fill();
    }

    function malen(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.w);
      if (p.typ === 'gross') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.78, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(110,210,255,0.12)';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(160,235,255,0.8)';
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(p.r * p.kern[0], p.r * p.kern[1], p.r * 0.32, p.r * 0.27, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180,238,255,0.5)';
        ctx.fill();
        ctx.fillStyle = 'rgba(210,248,255,0.7)';
        for (const [kx, ky] of p.koerner) { ctx.beginPath(); ctx.arc(p.r * kx, p.r * ky, 1.3, 0, Math.PI * 2); ctx.fill(); }
      } else if (p.typ === 'mittel') {
        ctx.lineCap = 'round';
        ctx.lineWidth = p.r * 0.5;
        ctx.strokeStyle = 'rgba(140,225,255,0.45)';
        ctx.beginPath(); ctx.moveTo(-p.r, 0); ctx.lineTo(p.r, 0); ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(220,250,255,0.85)';
        ctx.beginPath(); ctx.moveTo(-p.r * 0.8, 0); ctx.lineTo(p.r * 0.8, 0); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.r * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(120,220,255,0.12)';
        ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(215,248,255,0.9)';
        ctx.fill();
      }
      ctx.restore();
    }

    // Ein Wassermolekuel im Raum: Sauerstoff in der Mitte, zwei Wasserstoffe
    // im Winkel von 104,5 Grad - das ist Chemie, keine Messung.
    const HALB = (104.5 / 2) * Math.PI / 180, L = 36;
    const atome = [
      { x: 0, y: -L * Math.cos(HALB) / 3, z: 0, r: 17, o: true },
      { x: Math.sin(HALB) * L, y: L * Math.cos(HALB) * 2 / 3, z: 0, r: 10.5 },
      { x: -Math.sin(HALB) * L, y: L * Math.cos(HALB) * 2 / 3, z: 0, r: 10.5 },
    ];
    function molekuel(jetzt) {
      if (!mctx) return;
      const M = molFlaeche.width, a = ruhig.matches ? 0.7 : jetzt / 2400, b = ruhig.matches ? 0.3 : Math.sin(jetzt / 3100) * 0.4;
      mctx.clearRect(0, 0, M, M);
      const p = atome.map((q) => {
        const x1 = q.x * Math.cos(a) + q.z * Math.sin(a), z1 = -q.x * Math.sin(a) + q.z * Math.cos(a);
        const y2 = q.y * Math.cos(b) - z1 * Math.sin(b), z2 = q.y * Math.sin(b) + z1 * Math.cos(b);
        const s = 260 / (260 - z2 * 2);
        return { sx: M / 2 + x1 * s * 1.5, sy: M / 2 + y2 * s * 1.5, z: z2, r: q.r * s * 1.5, o: q.o };
      });
      mctx.lineCap = 'round';
      for (let i = 1; i < 3; i++) {
        mctx.lineWidth = 7;
        mctx.strokeStyle = 'rgba(170,215,255,0.55)';
        mctx.beginPath(); mctx.moveTo(p[0].sx, p[0].sy); mctx.lineTo(p[i].sx, p[i].sy); mctx.stroke();
      }
      for (const q of p.slice().sort((m, n) => m.z - n.z)) {
        const g = mctx.createRadialGradient(q.sx - q.r * 0.35, q.sy - q.r * 0.4, q.r * 0.1, q.sx, q.sy, q.r);
        if (q.o) { g.addColorStop(0, '#e0e7ff'); g.addColorStop(0.45, '#6366f1'); g.addColorStop(1, '#1e1b4b'); }
        else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#a5f3fc'); g.addColorStop(1, '#0e7490'); }
        mctx.fillStyle = g;
        mctx.beginPath(); mctx.arc(q.sx, q.sy, q.r, 0, Math.PI * 2); mctx.fill();
      }
    }

    function bild() {
      rafId = null;
      if (!an || !sichtbar || document.hidden) return;
      const jetzt = performance.now();
      if (!ruhig.matches) bewegen();
      zeichnen(jetzt);
      molekuel(jetzt);
      if (ruhig.matches) return;        // ohne Bewegung: ein Bild je Schritt
      uhr = setTimeout(() => { uhr = null; rafId = requestAnimationFrame(bild); }, 1000 / 30 - 8);
    }
    function weiter() { if (rafId === null && uhr === null) rafId = requestAnimationFrame(bild); }
    function halt() {
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      if (uhr !== null) { clearTimeout(uhr); uhr = null; }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { sichtbar = es[0].isIntersecting; sichtbar ? (an && weiter()) : halt(); }).observe(sicht);
    }
    document.addEventListener('visibilitychange', () => { document.hidden ? halt() : (an && weiter()); });

    return {
      starten() { erzeugen(); art = ''; seit = performance.now(); an = true; weiter(); },
      phase(name) {
        art = name; seit = performance.now();
        if (ruhig.matches && name === 'phaseScan') teile.forEach((p) => { p.gefunden = true; });
        if (an) { halt(); weiter(); }
      },
      zaehlen() {
        teile.forEach((p) => { p.gefunden = true; });
        const n = { klein: 0, mittel: 0, gross: 0 };
        teile.forEach((p) => { n[p.typ]++; });
        if (an) { halt(); weiter(); }
        return n;
      },
      anhalten() { an = false; halt(); },
    };
  })();
})();

// Hier stand ein zweiter Zaehler fuer denselben Zahlenstreifen. Beide liefen
// los, sobald der Streifen zu sehen war: Der erste setzte die Zahl auf 0 und
// zaehlte hoch, der zweite las diese 0 als sein Ziel und zaehlte 1,8 Sekunden
// lang von 0 auf 0 - und behielt das letzte Wort. Besucher sahen deshalb
// meistens "0+ exportierte Geraete", "0 Laender", "0% zertifiziert".
// Der Zaehler steht jetzt nur noch einmal, ganz oben in dieser Datei.

// ── DETAILS MODAL ────────────────────────────────────────────────────────────
(function () {
  const overlay  = document.getElementById('detailsOverlay');
  const closeBtn = document.getElementById('detailsClose');
  const img      = document.getElementById('detailsImg');
  const nameEl   = document.getElementById('detailsName');
  const brandEl  = document.getElementById('detailsBrand');
  const descEl   = document.getElementById('detailsDesc');
  if (!overlay) return;

  function open(card) {
    const isCatalog = card.classList.contains('catalog-card');

    // Support both mini-item-card and catalog-card structures
    const cardImg  = isCatalog ? card.querySelector('.catalog-card-img img') : card.querySelector('img');
    const nameText = isCatalog ? (card.querySelector('h3') || {}).textContent : (card.querySelector('span') || {}).textContent;
    const descP    = isCatalog ? card.querySelector('.catalog-card-content p') : card.querySelector('p');
    const badge    = isCatalog ? card.querySelector('.catalog-card-badge') : null;

    img.src  = cardImg ? cardImg.src : '';
    img.alt  = cardImg ? cardImg.alt : '';
    nameEl.textContent = nameText || '';

    // Brand: from badge span on catalog cards, or first word of data-product on mini cards
    if (badge) {
      brandEl.textContent = badge.textContent.trim();
    } else {
      const product = card.dataset.product || '';
      brandEl.textContent = product.split(' ')[0];
    }

    descEl.textContent = descP ? descP.textContent : '';

    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('visible'));
    document.body.style.overflow = 'hidden';

    // Sagt der 360°-Ansicht Bescheid, welches Geraet gerade offen ist. Ueber
    // ein Ereignis, damit dieses Fenster nichts von ihr wissen muss.
    document.dispatchEvent(new CustomEvent('details:open', { detail: { card } }));
  }

  function close() {
    overlay.classList.remove('visible');
    document.body.style.overflow = '';
    setTimeout(() => { overlay.hidden = true; }, 320);
    document.dispatchEvent(new CustomEvent('details:close'));
  }

  // Delegate click on Details buttons
  document.addEventListener('click', e => {
    if (e.target.closest('.btn-details-card')) {
      open(e.target.closest('.mini-item-card') || e.target.closest('.catalog-card'));
    }
  });

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.hidden) close(); });
})();

// ── 360°-ANSICHT AUSGEWAEHLTER GERAETE ───────────────────────────────────────
// Ein einzelnes Foto kann nicht zeigen, was neben oder hinter einem Geraet
// liegt. Fuer ausgewaehlte Geraete liegt deshalb eine ganze Bildserie bereit
// (images/spin/<geraet>/01.webp, 02.webp …), die sich beim Ziehen wie eine
// echte Drehung anfuehlt. Welche Geraete das sind, steht in data/spin.json und
// entsteht beim Bauen aus den vorhandenen Ordnern: Ein neuer Ordner genuegt,
// niemand muss dafuer HTML anfassen. Fehlt der Ordner, bleibt es beim
// statischen Foto - die Seite aendert sich dann an keiner Stelle.
(function () {
  const SETS_URL = 'data/spin.json';
  const PREVIEW_FRAMES = 12;  // Kartenvorschau: ein Dutzend Bilder genuegt
  const MIN_FRAMES = 6;       // weniger wirkt nicht wie eine Drehung
  const TURNS = 1.4;          // volle Bildbreite ziehen = 1,4 Umdrehungen

  let setsPromise = null;

  function t(key, fallback) {
    const v = window.i18n && window.i18n.t ? window.i18n.t(key) : undefined;
    return v !== undefined ? v : fallback;
  }

  function slug(text) {
    return String(text).toLowerCase()
      .replace(/[\u00ae\u2122]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // Einmal laden, dann aus dem Speicher: Karten und Detailfenster teilen sich
  // dieselbe Zusage.
  function sets() {
    if (!setsPromise) {
      setsPromise = fetch(SETS_URL)
        .then(res => (res.ok ? res.json() : null))
        .then(data => (data && data.sets) || {})
        .catch(() => ({}));
    }
    return setsPromise;
  }

  // Der Ordnername steht entweder direkt an der Karte (data-spin) oder ergibt
  // sich aus dem Geraetenamen.
  function keyOf(card) {
    if (!card) return '';
    if (card.dataset.spin) return card.dataset.spin;
    if (card.dataset.product) return slug(card.dataset.product);
    const title = card.querySelector('h3, .item-name');
    return title ? slug(title.textContent) : '';
  }

  // Gleichmaessig ueber die volle Drehung verteilte Auswahl, damit die
  // Kartenvorschau nicht die ganze Serie laedt.
  function thinOut(frames, max) {
    if (!max || frames.length <= max) return frames.slice();
    const step = frames.length / max;
    const out = [];
    for (let i = 0; i < max; i++) out.push(frames[Math.round(i * step) % frames.length]);
    return out;
  }

  // Alle Bilder vorab in den Cache holen. Erst danach laesst sich fluessig
  // drehen - ein Bild pro Mausbewegung nachzuladen wuerde ruckeln. Bilder, die
  // nicht laden, fallen heraus; die Reihenfolge der uebrigen bleibt erhalten.
  function preload(urls, onProgress) {
    let done = 0;
    return Promise.all(urls.map(url => new Promise(resolve => {
      const im = new Image();
      const finish = ok => {
        done++;
        if (onProgress) onProgress(done, urls.length);
        resolve(ok ? url : null);
      };
      im.onload = () => finish(true);
      im.onerror = () => finish(false);
      im.src = url;
    }))).then(list => list.filter(Boolean));
  }

  // ── A) Grosse Ansicht im Detailfenster ──────────────────────────────────
  (function () {
    const overlay = document.getElementById('detailsOverlay');
    if (!overlay) return;
    const stage = overlay.querySelector('.details-img-inner');
    const img = document.getElementById('detailsImg');
    if (!stage || !img) return;

    const hint = document.createElement('div');
    hint.className = 'spin-hint';
    hint.hidden = true;
    const load = document.createElement('div');
    load.className = 'spin-load';
    load.hidden = true;
    load.appendChild(document.createElement('span'));
    stage.appendChild(load);
    stage.appendChild(hint);

    let frames = [];
    let index = 0;
    let reverse = false;
    let dragging = false;
    let startX = 0;
    let startIndex = 0;
    let token = 0;

    // Jeder Aufruf macht laufende Ladevorgaenge ungueltig: Wer schnell zwei
    // Geraete oeffnet, soll nicht die Bilder des ersten zu sehen bekommen.
    function reset() {
      token++;
      frames = [];
      index = 0;
      dragging = false;
      stage.classList.remove('is-spin', 'is-spinning');
      stage.removeAttribute('tabindex');
      stage.removeAttribute('role');
      stage.removeAttribute('aria-label');
      hint.hidden = true;
      load.hidden = true;
    }

    function show(i) {
      const n = frames.length;
      if (!n) return;
      index = ((i % n) + n) % n;
      img.src = frames[reverse ? n - 1 - index : index];
    }

    function describe() {
      hint.textContent = t('shared.spinHint', 'Drag to turn the device');
      stage.setAttribute('aria-label', t('shared.spinAria', 'Device in 360 degrees – turn it with the arrow keys'));
    }

    async function start(card) {
      reset();
      const key = keyOf(card);
      if (!key) return;
      const mine = token;

      const all = await sets();
      if (mine !== token) return;
      const set = all[key];
      if (!set || !set.frames || set.frames.length < MIN_FRAMES) return;

      const meter = load.firstChild;
      meter.style.width = '0%';
      load.hidden = false;
      const urls = await preload(set.frames, (ready, total) => {
        if (mine === token) meter.style.width = Math.round(ready / total * 100) + '%';
      });
      if (mine !== token) return;
      load.hidden = true;
      if (urls.length < MIN_FRAMES) return;

      frames = urls;
      reverse = !!set.reverse;
      stage.classList.add('is-spin');
      stage.tabIndex = 0;
      stage.setAttribute('role', 'img');
      describe();
      hint.hidden = false;
      show(0);
    }

    stage.addEventListener('pointerdown', e => {
      if (!frames.length) return;
      dragging = true;
      startX = e.clientX;
      startIndex = index;
      stage.classList.add('is-spinning');
      hint.hidden = true;
      if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    stage.addEventListener('pointermove', e => {
      if (!dragging) return;
      const width = stage.clientWidth || 1;
      show(startIndex + Math.round((e.clientX - startX) / width * frames.length * TURNS));
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-spinning');
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    stage.addEventListener('keydown', e => {
      if (!frames.length) return;
      if (e.key === 'ArrowRight') { show(index + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { show(index - 1); e.preventDefault(); }
      else if (e.key === 'Home') { show(0); e.preventDefault(); }
    });

    document.addEventListener('details:open', e => { start(e.detail && e.detail.card); });
    document.addEventListener('details:close', reset);
    document.addEventListener('i18n:change', () => { if (frames.length) describe(); });
  })();

  // ── B) Vorschau auf der Karte: mit der Maus durchs Bild fahren ──────────
  (function () {
    const cards = document.querySelectorAll('.mini-item-card, .catalog-card');
    if (!cards.length) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

    function mark(card, set) {
      const img = card.querySelector('img');
      if (!img) return;
      card.classList.add('has-spin');

      // Ein kleines Zeichen, damit niemand raten muss, welches Geraet sich
      // drehen laesst.
      const host = card.classList.contains('catalog-card')
        ? card.querySelector('.catalog-card-img')
        : card;
      if (host && !host.querySelector('.spin-badge')) {
        const badge = document.createElement('span');
        badge.className = 'spin-badge';
        badge.textContent = '360°';
        badge.title = t('shared.spinBadge', 'Turns in 360 degrees');
        host.appendChild(badge);
      }

      // Am Finger gibt es kein "Darueberfahren"; dort fuehrt der Weg ueber das
      // Detailfenster, und die Karte laedt nichts nach.
      if (!fine.matches) return;

      const still = img.getAttribute('src');
      img.dataset.stillSrc = still;   // damit die Lupe nicht ein Drehbild zeigt
      let frames = null;
      let busy = false;
      let timer = 0;

      img.addEventListener('pointerenter', () => {
        if (frames || busy) return;
        // Kurz warten: Wer nur mit der Maus ueber das Raster fegt, soll nicht
        // fuer jedes Geraet eine Bildserie herunterladen.
        timer = setTimeout(() => {
          busy = true;
          preload(thinOut(set.frames, PREVIEW_FRAMES)).then(urls => {
            busy = false;
            if (urls.length >= MIN_FRAMES) frames = urls;
          });
        }, 150);
      });

      img.addEventListener('pointermove', e => {
        if (!frames) return;
        const box = img.getBoundingClientRect();
        const share = Math.min(1, Math.max(0, (e.clientX - box.left) / (box.width || 1)));
        const n = frames.length;
        const i = Math.min(n - 1, Math.floor(share * n));
        img.src = frames[set.reverse ? n - 1 - i : i];
      });

      img.addEventListener('pointerleave', () => {
        clearTimeout(timer);
        if (frames) img.src = still;
      });
    }

    // Erst wenn die Seite zur Ruhe gekommen ist: Die Liste ist winzig, aber sie
    // hat es nicht eilig. Mit Frist, denn auf der Startseite laufen zwei
    // Zeichenflaechen dauerhaft - auf echte Ruhe koennte man dort lange warten.
    const later = window.requestIdleCallback
      ? fn => window.requestIdleCallback(fn, { timeout: 1500 })
      : fn => setTimeout(fn, 1200);
    later(() => {
      sets().then(all => {
        if (!Object.keys(all).length) return;
        cards.forEach(card => {
          const set = all[keyOf(card)];
          if (set && set.frames && set.frames.length >= MIN_FRAMES) mark(card, set);
        });
      });
    });
  })();
})();

// ── PRODUCT PRE-SELECTION FOR CONTACT FORM ───────────────────────────────────
(function () {
  const STORAGE_KEY = 'madaryara-inquiry-product';

  // ── A) Intercept "Contact us" clicks on device cards ──
  document.addEventListener('click', function (e) {
    const contactBtn = e.target.closest('.btn-contact-card, .details-cta, .device-cta');
    if (!contactBtn) return;

    // Find the product name from the nearest card context
    let productName = '';

    // Von einer Geraeteseite: der Knopf weiss selbst, worum es geht.
    if (contactBtn.dataset.product) productName = contactBtn.dataset.product;

    // From mini-item-card (brand pages)
    const miniCard = contactBtn.closest('.mini-item-card');
    if (miniCard) {
      const nameSpan = miniCard.querySelector('span');
      productName = nameSpan ? nameSpan.textContent.trim() : (miniCard.dataset.product || '');
    }

    // From catalog-card (homepage)
    const catalogCard = contactBtn.closest('.catalog-card');
    if (catalogCard) {
      const h3 = catalogCard.querySelector('h3');
      productName = h3 ? h3.textContent.trim() : '';
    }

    // From details modal (details-cta button)
    if (!productName) {
      const nameEl = document.getElementById('detailsName');
      if (nameEl && nameEl.textContent.trim()) {
        productName = nameEl.textContent.trim();
      }
    }

    if (productName) {
      sessionStorage.setItem(STORAGE_KEY, productName);
    }
    // Let the link navigate normally (#kontakt or index.html#kontakt)
  });

  // ── B) On page load, check for stored product and fill the single product field ──
  const group    = document.getElementById('formProductGroup');
  const input    = document.getElementById('formProductInput');
  const clearBtn = document.getElementById('formProductClear');
  const hint     = document.getElementById('formProductHint');

  function setAutoFilled(name) {
    if (!input || !group) return;
    // For <select>: find matching option and select it
    if (input.tagName === 'SELECT') {
      const opts = Array.from(input.options);
      const match = opts.find(o => o.value === name || o.text === name);
      if (match) { input.value = match.value; }
      else {
        // Add a temporary option at top if no exact match
        const tmp = new Option(name, name, true, true);
        tmp.dataset.tmp = '1';
        input.prepend(tmp);
      }
    } else {
      input.value = name;
    }
    group.classList.add('is-auto-filled');
    if (clearBtn) clearBtn.hidden = false;
    if (hint) hint.hidden = false;
  }

  function clearAutoFilled() {
    if (!input || !group) return;
    // Remove any temporary option added
    if (input.tagName === 'SELECT') {
      const tmp = input.querySelector('[data-tmp]');
      if (tmp) tmp.remove();
      input.value = '';
    } else {
      input.value = '';
    }
    group.classList.remove('is-auto-filled');
    if (clearBtn) clearBtn.hidden = true;
    if (hint) hint.hidden = true;
    sessionStorage.removeItem(STORAGE_KEY);
  }

  function applyStoredProduct() {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored || !input) return;
    setAutoFilled(stored);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  if (input) {
    applyStoredProduct();
    document.addEventListener('i18n:change', applyStoredProduct);

    // Remove green state when user manually chooses a different option
    input.addEventListener('change', function () {
      if (!input.value) {
        clearAutoFilled();
      } else if (group.classList.contains('is-auto-filled')) {
        group.classList.remove('is-auto-filled');
        if (clearBtn) clearBtn.hidden = true;
        if (hint) hint.hidden = true;
      }
    });
  }

  // When navigating via hash (#kontakt) from a device CTA on the same page
  window.addEventListener('hashchange', function () {
    if (window.location.hash === '#kontakt') setTimeout(applyStoredProduct, 150);
  });

  // × button clears the field
  if (clearBtn) {
    clearBtn.addEventListener('click', clearAutoFilled);
  }
})();


// ── FLOATING LAB MEASUREMENT VALUES (hero background) ─────────────────────
(function () {
  const canvas = document.getElementById('heroDataFloat');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const VALUES = [
    'pH 7.24', 'pH 6.98', 'pH 8.01', 'pH 7.12',
    'EC 14.2 µS', 'EC 8.7 µS', 'EC 21.5 µS',
    'TDS 320 ppm', 'TDS 185 ppm', 'TDS 440 ppm',
    'T 23.5 °C', 'T 19.2 °C', 'T 37.0 °C',
    'DO 8.2 mg/L', 'DO 6.5 mg/L',
    'ORP 245 mV', 'NTU 0.45',
    'Brix 12.4 %', 'Brix 8.7 %',
    'nD 1.3401',  '±0.01 pH',
    'ISO 9001', 'CE ✓',
  ];

  let W = 0, H = 0;
  const particles = [];

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function spawn() {
    // Avoid the very center (hero text area) and extreme edges
    // Spread across full width but favour sides and upper portion
    const zones = [
      { xMin: 0.02, xMax: 0.22 },   // left strip
      { xMin: 0.78, xMax: 0.98 },   // right strip
      { xMin: 0.22, xMax: 0.42 },   // centre-left
      { xMin: 0.58, xMax: 0.78 },   // centre-right
    ];
    const zone = zones[Math.floor(Math.random() * zones.length)];
    return {
      text:    VALUES[Math.floor(Math.random() * VALUES.length)],
      x:       (zone.xMin + Math.random() * (zone.xMax - zone.xMin)) * W,
      y:       H + 30,
      vy:      0.35 + Math.random() * 0.5,
      alpha:   0,
      maxAlpha:0.18 + Math.random() * 0.14,
      size:    11 + Math.random() * 5,
      life:    0,
      maxLife: 220 + Math.random() * 180,
    };
  }

  // Initial population
  for (let i = 0; i < 14; i++) {
    const p = spawn();
    p.y = Math.random() * H;
    p.life = Math.random() * p.maxLife * 0.5;
    particles.push(p);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent2').trim() || '#22d3ee';

    // Spawn new particles
    if (particles.length < 18 && Math.random() < 0.025) particles.push(spawn());

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.y    -= p.vy;
      p.life += 1;

      // Fade in / fade out
      const prog = p.life / p.maxLife;
      if (prog < 0.15)      p.alpha = (prog / 0.15) * p.maxAlpha;
      else if (prog > 0.75) p.alpha = ((1 - prog) / 0.25) * p.maxAlpha;
      else                   p.alpha = p.maxAlpha;

      if (p.life >= p.maxLife || p.y < -30) { particles.splice(i, 1); continue; }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.font = `600 ${p.size}px "SF Mono", "Fira Mono", monospace`;
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 6;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  runWhileVisible(canvas, draw);
})();

// ── LICHT, SCHREIBMASCHINE UND RING AUF DER SUCHKARTE ──
// Die Karte mit den drei Fragen und dem Suchfeld bekommt drei kleine
// Lebenszeichen: ein Schein folgt dem Zeiger ueber die Karte und laesst die
// Knoepfe darunter aufleuchten; das Suchfeld tippt sich selbst Beispiele aus
// dem Katalog; und ein Lichtfaden wandert darum (den macht das Stylesheet).
// Alles haelt an, sobald die Karte aus dem Bild ist, der Besucher selbst
// tippt oder weniger Bewegung gewuenscht ist.
(function () {
  const karte = document.querySelector('#berater .berater');
  if (!karte) return;
  const bitteRuhig = window.matchMedia('(prefers-reduced-motion: reduce)');

  let imBild = true;
  if ('IntersectionObserver' in window) {
    imBild = false;
    new IntersectionObserver((eintraege) => {
      imBild = eintraege[0].isIntersecting;
      karte.classList.toggle('ist-im-bild', imBild);
      if (imBild) tippenStart(); else tippenStop();
    }, { threshold: 0 }).observe(karte);
  } else {
    karte.classList.add('ist-im-bild');
  }

  // ── Der Schein, der dem Zeiger folgt ────────────────────────────────
  // Der Schein selbst misst 150 px. Etwas mehr als das reicht als
  // Reichweite: was weiter weg liegt, waere ohnehin unsichtbar.
  const NAEHE = 170;
  const feinerZeiger = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (feinerZeiger.matches && !bitteRuhig.matches) {
    let kasten = null;
    let knoepfe = [];
    let zeigerX = 0, zeigerY = 0, geplant = false;

    function messen() {
      kasten = karte.getBoundingClientRect();
      // offsetParent === null heisst: der Knopf steht in einem Schritt, der
      // gerade nicht zu sehen ist. Den brauchen wir nicht zu beleuchten.
      knoepfe = [].slice.call(karte.querySelectorAll('.berater-option'))
        .filter((b) => b.offsetParent !== null)
        .map((b) => ({ el: b, r: b.getBoundingClientRect(), an: false }));
    }

    function malen() {
      geplant = false;
      if (!kasten) messen();
      karte.style.setProperty('--mx', Math.round(zeigerX - kasten.left) + 'px');
      karte.style.setProperty('--my', Math.round(zeigerY - kasten.top) + 'px');
      for (let i = 0; i < knoepfe.length; i++) {
        const k = knoepfe[i];
        const nah = zeigerX > k.r.left - NAEHE && zeigerX < k.r.right + NAEHE
                 && zeigerY > k.r.top - NAEHE && zeigerY < k.r.bottom + NAEHE;
        if (nah) {
          k.el.style.setProperty('--bx', Math.round(zeigerX - k.r.left) + 'px');
          k.el.style.setProperty('--by', Math.round(zeigerY - k.r.top) + 'px');
          if (!k.an) { k.el.style.setProperty('--glanz', '1'); k.an = true; }
        } else if (k.an) {
          k.el.style.setProperty('--glanz', '0');
          k.an = false;
        }
      }
    }

    function ausmachen() {
      karte.classList.remove('ist-erleuchtet');
      for (let i = 0; i < knoepfe.length; i++) {
        knoepfe[i].el.style.setProperty('--glanz', '0');
        knoepfe[i].an = false;
      }
    }

    karte.addEventListener('pointerenter', () => {
      messen();
      karte.classList.add('ist-erleuchtet');
    }, { passive: true });

    karte.addEventListener('pointermove', (e) => {
      zeigerX = e.clientX;
      zeigerY = e.clientY;
      if (!geplant) { geplant = true; requestAnimationFrame(malen); }
    }, { passive: true });

    karte.addEventListener('pointerleave', ausmachen, { passive: true });

    // Nach einem Klick steht ein anderer Schritt da, mit anderen Knoepfen.
    // Die 420 ms sind die Zeit, die der Wechsel braucht.
    karte.addEventListener('click', () => setTimeout(() => { if (kasten) messen(); }, 420));

    // Gemessene Kaesten gelten nur fuer diesen Ausschnitt.
    const vergessen = () => { kasten = null; };
    window.addEventListener('scroll', vergessen, { passive: true });
    window.addEventListener('resize', vergessen, { passive: true });
  }

  // ── Das Suchfeld tippt sich Beispiele ───────────────────────────────
  const feld = document.getElementById('brandFinderInput');
  const TIPPEN = 62, LOESCHEN = 32, STEHEN = 1700, PAUSE = 320;
  const BALKEN = '\u258c';
  let uhr = null, beispiele = [], wortNr = 0, stelle = 0, rueckwaerts = false;

  const text = (schluessel) => (window.i18n && window.i18n.t(schluessel)) || '';

  function eigenerPlatzhalter() {
    const p = text('markenstreifen.searchPlaceholder');
    return p && p !== 'markenstreifen.searchPlaceholder' ? p : '';
  }

  function tippenStop() {
    if (uhr) { clearTimeout(uhr); uhr = null; }
  }

  function tippenStart() {
    if (!feld || bitteRuhig.matches || !imBild) return;
    if (document.activeElement === feld || feld.value) return;
    if (!beispiele.length) {
      const roh = text('berater.searchExamples');
      beispiele = roh && roh.indexOf('|') > -1
        ? roh.split('|').map((w) => w.trim()).filter(Boolean)
        : [];
    }
    if (!beispiele.length) return;
    tippenStop();
    schritt();
  }

  function schritt() {
    const wort = beispiele[wortNr % beispiele.length];
    stelle += rueckwaerts ? -1 : 1;
    feld.placeholder = wort.slice(0, stelle) + BALKEN;
    let warten = rueckwaerts ? LOESCHEN : TIPPEN;
    if (!rueckwaerts && stelle >= wort.length) { rueckwaerts = true; warten = STEHEN; }
    else if (rueckwaerts && stelle <= 0) { rueckwaerts = false; wortNr++; warten = PAUSE; }
    uhr = setTimeout(schritt, warten);
  }

  if (feld) {
    // Sobald jemand selbst tippt, gehoert das Feld ihm.
    feld.addEventListener('focus', () => {
      tippenStop();
      feld.placeholder = eigenerPlatzhalter();
    });
    feld.addEventListener('blur', () => {
      // Waehrend des blur-Ereignisses zeigt document.activeElement je nach
      // Browser noch auf das Feld selbst. tippenStart() hielte das fuer
      // "der Besucher schreibt gerade" und bliebe stumm - einen Tick
      // spaeter stimmt die Auskunft.
      setTimeout(() => {
        if (feld.value) return;
        stelle = 0;
        rueckwaerts = false;
        tippenStart();
      }, 0);
    });
    feld.addEventListener('input', () => { if (feld.value) tippenStop(); });

    // Beim Sprachwechsel setzt i18n den Platzhalter neu; danach faengt das
    // Tippen mit den Beispielen der neuen Sprache wieder von vorn an.
    document.addEventListener('i18n:change', () => {
      beispiele = []; wortNr = 0; stelle = 0; rueckwaerts = false;
      tippenStop();
      if (document.activeElement !== feld && !feld.value) setTimeout(tippenStart, 60);
    });

    tippenStart();
  }
})();

// ── SUCHEN, OHNE ZU TIPPEN ──
// Ein Modellname wie "MA 50.R" tippt sich am Handy muehsam, und wer im Labor
// steht, hat selten eine Hand frei. Der Knopf erscheint nur, wenn der Browser
// wirklich zuhoeren kann - sonst bleibt er verborgen, statt ins Leere zu
// fuehren. Gehoert wird in der Sprache, in der die Seite gerade steht.
(function () {
  const knopf = document.querySelector('.brand-finder-mic');
  const feld = document.getElementById('brandFinderInput');
  if (!knopf || !feld) return;

  const Zuhoerer = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Zuhoerer) return;

  const t = (schluessel, ersatz) => {
    const v = window.i18n && window.i18n.t ? window.i18n.t(schluessel) : undefined;
    return v !== undefined && v !== schluessel ? v : ersatz;
  };

  knopf.hidden = false;
  let lauscht = null;

  const sprache = () => (document.documentElement.lang === 'ar' ? 'ar-SY' : 'en-US');

  function aufhoeren() {
    if (lauscht) { try { lauscht.stop(); } catch (e) { /* schon gestoppt */ } }
    lauscht = null;
    knopf.classList.remove('hoert-zu');
  }

  knopf.addEventListener('click', () => {
    if (lauscht) { aufhoeren(); return; }

    const z = new Zuhoerer();
    z.lang = sprache();
    z.interimResults = true;
    z.maxAlternatives = 1;
    z.continuous = false;

    z.onresult = (e) => {
      let text = '';
      for (let i = e.resultIndex; i < e.results.length; i++) text += e.results[i][0].transcript;
      text = text.trim();
      if (!text) return;
      feld.value = text;
      // Die Suche haengt am input-Ereignis; ohne dieses bliebe das Feld stumm.
      feld.dispatchEvent(new Event('input', { bubbles: true }));
      if (e.results[e.results.length - 1].isFinal) {
        aufhoeren();
        feld.focus();
      }
    };
    z.onerror = aufhoeren;
    z.onend = aufhoeren;

    try {
      z.start();
      lauscht = z;
      knopf.classList.add('hoert-zu');
      knopf.setAttribute('aria-label', t('berater.micListening', 'Listening \u2026'));
    } catch (e) {
      aufhoeren();
    }
  });

  // Beim Sprachwechsel soll auch die Beschriftung wieder stimmen.
  document.addEventListener('i18n:change', () => {
    if (!lauscht) return;
    knopf.setAttribute('aria-label', t('berater.micListening', 'Listening \u2026'));
  });

  window.addEventListener('pagehide', aufhoeren);
})();


// ── EINE LAMPE FUER DIE GANZE SEITE ──────────────────────────────────────
// Das Gegenstueck zur Regel .glas-licht im Stylesheet. Hier wird nur
// gerechnet, wo die Lampe steht und wie sie zu jeder sichtbaren Karte liegt;
// wie das aussieht, entscheidet allein das CSS.
//
// Drei Dinge halten das billig:
//   1. Nur Karten, die gerade im Bild sind, werden gerechnet. Der
//      IntersectionObserver fuehrt die Liste.
//   2. Die Mitte jeder Karte wird einmal in Seitenkoordinaten gemessen und
//      beim Rollen nur um scrollY verschoben - kein getBoundingClientRect
//      pro Frame, das waere ein Layout-Durchlauf pro Karte.
//   3. Geschrieben wird nur, was sich wirklich geaendert hat, auf zwei
//      Stellen gerundet. Steht der Zeiger still, laeuft gar nichts.
(function () {
  const AUSWAHL = '.berater, .step-card, .faq-item, .why-card, .testimonial-card,'
                + ' .contact-form, .brand-tile,'
                + ' .bento-kachel';
  const karten = [...document.querySelectorAll(AUSWAHL)];
  if (!karten.length) return;

  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
  const feinerZeiger = window.matchMedia('(pointer: fine)');
  karten.forEach((k) => k.classList.add('glas-licht'));

  const mitten = new Map();   // Karte -> Mitte in Seitenkoordinaten
  const sichtbar = new Set();
  const zuletzt = new WeakMap();

  // Die Lage jeder Karte liefert der IntersectionObserver gleich mit. Selbst
  // messen (getBoundingClientRect) hiess: mitten im Skript die ganze Seite
  // neu setzen lassen - beim Laden zweimal, nach dem Sprachwechsel und nach
  // load, zusammen gut 700 ms auf einem schwachen Handy. Der Beobachter
  // rechnet dagegen mit dem Layout, das der Browser ohnehin fuer das naechste
  // Bild macht. Die Lage ist dabei die vom letzten Bild; ein paar Pixel
  // Abweichung beim schnellen Rollen sieht an einem Schatten niemand.
  const beobachter = new IntersectionObserver((eintraege) => {
    const ox = window.scrollX, oy = window.scrollY;
    eintraege.forEach((e) => {
      const r = e.boundingClientRect;
      if (r.width) mitten.set(e.target, { x: r.left + ox + r.width / 2, y: r.top + oy + r.height / 2,
                                          halb: Math.max(r.width, r.height) / 2 });
      if (e.isIntersecting) sichtbar.add(e.target);
      else sichtbar.delete(e.target);
    });
    anstossen();
  }, { rootMargin: '120px' });

  // Neu beobachten meldet jede Karte sofort wieder - mit frischer Lage.
  function messen() {
    karten.forEach((k) => { beobachter.unobserve(k); beobachter.observe(k); });
  }
  messen();

  // Ruhezustand: Lampe ueber der Mitte des Bildausschnitts. Genau so liest
  // das Auge eine Flaeche ohnehin - Licht von oben.
  let lampeX = innerWidth / 2, lampeY = -innerHeight * 0.12, hatZeiger = false;
  let laeuft = false, offen = true;

  function anstossen() {
    offen = true;
    if (!laeuft) { laeuft = true; requestAnimationFrame(rechnen); }
  }

  // 30 Bilder je Sekunde reichen fuer ein wanderndes Licht vollkommen; der
  // Zeiger selbst bewegt sich langsamer, als 60 Bilder aufloesen koennten.
  const TAKT = 32;
  let zuletztGerechnet = 0;

  function rechnen(jetzt) {
    laeuft = false;
    if (!offen) return;
    if (jetzt - zuletztGerechnet < TAKT) { laeuft = true; requestAnimationFrame(rechnen); return; }
    zuletztGerechnet = jetzt;
    offen = false;
    const ox = window.scrollX, oy = window.scrollY;
    const zielX = lampeX + ox, zielY = lampeY + oy;
    sichtbar.forEach((k) => {
      const m = mitten.get(k);
      if (!m) return;
      let dx = zielX - m.x, dy = zielY - m.y;
      const weg = Math.hypot(dx, dy) || 1;
      dx /= weg; dy /= weg;
      // Naehe zaehlt erst ab etwa einer Kartenbreite und ist bei Beruehrung
      // voll. Ohne diese Daempfung springt der Schatten beim Vorbeiziehen.
      const nah = Math.max(0, Math.min(1, 1 - (weg - m.halb) / 520));
      // Gerundet wird grob mit Absicht. Bei 0.02 bewegt sich der Schatten in
      // Schritten von 0.4px - das sieht niemand, spart aber drei Viertel
      // aller Schreibvorgaenge. Der Winkel wird noch groeber gerundet, weil
      // an ihm ein Verlauf haengt: den muss der Browser jedes Mal neu
      // zeichnen, und das war gemessen der teuerste Posten (52 statt 61
      // Bilder je Sekunde ueber der Markenwand).
      // Karten ausserhalb des Lichtkegels aendern ihr Aussehen kaum noch,
      // also duerfen sie viel grober gerundet werden. Das spart die meisten
      // Neuzeichnungen, denn auf einer Wand aus 46 Kacheln liegen fast alle
      // weit weg. Gemessen auf der Markenwand: 49 -> 58 Bilder je Sekunde.
      const stufe = nah > 0 ? 50 : 7;
      const x = Math.round(dx * stufe) / stufe, y = Math.round(dy * stufe) / stufe;
      const n = Math.round(nah * 50) / 50;
      const w = Math.round(Math.atan2(x, -y) * 57.2958 / 6) * 6;
      const alt = zuletzt.get(k);
      if (alt && alt.x === x && alt.y === y && alt.n === n) return;
      const winkelNeu = !alt || alt.w !== w;
      zuletzt.set(k, { x, y, n, w });
      k.style.setProperty('--lx', x);
      k.style.setProperty('--ly', y);
      k.style.setProperty('--lnah', n);
      // Derselbe Vektor als Winkel, damit Verlaeufe mitdrehen koennen.
      // atan2(x, -y), weil 0deg in CSS nach oben zeigt und im Uhrzeigersinn
      // waechst, y aber nach unten.
      if (winkelNeu) k.style.setProperty('--lw', w + 'deg');
    });
  }

  if (feinerZeiger.matches && !ruhig.matches) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      lampeX = e.clientX; lampeY = e.clientY; hatZeiger = true;
      anstossen();
    }, { passive: true });
    // Verlaesst der Zeiger das Fenster, geht die Lampe zurueck nach oben -
    // sonst bliebe der Schatten in der letzten Richtung stehen.
    addEventListener('pointerleave', () => {
      if (!hatZeiger) return;
      hatZeiger = false;
      lampeX = innerWidth / 2; lampeY = -innerHeight * 0.12;
      anstossen();
    });
  }

  // Auf dem Handy fuehrt die Neigung die Lampe (siehe LICHT, DAS DER
  // NEIGUNG FOLGT). Das Licht fliesst zur tieferen Seite; in Ruhelage steht
  // es etwas unter dem oberen Rand. null heisst: Neigung aus, zurueck nach
  // oben.
  if (!ruhig.matches) {
    addEventListener('madar:neigung', (e) => {
      if (hatZeiger) return;
      const n = e.detail;
      if (n) { lampeX = innerWidth * (0.5 + 0.46 * n.x); lampeY = innerHeight * (0.18 + 0.42 * n.y); }
      else { lampeX = innerWidth / 2; lampeY = -innerHeight * 0.12; }
      anstossen();
    });
  }

  addEventListener('scroll', anstossen, { passive: true });
  addEventListener('resize', () => { mitten.clear(); messen(); anstossen(); }, { passive: true });
  // Bilder und Schriften aendern die Hoehen noch nach dem ersten Messen.
  addEventListener('load', () => { mitten.clear(); messen(); anstossen(); });
  document.addEventListener('i18n:change', () => { mitten.clear(); messen(); anstossen(); });

  anstossen();
})();


// ── DAS TYPENSCHILD AUF DER RUECKSEITE ───────────────────────────────────
// Jede Geraetekarte bekommt hinter ihrem Foto eine zweite Flaeche. Der Inhalt
// steht schon auf der Karte - Marke und Modell -, hier wird nichts erfunden.
//
// Warum im Skript und nicht im Quelltext? Die Karten stehen in 640 Dateien,
// und drei davon baut das Skript selbst (Berater, Namenssuche, Katalog). Eine
// einzige Stelle ist leichter richtig zu halten als 640.
(function () {
  const KARTE = '.mini-item-card';

  function plakette(karte) {
    const bild = karte.querySelector(':scope > img');
    if (!bild || bild.closest('.karten-dreh')) return;
    const marke = (karte.querySelector('.item-brand') || {}).textContent || '';
    const modell = (karte.querySelector('.item-model') || {}).textContent || '';
    // Ohne Modellnummer hat das Schild nichts zu sagen - dann bleibt das
    // Foto, wie es war.
    if (!modell.trim()) return;

    const rahmen = document.createElement('span');
    rahmen.className = 'karten-dreh';
    const flaeche = document.createElement('span');
    flaeche.className = 'karten-dreh-flaeche';
    const vorn = document.createElement('span');
    vorn.className = 'karten-dreh-vorn';
    const hinten = document.createElement('span');
    hinten.className = 'karten-dreh-hinten';
    hinten.setAttribute('aria-hidden', 'true');

    const teil = (klasse, text) => {
      const e = document.createElement('span');
      e.className = klasse;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    if (marke.trim()) hinten.appendChild(teil('plakette-marke', marke.trim()));
    hinten.appendChild(teil('plakette-modell', modell.trim()));
    hinten.appendChild(teil('plakette-linie'));
    hinten.appendChild(teil('plakette-fuss', 'Madar Yara Co.'));

    // Der Knopf steht ausserhalb der drehenden Flaeche, sonst wuerde er
    // mitdrehen und waere nach der Drehung selbst abgewandt.
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'plakette-knopf';
    knopf.setAttribute('data-i18n-aria', 'shared.plateFlip');
    knopf.setAttribute('aria-label', t('shared.plateFlip', 'Show the data plate'));
    knopf.setAttribute('aria-pressed', 'false');
    knopf.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'
      + '<path d="M4 9a8 8 0 0 1 13-5"/><path d="M17 1.5V5.5h-4"/>'
      + '<path d="M20 15a8 8 0 0 1-13 5"/><path d="M7 22.5V18.5h4"/></svg>';

    bild.parentNode.insertBefore(rahmen, bild);
    vorn.appendChild(bild);
    flaeche.appendChild(vorn);
    flaeche.appendChild(hinten);
    rahmen.appendChild(flaeche);
    rahmen.appendChild(knopf);
  }

  // Ein kurzer Weg zur Uebersetzung; window.i18n steht erst nach dem Laden
  // bereit, deshalb der Ersatztext.
  function t(schluessel, ersatz) {
    return (window.i18n && window.i18n.t && window.i18n.t(schluessel)) || ersatz;
  }

  function durchsuchen(wurzel) {
    (wurzel || document).querySelectorAll(KARTE).forEach(plakette);
  }

  durchsuchen();
  document.addEventListener('cards:added', (e) => {
    durchsuchen(e.detail && e.detail.root ? e.detail.root : document);
  });

  function drehen(rahmen, an) {
    rahmen.classList.toggle('ist-gedreht', an);
    const k = rahmen.querySelector('.plakette-knopf');
    if (k) k.setAttribute('aria-pressed', an ? 'true' : 'false');
  }

  // Mit der Maus genuegt das Verweilen auf dem Knopf. Auf einem Finger gibt
  // es das nicht, also schaltet dort der Tipp um.
  document.addEventListener('pointerover', (e) => {
    const k = e.target.closest && e.target.closest('.plakette-knopf');
    if (!k || (e.pointerType && e.pointerType !== 'mouse')) return;
    drehen(k.closest('.karten-dreh'), true);
  });
  document.addEventListener('pointerout', (e) => {
    const k = e.target.closest && e.target.closest('.plakette-knopf');
    if (!k || (e.pointerType && e.pointerType !== 'mouse')) return;
    if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.plakette-knopf') === k) return;
    drehen(k.closest('.karten-dreh'), false);
  });
  document.addEventListener('focusin', (e) => {
    const k = e.target.closest && e.target.closest('.plakette-knopf');
    if (k) drehen(k.closest('.karten-dreh'), true);
  });
  document.addEventListener('focusout', (e) => {
    const k = e.target.closest && e.target.closest('.plakette-knopf');
    if (k) drehen(k.closest('.karten-dreh'), false);
  });

  document.addEventListener('click', (e) => {
    const k = e.target.closest && e.target.closest('.plakette-knopf');
    if (!k) return;
    // Sonst oeffnete derselbe Klick das Detailfenster der Karte.
    e.preventDefault();
    e.stopPropagation();
    const rahmen = k.closest('.karten-dreh');
    drehen(rahmen, !rahmen.classList.contains('ist-gedreht'));
    Ton.spielen('klick');
  });

  // Der Klick auf die Karte fliegt das Foto zum Detailfenster. Diese Zeile
  // laeuft in der Erfassungsphase, also vor dem Flug, und stellt die Flaeche
  // gerade - ein halb gedrehtes Bild vermisst sich falsch.
  document.addEventListener('click', (e) => {
    const karte = e.target.closest && e.target.closest(KARTE);
    if (!karte || (e.target.closest && e.target.closest('.plakette-knopf'))) return;
    const rahmen = karte.querySelector('.karten-dreh');
    if (rahmen) drehen(rahmen, false);
    karte.classList.add('dreht-nicht');
    setTimeout(() => karte.classList.remove('dreht-nicht'), 900);
  }, true);
})();

// ── LEUCHTENDER STAUB ────────────────────────────────────────────────────────
// Feine Teilchen, die langsam steigen und dabei seitlich pendeln - wie Staub
// in einem Lichtstrahl. Drei Entscheidungen haengen daran, dass es nichts
// kosten darf:
//
//   1. Eine Leinwand statt 48 Elementen. Achtundvierzig bewegte Elemente
//      waeren achtundvierzig Ebenen, die der Browser einzeln zusammensetzt;
//      so ist es eine einzige.
//   2. Ein einziges vorgefertigtes Koernchen, das nur noch hingestempelt
//      wird. Je Teilchen und Bild einen Verlauf zu rechnen ist das Teure an
//      solchen Spielereien - das faellt damit weg.
//   3. Keine Ruecksicht auf die Bildpunktdichte: gezeichnet wird in CSS-
//      Punkten. Ein Staubkorn ist ohnehin weich, und auf einem feinen
//      Schirm waere die Flaeche sonst viermal so gross.
(function () {
  const leinwand = document.querySelector('.bg-staub');
  if (!leinwand || !leinwand.getContext) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = leinwand.getContext('2d', { alpha: true });
  let B = 0, H = 0, koerner = [], korn = null, uhr = 0;

  // Ein Koernchen einmal malen: weiche Scheibe in der Farbe des Themas.
  function kornBauen() {
    const farbe = getComputedStyle(leinwand).getPropertyValue('--staub').trim() || '205, 218, 255';
    const k = document.createElement('canvas');
    k.width = k.height = 32;
    const c = k.getContext('2d');
    const v = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    v.addColorStop(0,    'rgba(' + farbe + ', 1)');
    v.addColorStop(0.35, 'rgba(' + farbe + ', 0.55)');
    v.addColorStop(1,    'rgba(' + farbe + ', 0)');
    c.fillStyle = v;
    c.fillRect(0, 0, 32, 32);
    korn = k;
  }

  function streuen() {
    B = leinwand.width  = innerWidth;
    H = leinwand.height = innerHeight;
    // Nach Flaeche, nicht nach fester Zahl: auf einem Handy waeren 48
    // Koerner ein Schneegestoeber, auf einem breiten Schirm zu wenig.
    const zahl = Math.max(14, Math.min(54, Math.round(B * H / 26000)));
    koerner = Array.from({ length: zahl }, () => ({
      x: Math.random() * B,
      y: Math.random() * H,
      r: 1.1 + Math.random() * 2.6,
      steigt: 0.09 + Math.random() * 0.26,   // Punkte je Bild
      weite: 6 + Math.random() * 20,         // wie weit es pendelt
      takt: 0.0004 + Math.random() * 0.0009, // wie schnell es pendelt
      phase: Math.random() * Math.PI * 2,
      deckung: 0.16 + Math.random() * 0.42,
    }));
  }

  function malen() {
    uhr += 33;
    ctx.clearRect(0, 0, B, H);
    for (const k of koerner) {
      k.y -= k.steigt;
      // Oben hinaus und unten wieder herein, an neuer Stelle - sonst
      // zeichnete sich nach einer Weile eine Reihe senkrechter Spuren ab.
      if (k.y < -k.r * 4) { k.y = H + k.r * 4; k.x = Math.random() * B; }
      const x = k.x + Math.sin(uhr * k.takt + k.phase) * k.weite;
      const d = k.r * 4;
      ctx.globalAlpha = k.deckung;
      ctx.drawImage(korn, x - d / 2, k.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  kornBauen();
  streuen();

  // Die Farbe haengt am Thema. Statt sie in jedem Bild nachzuschlagen wird
  // das Koernchen neu gemalt, wenn das Thema umspringt - einmal statt
  // dreissigmal je Sekunde.
  new MutationObserver(kornBauen).observe(document.documentElement,
    { attributes: true, attributeFilter: ['data-theme'] });

  let wartet = null;
  addEventListener('resize', () => {
    clearTimeout(wartet);
    wartet = setTimeout(streuen, 220);
  }, { passive: true });

  runWhileVisible(leinwand, malen);
})();


// ── DAS WASSERLABOR ─────────────────────────────────────────────────────
// Der Besucher waehlt eine Wasserart, die vier Kacheln zeigen die ueblichen
// Messbereiche dazu.
//
// Zu den Zahlen: Das sind Literaturwerte fuer typische Bereiche, keine
// eigenen Messungen und keine Zusicherung. Eine Probe kann jederzeit
// darueber oder darunter liegen - Quelle, Jahreszeit, Temperatur und
// Aufbereitung verschieben alles. Der Hinweis unter dem Raster sagt das
// dem Besucher in beiden Sprachen; ohne ihn waere diese Spielerei
// irrefuehrend, und deshalb bricht das Skript ab, wenn er fehlt.
//
// Die Skalen: pH ist linear (0-14), die drei anderen logarithmisch. Anders
// geht es nicht - zwischen destilliertem Wasser (unter 1 ppm) und Meerwasser
// (35000 ppm) liegen viereinhalb Zehnerpotenzen, linear waere alles ausser
// Meerwasser ein Strich am linken Rand.
(function () {
  const wurzel = document.getElementById('wasserlabor');
  if (!wurzel) return;
  if (!wurzel.querySelector('.wasserlabor-hinweis')) return;

  // Typische Bereiche [von, bis]. Keine eigenen Messungen, sondern
  // Groessenordnungen aus der Literatur zur Wasserqualitaet. Die Temperatur
  // steckt mit drin: Leitfaehigkeit steigt um grob 2 % je Grad, der belegte
  // Referenzwert fuer Meerwasser (Salzgehalt 35) ist 42,9 mS/cm bei 15 °C.
  // Deshalb ist dort ein Bereich angegeben und keine einzelne Zahl.
  const WASSER = {
    destilliert: { farbe: '180, 230, 245', ph: [5.5, 7.0], tds: [0.5, 10],      lf: [0.5, 5],       truebung: [0.02, 0.1] },
    leitung:     { farbe: '110, 200, 235', ph: [6.5, 8.5], tds: [50, 500],      lf: [100, 800],     truebung: [0.1, 1] },
    brunnen:     { farbe: '140, 190, 200', ph: [6.0, 8.5], tds: [100, 1000],    lf: [200, 1500],    truebung: [1, 10] },
    fluss:       { farbe: '120, 165, 140', ph: [6.5, 8.5], tds: [50, 250],      lf: [100, 400],     truebung: [5, 50] },
    meer:        { farbe: '40, 130, 190',  ph: [7.9, 8.3], tds: [33000, 37000], lf: [40000, 55000], truebung: [0.5, 5] },
    becken:      { farbe: '70, 215, 230',  ph: [7.2, 7.8], tds: [500, 2000],    lf: [800, 3000],    truebung: [0.1, 0.5] },
    abwasser:    { farbe: '130, 115, 85',  ph: [6.0, 9.0], tds: [300, 1500],    lf: [500, 2500],    truebung: [30, 200] },
  };

  // Skalenenden - sie muessen zu den Marken im HTML passen.
  const SKALA = {
    ph:       { min: 0,    max: 14,    log: false },
    tds:      { min: 1,    max: 40000, log: true },
    lf:       { min: 1,    max: 60000, log: true },
    truebung: { min: 0.01, max: 1000,  log: true },
  };

  const knoepfe = [...wurzel.querySelectorAll('.wasser-knopf')];
  const fuellung = wurzel.querySelector('.wasser-glas-fuellung');
  const kacheln = new Map();
  for (const k of wurzel.querySelectorAll('.bento-wert')) {
    const p = k.dataset.param;
    if (SKALA[p]) kacheln.set(p, { spanne: k.querySelector('.wert-spanne'), band: k.querySelector('.wert-band') });
  }
  if (!knoepfe.length || !kacheln.size) return;

  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
  let jetzt = 'leitung';
  // Steckt der Messstift im Wasser? Nur dann stehen Zahlen in den Kacheln.
  // Gibt es keinen Stift, gilt er als eingetaucht - dann ist alles wie
  // frueher.
  let drin = true;

  // Wo auf der Skala ein Wert sitzt, als 0 bis 1.
  function stelle(p, v) {
    const s = SKALA[p];
    const x = s.log
      ? (Math.log10(Math.max(v, s.min)) - Math.log10(s.min)) / (Math.log10(s.max) - Math.log10(s.min))
      : (v - s.min) / (s.max - s.min);
    return Math.min(1, Math.max(0, x));
  }

  // Immer so viele Stellen, wie der Wert braucht - 0.02 darf nicht zu 0
  // werden und 35000 nicht zu 35000.0.
  function zahl(v) {
    if (v < 0.1) return v.toFixed(2);
    if (v < 10) return v.toFixed(1);
    if (v < 1000) return String(Math.round(v));
    return Math.round(v).toLocaleString('en-US');
  }

  // Das Zaehlen von alt nach neu. Laeuft nur, solange sich etwas aendert,
  // und gar nicht, wenn weniger Bewegung gewuenscht ist.
  const laufend = new Map();
  function zaehlen(p, vonAlt, bisAlt, vonNeu, bisNeu) {
    const ziel = kacheln.get(p);
    const fertig = () => { ziel.spanne.textContent = zahl(vonNeu) + ' \u2013 ' + zahl(bisNeu); };
    if (laufend.has(p)) { cancelAnimationFrame(laufend.get(p)); laufend.delete(p); }
    if (ruhig.matches || vonAlt == null) { fertig(); return; }

    const start = performance.now(), dauer = 460;
    const schritt = (t) => {
      const a = Math.min(1, (t - start) / dauer);
      const e = 1 - Math.pow(1 - a, 3);          // weich auslaufen
      ziel.spanne.textContent =
        zahl(vonAlt + (vonNeu - vonAlt) * e) + ' \u2013 ' + zahl(bisAlt + (bisNeu - bisAlt) * e);
      if (a < 1) laufend.set(p, requestAnimationFrame(schritt));
      else { laufend.delete(p); fertig(); }
    };
    laufend.set(p, requestAnimationFrame(schritt));
  }

  // Die Zahlen aller vier Kacheln. "vorher" ist die Wasserart, von der aus
  // gezaehlt wird, 'anfang' fuer frisch eingetaucht - dann steigen sie vom
  // Skalenanfang herauf wie bei einem Geraet, das sich einpendelt - oder
  // null fuer sofort.
  let piepTimer = 0;
  function zahlen(vorher) {
    const neu = WASSER[jetzt];
    for (const [p] of kacheln) {
      const [a, b] = neu[p];
      let a0 = null, b0 = null;
      if (vorher === 'anfang') { a0 = SKALA[p].min; b0 = SKALA[p].min; }
      else if (vorher) { [a0, b0] = vorher[p]; }
      zaehlen(p, a0, b0, a, b);
    }
    clearTimeout(piepTimer);
    if (vorher) piepTimer = setTimeout(() => Ton.spielen('piep'), ruhig.matches ? 0 : 470);
  }

  // Ohne Stift im Wasser: ein Strich statt einer Zahl.
  function leeren() {
    clearTimeout(piepTimer);
    for (const [p, ziel] of kacheln) {
      if (laufend.has(p)) { cancelAnimationFrame(laufend.get(p)); laufend.delete(p); }
      ziel.spanne.textContent = '\u2014';
    }
  }

  function zeigen(name, mitZaehlen) {
    const neu = WASSER[name];
    if (!neu) return;
    const alt = WASSER[jetzt];
    jetzt = name;

    for (const [p, ziel] of kacheln) {
      const [a, b] = neu[p];
      const von = stelle(p, a), bis = stelle(p, b);
      // Ein sehr enger Bereich waere sonst unsichtbar duenn.
      const breite = Math.max(bis - von, 0.02);
      ziel.band.style.transform = 'translateX(' + (von * 100).toFixed(2) + '%) scaleX(' + breite.toFixed(4) + ')';
    }
    if (drin) zahlen(mitZaehlen && alt ? alt : null);

    if (fuellung) {
      // Wie truebe das Glas aussieht, kommt aus der Truebung selbst und
      // nicht aus dem Gefuehl: die Mitte des NTU-Bereichs auf der
      // logarithmischen Skala.
      const mitte = Math.sqrt(neu.truebung[0] * neu.truebung[1]);
      fuellung.style.setProperty('--wasser-farbe', neu.farbe);
      fuellung.style.setProperty('--wasser-trueb', stelle('truebung', mitte).toFixed(3));
    }

    for (const k of knoepfe) {
      const an = k.dataset.wasser === name;
      k.classList.toggle('is-aktiv', an);
      k.setAttribute('aria-checked', an ? 'true' : 'false');
      k.tabIndex = an ? 0 : -1;
    }
  }

  // ── Der Messstift ──
  // Ein Taschenmessgeraet, das der Besucher ins Glas zieht. Erst im Wasser
  // erscheinen die Zahlen. Aus dem Ablesen wird so ein Messen - es bleibt
  // aber eine Simulation, und das sagen der Satz unter dem Glas und der
  // Hinweis unter dem Raster.
  //
  // Der Stift steht im Quelltext VOR dem Glaskoerper. Deshalb malt der
  // Browser Wand, Wasser und Glanz des Glases ueber ihn: Was eintaucht,
  // nimmt Farbe und Truebung des Wassers an, ohne zweite Zeichnung. In
  // Abwasser verschwindet die Spitze fast - wie in echtem.
  const sonde = wurzel.querySelector('.wasser-sonde');
  const glas = wurzel.querySelector('.wasser-glas');
  const korpus = wurzel.querySelector('.wasser-glas-korpus');
  const satz = wurzel.querySelector('.wasser-sonde-hinweis');
  let eintauchen = null;

  if (sonde && glas && korpus && fuellung) {
    // Die Fuellung ist 72 % hoch, die Oberflaeche liegt also bei 28 %.
    const SPIEGEL = 0.28;
    const SAETZE = {
      rein: 'Drag the pen into the water to take a reading.',
      drin: 'Simulated reading. Pull the pen out and dip it again to re-measure.',
    };
    let x = 0, y = 0, zug = null, gezogenAm = -1e9, beruehrt = false, vorfuehrung = 0, messTimer = 0;

    sonde.hidden = false;
    if (satz) satz.hidden = false;
    korpus.style.pointerEvents = 'none';

    // Alle Masse relativ zum Glasfeld. Gemessen wird nur bei Bedarf - beim
    // Greifen, beim Loslassen, nach einer Groessenaenderung.
    function orte() {
      const kx = korpus.offsetLeft, ky = korpus.offsetTop, kb = korpus.offsetWidth, kh = korpus.offsetHeight;
      const sb = sonde.offsetWidth, sh = sonde.offsetHeight;
      const rtl = document.documentElement.dir === 'rtl';
      const spiegel = ky + kh * SPIEGEL;
      const platz = rtl ? kx : glas.clientWidth - kx - kb;
      const abstand = Math.max(8, Math.min(26, (platz - sb) * 0.35));
      return {
        kx, ky, kb, kh, sb, sh, spiegel,
        // Drinnen steht der Kragen etwa an der Oberflaeche: die Elektrode ist
        // im Wasser, die Anzeige schaut ueber den Rand.
        innen: { x: kx + kb * (rtl ? 0.36 : 0.64) - sb / 2, y: spiegel + sh * 0.34 - sh },
        aussen: { x: rtl ? kx - sb - abstand : kx + kb + abstand, y: ky + (kh - sh) * 0.45 },
      };
    }

    function setzen(px, py, gleiten) {
      x = px; y = py;
      sonde.classList.toggle('gleitet', !!gleiten && !ruhig.matches);
      sonde.style.transform = 'translate(' + px.toFixed(1) + 'px, ' + py.toFixed(1) + 'px)';
    }

    function platzieren(gleiten) {
      const o = orte();
      setzen(drin ? o.innen.x : o.aussen.x, drin ? o.innen.y : o.aussen.y, gleiten);
    }

    function nass(o, px, py) {
      const sx = px + o.sb / 2, sy = py + o.sh;
      return sx > o.kx + 8 && sx < o.kx + o.kb - 8 && sy > o.spiegel + 4 && sy < o.ky + o.kh + 4;
    }

    function texte() {
      if (!satz) return;
      const k = drin ? 'drin' : 'rein';
      satz.setAttribute('data-i18n', 'wasserlabor.sonde' + (drin ? 'Drin' : 'Rein'));
      satz.innerHTML = (window.i18n && window.i18n.t('wasserlabor.sonde' + (drin ? 'Drin' : 'Rein'))) || SAETZE[k];
    }

    // Ein Ring auf der Oberflaeche und drei Perlen, die von der Spitze
    // aufsteigen. Beides raeumt sich selbst wieder weg.
    function welle(o, px, py) {
      if (ruhig.matches || !fuellung.animate) return;
      const mx = px + o.sb / 2 - o.kx;
      const ring = document.createElement('span');
      ring.className = 'wasser-welle';
      ring.style.left = mx + 'px';
      fuellung.appendChild(ring);
      ring.animate([
        { transform: 'translate(-50%, -50%) scale(0.25)', opacity: 0.9 },
        { transform: 'translate(-50%, -50%) scale(2.4)', opacity: 0 },
      ], { duration: 720, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => ring.remove();

      const tief = Math.max(10, py + o.sh - o.spiegel - 6);
      for (let i = 0; i < 3; i++) {
        const perle = document.createElement('span');
        perle.className = 'wasser-perle';
        perle.style.left = (mx + (i - 1) * 4) + 'px';
        perle.style.top = tief + 'px';
        fuellung.appendChild(perle);
        perle.animate([
          { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
          { transform: 'translate(' + ((i - 1) * 3) + 'px, ' + (-tief * 0.5) + 'px) scale(1)', opacity: 0.85, offset: 0.35 },
          { transform: 'translate(' + ((i - 1) * -2) + 'px, ' + (-tief + 4) + 'px) scale(1.1)', opacity: 0 },
        ], { duration: 900 + i * 160, delay: 80 + i * 130, easing: 'ease-in', fill: 'backwards' })
          .onfinish = () => perle.remove();
      }
    }

    // In den Zustand "im Wasser". verzug: erst messen, wenn die Spitze beim
    // Hineingleiten die Oberflaeche erreicht, nicht schon beim Start.
    function messenAb(o, px, py, verzug) {
      clearTimeout(messTimer);
      const los = () => {
        Ton.spielen('eintauchen');
        welle(o, px, py);
        zahlen('anfang');
      };
      if (verzug) messTimer = setTimeout(los, verzug); else los();
    }

    function hineinZustand() {
      drin = true;
      korpus.classList.add('ist-getaucht');
      sonde.classList.add('ist-drin');
      sonde.setAttribute('aria-pressed', 'true');
      wurzel.classList.remove('sonde-draussen');
      texte();
    }

    function herausZustand() {
      drin = false;
      clearTimeout(messTimer);
      korpus.classList.remove('ist-getaucht');
      sonde.classList.remove('ist-drin');
      sonde.setAttribute('aria-pressed', 'false');
      wurzel.classList.add('sonde-draussen');
      leeren();
      texte();
    }

    eintauchen = function (gleiten) {
      const o = orte();
      if (!drin) {
        hineinZustand();
        messenAb(o, o.innen.x, o.innen.y, gleiten && !ruhig.matches ? 190 : 0);
      }
      setzen(o.innen.x, o.innen.y, gleiten);
    };

    function herausziehen(gleiten) {
      const o = orte();
      if (drin) { herausZustand(); Ton.spielen('auftauchen'); }
      setzen(o.aussen.x, o.aussen.y, gleiten);
    }

    // ── Ziehen mit Maus, Finger oder Stift ──
    sonde.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      beruehrt = true;
      clearTimeout(vorfuehrung);
      const r = glas.getBoundingClientRect();
      zug = { id: e.pointerId, sx: e.clientX, sy: e.clientY, gx: e.clientX - r.left - x, gy: e.clientY - r.top - y,
              o: orte(), bewegt: false };
      try { sonde.setPointerCapture(e.pointerId); } catch (err) { /* schon weg */ }
    });

    sonde.addEventListener('pointermove', (e) => {
      if (!zug || e.pointerId !== zug.id) return;
      if (!zug.bewegt) {
        if (Math.hypot(e.clientX - zug.sx, e.clientY - zug.sy) < 4) return;
        zug.bewegt = true;
        sonde.classList.add('wird-gezogen');
      }
      const o = zug.o, r = glas.getBoundingClientRect();
      // Der Stift bleibt beim Glas: seitlich im Feld, oben hoechstens etwas
      // ueber dem Rand, unten nie durch den Boden.
      const nx = Math.max(-o.sb * 0.4, Math.min(glas.clientWidth - o.sb * 0.6, e.clientX - r.left - zug.gx));
      const ny = Math.max(o.ky - o.sh - 30, Math.min(o.ky + o.kh - o.sh - 4, e.clientY - r.top - zug.gy));
      setzen(nx, ny, false);
      const jetztNass = nass(o, nx, ny);
      if (jetztNass && !drin) { hineinZustand(); messenAb(o, nx, ny, 0); }
      else if (!jetztNass && drin) { herausZustand(); Ton.spielen('auftauchen'); }
    });

    function loslassen(e) {
      if (!zug || e.pointerId !== zug.id) return;
      const { o, bewegt } = zug;
      zug = null;
      sonde.classList.remove('wird-gezogen');
      if (!bewegt) return;
      gezogenAm = performance.now();
      // Nah genug am Glas? Dann hinein. Sonst zurueck an den Platz daneben.
      const sx = x + o.sb / 2, sy = y + o.sh;
      const ueberGlas = sx > o.kx - 6 && sx < o.kx + o.kb + 6 && sy > o.ky - 34;
      if (drin || ueberGlas) eintauchen(true); else herausziehen(true);
    }
    sonde.addEventListener('pointerup', loslassen);
    sonde.addEventListener('pointercancel', loslassen);

    // Klick, Enter oder Leertaste: hinein oder heraus.
    sonde.addEventListener('click', () => {
      // Der Klick, den die Maus nach dem Ziehen noch schickt, ist kein Klick.
      if (performance.now() - gezogenAm < 400) return;
      beruehrt = true;
      clearTimeout(vorfuehrung);
      if (drin) herausziehen(true); else eintauchen(true);
    });

    // Kommt das Glas ins Bild und hat noch niemand den Stift beruehrt,
    // taucht er einmal von selbst ein. So sieht jeder, was passiert - und
    // dass er ihn selbst bewegen kann. Solange er schwebt, wippt er leicht.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((eintraege) => {
        for (const e of eintraege) {
          sonde.classList.toggle('im-bild', e.isIntersecting);
          clearTimeout(vorfuehrung);
          if (e.isIntersecting && !beruehrt && !drin) {
            vorfuehrung = setTimeout(() => { if (!beruehrt && !drin) eintauchen(true); }, 1100);
          }
        }
      }, { threshold: 0.6 }).observe(glas);
    }

    if (window.ResizeObserver) {
      new ResizeObserver(() => { if (!zug) platzieren(sonde.classList.contains('gleitet')); }).observe(glas);
    }
    document.addEventListener('i18n:change', () => { if (!zug) platzieren(false); texte(); });

    // Wer weniger Bewegung wuenscht, bekommt die Zahlen sofort und den
    // Stift schon im Wasser; bewegen kann er ihn trotzdem.
    if (ruhig.matches) { hineinZustand(); }
    else { drin = false; korpus.classList.remove('ist-getaucht'); wurzel.classList.add('sonde-draussen'); texte(); }
  }

  for (const k of knoepfe) {
    k.addEventListener('click', () => {
      Ton.spielen('klick');
      zeigen(k.dataset.wasser, true);
      // Wer eine Wasserart waehlt, will sie messen: der Stift geht hinein.
      if (!drin && eintauchen) eintauchen(true);
    });
  }

  // Eine Radiogruppe wird mit den Pfeiltasten bedient, nicht mit Tab.
  wurzel.querySelector('.wasser-wahl').addEventListener('keydown', (e) => {
    const richtung = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!richtung) return;
    e.preventDefault();
    const i = knoepfe.findIndex((k) => k.dataset.wasser === jetzt);
    // Auf Arabisch laeuft die Zeile andersherum, also auch die Pfeile.
    const rtl = document.documentElement.getAttribute('dir') === 'rtl';
    const dreh = (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && rtl ? -richtung : richtung;
    const naechste = knoepfe[(i + dreh + knoepfe.length) % knoepfe.length];
    Ton.spielen('klick');
    zeigen(naechste.dataset.wasser, true);
    if (!drin && eintauchen) eintauchen(true);
    naechste.focus();
  });

  zeigen('leitung', false);
  if (!drin) leeren();
})();
