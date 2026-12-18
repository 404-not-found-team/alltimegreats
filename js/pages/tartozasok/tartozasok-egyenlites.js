// Tartozások: a pár-panel tételei (Kifizetve gomb, kuka = Törlés), kölcsönös egyenlítés és az előzmények.
// A kifizetés és az egyenlítés nem vonható vissza; az előzmények csak tájékoztatnak.
// Dinamikusan importálva a tartozasok.js-ből (FELADAT4 teljesítményszabály): csak akkor töltődik be,
// amikor a felhasználó először megnyit egy párt.
// Az adatbázis-hívások a tartozasok-adat.js-ben vannak.
import { reszletekLekerese, tartozasokEgyenlitese, zaradekNelkul } from './tartozasok-adat.js';

function fmt(szam) {
  return window.formatFt ? window.formatFt(szam) : `${szam} Ft`;
}

function nev(id) {
  return window.tagNev ? window.tagNev(id) : tr('deleted_member', 'Törölt tag');
}

// Ikonok a sorok végén
const KUKA = '<span class="rajz-ikon rajz-kuka" aria-hidden="true"></span>' // a haver rajza (img/nav/bin.webp), css/base/segedosztalyok.css;
const NYIL = '<svg class="par-nyil" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';

function elem(tag, osztaly, szoveg) {
  const e = document.createElement(tag);
  if (osztaly) e.className = osztaly;
  if (szoveg !== undefined) e.textContent = szoveg;
  return e;
}

// ikonSvg: csak saját, statikus SVG (pl. KUKA), soha nem felhasználói adat
function ikonGomb(osztaly, ikonSvg, cimke) {
  const g = elem('button', osztaly);
  g.type = 'button';
  g.innerHTML = ikonSvg;
  g.setAttribute('aria-label', cimke);
  g.title = cimke;
  return g;
}

// Rövid dátum: "dec. 1.", más évben évszámmal ("2025. dec. 1.")
function rovidDatum(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const opciok = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== new Date().getFullYear()) opciok.year = 'numeric';
  return d.toLocaleDateString(goatsNyelv.locale(), opciok);
}

// A régi sorok leírásán még "(3 660 Ft / 2 fő)"-szerű záradék lehet: itt, az egyénre bontott összeg mellett
// redundáns, ezért levágjuk (az újaknál a felosztás a kiadasok táblában van).
const tetelNev = (t) => zaradekNelkul(t.miert);

// Egy tétel sora: leírás + dátum · összeg (részben rendezettnél alatta az eredeti, áthúzva) ·
// Kifizetve gomb (megerősítéssel) · kuka; rendezett tételnél egyik sincs, a dátum mellett "kifizetve"
function tetelSor(t) {
  const nyitott = Number(t.nyitott_osszeg);
  const eredeti = Number(t.eredeti_osszeg);
  const nev = tetelNev(t);
  const sor = elem('div', 'par-sor tetel-sor');
  sor.classList.toggle('egyenlitve', nyitott <= 0);

  const szoveg = elem('span', 'par-sor-szoveg');
  szoveg.append(elem('span', 'tetel-miert', nev));
  const al = [rovidDatum(t.felvetel_ideje), nyitott <= 0 ? tr('paid_short', 'kifizetve') : ''].filter(Boolean).join(' · ');
  if (al) szoveg.append(elem('span', 'par-sor-al', al));

  const osszeg = elem('span', 'tetel-osszeg');
  osszeg.append(elem('span', 'tetel-osszeg-fo', fmt(nyitott > 0 ? nyitott : eredeti)));
  if (nyitott > 0 && nyitott < eredeti) osszeg.append(elem('s', 'tetel-osszeg-eredeti', fmt(eredeti)));

  let fizetve = null;
  if (nyitott > 0) {
    const allapot = elem('button', 'tetel-fizetve-gomb', tr('mark_paid', 'Kifizetve'));
    allapot.type = 'button';
    allapot.setAttribute('aria-label', tr('pay_item_aria', 'Kifizetve: {what}', { what: nev }));
    allapot.addEventListener('click', async () => {
      const igen = await goatsAblak.megerosites(
        tr('confirm_pay_item', '„{what}” ({amount}) kifizetve? Ezt később nem lehet visszavonni.', { what: nev, amount: fmt(nyitott) }),
        { gomb: tr('mark_paid', 'Kifizetve') });
      if (!igen) return;
      allapot.disabled = true;
      await window.kifizetTartozas?.(t.id);
      allapot.disabled = false;
    });
    fizetve = allapot;
  }

  // kifizetett tételnél nincs kuka: az már lezárt, csak tájékoztatásul látszik
  let torles = null;
  if (nyitott > 0) {
    torles = ikonGomb('par-ikon-gomb torles', KUKA, tr('delete_item_aria', 'Törlés: {what}', { what: nev }));
    torles.addEventListener('click', () => window.deleteTartozas?.(t.id));
  }

  sor.append(...[szoveg, osszeg, fizetve, torles].filter(Boolean));
  return sor;
}

// Egy egyenlítési előzmény sora (csak tájékoztató, nem vonható vissza):
// "−850 Ft beszámítva" / "2 124 Ft kifizetve" · ki, mikor
function elozmenySor(e) {
  const sor = elem('div', 'par-sor elozmeny-sor');

  const leiras = e.tipus === 'kifizetes'
    ? tr('history_paid', '{amount} kifizetve', { amount: fmt(e.osszeg) })
    : tr('history_offset', '−{amount} beszámítva', { amount: fmt(e.osszeg) });
  const szoveg = elem('span', 'par-sor-szoveg');
  szoveg.append(elem('span', 'elozmeny-leiras', leiras));
  const al = [nev(e.letrehozta), rovidDatum(e.letrehozva)].filter(Boolean).join(' · ');
  szoveg.append(elem('span', 'par-sor-al', al));
  sor.appendChild(szoveg);
  return sor;
}

