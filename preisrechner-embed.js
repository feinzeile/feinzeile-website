/* Feinzeile: eingebetteter Preisrechner für Angebots- und Long-Tail-Seiten.
   Nutzt die Rechenlogik aus /preisrechner.js (window.Preisrechner), keine Netzwerkanfragen, keine Speicherung.
   Fügt vor dem Seitenfuß einen Rechner ein; Knopf öffnet /anfrage.html mit vorausgefüllten Feldern. */
(function () {
  'use strict';
  if (typeof document === 'undefined' || !window.Preisrechner) return;
  if (document.getElementById('pr-art') || document.getElementById('pre-box')) return;
  var P = window.Preisrechner;
  var pfad = (location.pathname || '/').toLowerCase();

  function standardArt(p) {
    if (/klappentext|expose/.test(p)) return 'klappentext';
    if (/manuskript/.test(p)) return 'manuskript';
    if (/bewerbung|anschreiben|lebenslauf/.test(p)) return 'bewerbung';
    if (/uebersetz|shop-|shoptexte|produkt|etsy|amazon/.test(p)) return 'shop';
    if (/hausarbeit|bachelor|master|abschluss|korrekturlesen|korrektorat|abstract/.test(p)) return 'abschluss';
    return 'klappentext';
  }
  var art0 = standardArt(pfad);

  var css = '#pre-box [hidden]{display:none!important}#pre-box{max-width:44rem;margin:3rem auto;padding:1.5rem;background:#fff;border:1px solid #d8dce6;border-left:5px solid #f2c200;border-radius:.75rem;color:#1a1f36;font-family:inherit}' +
    '#pre-box h2{margin:0 0 .25rem;font-size:1.4rem}#pre-box p{margin:.25rem 0}' +
    '#pre-box .pre-zeile{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));margin:1rem 0}' +
    '#pre-box label{display:block;margin:0 0 .3rem;font-weight:600}' +
    '#pre-box select,#pre-box input[type=text]{width:100%;box-sizing:border-box;min-height:2.75rem;padding:0 .75rem;font:inherit;border:1.5px solid #8a93a8;border-radius:.5rem;background:#fff}' +
    '#pre-box .pre-chk{display:flex;align-items:center;gap:.5rem}#pre-box .pre-chk input{width:1.2rem;height:1.2rem}#pre-box .pre-chk label{margin:0;font-weight:500}' +
    '#pre-box .pre-preis{font-size:2.25rem;font-weight:700;line-height:1.1;margin:.5rem 0 0}#pre-box .pre-preis span{font-size:1rem;font-weight:500;color:#555}' +
    '#pre-box .pre-klein{font-size:.875rem;color:#555}#pre-box ul{margin:.5rem 0;padding-left:1.1rem}' +
    '#pre-box .pre-knopf{display:inline-block;margin-top:.75rem;padding:.8rem 1.4rem;background:#2747d6;color:#fff;font-weight:700;text-decoration:none;border-radius:.5rem}' +
    '#pre-box .pre-knopf:focus,#pre-box .pre-knopf:hover{background:#1b36a8}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function mk(tag, attrs, text, parent) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  var box = mk('section', { id: 'pre-box', 'aria-labelledby': 'pre-h' });
  mk('h2', { id: 'pre-h' }, 'Festpreis sofort berechnen', box);
  mk('p', null, 'Umfang eingeben, Festpreis sehen, mit einem Klick anfragen. Die Berechnung läuft in Ihrem Browser, gesendet wird erst mit Ihrem Anfrageformular.', box);
  var zeile = mk('div', { 'class': 'pre-zeile' }, null, box);
  var d1 = mk('div', null, null, zeile); mk('label', { 'for': 'pre-art2' }, 'Textart', d1);
  var sel = mk('select', { id: 'pre-art2' }, null, d1);
  Object.keys(P.ARTEN).forEach(function (k) { var o = mk('option', { value: k }, P.ARTEN[k].label, sel); if (k === art0) o.selected = true; });
  var d2 = mk('div', null, null, zeile); mk('label', { 'for': 'pre-einh' }, 'Zählen nach', d2);
  var einh = mk('select', { id: 'pre-einh' }, null, d2);
  mk('option', { value: 'seiten' }, 'Normseiten', einh); mk('option', { value: 'woerter' }, 'Wörtern', einh);
  var d3 = mk('div', null, null, zeile); mk('label', { 'for': 'pre-menge' }, 'Umfang', d3);
  var menge = mk('input', { type: 'text', id: 'pre-menge', inputmode: 'numeric', placeholder: 'z. B. 30' }, null, d3);
  var d4 = mk('div', { 'class': 'pre-chk' }, null, box);
  var ex = mk('input', { type: 'checkbox', id: 'pre-ex' }, null, d4); mk('label', { 'for': 'pre-ex' }, 'Express (24 Stunden, +30 %, nur bis 40 Seiten)', d4);
  var erg = mk('div', { 'aria-live': 'polite' }, null, box);

  function aktualisieren() {
    var def = P.ARTEN[sel.value];
    var hatMenge = def.einheiten.length > 0;
    d3.hidden = !hatMenge;
    d2.hidden = def.einheiten.length < 2;
    if (def.einheiten.length === 1) einh.value = def.einheiten[0];
    ex.disabled = !def.express; if (!def.express) ex.checked = false;
    d4.hidden = !def.express;
    erg.textContent = '';
    if (hatMenge && menge.value.trim() === '') { mk('p', { 'class': 'pre-klein' }, 'Umfang eingeben, dann erscheint der Festpreis.', erg); return; }
    var eing = { art: sel.value, einheit: einh.value, menge: menge.value, express: ex.checked };
    var r = P.berechne(eing);
    if (!r.ok) { mk('p', { 'class': 'pre-klein' }, r.fehler, erg); return; }
    mk('p', { style: 'font-weight:600;margin-top:1rem' }, r.stufe, erg);
    if (!r.anfrageOhnePreis) {
      var pr = mk('p', { 'class': 'pre-preis' }, P.euro(r.preis), erg);
      mk('span', null, ' Festpreis' + (r.express ? ' inkl. Express' : ''), pr);
    }
    var ul = mk('ul', null, null, erg);
    if (r.umfang) mk('li', null, 'Umfang: ' + r.umfang, ul);
    if (r.lieferzeit) mk('li', null, 'Lieferzeit: ' + r.lieferzeit + (r.art === 'bewerbung' ? '' : ', ab vollständigem Text und Zahlungseingang'), ul);
    if (!r.anfrageOhnePreis) {
      mk('li', null, 'Zahlung: Vorkasse per Überweisung, Start nach Zahlungseingang.', ul);
      mk('li', null, 'Endpreis, gemäß § 19 UStG keine Umsatzsteuer.', ul);
    }
    r.hinweise.forEach(function (h) { mk('li', null, h, ul); });
    var q = 'leistung=' + encodeURIComponent(r.art) + '&umfang=' + encodeURIComponent(r.umfang || '')
      + '&preis=' + encodeURIComponent(r.anfrageOhnePreis ? '' : P.euro(r.preis))
      + '&stufe=' + encodeURIComponent(r.stufe || '') + '&express=' + (r.express ? 'ja' : 'nein')
      + '&quelle=' + encodeURIComponent(location.pathname);
    var href = '/anfrage.html?' + q;
    mk('a', { 'class': 'pre-knopf', href: href }, r.anfrageOhnePreis ? 'Zur Anfrage' : 'Jetzt zum Festpreis anfragen', erg);
    mk('p', { 'class': 'pre-klein' }, 'Sie kommen zum Anfrageformular, Umfang und Festpreis sind dort schon eingetragen. Gesendet wird erst, wenn Sie das Formular abschicken. Verbindlich ist das Angebot in Textform.', erg);
  }
  sel.addEventListener('change', aktualisieren);
  einh.addEventListener('change', aktualisieren);
  menge.addEventListener('input', aktualisieren);
  ex.addEventListener('change', aktualisieren);
  aktualisieren();

  var fuss = document.querySelector('footer');
  if (fuss && fuss.parentNode) fuss.parentNode.insertBefore(box, fuss); else document.body.appendChild(box);
})();
