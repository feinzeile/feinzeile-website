/* Feinzeile Lesbarkeits-Check. Läuft vollständig im Browser: keine Netzwerkanfragen,
   keine Speicherung (kein localStorage, keine Cookies). Heuristiken, keine Rechtschreibprüfung. */
(function (root) {
  'use strict';

  var LANG_SATZ = 25;      // Wörter pro Satz: ab hier "lang"
  var SEHR_LANG = 35;
  var ABK = ['z', 'b', 'd', 'h', 'u', 'a', 'o', 'ä', 'bzw', 'usw', 'ca', 'nr', 'dr', 'vgl', 'etc', 'evtl', 'ggf',
    'inkl', 'zzgl', 'max', 'min', 'mio', 'mrd', 'tel', 'str', 'sog', 'bzgl', 'ggü', 'prof', 'ev', 'abs', 'art', 'geb', 'ev'];

  var FUELL = ['eigentlich', 'halt', 'eben', 'mal', 'ziemlich', 'irgendwie', 'sozusagen', 'quasi', 'einfach',
    'wirklich', 'sehr', 'relativ', 'durchaus', 'gewissermaßen', 'praktisch', 'grundsätzlich', 'natürlich',
    'selbstverständlich', 'offensichtlich', 'bekanntlich', 'schlicht', 'vielleicht', 'übrigens', 'jedenfalls',
    'letztlich', 'tatsächlich', 'etwas', 'bisschen', 'überaus', 'äußerst', 'schon', 'eh', 'ohnehin', 'allerdings',
    'immerhin', 'gewiss', 'sicherlich', 'wohl', 'förmlich', 'komplett', 'absolut', 'extrem', 'total', 'recht'];
  var FUELL_SET = {};
  FUELL.forEach(function (w) { FUELL_SET[w] = true; });

  var WERDEN = /^(wird|werden|wurde|wurden|wirst|werdet|würde|würden|würdest|worden)$/;
  var PARTIZIP = /^(ge\p{L}{2,}(t|en)|\p{L}{3,}iert|\p{L}+(ge)\p{L}{2,}(t|en)|(ab|an|auf|aus|bei|ein|mit|nach|vor|zu|um|her|hin)ge\p{L}{2,}(t|en))$/u;

  function woerter(text) {
    return text.match(/[\p{L}][\p{L}'’-]*/gu) || [];
  }

  // Silben nach Vokalgruppen; Diphthonge zählen als eine Silbe. Näherung, für Flesch ausreichend.
  function silben(wort) {
    var w = wort.toLowerCase().replace(/[^a-zäöüßéèà]/g, '');
    if (!w) return 0;
    var m = w.match(/(ei|ai|au|eu|äu|ie|ey|ay|oi|[aeiouäöüyéèà])+/g);
    var n = 0;
    if (m) m.forEach(function (g) { n += g.length > 3 ? 2 : 1; });
    return Math.max(1, n);
  }

  function saetze(text) {
    var t = text.replace(/\r\n?/g, '\n');
    // Abkürzungen und Zahlen schützen
    t = t.replace(/\b(\p{L}{1,4})\.(?=\s|$)/gu, function (m, a) {
      return ABK.indexOf(a.toLowerCase()) >= 0 ? a + '\u0001' : m;
    });
    t = t.replace(/(\d)\.(?=\d)/g, '$1\u0001');
    // Ordinalzahl vor Monatsnamen ("am 5. Dezember") ist keine Satzgrenze
    t = t.replace(/(\d)\.(?=\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b)/g, '$1\u0001');
    t = t.replace(/(\d)\.(?=\s+\p{Ll})/gu, '$1\u0001');
    var out = [];
    var buf = '';
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      buf += c;
      if (c === '\n' && t[i + 1] === '\n') { push(); continue; }
      if (/[.!?…]/.test(c)) {
        // Satzzeichen-Folge und schließende Anführungszeichen mitnehmen
        while (i + 1 < t.length && /[.!?…"“”»«')\]]/.test(t[i + 1])) { buf += t[++i]; }
        var rest = t.slice(i + 1);
        if (/^\s*$/.test(rest) || /^\s+[\p{Lu}\d"„“»«(\[]/u.test(rest) || /^\n/.test(rest)) push();
      }
    }
    push();
    function push() {
      var s = buf.replace(/\u0001/g, '.').trim();
      buf = '';
      if (s && woerter(s).length > 0) out.push(s);
    }
    return out;
  }

  function istPassiv(satz) {
    var ws = woerter(satz).map(function (w) { return w.toLowerCase(); });
    var hatWerden = ws.some(function (w) { return WERDEN.test(w); });
    if (!hatWerden) return false;
    if (ws.indexOf('worden') >= 0) return true;
    return ws.some(function (w) { return PARTIZIP.test(w) && !/^(gegen|gegeben|gelegen|geben|gehen|gehört)$/.test(w) && w.length > 5; });
  }

  function fuellwoerter(satz) {
    return woerter(satz).filter(function (w) { return FUELL_SET[w.toLowerCase()]; });
  }

  function bewertung(f) {
    if (f >= 90) return { text: 'sehr leicht', hinweis: 'Für fast alle sofort verständlich.' };
    if (f >= 80) return { text: 'leicht', hinweis: 'Gut lesbar, auch beim schnellen Überfliegen.' };
    if (f >= 70) return { text: 'ziemlich leicht', hinweis: 'Gut geeignet für Webseiten und Anzeigen.' };
    if (f >= 60) return { text: 'mittelschwer', hinweis: 'Normale Lesbarkeit, etwa wie eine Tageszeitung.' };
    if (f >= 50) return { text: 'ziemlich schwer', hinweis: 'Fordert Konzentration. Kürzere Sätze helfen.' };
    if (f >= 30) return { text: 'schwer', hinweis: 'Für Fachpublikum. Für Webtexte meist zu sperrig.' };
    return { text: 'sehr schwer', hinweis: 'Sehr anspruchsvoll, etwa Gesetzes- oder Wissenschaftstext.' };
  }

  function analysiere(text) {
    var ss = saetze(text);
    var details = ss.map(function (s) {
      var ws = woerter(s);
      return {
        satz: s,
        woerter: ws.length,
        silben: ws.reduce(function (a, w) { return a + silben(w); }, 0),
        passiv: istPassiv(s),
        fuell: fuellwoerter(s)
      };
    });
    var w = details.reduce(function (a, d) { return a + d.woerter; }, 0);
    var sb = details.reduce(function (a, d) { return a + d.silben; }, 0);
    var res = { saetze: details.length, woerter: w, silben: sb, details: details };
    if (!w || !details.length) { res.leer = true; return res; }
    res.asl = w / details.length;
    res.asw = sb / w;
    // Flesch-Reading-Ease nach Toni Amstad (1978), deutsche Formel
    res.flesch = Math.max(0, Math.min(100, 180 - res.asl - 58.5 * res.asw));
    res.bew = bewertung(res.flesch);
    res.lang = details.filter(function (d) { return d.woerter > LANG_SATZ; });
    res.passiv = details.filter(function (d) { return d.passiv; });
    res.fuellAnzahl = details.reduce(function (a, d) { return a + d.fuell.length; }, 0);
    res.lesezeitMin = w / 200;
    return res;
  }

  var api = { analysiere: analysiere, saetze: saetze, silben: silben, istPassiv: istPassiv, woerter: woerter, LANG_SATZ: LANG_SATZ, SEHR_LANG: SEHR_LANG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lesbarkeit = api;
})(typeof window !== 'undefined' ? window : globalThis);

// ---- Oberfläche (nur im Browser) ----
(function () {
  if (typeof document === 'undefined') return;
  var L = window.Lesbarkeit;
  var feld = document.getElementById('lb-text');
  if (!feld) return;
  var erg = document.getElementById('lb-ergebnis');
  var zaehler = document.getElementById('lb-zaehler');
  var MAX = 50000;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function fmt(n, d) { return n.toLocaleString('de-DE', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }

  function kachel(wert, label) {
    var k = el('div', 'lb-kachel');
    k.appendChild(el('strong', null, wert));
    k.appendChild(el('span', null, label));
    return k;
  }

  function markiere(satz, fuell) {
    var p = el('p', 'lb-satz');
    if (!fuell.length) { p.textContent = satz; return p; }
    var set = {};
    fuell.forEach(function (f) { set[f.toLowerCase()] = true; });
    var re = /[\p{L}][\p{L}'’-]*|[^\p{L}]+/gu, m;
    while ((m = re.exec(satz))) {
      if (set[m[0].toLowerCase()]) { var mk = el('mark', null, m[0]); p.appendChild(mk); }
      else p.appendChild(document.createTextNode(m[0]));
    }
    return p;
  }

  function liste(titel, items, leerText, render) {
    var box = el('section', 'lb-block');
    box.appendChild(el('h3', null, titel));
    if (!items.length) { box.appendChild(el('p', 'lb-ok', leerText)); return box; }
    var ul = el('ul', 'lb-liste');
    items.slice(0, 8).forEach(function (d) {
      var li = el('li');
      render(li, d);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (items.length > 8) box.appendChild(el('p', 'lb-mehr', '… und ' + (items.length - 8) + ' weitere.'));
    return box;
  }

  function zeige() {
    var text = feld.value;
    if (text.length > MAX) { text = text.slice(0, MAX); }
    zaehler.textContent = fmt(L.woerter(text).length) + ' Wörter';
    erg.textContent = '';
    var r = L.analysiere(text);
    if (r.leer) {
      erg.appendChild(el('p', 'lb-leer', 'Fügen Sie oben einen deutschen Text ein. Die Auswertung erscheint sofort.'));
      return;
    }
    erg.setAttribute('aria-busy', 'false');
    var kopf = el('div', 'lb-kopf');
    var skala = el('div', 'lb-flesch');
    skala.appendChild(el('strong', null, fmt(r.flesch, 0)));
    skala.appendChild(el('span', null, 'Flesch-Index (deutsch), ' + r.bew.text));
    kopf.appendChild(skala);
    kopf.appendChild(el('p', 'lb-deutung', r.bew.hinweis + ' Skala: 0 = sehr schwer, 100 = sehr leicht. Für Webtexte sind etwa 60 bis 80 gut.'));
    erg.appendChild(kopf);

    var grid = el('div', 'lb-grid');
    grid.appendChild(kachel(fmt(r.woerter), 'Wörter'));
    grid.appendChild(kachel(fmt(r.saetze), 'Sätze'));
    grid.appendChild(kachel(fmt(r.asl, 1), 'Wörter pro Satz im Schnitt'));
    grid.appendChild(kachel(fmt(r.asw, 2), 'Silben pro Wort im Schnitt'));
    grid.appendChild(kachel(fmt(r.lang.length), 'lange Sätze (über ' + L.LANG_SATZ + ' Wörter)'));
    grid.appendChild(kachel(fmt(r.passiv.length), 'Sätze mit möglichem Passiv'));
    grid.appendChild(kachel(fmt(r.fuellAnzahl), 'mögliche Füllwörter'));
    grid.appendChild(kachel(r.lesezeitMin < 1 ? 'unter 1 Min.' : fmt(r.lesezeitMin, 1) + ' Min.', 'Lesezeit (ca. 200 Wörter/Min.)'));
    erg.appendChild(grid);

    erg.appendChild(liste('Lange Sätze', r.lang, 'Keine Sätze über ' + L.LANG_SATZ + ' Wörter. Gut.', function (li, d) {
      li.appendChild(el('span', 'lb-tag' + (d.woerter > L.SEHR_LANG ? ' lb-tag-rot' : ''), d.woerter + ' Wörter'));
      li.appendChild(markiere(d.satz, []));
    }));
    erg.appendChild(liste('Mögliches Passiv', r.passiv, 'Kein Passiv gefunden.', function (li, d) {
      li.appendChild(el('span', 'lb-tag', 'Passiv?'));
      li.appendChild(markiere(d.satz, []));
    }));
    var mitFuell = r.details.filter(function (d) { return d.fuell.length; });
    erg.appendChild(liste('Mögliche Füllwörter (markiert)', mitFuell, 'Keine typischen Füllwörter gefunden.', function (li, d) {
      li.appendChild(markiere(d.satz, d.fuell));
    }));
    erg.appendChild(el('p', 'lb-hinweis', 'Hinweis: Die Auswertung arbeitet mit Faustregeln. Silben, Passiv und Füllwörter werden geschätzt, die Treffer sind Hinweise und keine Fehler. Rechtschreibung und Grammatik prüft dieses Werkzeug nicht.'));
  }

  var timer;
  feld.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(zeige, 150); });
  var leer = document.getElementById('lb-leeren');
  if (leer) leer.addEventListener('click', function () { feld.value = ''; zeige(); feld.focus(); });
  var bsp = document.getElementById('lb-beispiel');
  if (bsp) bsp.addEventListener('click', function () {
    feld.value = 'Die Überarbeitung des Konzeptes wurde von unserem Team im Rahmen einer umfassenden Analyse der bestehenden Prozesse, die sich über mehrere Monate erstreckt hat und von verschiedenen Abteilungen begleitet worden ist, eigentlich ziemlich gründlich durchgeführt. Das Ergebnis ist klar. Wir schreiben kürzer. Das liest sich besser!';
    zeige();
  });
  zeige();
})();
