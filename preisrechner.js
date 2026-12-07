/* Feinzeile Preisrechner. Läuft vollständig im Browser: keine Netzwerkanfragen, keine Speicherung.
   Preise exakt nach angebote/pakete.md, angebote/korrektorat-abschlussarbeiten.md,
   angebote/manuskript-korrektorat.md, angebote/uebersetzung-onlinehaendler.md. Keine eigenen Preise. */
(function (root) {
  'use strict';

  var WOERTER_PRO_SEITE = 270; // Richtwert für Abschlussarbeiten (1 Normseite = 1.800 Zeichen)
  var MAX = 10000000;

  // Preise in ganzen Cent
  var ABSCHLUSS = [
    { name: 'S', bis: 15, preis: 5900, express: 7700, h: 48 },
    { name: 'M', bis: 40, preis: 11900, express: 15500, h: 72 },
    { name: 'L', bis: 80, preis: 21900, express: null, h: 72 }
  ];
  var MANUSKRIPT = [
    { name: 'Kurz', bisSeiten: 120, bisWoerter: 35000, preis: 36000, pakete: 3, teil: 12000 },
    { name: 'Standard', bisSeiten: 200, bisWoerter: 58000, preis: 56000, pakete: 4, teil: 14000 },
    { name: 'Roman', bisSeiten: 300, bisWoerter: 85000, preis: 84000, pakete: 6, teil: 14000 }
  ];
  var SHOP = [
    { name: 'Shop-Start', bis: 1000, preis: 7900, h: 24 },
    { name: 'Shop-Standard', bis: 2500, preis: 14900, h: 48 },
    { name: 'Shop-Komplett', bis: 5000, preis: 24900, h: 48 }
  ];
  var BEWERBUNG_PREIS = 7900;
  // K1 Text-Feinschliff (angebote/pakete.md): Klappentext, Exposé oder anderer deutscher Text bis 1.200 Wörter
  var K1 = { bis: 1200, preis: 6900, h: 48 };

  var ARTEN = {
    abschluss: { label: 'Abschlussarbeit (Haus-, Bachelor-, Masterarbeit)', einheiten: ['seiten', 'woerter'], express: true },
    klappentext: { label: 'Klappentext, Exposé oder kurzer Text (bis 1.200 Wörter)', einheiten: ['woerter'], express: false },
    bewerbung: { label: 'Bewerbung (Lebenslauf und Anschreiben)', einheiten: [], express: false },
    manuskript: { label: 'Manuskript (Roman, Sachbuch)', einheiten: ['seiten', 'woerter'], express: false },
    shop: { label: 'Shop-Übersetzung (Englisch nach Deutsch)', einheiten: ['woerter'], express: false }
  };

  function euro(cent) {
    var e = cent / 100;
    return (e % 1 === 0 ? String(e) : e.toFixed(2).replace('.', ',')) + ' €';
  }
  function zahl(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function ganzzahl(v) {
    if (typeof v === 'string') v = v.trim().replace(/\./g, '');
    if (v === '' || v === null || v === undefined) return null;
    var n = Number(v);
    if (!isFinite(n) || n !== Math.floor(n) || n < 1 || n > MAX) return null;
    return n;
  }

  function berechne(eing) {
    var art = eing.art;
    var def = ARTEN[art];
    if (!def) return { ok: false, fehler: 'Bitte eine Textart wählen.' };
    var express = !!eing.express;
    var einheit = eing.einheit === 'woerter' ? 'woerter' : 'seiten';
    var r = { ok: true, art: art, artLabel: def.label, express: false, expressMoeglich: false, anfrageOhnePreis: false };

    if (art === 'bewerbung') {
      r.preis = BEWERBUNG_PREIS;
      r.stufe = 'Lebenslauf + Anschreiben';
      r.umfang = '1 Lebenslauf (bis 2 Seiten) + 1 Anschreiben';
      r.lieferzeit = 'höchstens 72 Stunden nach Zahlung und vollständigen Angaben';
      r.hinweise = ['Enthalten: 1 Korrekturrunde.'];
      return r;
    }

    var n = ganzzahl(eing.menge);
    if (n === null) return { ok: false, fehler: 'Bitte eine ganze Zahl größer als 0 eingeben.' };
    if (def.einheiten.indexOf(einheit) < 0) einheit = def.einheiten[0];

    if (art === 'abschluss') {
      var seiten = einheit === 'seiten' ? n : Math.ceil(n / WOERTER_PRO_SEITE);
      var stufe = null;
      for (var i = 0; i < ABSCHLUSS.length; i++) { if (seiten <= ABSCHLUSS[i].bis) { stufe = ABSCHLUSS[i]; break; } }
      r.umfang = einheit === 'seiten' ? zahl(n) + ' Normseiten' : zahl(n) + ' Wörter (ca. ' + zahl(seiten) + ' Normseiten)';
      if (!stufe) {
        r.anfrageOhnePreis = true;
        r.stufe = 'über 80 Seiten';
        r.hinweise = ['Über 80 Seiten bieten wir kein Festpreis-Paket an. Schreiben Sie uns kurz, ob und bis wann wir Ihre Arbeit annehmen können.'];
        return r;
      }
      r.expressMoeglich = stufe.express !== null;
      r.express = express && r.expressMoeglich;
      r.preis = r.express ? stufe.express : stufe.preis;
      r.stufe = 'bis ' + stufe.bis + ' Seiten';
      r.lieferzeit = r.express ? '24 Stunden (Express, nach Kapazitätsbestätigung)' : stufe.h + ' Stunden';
      r.hinweise = ['Eine Normseite hat 1.800 Zeichen inklusive Leerzeichen. Bei Wörtern rechnen wir mit etwa ' + WOERTER_PRO_SEITE + ' Wörtern pro Seite; verbindlich ist die Zeichenzahl Ihrer Datei.'];
      if (express && !r.expressMoeglich) r.hinweise.push('Express ist nur bis 40 Seiten möglich.');
      if (r.express) r.hinweise.push('Express-Zuschlag: +30 %. Wir bestätigen vor dem Angebot, ob die Kapazität frei ist.');
      return r;
    }

    if (art === 'manuskript') {
      var m = null;
      for (var j = 0; j < MANUSKRIPT.length; j++) {
        var grenze = einheit === 'seiten' ? MANUSKRIPT[j].bisSeiten : MANUSKRIPT[j].bisWoerter;
        if (n <= grenze) { m = MANUSKRIPT[j]; break; }
      }
      r.umfang = zahl(n) + (einheit === 'seiten' ? ' Normseiten' : ' Wörter');
      if (!m) {
        r.anfrageOhnePreis = true;
        r.stufe = 'über 300 Seiten';
        r.hinweise = ['Über 300 Seiten bieten wir kein Festpreis-Paket an. Schreiben Sie uns kurz zu Umfang und Wunschtermin.'];
        return r;
      }
      r.preis = m.preis;
      r.stufe = m.name + ': bis ' + m.bisSeiten + ' Seiten (ca. ' + zahl(m.bisWoerter) + ' Wörter)';
      r.lieferzeit = 'kapitelweise in ' + m.pakete + ' Paketen, je Paket 24 Stunden';
      r.hinweise = [
        'Bezahlt wird je Paket: ' + m.pakete + ' × ' + euro(m.teil) + ' (Summe ' + euro(m.preis) + ').',
        'Die 5 Probeseiten aus der Mitte Ihres Manuskripts sind kostenlos und unverbindlich.'
      ];
      return r;
    }

    if (art === 'klappentext') {
      r.umfang = zahl(n) + ' Wörter';
      if (n > K1.bis) {
        r.anfrageOhnePreis = true;
        r.stufe = 'über 1.200 Wörter';
        r.hinweise = ['Über 1.200 Wörtern gilt der Festpreis nicht. Schreiben Sie uns kurz Umfang und Textart, dann sagen wir, was möglich ist.'];
        return r;
      }
      r.preis = K1.preis;
      r.stufe = 'Text-Feinschliff: bis 1.200 Wörter';
      r.lieferzeit = K1.h + ' Stunden';
      r.hinweise = ['Enthalten: Rechtschreibung, Grammatik, Stil und Verständlichkeit, Ihr Text mit nachvollziehbaren Änderungen plus saubere Endfassung, 1 Korrekturrunde.'];
      return r;
    }

    // Shop-Übersetzung, nur Wörter
    var s = null;
    for (var k = 0; k < SHOP.length; k++) { if (n <= SHOP[k].bis) { s = SHOP[k]; break; } }
    r.umfang = zahl(n) + ' Wörter Ausgangstext (Englisch)';
    if (!s) {
      r.anfrageOhnePreis = true;
      r.stufe = 'über 5.000 Wörter';
      r.hinweise = ['Über 5.000 Wörter erstellen wir das Angebot einzeln. Schreiben Sie uns kurz Umfang und Textart.'];
      return r;
    }
    r.preis = s.preis;
    r.stufe = s.name + ': bis ' + zahl(s.bis) + ' Wörter';
    r.lieferzeit = s.h + ' Stunden';
    r.hinweise = ['Enthalten: 1 Korrekturrunde und der Erhalt Ihrer Formatierung.'];
    return r;
  }

  function mailtoAus(r, eing) {
    var betreff = r.anfrageOhnePreis
      ? 'Anfrage ' + (r.artLabel.split(' (')[0]) + ': ' + r.umfang
      : 'Anfrage ' + (r.artLabel.split(' (')[0]) + ': ' + r.stufe + ', ' + euro(r.preis);
    var z = [
      'Guten Tag,', '',
      'ich möchte ein Angebot anfragen.', '',
      'Textart: ' + r.artLabel
    ];
    if (r.umfang) z.push('Umfang: ' + r.umfang);
    if (!r.anfrageOhnePreis) {
      z.push('Express: ' + (r.express ? 'ja' : 'nein'));
      z.push('Festpreis laut Preisrechner: ' + euro(r.preis) + ' (' + r.stufe + ')');
    }
    if (!r.anfrageOhnePreis) z.push('', 'Ich bestelle zu diesem Festpreis. Bitte senden Sie mir die Rechnung mit GiroCode (Vorkasse per Überweisung).');
    z.push('', 'Abgabetermin / Wunschtermin:', 'Ich bin: Privatperson / Unternehmen (bitte streichen):');
    if (r.art === 'abschluss') z.push('Zitierweise:');
    z.push('', '(Bitte noch keine Datei anhängen. Die Datei senden Sie nach unserem Angebot.)');
    return 'mailto:hallo@feinzeile.de?subject=' + encodeURIComponent(betreff) + '&body=' + encodeURIComponent(z.join('\r\n'));
  }

  var api = { berechne: berechne, mailtoAus: mailtoAus, euro: euro, ARTEN: ARTEN, WOERTER_PRO_SEITE: WOERTER_PRO_SEITE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Preisrechner = api;

  // Oberfläche
  if (typeof document === 'undefined') return;
  function el(id) { return document.getElementById(id); }
  function start() {
    var art = el('pr-art'), menge = el('pr-menge'), express = el('pr-express'), ergebnis = el('pr-ergebnis');
    var einheitFeld = el('pr-einheit-feld'), mengeFeld = el('pr-menge-feld'), expressHinweis = el('pr-express-hinweis');
    var einheiten = document.getElementsByName('pr-einheit');
    if (!art || !menge || !ergebnis) return;

    function einheit() {
      for (var i = 0; i < einheiten.length; i++) if (einheiten[i].checked) return einheiten[i].value;
      return 'seiten';
    }
    function leer(text) {
      ergebnis.textContent = '';
      var p = document.createElement('p');
      p.className = 'pr-leer';
      p.textContent = text;
      ergebnis.appendChild(p);
    }
    function add(parent, tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      n.textContent = text;
      parent.appendChild(n);
      return n;
    }
    function aktualisieren() {
      var def = ARTEN[art.value];
      var hatMenge = def.einheiten.length > 0;
      mengeFeld.hidden = !hatMenge;
      einheitFeld.hidden = def.einheiten.length < 2;
      for (var i = 0; i < einheiten.length; i++) {
        if (def.einheiten.length === 1 && einheiten[i].value === def.einheiten[0]) einheiten[i].checked = true;
      }
      express.disabled = !def.express;
      if (!def.express) express.checked = false;
      expressHinweis.textContent = def.express ? 'Lieferung in 24 Stunden, +30 %, nur bis 40 Seiten.' : 'Für diese Textart nicht verfügbar.';
      if (hatMenge && menge.value.trim() === '') { leer('Umfang eingeben, dann erscheint der Festpreis.'); return; }
      var eing = { art: art.value, einheit: einheit(), menge: menge.value, express: express.checked };
      var r = berechne(eing);
      ergebnis.textContent = '';
      if (!r.ok) { leer(r.fehler); return; }
      var box = document.createElement('div');
      box.className = 'pr-karte';
      add(box, 'p', 'pr-stufe', r.stufe);
      if (!r.anfrageOhnePreis) {
        var preis = add(box, 'p', 'pr-preis', euro(r.preis));
        add(preis, 'span', null, ' Festpreis' + (r.express ? ' inkl. Express' : ''));
      }
      var liste = document.createElement('ul');
      liste.className = 'pr-liste';
      if (r.umfang) add(liste, 'li', null, 'Umfang: ' + r.umfang);
      if (r.lieferzeit) add(liste, 'li', null, 'Lieferzeit: ' + r.lieferzeit + ', gerechnet ab vollständigem Text und Zahlungseingang');
      if (!r.anfrageOhnePreis) {
        add(liste, 'li', null, 'Zahlung: Vorkasse per Überweisung. Wir starten nach Zahlungseingang.');
        add(liste, 'li', null, 'Endpreis, gemäß § 19 UStG keine Umsatzsteuer.');
      }
      r.hinweise.forEach(function (h) { add(liste, 'li', null, h); });
      box.appendChild(liste);
      var a = add(box, 'a', 'knopf', r.anfrageOhnePreis ? 'Anfrage per E-Mail öffnen' : 'Anfrage mit diesem Preis öffnen');
      a.href = mailtoAus(r, eing);
      add(box, 'p', 'pr-klein', 'Es öffnet sich Ihr E-Mail-Programm mit vorausgefülltem Text an hallo@feinzeile.de. Es wird nichts automatisch gesendet.');
      ergebnis.appendChild(box);
    }
    art.addEventListener('change', aktualisieren);
    menge.addEventListener('input', aktualisieren);
    express.addEventListener('change', aktualisieren);
    for (var i = 0; i < einheiten.length; i++) einheiten[i].addEventListener('change', aktualisieren);
    aktualisieren();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : this);
