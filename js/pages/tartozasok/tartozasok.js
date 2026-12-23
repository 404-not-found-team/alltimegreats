// Tartozások oldal, a natív app mintájára: nagy összesített egyenleg, egyenlítési javaslat, a csoport tartozásai
// címkékkel ("−500 Ferinek"; rábökve a pár tételei: Kifizetve / Törlés / Egyenlítés), a nyitott tételek
// kártyákon és az előzmények. Telefonon egymás alatt, gépen két oszlopban.
// Modul: a Supabase-hívások a tartozasok-adat.js-ben, a tételek listája a tartozasok-lista.js-ben, az Új tartozás
// ablak a tartozasok-uj.js-ben van; a pár tételei és az egyenlítés (tartozasok-egyenlites.js) csak első
// használatkor töltődnek be.
import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { tartozasokLekerese, tartozasTorlese, tartozasKifizetese, zaradekNelkul } from './tartozasok-adat.js';
import { formatFt, formatSzam } from './tartozasok-elosztas.js';
import { aktualisTagok, elem, sajatAzonosito, szinekBeallit, tagAvatar, tagNev } from './tartozasok-tagok.js';
import { listaBeallit, rajzolElozmenyeket, rajzolTeteleket } from './tartozasok-lista.js';
import { rajzolKezdest } from './tartozasok-kezdes.js';
import { ujTartozasBeallit } from './tartozasok-uj.js';
import { kezdoLepesKesz } from '../../segedek/kezdo-lepesek.js';
import { nakNek } from '../../segedek/ragozas.js';

window.onload = async function () {
    if (window.goatsAuth) await window.goatsAuth.ready;
    // Globálisan kikapcsolt tartozás-felvétel (FELADAT15): a gomb letiltva, a szerver is elutasítaná
    ['tartozasHozzaadGomb', 'uj-tartozas-gomb', 'uj-tartozas-gomb-rovid'].forEach(id =>
        window.goatsKapcsolok?.funkcioGombTiltas(document.getElementById(id), 'funkcio_tartozas_felvetel'));
    ujTartozasBeallit({
        mentve: () => {
            kezdoLepesKesz('tartozas');
            loadTartozasok();
        },
    });
    listaBeallit({ kifizet: tetelKifizetese, torol: (t) => deleteTartozas(t.id) });
    loadTartozasok(true);

    // Címkék, javaslatkártya, pár-panel gombjai – egyszer felkötve, újrarajzoláskor is működik.
    // A .jobb-sav-ra kötjük (nem a konténerre), mert a pár-panel a konténeren KÍVÜL, de a .jobb-sav-on belül van.
    document.querySelector('.jobb-sav')?.addEventListener('click', kezeldTartozasKattintast);
    // Esc a pár-panelt csukja – de csak ha nem egy fölötte lévő ablakot zárt be épp
    // (azok az Esc-et "elfogyasztják": preventDefault, lásd ablakok.js)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) zardPart();
    });
};

// aktualisGroupId(): lásd js/segedek/csoport-kod.js (közös, minden klasszikus oldalscript használja)

// Az utolsó betöltött összesítés ([{ados_id, hitelezo_id, nyitott_osszeg}]) – a címkék, a saját egyenleg
// és az egyenlítés "előtte" összegei is ebből jönnek, nem kell külön RPC-hívás.
let osszesitesAdatok = [];

// A nyitott pár-panel: { ados, hitelezo } vagy null; és az elem, amelyik megnyitotta (bezáráskor oda megy a fókusz)
let nyitottPar = null;
let parNyitoElem = null;

function nyitottOsszeg(adosId, hitelezoId) {
    const sor = osszesitesAdatok.find(s => s.ados_id === adosId && s.hitelezo_id === hitelezoId);
    return sor ? Number(sor.nyitott_osszeg) : 0;
}

// Oldalbetöltéskor (elsoBetoltes) előbb az utoljára látott tartozások jelennek meg azonnal, a friss
// adat a háttérben érkezik (js/segedek/adat-gyorsitotar.js); módosítás utáni újratöltésnél csak a friss
async function loadTartozasok(elsoBetoltes = false) {
    const groupId = aktualisGroupId();
    await betolt('tartozasok_2', () => tartozasokLekerese(groupId), megjelenitTartozasok, { taroltElobb: elsoBetoltes === true });
    // módosítás után a menü jelvénye is frissüljön (js/segedek/tartozas-jelveny.js)
    if (elsoBetoltes !== true) window.dispatchEvent(new Event('goats:tartozasok-valtoztak'));
}