// A megadott adós–hitelező pár tételeit és az egyenlítési előzményeket tölti be, és a kontener elembe
// rajzolja: "Tételek · N" csoport, alatta a lenyitható előzmények. Visszaadja a nyitott tételeket
// ([{ id, nyitott }]) a "Mind kifizetve" gombhoz, vagy null-t, ha közben másik párt nyitottak meg.
export async function toltsReszleteket(kontener, adosId, hitelezoId) {
  // Ha közben másik párt nyitottak meg, a későn érkező válasz ne írja felül az újat
  const jel = `${adosId}|${hitelezoId}|${Date.now()}`;
  kontener.dataset.jel = jel;
  const elozoNyitva = kontener.querySelector('.par-elozmeny-gomb')?.getAttribute('aria-expanded') === 'true';
  if (!kontener.children.length) kontener.replaceChildren(elem('p', 'empty-msg', tr('loading', 'Betöltés...')));

  const r = await reszletekLekerese(adosId, hitelezoId);
  if (kontener.dataset.jel !== jel) return null;
  if (!r) {
    kontener.replaceChildren(elem('p', 'empty-msg', tr('err_details_load', 'A részletek betöltése nem sikerült.')));
    return [];
  }

  const tetelek = r.tetelek.filter(t => t.ados_id === adosId && t.hitelezo_id === hitelezoId);
  // Csak az ehhez az irányhoz tartozó előzmények: a kifizetés mindig adós→hitelező irányú,
  // a beszámítás mindkét irányt érinti, így az mindkét panelen látszik
  // A régebben visszavont bejegyzések nem látszanak: visszavonás már nincs az appban, csak zavarnának
  const elozmenyek = r.elozmenyek
    .filter(e => !e.visszavonva)
    .filter(e => e.tipus !== 'kifizetes' || (e.fel_a === adosId && e.fel_b === hitelezoId));

  const reszek = [];
  if (tetelek.length === 0) {
    reszek.push(elem('p', 'empty-msg', tr('no_items', 'Nincs megjeleníthető tétel.')));
  } else {
    // előbb a nyitott tételek, alul a rendezettek
    const sorrend = [...tetelek].sort((a, b) => (Number(a.nyitott_osszeg) <= 0) - (Number(b.nyitott_osszeg) <= 0));
    const csoport = elem('div', 'ablak-csoport par-csoport');
    csoport.append(...sorrend.map(tetelSor));
    reszek.push(elem('p', 'ablak-szakasz', tr('items_count', 'Tételek · {n}', { n: tetelek.length })), csoport);
  }

  if (elozmenyek.length > 0) {
    // "Egyenlítési előzmények · N ›" sor: koppintásra a csoportban lenyílik, újra koppintva felcsukódik
    const csoport = elem('div', 'ablak-csoport par-csoport par-elozmenyek');
    const gomb = elem('button', 'par-sor par-elozmeny-gomb');
    gomb.type = 'button';
    gomb.setAttribute('aria-expanded', String(elozoNyitva));
    gomb.append(
      elem('span', 'par-sor-szoveg', tr('settle_history_short', 'Egyenlítési előzmények')),
      elem('span', 'par-darab', String(elozmenyek.length)),
    );
    gomb.insertAdjacentHTML('beforeend', NYIL);
    const lista = elem('div', 'par-elozmeny-lista');
    lista.hidden = !elozoNyitva;
    lista.append(...elozmenyek.map(elozmenySor));
    gomb.addEventListener('click', () => {
      const nyitva = lista.hidden;
      lista.hidden = !nyitva;
      gomb.setAttribute('aria-expanded', String(nyitva));
    });
    csoport.append(gomb, lista);
    reszek.push(csoport);
  }

  kontener.replaceChildren(...reszek);
  return tetelek.filter(t => Number(t.nyitott_osszeg) > 0).map(t => ({ id: t.id, nyitott: Number(t.nyitott_osszeg) }));
}

// ---------- Egyenlítés megerősítése ----------
// A közös megerősítő ablakkal (js/segedek/ablakok.js): cím, alatta a két "előtte → utána" sor,
// gombok: Egyenlítés / Mégse.

// a és b: a két érintett fél (nem kell, hogy a megnyitó felhasználó valamelyikük legyen –
// a tartozások ma is mindenki-mindenkiét-kezeli modellt követnek, bárki csoporttag egyenlíthet).
export async function nyitEgyenlitesModal({ aId, aNev, bId, bNev, aTartozikBnek, bTartozikAnak, beszamithato }) {
  const utanaA = Math.max(aTartozikBnek - beszamithato, 0);
  const utanaB = Math.max(bTartozikAnak - beszamithato, 0);
  const szoveg = [
    tr('debt_of_change', '{name} tartozása: {from} => {to}.', { name: aNev, from: fmt(aTartozikBnek), to: fmt(utanaA) }),
    tr('debt_of_change', '{name} tartozása: {from} => {to}.', { name: bNev, from: fmt(bTartozikAnak), to: fmt(utanaB) }),
    tr('cannot_undo', 'Ezt később nem lehet visszavonni.'),
  ].join('\n');

  const igen = await goatsAblak.megerosites(szoveg, {
    cim: tr('settle_debts', 'Tartozások egyenlítése'),
    gomb: tr('settle', 'Egyenlítés'),
  });
  if (!igen) return;

  const hiba = await tartozasokEgyenlitese(aId, bId);
  if (hiba) {
    goatsAblak.toast(hiba.message || tr('err_settle', 'Az egyenlítés nem sikerült.'), 'hiba');
    return;
  }
  window.loadTartozasok?.();
}
