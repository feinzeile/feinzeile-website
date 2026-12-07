/* Feinzeile Anschreiben-Check. Läuft vollständig im Browser: keine Netzwerkanfragen,
   keine Speicherung (kein localStorage, keine Cookies). Faustregeln, keine Rechtschreibprüfung. */
(function (root) {
  'use strict';

  var LANG_SATZ = 25, SEHR_LANG = 35;
  var MIN_W = 150, GUT_MIN = 200, GUT_MAX = 350, MAX_W = 400;
  var ABK = ['z', 'b', 'd', 'h', 'u', 'a', 'o', 'bzw', 'usw', 'ca', 'nr', 'dr', 'vgl', 'etc', 'evtl', 'ggf',
    'inkl', 'zzgl', 'max', 'min', 'mio', 'tel', 'str', 'sog', 'bzgl', 'prof', 'abs', 'art', 'geb'];

  // Typische Bewerbungs-Floskeln (Kleinschreibung, Teilstring-Suche im normalisierten Text)
  var FLOSKELN = [
    ['hiermit bewerbe ich mich', 'Einstieg mit „Hiermit bewerbe ich mich“: Das steht schon in der Betreffzeile. Beginnen Sie mit einem konkreten Bezug.'],
    ['mit großem interesse', '„Mit großem Interesse“ wirkt austauschbar. Nennen Sie lieber, was genau Sie anspricht.'],
    ['mit großer freude', '„Mit großer Freude“ sagt wenig. Zeigen Sie die Freude an einer konkreten Aufgabe.'],
    ['habe ich mit interesse', 'Formel „habe ich mit Interesse gelesen“: Beginnen Sie besser mit Ihrem Beitrag für die Stelle.'],
    ['wie ich ihrer stellenanzeige entnehmen konnte', 'Der Hinweis auf die Anzeige ist überflüssig. Gehen Sie direkt zum Inhalt.'],
    ['ich bin teamfähig', '„teamfähig“ ist eine Behauptung. Ein kurzes Beispiel überzeugt mehr.'],
    ['teamfähig', '„teamfähig“ ist eine Behauptung. Ein kurzes Beispiel überzeugt mehr.'],
    ['belastbar', '„belastbar“ ist eine Selbstzuschreibung. Belegen Sie sie mit einer konkreten Situation.'],
    ['flexibel', '„flexibel“ ist eine Selbstzuschreibung. Ein Beispiel wirkt stärker.'],
    ['motiviert und engagiert', '„motiviert und engagiert“ ist eine Standardformel ohne Beleg.'],
    ['hohe motivation', '„hohe Motivation“ lässt sich nur durch Taten zeigen. Nennen Sie ein Beispiel.'],
    ['meine stärken liegen', 'Stärken lieber an Beispielen zeigen als aufzählen.'],
    ['ich bin davon überzeugt', '„Ich bin davon überzeugt“ schwächt die Aussage eher. Sagen Sie direkt, was Sie einbringen.'],
    ['ich bin mir sicher, dass', '„Ich bin mir sicher, dass“ ist eine Floskel. Begründen Sie stattdessen.'],
    ['über eine einladung', 'Standardschluss „Über eine Einladung freue ich mich“: ein konkreter Gesprächsvorschlag wirkt aktiver.'],
    ['freue ich mich sehr', 'Der Schluss „freue ich mich sehr“ ist Standard. Ein konkreter Gesprächsvorschlag wirkt aktiver.'],
    ['in einem persönlichen gespräch überzeugen', '„in einem persönlichen Gespräch überzeugen“ ist eine häufige Schlussformel.'],
    ['dynamisches team', '„dynamisches Team“ ist eine Anzeigenfloskel. Nennen Sie, was Sie am Team konkret reizt.'],
    ['spannende aufgabe', '„spannende Aufgabe“ bleibt vage. Benennen Sie, was an der Aufgabe spannend ist.'],
    ['spannende herausforderung', '„spannende Herausforderung“ bleibt vage. Benennen Sie die Herausforderung.'],
    ['neue herausforderung', '„neue Herausforderung“ ist eine Standardformel. Begründen Sie Ihren Wechselwunsch konkret.'],
    ['verantwortungsbewusst', '„verantwortungsbewusst“ ist eine Selbstzuschreibung. Zeigen Sie es an einem Beispiel.'],
    ['zuverlässig und', '„zuverlässig“ als Eigenlob wirkt beliebig. Ein Beispiel zeigt es besser.'],
    ['ich bringe mit', 'Aufzählungen mit „Ich bringe mit“ lesen sich wie eine Liste. Verbinden Sie sie mit einem Beispiel.'],
    ['ich verfüge über', '„Ich verfüge über“ klingt steif. Besser: „Ich habe …“ oder „Ich kenne …“.'],
    ['hohes maß an', '„hohes Maß an“ ist Amtsdeutsch. Kürzer: „viel“ oder gleich ein Beispiel.'],
    ['im rahmen meiner', '„Im Rahmen meiner …“ ist umständlich. Sagen Sie direkt, was Sie getan haben.'],
    ['ich würde mich freuen', 'Konjunktiv „Ich würde mich freuen“ wirkt zaghaft. „Ich freue mich auf …“ ist direkter.'],
    ['ich denke, dass ich', '„Ich denke, dass ich“ schwächt Ihre Aussage. Streichen Sie es.'],
    ['ich glaube, dass ich', '„Ich glaube, dass ich“ schwächt Ihre Aussage. Streichen Sie es.']
  ];

  var WERDEN = /^(wird|werden|wurde|wurden|wirst|werdet|würde|würden|würdest|worden)$/;
  var PARTIZIP = /^(ge\p{L}{2,}(t|en)|\p{L}{3,}iert|\p{L}+(ge)\p{L}{2,}(t|en)|(ab|an|auf|aus|bei|ein|mit|nach|vor|zu|um|her|hin)ge\p{L}{2,}(t|en)|(er|ver|be|ent|zer|emp)\p{L}{3,}t)$/u;

  function woerter(text) { return text.match(/[\p{L}][\p{L}'’-]*/gu) || []; }

  function saetze(text) {
    var t = text.replace(/\r\n?/g, '\n');
    t = t.replace(/\b(\p{L}{1,4})\.(?=\s|$)/gu, function (m, a) {
      return ABK.indexOf(a.toLowerCase()) >= 0 ? a + '\u0001' : m;
    });
    t = t.replace(/(\d)\.(?=\d)/g, '$1\u0001');
    t = t.replace(/(\d)\.(?=\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b)/g, '$1\u0001');
    t = t.replace(/(\d)\.(?=\s+\p{Ll})/gu, '$1\u0001');
    var out = [], buf = '';
    function push() {
      var s = buf.replace(/\u0001/g, '.').trim();
      buf = '';
      if (s && woerter(s).length > 0) out.push(s);
    }
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      buf += c;
      if (c === '\n' && t[i + 1] === '\n') { push(); continue; }
      if (/[.!?…]/.test(c)) {
        while (i + 1 < t.length && /[.!?…"“”»«')\]]/.test(t[i + 1])) { buf += t[++i]; }
        var rest = t.slice(i + 1);
        if (/^\s*$/.test(rest) || /^\s+[\p{Lu}\d"„“»«(\[]/u.test(rest) || /^\n/.test(rest)) push();
      }
    }
    push();
    return out;
  }

  function istPassiv(satz) {
    var ws = woerter(satz).map(function (w) { return w.toLowerCase(); });
    if (!ws.some(function (w) { return WERDEN.test(w); })) return false;
    if (ws.indexOf('worden') >= 0) return true;
    return ws.some(function (w) { return PARTIZIP.test(w) && !/^(gegen|gegeben|gelegen|geben|gehen|gehört)$/.test(w) && w.length > 5; });
  }

  // Anrede: erste nicht leere Zeile(n) mit "Sehr geehrte...", "Liebe...", "Guten Tag", "Hallo"
  function anrede(text) {
    var zeilen = text.split(/\n/).map(function (z) { return z.trim(); }).filter(Boolean);
    var re = /^(sehr geehrte[r]?\b|liebe[r]?\b|guten (tag|morgen)\b|hallo\b|hi\b|moin\b|guten abend\b)/i;
    var z = null;
    for (var i = 0; i < Math.min(zeilen.length, 8); i++) if (re.test(zeilen[i])) { z = zeilen[i]; break; }
    if (!z) return { vorhanden: false };
    var allg = /sehr geehrte damen und herren|sehr geehrte[r]? damen/i.test(z) || /^(hallo|hi|moin)\b/i.test(z) && false;
    var namentlich = /sehr geehrte[r]?\s+(frau|herr|herrn)\s+\p{Lu}/iu.test(z) || /^(liebe[r]?|hallo|guten (tag|morgen))\s+(frau|herr)?\s*\p{Lu}\p{L}+/iu.test(z) && !/damen und herren/i.test(z);
    return { vorhanden: true, text: z, allgemein: allg, namentlich: namentlich };
  }

  function gruss(text) {
    var zeilen = text.split(/\n/).map(function (z) { return z.trim(); }).filter(Boolean);
    var letzte = zeilen.slice(-6).join(' ');
    var re = /(mit freundlichen gr(ü|u|ue)(ß|ss)en|freundliche gr(ü|u|ue)(ß|ss)e|viele gr(ü|u|ue)(ß|ss)e|beste gr(ü|u|ue)(ß|ss)e|herzliche gr(ü|u|ue)(ß|ss)e|mit besten gr(ü|u|ue)(ß|ss)en|mit freundlichem gru(ß|ss)|hochachtungsvoll|mfg)/i;
    var m = letzte.match(re);
    if (!m) return { vorhanden: false };
    var mfg = /^mfg$/i.test(m[0]);
    var hoch = /hochachtungsvoll/i.test(m[0]);
    // Name nach dem Gruß: mindestens ein weiteres Wort nach der Grußformel
    var nach = letzte.slice(letzte.toLowerCase().indexOf(m[0].toLowerCase()) + m[0].length).trim();
    return { vorhanden: true, text: m[0], abgekuerzt: mfg, veraltet: hoch, name: woerter(nach).length > 0 };
  }

  function floskeln(text) {
    var t = text.toLowerCase().replace(/\s+/g, ' ');
    var gefunden = [], gesehen = {};
    FLOSKELN.forEach(function (f) {
      if (t.indexOf(f[0]) >= 0 && !gesehen[f[1]]) { gesehen[f[1]] = true; gefunden.push({ treffer: f[0], hinweis: f[1] }); }
    });
    return gefunden;
  }

  // Sätze, die mit "Ich" beginnen
  function ichAnfaenge(ss) {
    return ss.filter(function (s) { return /^ich\b/i.test(s.replace(/^[^\p{L}]+/u, '')); });
  }

  function laenge(w) {
    if (w < MIN_W) return { stufe: 'warn', text: 'Eher kurz (' + w + ' Wörter). Ein Anschreiben hat meist 200 bis 350 Wörter, also etwa eine Seite.' };
    if (w < GUT_MIN) return { stufe: 'ok', text: 'Kompakt (' + w + ' Wörter). Das ist in Ordnung, wenn alle wichtigen Punkte drinstehen.' };
    if (w <= GUT_MAX) return { stufe: 'ok', text: 'Gute Länge (' + w + ' Wörter), passt auf eine Seite.' };
    if (w <= MAX_W) return { stufe: 'warn', text: 'Eher lang (' + w + ' Wörter). Prüfen Sie, ob alles auf eine Seite passt und ob Sie kürzen können.' };
    return { stufe: 'rot', text: 'Zu lang (' + w + ' Wörter). Mehr als eine Seite wird oft nicht vollständig gelesen. Kürzen Sie auf das Wesentliche.' };
  }

  function analysiere(text) {
    var ss = saetze(text);
    var details = ss.map(function (s) {
      return { satz: s, woerter: woerter(s).length, passiv: istPassiv(s) };
    });
    var w = details.reduce(function (a, d) { return a + d.woerter; }, 0);
    var res = { saetze: details.length, woerter: w, details: details };
    if (!w || !details.length) { res.leer = true; return res; }
    res.asl = w / details.length;
    res.laenge = laenge(w);
    res.lang = details.filter(function (d) { return d.woerter > LANG_SATZ; });
    res.passiv = details.filter(function (d) { return d.passiv; });
    res.floskeln = floskeln(text);
    res.anrede = anrede(text);
    res.gruss = gruss(text);
    res.ich = ichAnfaenge(ss);
    return res;
  }

  var api = { analysiere: analysiere, saetze: saetze, woerter: woerter, istPassiv: istPassiv, anrede: anrede, gruss: gruss,
    floskeln: floskeln, laenge: laenge, LANG_SATZ: LANG_SATZ, SEHR_LANG: SEHR_LANG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Anschreiben = api;
})(typeof window !== 'undefined' ? window : globalThis);

// ---- Oberfläche (nur im Browser) ----
(function () {
  if (typeof document === 'undefined') return;
  var A = window.Anschreiben;
  var feld = document.getElementById('lb-text');
  if (!feld) return;
  var erg = document.getElementById('lb-ergebnis');
  var zaehler = document.getElementById('lb-zaehler');
  var MAX = 20000;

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
  function zeile(stufe, titel, text) {
    var li = el('li', 'ac-' + stufe);
    li.appendChild(el('span', 'lb-tag' + (stufe === 'rot' ? ' lb-tag-rot' : ''), stufe === 'ok' ? 'passt' : (stufe === 'rot' ? 'prüfen' : 'Hinweis')));
    li.appendChild(el('strong', 'ac-titel', ' ' + titel));
    li.appendChild(el('p', 'ac-text', text));
    return li;
  }
  function satzListe(titel, items, leerText, tag) {
    var box = el('section', 'lb-block');
    box.appendChild(el('h3', null, titel));
    if (!items.length) { box.appendChild(el('p', 'lb-ok', leerText)); return box; }
    var ul = el('ul', 'lb-liste');
    items.slice(0, 6).forEach(function (d) {
      var li = el('li');
      li.appendChild(el('span', 'lb-tag' + (d.woerter > A.SEHR_LANG && tag === 'lang' ? ' lb-tag-rot' : ''), tag === 'lang' ? d.woerter + ' Wörter' : 'Passiv?'));
      li.appendChild(el('p', 'lb-satz', d.satz));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (items.length > 6) box.appendChild(el('p', 'lb-mehr', '… und ' + (items.length - 6) + ' weitere.'));
    return box;
  }

  function zeige() {
    var text = feld.value;
    if (text.length > MAX) text = text.slice(0, MAX);
    zaehler.textContent = fmt(A.woerter(text).length) + ' Wörter';
    erg.textContent = '';
    var r = A.analysiere(text);
    if (r.leer) {
      erg.appendChild(el('p', 'lb-leer', 'Fügen Sie oben Ihr Anschreiben ein. Die Auswertung erscheint sofort.'));
      return;
    }

    var grid = el('div', 'lb-grid');
    grid.appendChild(kachel(fmt(r.woerter), 'Wörter'));
    grid.appendChild(kachel(fmt(r.saetze), 'Sätze'));
    grid.appendChild(kachel(fmt(r.asl, 1), 'Wörter pro Satz im Schnitt'));
    grid.appendChild(kachel(fmt(r.floskeln.length), 'Floskeln gefunden'));
    erg.appendChild(grid);

    var box = el('section', 'lb-block');
    box.appendChild(el('h3', null, 'Ihre Checkliste'));
    var ul = el('ul', 'ac-checks');

    ul.appendChild(zeile(r.laenge.stufe, 'Länge', r.laenge.text));

    var a = r.anrede;
    if (!a.vorhanden) ul.appendChild(zeile('rot', 'Anrede', 'Keine Anrede gefunden (z. B. „Sehr geehrte Frau Beispiel,“). Ohne Anrede wirkt ein Anschreiben abrupt.'));
    else if (a.allgemein) ul.appendChild(zeile('warn', 'Anrede', 'Allgemeine Anrede „' + a.text + '“. Wenn möglich, sprechen Sie eine Person mit Namen an. Der Name steht oft in der Anzeige oder lässt sich per Anruf klären.'));
    else ul.appendChild(zeile('ok', 'Anrede', 'Anrede gefunden: „' + a.text + '“.'));

    var g = r.gruss;
    if (!g.vorhanden) ul.appendChild(zeile('rot', 'Grußformel', 'Keine Grußformel am Ende gefunden (z. B. „Mit freundlichen Grüßen“ und darunter Ihr Name).'));
    else if (g.abgekuerzt) ul.appendChild(zeile('warn', 'Grußformel', '„MfG“ ist abgekürzt und wirkt in Bewerbungen zu lässig. Schreiben Sie „Mit freundlichen Grüßen“ aus.'));
    else if (g.veraltet) ul.appendChild(zeile('warn', 'Grußformel', '„Hochachtungsvoll“ wirkt heute altmodisch. „Mit freundlichen Grüßen“ ist üblich.'));
    else if (!g.name) ul.appendChild(zeile('warn', 'Grußformel', 'Grußformel gefunden, aber danach steht kein Name. Setzen Sie Ihren vollständigen Namen darunter.'));
    else ul.appendChild(zeile('ok', 'Grußformel', 'Grußformel mit Name gefunden: „' + g.text + '“.'));

    if (r.lang.length === 0) ul.appendChild(zeile('ok', 'Satzlänge', 'Keine Sätze über ' + A.LANG_SATZ + ' Wörter. Im Schnitt ' + fmt(r.asl, 1) + ' Wörter pro Satz.'));
    else ul.appendChild(zeile(r.lang.some(function (d) { return d.woerter > A.SEHR_LANG; }) ? 'rot' : 'warn', 'Satzlänge', r.lang.length + (r.lang.length === 1 ? ' Satz ist' : ' Sätze sind') + ' länger als ' + A.LANG_SATZ + ' Wörter. Teilen Sie lange Sätze in zwei.'));

    if (r.passiv.length === 0) ul.appendChild(zeile('ok', 'Passiv', 'Kein Passiv gefunden. Aktive Sätze wirken direkter.'));
    else ul.appendChild(zeile('warn', 'Passiv', r.passiv.length + (r.passiv.length === 1 ? ' Satz enthält' : ' Sätze enthalten') + ' mögliches Passiv. Aktiv klingt meist überzeugender („Ich habe … umgesetzt“ statt „… wurde umgesetzt“).'));

    if (r.floskeln.length === 0) ul.appendChild(zeile('ok', 'Floskeln', 'Keine typischen Bewerbungs-Floskeln gefunden.'));
    else ul.appendChild(zeile(r.floskeln.length > 2 ? 'rot' : 'warn', 'Floskeln', r.floskeln.length + (r.floskeln.length === 1 ? ' Floskel gefunden (Details unten).' : ' Floskeln gefunden (Details unten).')));

    if (r.ich.length > 0 && r.ich.length / r.saetze > 0.4 && r.saetze >= 5) ul.appendChild(zeile('warn', 'Satzanfänge', r.ich.length + ' von ' + r.saetze + ' Sätzen beginnen mit „Ich“. Variieren Sie, indem Sie mit dem Nutzen für das Unternehmen oder einer Aufgabe beginnen.'));

    box.appendChild(ul);
    erg.appendChild(box);

    if (r.floskeln.length) {
      var fb = el('section', 'lb-block');
      fb.appendChild(el('h3', null, 'Gefundene Floskeln'));
      var fu = el('ul', 'lb-liste');
      r.floskeln.forEach(function (f) {
        var li = el('li');
        li.appendChild(el('span', 'lb-tag', '„' + f.treffer + '“'));
        li.appendChild(el('p', 'lb-satz', f.hinweis));
        fu.appendChild(li);
      });
      fb.appendChild(fu);
      erg.appendChild(fb);
    }
    erg.appendChild(satzListe('Lange Sätze', r.lang, 'Keine Sätze über ' + A.LANG_SATZ + ' Wörter. Gut.', 'lang'));
    erg.appendChild(satzListe('Mögliches Passiv', r.passiv, 'Kein Passiv gefunden.', 'passiv'));
    erg.appendChild(el('p', 'lb-hinweis', 'Hinweis: Die Auswertung arbeitet mit Faustregeln. Treffer sind Hinweise und keine Fehler. Rechtschreibung, Grammatik und Inhalt prüft dieses Werkzeug nicht, und es ersetzt keine Durchsicht durch einen Menschen.'));
  }

  var timer;
  feld.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(zeige, 150); });
  var leer = document.getElementById('lb-leeren');
  if (leer) leer.addEventListener('click', function () { feld.value = ''; zeige(); feld.focus(); });
  var bsp = document.getElementById('lb-beispiel');
  if (bsp) bsp.addEventListener('click', function () {
    feld.value = 'Sehr geehrte Damen und Herren,\n\nhiermit bewerbe ich mich auf die ausgeschriebene Stelle als Sachbearbeiter. Mit großem Interesse habe ich Ihre Anzeige gelesen. Ich bin teamfähig, belastbar und flexibel. Im Rahmen meiner bisherigen Tätigkeit wurden von mir zahlreiche Aufgaben im Bereich der Auftragsabwicklung und der Kundenbetreuung, die sich über mehrere Abteilungen erstreckt haben und regelmäßig abgestimmt werden mussten, selbstständig erledigt. Ich verfüge über sehr gute Kenntnisse in Excel. Ich bin davon überzeugt, dass ich Ihr Team verstärken kann.\n\nÜber eine Einladung zu einem persönlichen Gespräch freue ich mich sehr.\n\nMfg\nMax Beispiel';
    zeige();
  });
  zeige();
})();