function megjelenitTartozasok(adat) {
    szinekBeallit(adat.szinek);
    osszesitesAdatok = adat.osszesites.filter(s => Number(s.nyitott_osszeg) > 0);

    rajzolEgyenleget();
    rajzolJavaslatokat();
    rajzolCsoportot();
    rajzolTeteleket(adat.tetelek);
    rajzolRegiTeteleket(adat.legacy);
    rajzolElozmenyeket(adat.egyenlitesek);

    // nincs nyitott tétel: ha még sosem volt, útmutató; ha volt, "Minden rendezve" és az előzmények
    const nincsNyitott = !adat.tetelek.length && !adat.legacy.length;
    const ujCsoport = nincsNyitott && !adat.egyenlitesek.length;
    rajzolKezdest(ujCsoport);
    document.querySelector('.tartozas-elrendezes').hidden = ujCsoport;
    document.getElementById('minden-rendezve').hidden = !nincsNyitott;
    if (nincsNyitott) document.getElementById('egyenleg-netto').classList.add('plusz'); // a 0 Ft is zöld
    document.getElementById('csoport-szakasz').hidden = nincsNyitott;
    document.getElementById('tetelek-szakasz').hidden = nincsNyitott;

    // A nyitott panel a friss számokat mutassa (kifizetés, törlés, egyenlítés után)
    if (nyitottPar) nyisdPart(nyitottPar.ados, nyitottPar.hitelezo, { frissites: true });
}

// Összesített egyenleg nagyban, alatta egy sorban, mennyi jár nekem és mennyivel tartozom
function rajzolEgyenleget() {
    const en = sajatAzonosito();
    const osszesen = (kulcs) => osszesitesAdatok.filter(s => s[kulcs] === en).reduce((a, s) => a + Number(s.nyitott_osszeg), 0);
    const jar = osszesen('hitelezo_id');
    const tartozom = osszesen('ados_id');
    const netto = jar - tartozom;

    const nettoElem = document.getElementById('egyenleg-netto');
    nettoElem.textContent = (netto > 0 ? '+' : netto < 0 ? '−' : '') + formatFt(Math.abs(netto));
    nettoElem.classList.toggle('plusz', netto > 0);
    nettoElem.classList.toggle('minusz', netto < 0);
    document.getElementById('egyenleg-reszek').textContent = [
        jar > 0 && tr('sum_owed_to_you', '{amount} jár neked', { amount: formatFt(jar) }),
        tartozom > 0 && tr('sum_you_owe', '{amount}-tal tartozol', { amount: formatFt(tartozom) }),
    ].filter(Boolean).join(' · ')
        // ha másnak sincs, a "Minden rendezve" sáv írja ki
        || (osszesitesAdatok.length ? tr('no_open_debts', 'Nincs tartozásod, és neked sem tartozik senki.') : '');
}

// Javaslatkártya: ha valakivel egymásnak is tartoztok, egy gombbal beszámítható
function rajzolJavaslatokat() {
    const en = sajatAzonosito();
    const parok = osszesitesAdatok.filter(s => s.ados_id === en && nyitottOsszeg(s.hitelezo_id, en) > 0);
    document.getElementById('egyenlites-javaslatok').replaceChildren(...parok.map(s => {
        const masik = s.hitelezo_id;
        const enyem = nyitottOsszeg(en, masik);
        const ove = nyitottOsszeg(masik, en);
        const utana = enyem > ove
            ? tr('mutual_after_you_owe', 'Utána csak {amount}-tal tartozol neki.', { amount: formatFt(enyem - ove) })
            : enyem < ove
                ? tr('mutual_after_they_owe', 'Utána csak {amount}-tal tartozik neked.', { amount: formatFt(ove - enyem) })
                : tr('mutual_after_none', 'Utána senki nem tartozik a másiknak.');
        const kartya = elem('div', 'javaslat');
        const szoveg = elem('div', 'javaslat-szoveg');
        szoveg.append(
            elem('b', '', tr('mutual_title', 'Te és {name} egymásnak is tartoztok', { name: tagNev(masik) })),
            elem('span', '', `${tr('mutual_amounts', 'Te {mine}, ő {theirs}-tal.', { mine: formatSzam(enyem), theirs: formatFt(ove) })} ${utana}`));
        const gomb = elem('button', 'javaslat-gomb', tr('settle', 'Egyenlítés'));
        gomb.type = 'button';
        gomb.addEventListener('click', () => egyenlites(en, masik));
        kartya.append(tagAvatar(masik), szoveg, gomb);
        return kartya;
    }));
}

