// Kezdőlap: a saját "Hány napja" számlálóid a rekordodig telő sávval. A többi oldalra
// húzva vagy a pöttyökre bökve; a legutóbb nézett marad elöl (eszközönként). A névre bökve a Hány napja
// oldal nyílik, a "Ma csináltam" megerősítés után újraindítja a számlálót.
// Betöltéskor előbb az utoljára látott lista jelenik meg (js/segedek/adat-gyorsitotar.js), a friss a háttérben érkezik.
import { ready, getState, oldalEngedelyezett } from '../../hitelesites.js';
import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { ut } from '../../segedek/utvonal.js';
import { maiDatum, napokOta, rekordSzoveg, sablonNev } from './hanynapja-seged.js';
import { sajatSzamlalokLekerese, szamlaloUjrakezdese } from './hanynapja-adat.js';

const LAP_KULCS = 'goats_fo_szamlalo'; // a legutóbb nézett számláló azonosítója
const lapok = document.getElementById('fo-hn-lapok');
const pottyok = document.getElementById('fo-hn-pottyok');

const nevOf = (h) => (h.sablon && sablonNev(h.sablon)) || h.mit;

function elem(tag, osztaly, szoveg) {
    const e = document.createElement(tag);
    e.className = osztaly;
    if (szoveg !== undefined) e.textContent = szoveg;
    return e;
}

function lap(h) {
    const doboz = elem('div', 'fo-hn-lap');
    const napok = napokOta(h.utoljara);

    const link = elem('a', 'fo-szoveg');
    link.href = ut('hanynapja/');
    link.append(elem('span', 'fo-cimke fo-hn-nev', nevOf(h)), elem('b', 'fo-nagy', tr('hn_n_days', '{n} nap', { n: napok })));

    const gomb = elem('button', 'fo-hn-gomb', tr('hn_reset', 'Ma csináltam'));
    gomb.type = 'button';
    gomb.addEventListener('click', () => ujrakezdes(h, gomb));
    doboz.append(link, gomb);

    // a sáv a rekordodig telik, rekordnál teli
    const rekord = Math.max(h.rekord || 0, napok);
    if (rekord > 0) {
        const sav = elem('progress', 'sav-jelzo');
        sav.max = rekord;
        sav.value = napok;
        sav.setAttribute('aria-hidden', 'true'); // a szöveg alatta ugyanezt mondja
        const sor = elem('span', 'fo-cimke fo-hn-rekord');
        sor.append(elem('span', '', rekordSzoveg(napok, rekord)), elem('span', '', String(rekord)));
        doboz.append(sav, sor);
    }
    return doboz;
}

async function ujrakezdes(h, gomb) {
    const napok = napokOta(h.utoljara);
    const kerdes = tr('home_confirm_reset', 'A(z) „{name}” számláló ma újraindul. A rekordod megmarad.', { name: nevOf(h) });
    if (!await goatsAblak.megerosites(kerdes, { cim: tr('home_confirm_reset_title', 'Újrakezded?'), gomb: tr('hn_btn_restart', 'Újrakezdés') })) return;
    gomb.disabled = true;
    const ok = await szamlaloUjrakezdese(h.id, maiDatum(), Math.max(h.rekord || 0, napok));
    gomb.disabled = false;
    if (!ok) {
        goatsAblak.toast(tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'), 'hiba');
        return;
    }
    await frissites({ taroltElobb: false });
}

function mentettIndex(sorok) {
    try { return Math.max(0, sorok.findIndex(h => String(h.id) === localStorage.getItem(LAP_KULCS))); } catch { return 0; }
}

// egy lap és a köz szélessége (a szomszéd lap széle kilátszik)
const lapKoz = () => (lapok.children[1] ? lapok.children[1].offsetLeft - lapok.children[0].offsetLeft : lapok.clientWidth) || 1;
const lapraUgras = (i, behavior = 'instant') => lapok.scrollTo({ left: i * lapKoz(), behavior });

let sorok = [];
let aktiv = 0;

function jeloles(i) {
    aktiv = i;
    pottyok.querySelectorAll('button').forEach((p, j) => p.setAttribute('aria-current', String(j === i)));
    // a nem látszó lapok gombjai ne kapjanak fókuszt
    [...lapok.children].forEach((l, j) => { l.inert = j !== i; });
}

function kirajzol(adat) {
    sorok = adat;
    if (!sorok.length) {
        const ures = elem('a', 'fo-hn-ures', tr('hn_home_empty', 'Még nincs számlálód. Vegyél fel egyet.'));
        ures.href = ut('hanynapja/');
        lapok.replaceChildren(ures);
        pottyok.replaceChildren();
        return;
    }
    lapok.replaceChildren(...sorok.map(lap));
    pottyok.replaceChildren(...(sorok.length < 2 ? [] : sorok.map((h, i) => {
        const p = document.createElement('button');
        p.type = 'button';
        p.setAttribute('aria-label', nevOf(h));
        p.addEventListener('click', () => lapraUgras(i, 'smooth'));
        return p;
    })));
    const i = mentettIndex(sorok);
    lapraUgras(i);
    jeloles(i);
}

lapok?.addEventListener('scroll', () => {
    // a végén az utolsó lap számít, akkor is, ha nem ér a bal szélre
    const vege = lapok.scrollLeft >= lapok.scrollWidth - lapok.clientWidth - 2;
    const i = vege && lapok.scrollLeft > 0 ? sorok.length - 1 : Math.round(lapok.scrollLeft / lapKoz());
    if (i === aktiv || !sorok[i]) return;
    jeloles(i);
    try { localStorage.setItem(LAP_KULCS, sorok[i].id); } catch { /* nem kritikus */ }
}, { passive: true });

async function frissites(beallitas) {
    const { user, group } = getState();
    let kesz = false;
    await betolt('fooldal_hanynapja', () => sajatSzamlalokLekerese(group.id, user.id), (adat) => {
        kesz = true;
        kirajzol(adat);
    }, beallitas);
    return kesz;
}

async function indit() {
    const szakasz = document.getElementById('fo-hn');
    if (!szakasz) return;
    await ready;
    const { user, group } = getState();
    // csoport nélkül, vagy ha a developer kikapcsolta az oldalt, nem jelenik meg
    if (!user || !group || !oldalEngedelyezett('hanynapja')) {
        szakasz.hidden = true;
        return;
    }
    // elforgatásnál, átméretezésnél ugyanaz a számláló maradjon elöl
    new ResizeObserver(() => lapraUgras(aktiv)).observe(lapok);
    // nincs se tárolt, se friss adat (pl. nincs internet): ne maradjon ott a helytartó
    if (!await frissites()) szakasz.hidden = true;
}

indit();