// Egy címke az adós sorában: "−500 Ferinek", nekem "−500 Neked"
function cimke(s) {
    const gomb = elem('button', 'tartozas-cimke');
    gomb.type = 'button';
    gomb.dataset.ados = s.ados_id;
    gomb.dataset.hitelezo = s.hitelezo_id;
    const amount = formatSzam(s.nyitott_osszeg);
    gomb.textContent = s.hitelezo_id === sajatAzonosito()
        ? tr('chip_to_you', '−{amount} Neked', { amount })
        : tr('chip_to', '−{amount} {name}', { amount, name: nakNek(tagNev(s.hitelezo_id)) });
    if (nyitottPar && nyitottPar.ados === s.ados_id && nyitottPar.hitelezo === s.hitelezo_id) gomb.classList.add('kivalasztva');
    return gomb;
}

// A csoport tartozásai: akinek van nyitott tartozása, annak egy sora, benne kinek mennyivel tartozik.
// A saját sorom legfelül, kiemelve, a többiek név szerint.
function rajzolCsoportot() {
    const en = sajatAzonosito();
    const adosok = [...new Set(osszesitesAdatok.map(s => s.ados_id))].sort((a, b) =>
        (b === en) - (a === en) || tagNev(a).localeCompare(tagNev(b), goatsNyelv.locale()));
    const db = osszesitesAdatok.length;
    document.getElementById('csoport-db').textContent =
        db ? tr('n_open', '{n} tartozás', { n: db }) : tr('all_settled', 'mind rendezve');

    const kontener = document.getElementById('csoport-sorok');
    kontener.hidden = !db; // ha mindenki rendezett, csak a "mind rendezve" felirat marad
    kontener.replaceChildren(...adosok.map(id => {
        const sor = elem('div', 'csoport-sor');
        const nev = elem('span', 'csoport-nev');
        nev.append(tagAvatar(id), elem('span', 'csoport-nev-szoveg', tagNev(id)));
        if (id === en) {
            sor.classList.add('sajat');
            nev.append(elem('span', 'te-jelveny', tr('you_badge', 'Te')));
        }
        const cimkek = elem('span', 'csoport-cimkek');
        cimkek.append(...osszesitesAdatok.filter(s => s.ados_id === id)
            .sort((a, b) => b.nyitott_osszeg - a.nyitott_osszeg).map(cimke));
        sor.append(nev, cimkek);
        return sor;
    }));
}

// Régi, azonosító nélküli sorok (nem állíthatók párba se egyenlítéshez, se összevonáshoz): egyszerű lista törléssel
function rajzolRegiTeteleket(legacy) {
    const kontener = document.getElementById('regi-tetelek');
    if (!kontener) return;
    const tagByName = nev => aktualisTagok().find(m => m.display_name === nev);
    const nevE = (id, nev) => (id ? tagNev(id) : (tagByName(nev)?.display_name || nev || tr('deleted_member', 'Törölt tag')));

    if (legacy.length === 0) {
        kontener.hidden = true;
        kontener.replaceChildren();
        return;
    }
    const cim = document.createElement('h3');
    cim.textContent = tr('old_items', 'Régi tételek');
    // ugyanolyan sorok, mint a pár-panelen (css/elemek/tartozasok-egyenlitese.css, .par-sor), a végén kuka
    const csoport = document.createElement('div');
    csoport.className = 'ablak-csoport par-csoport';
    csoport.append(...legacy.map(item => {
        const sor = document.createElement('div');
        sor.className = 'par-sor tetel-sor';
        const szoveg = document.createElement('span');
        szoveg.className = 'par-sor-szoveg tetel-miert';
        szoveg.textContent = tr('old_debt_row', '{debtor} → {creditor}: {why}', {
            debtor: nevE(item.ados_id, item.kitartozik), creditor: nevE(item.hitelezo_id, item.kinek), why: item.miert,
        });
        const osszeg = document.createElement('span');
        osszeg.className = 'tetel-osszeg tetel-osszeg-fo';
        osszeg.textContent = formatFt(Number(item.mennyiert) || 0);
        const torles = document.createElement('button');
        torles.type = 'button';
        torles.className = 'par-ikon-gomb torles';
        torles.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"></path><path d="M10 11v6M14 11v6"></path><path d="M6 7l1 13h10l1-13"></path><path d="M9 7V4h6v3"></path></svg>';
        torles.setAttribute('aria-label', tr('delete_item_aria', 'Törlés: {what}', { what: item.miert }));
        torles.title = tr('delete', 'Törlés');
        torles.addEventListener('click', () => deleteTartozas(item.id));
        sor.append(szoveg, osszeg, torles);
        return sor;
    }));
    kontener.replaceChildren(cim, csoport);
    kontener.hidden = false;
}

// ---------- Pár-panel (egy adós–hitelező pár tételei; telefonon alulról felcsúszó lap) ----------

async function nyisdPart(adosId, hitelezoId, { frissites = false } = {}) {
    const panel = document.getElementById('par-reszletek');
    if (!panel) return;
    nyitottPar = { ados: adosId, hitelezo: hitelezoId };
    if (!frissites) document.getElementById('par-lab').hidden = true; // másik pár: a betöltésig ne a régi összeg látsszon

    document.querySelectorAll('.tartozas-cimke').forEach(c =>
        c.classList.toggle('kivalasztva', c.dataset.ados === adosId && c.dataset.hitelezo === hitelezoId));

    const osszeg = nyitottOsszeg(adosId, hitelezoId);
    const ellen = nyitottOsszeg(hitelezoId, adosId);
    // fejléc: "Zalán → Feri"; alatta nagyban a nyitott összeg és egy mondatban, ki kinek tartozik
    document.getElementById('par-cim').textContent = `${tagNev(adosId)} → ${tagNev(hitelezoId)}`;
    const osszegElem = document.getElementById('par-osszeg');
    osszegElem.textContent = osszeg > 0 ? formatFt(osszeg) : tr('settled_short', 'rendezve');
    osszegElem.classList.toggle('rendezve', osszeg <= 0);
    document.getElementById('par-alcim').textContent =
        tr('pair_title', '{debtor} tartozik {creditor}', { debtor: tagNev(adosId), creditor: nakNek(tagNev(hitelezoId)) });

    // Kölcsönös tartozásnál beszámítás: bárki csoporttag indíthatja (mint a törlést is)
    const egyenlites = document.getElementById('par-egyenlites');
    if (osszeg > 0 && ellen > 0) {
        const info = document.createElement('span');
        info.className = 'par-egyenlites-szoveg';
        info.textContent = tr('pair_reverse', 'Közben {creditor} is tartozik {debtor}: {amount}', {
            creditor: tagNev(hitelezoId), debtor: nakNek(tagNev(adosId)), amount: formatFt(ellen),
        });
        const gomb = document.createElement('button');
        gomb.type = 'button';
        gomb.className = 'gomb-egyenlit';
        gomb.textContent = tr('settle', 'Egyenlítés');
        egyenlites.replaceChildren(info, gomb);
        egyenlites.hidden = false;
    } else {
        egyenlites.replaceChildren();
        egyenlites.hidden = true;
    }

    document.getElementById('par-hatter').hidden = false;
    panel.hidden = false;
    document.body.classList.add('par-nyitva');
    if (!frissites) document.getElementById('par-cim').focus({ preventScroll: window.innerWidth > 600 });

    const modul = await import('./tartozasok-egyenlites.js');
    const nyitottTetelek = await modul.toltsReszleteket(document.getElementById('par-tetelek'), adosId, hitelezoId);
    if (nyitottTetelek) mindKifizetveGomb(nyitottTetelek);
}

// ---------- "Mind kifizetve" (a pár-panel alján) ----------
// Az összes nyitott tétel egyszerre kifizetettnek jelölve (egy megerősítéssel); nem vonható vissza.
let mindKifizetendo = [];

function mindKifizetveGomb(tetelek) {
    mindKifizetendo = tetelek;
    const osszesen = tetelek.reduce((s, t) => s + t.nyitott, 0);
    document.getElementById('par-lab').hidden = tetelek.length === 0;
    document.getElementById('par-mind-kifizetve').textContent =
        tr('pay_all', 'Mind kifizetve · {amount}', { amount: formatFt(osszesen) });
}

async function mindKifizetve() {
    const tetelek = mindKifizetendo;
    if (tetelek.length === 0) return;
    const osszesen = tetelek.reduce((s, t) => s + t.nyitott, 0);
    const igen = await goatsAblak.megerosites(
        tr('confirm_pay_all', 'Mind a(z) {n} tételt kifizetettnek jelölöd ({amount})? Ezt később nem lehet visszavonni.',
            { n: tetelek.length, amount: formatFt(osszesen) }),
        { gomb: tr('mark_paid', 'Kifizetve') });
    if (!igen) return;
    const gomb = document.getElementById('par-mind-kifizetve');
    gomb.disabled = true;
    let hiba = null;
    for (const t of tetelek) {
        hiba = await tartozasKifizetese(t.id);
        if (hiba) break; // ami addig sikerült, az kifizetve marad
    }
    gomb.disabled = false;
    if (hiba) goatsAblak.toast(hiba.message || tr('err_paid', 'A kifizetés rögzítése nem sikerült.'), 'hiba');
    else goatsAblak.toast(tr('marked_paid_all', 'Kifizetve.'), 'ok');
    loadTartozasok();
}

function zardPart() {
    const panel = document.getElementById('par-reszletek');
    if (!panel || panel.hidden) return;
    nyitottPar = null;
    panel.hidden = true;
    document.getElementById('par-hatter').hidden = true;
    document.body.classList.remove('par-nyitva');
    document.querySelectorAll('.tartozas-cimke.kivalasztva').forEach(c => c.classList.remove('kivalasztva'));
    if (parNyitoElem?.isConnected) parNyitoElem.focus();
    parNyitoElem = null;
}

// Egy kattintás-figyelő az egész elrendezésen (delegálás, mert a címkék minden betöltéskor újraépülnek)
async function kezeldTartozasKattintast(e) {
    const nyito = e.target.closest('.tartozas-cimke');
    if (nyito) {
        const { ados, hitelezo } = nyito.dataset;
        if (nyitottPar && nyitottPar.ados === ados && nyitottPar.hitelezo === hitelezo) {
            zardPart();
            return;
        }
        parNyitoElem = nyito;
        nyisdPart(ados, hitelezo);
        return;
    }

    if (e.target.closest('#par-bezar') || e.target.closest('#par-hatter')) {
        zardPart();
        return;
    }

    if (e.target.closest('#par-mind-kifizetve')) {
        mindKifizetve();
        return;
    }

    if (e.target.closest('.gomb-egyenlit') && nyitottPar) egyenlites(nyitottPar.ados, nyitottPar.hitelezo);
}

// Kölcsönös tartozás beszámítása megerősítéssel (a pár-panelről és a javaslatkártyáról is)
async function egyenlites(aId, bId) {
    const a = nyitottOsszeg(aId, bId);
    const b = nyitottOsszeg(bId, aId);
    const modul = await import('./tartozasok-egyenlites.js');
    modul.nyitEgyenlitesModal({
        aId, aNev: tagNev(aId), bId, bNev: tagNev(bId),
        aTartozikBnek: a, bTartozikAnak: b, beszamithato: Math.min(a, b),
    });
}

// A listából kifizetett tétel: előbb megerősítés, mert nem vonható vissza
async function tetelKifizetese(t) {
    const igen = await goatsAblak.megerosites(
        tr('confirm_pay_item', '„{what}” ({amount}) kifizetve? Ezt később nem lehet visszavonni.',
            { what: zaradekNelkul(t.miert), amount: formatFt(t.nyitott) }),
        { gomb: tr('mark_paid', 'Kifizetve') });
    if (igen) await kifizetTartozas(t.id);
}

// Kifizetve: a tétel nyitott része rendezettnek számít (az előzményekben látszik, nem vonható vissza)
async function kifizetTartozas(id) {
    const hiba = await tartozasKifizetese(id);
    if (hiba) {
        goatsAblak.toast(hiba.message || tr('err_paid', 'A kifizetés rögzítése nem sikerült.'), 'hiba');
        return;
    }
    goatsAblak.toast(tr('marked_paid', 'Kifizetve.'), 'ok');
    loadTartozasok();
}

// Törlés: a tétel végleg eltűnik (pl. tévesen felvett tartozás) – ezért előtte megerősítés
async function deleteTartozas(id) {
    const biztos = await goatsAblak.megerosites(
        tr('confirm_delete_debt', 'Biztosan törlöd ezt a tételt? Nem lehet visszavonni. Ha kifizették, inkább a „Kifizetve” gombot használd.'),
        { gomb: tr('delete', 'Törlés'), veszely: true });
    if (!biztos) return;
    if (!await tartozasTorlese(id, aktualisGroupId())) {
        goatsAblak.toast(tr('err_deleting', 'Nem sikerült törölni. Próbáld újra.'), 'hiba');
        return;
    }

    loadTartozasok();
}

// ---------- Globális elérés ----------
// Modulként a függvények nem kerülnek automatikusan a window-ra; az egyenlítés-modul
// (tartozasok-egyenlites.js) ezeket hívja: frissítés, kifizetés, törlés, névformázás.
Object.assign(window, { loadTartozasok, deleteTartozas, kifizetTartozas, formatFt, tagNev });
