// Hány napja – megjelenítés, a natív app mintájára: számlálónként egy lenyitható sor (név, rekord, jobbra a nagy
// szám, alatta a rekordig telő sáv; nyitva a csoport rangsora és a gombok). Az adatbázist nem ismeri; ha a felhasználó csinál valamit,
// a vezérlőtől kapott callbacket hívja meg:
//   muveletek = { ma(h), masikNap(h, datum), torles(h), indul(sablon, gomb) }
// Amit a csoport számol, de te nem: külön szakaszban (telefonon alul, gépen jobbra), gombok nélkül.
import { szamlaloNev, maiDatum, napokOta, kulcs, sablonNev, rekordSzoveg } from './hanynapja-seged.js';
import { uresKartya } from '../../segedek/ures-kartya.js';
import { elem, sajatAzonosito, tagAvatar, teVagyNev } from '../tartozasok/tartozasok-tagok.js';

// Statikus (megbízható) ikonok
const CSILLAG = '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z"></path></svg>';
const NYIL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"></path></svg>';

// ---------- Melyik sor van nyitva (ezen az eszközön megjegyezve) ----------
// Akihez még nem nyúltál, az alapból nyitva van, ha versenyben vagy a többiekkel.
const NYITVA_KULCS = 'goats_hn_nyitva';

function nyitottak() {
    try {
        return JSON.parse(localStorage.getItem(NYITVA_KULCS)) || {};
    } catch {
        return {};
    }
}

function nyitottMentes(k, nyitva) {
    try {
        localStorage.setItem(NYITVA_KULCS, JSON.stringify({ ...nyitottak(), [k]: nyitva }));
    } catch { /* nem kritikus */ }
}

// ---------- Rangsor ----------

// Napok szerint csökkenő sorrend; azonos napszám azonos helyezés (1, 2, 2, 4 ...)
function helyezesek(sorok) {
    const rendezett = sorok.filter(h => !h.soha)
        .map(h => ({ user_id: h.user_id, napok: napokOta(h.utoljara) }))
        .sort((a, b) => b.napok - a.napok);
    rendezett.forEach((h, i) => {
        h.hely = i && rendezett[i - 1].napok === h.napok ? rendezett[i - 1].hely : i + 1;
    });
    return rendezett;
}

// Szögletes sáv; a számot szövegként is kiírjuk mellé, ezért a képernyőolvasónak nem kell
function sav(ertek, max) {
    const s = elem('progress', 'sav-jelzo');
    s.max = Math.max(1, max);
    s.value = ertek;
    s.setAttribute('aria-hidden', 'true');
    return s;
}

function helyezesSor(h, max) {
    const sor = elem('li', `hn-hely${h.user_id === sajatAzonosito() ? ' hn-en' : ''}`);
    sor.append(
        elem('span', 'hn-hely-szam', `${h.hely}.`),
        tagAvatar(h.user_id),
        elem('span', 'hn-hely-nev', teVagyNev(h.user_id)),
        sav(h.napok, max),
        elem('span', 'hn-hely-napok', tr('hn_n_days', '{n} nap', { n: h.napok })));
    return sor;
}

function rangsor(sorok, helyek) {
    const en = sajatAzonosito();
    if (sorok.length === 1 && sorok[0].user_id === en) {
        return [elem('p', 'hn-csak-te', tr('hn_only_you', 'Ezt csak te viszed.'))];
    }
    const elemek = [];
    const sohak = sorok.filter(h => h.soha);
    if (sohak.length) {
        const csipek = elem('p', 'hn-sohak');
        csipek.append(...sohak.map(h => elem('span', h.user_id === en ? 'hn-en' : '', teVagyNev(h.user_id))));
        elemek.push(elem('h3', 'hn-alcim hn-alcim-arany', tr('hn_never_section', 'Sosem csinálták')), csipek);
        if (helyek.length) elemek.push(elem('h3', 'hn-alcim', tr('hn_quit_section', 'Sorozat')));
    }
    if (helyek.length) {
        const lista = elem('ol', 'hn-helyek');
        // az első három, és ha lejjebb vagy, a te sorod is
        lista.append(...helyek.filter((h, i) => i < 3 || h.user_id === en).map(h => helyezesSor(h, helyek[0].napok)));
        elemek.push(lista);
    }
    return elemek;
}

// ---------- Egy sor ----------

function gomb(osztaly, szoveg, katt) {
    const g = elem('button', osztaly, szoveg);
    g.type = 'button';
    g.addEventListener('click', katt);
    return g;
}

// "Ma csináltam" · "Másik nap" (alatta a dátum) · "Számláló törlése"
function gombok(h, muveletek) {
    const datum = elem('input', 'hn-datum');
    datum.type = 'date';
    datum.max = maiDatum();
    datum.value = maiDatum();
    datum.setAttribute('aria-label', tr('hn_when', 'Mikor?'));
    const panel = elem('div', 'hn-masik-panel');
    panel.hidden = true;
    panel.append(datum, gomb('hn-gomb hn-gomb-fo', tr('save', 'Mentés'), () => muveletek.masikNap(h, datum.value)));

    const masik = gomb('hn-gomb', tr('hn_other_day', 'Másik nap'), () => {
        panel.hidden = !panel.hidden;
        masik.setAttribute('aria-expanded', String(!panel.hidden));
        if (!panel.hidden) datum.focus();
    });
    masik.setAttribute('aria-expanded', 'false');

    const sor = elem('div', 'hn-gombok');
    sor.append(
        gomb('hn-gomb hn-gomb-fo', h.soha ? tr('hn_did_now', 'Most csináltam') : tr('hn_reset', 'Ma csináltam'), () => muveletek.ma(h)),
        masik);
    return [sor, panel, gomb('hn-torles', tr('hn_delete_counter', 'Számláló törlése'), () => muveletek.torles(h))];
}

function alcim(enyem, rekord, sablonok) {
    if (!enyem) return tr('hn_group_counts', 'fő viszi a csoportban');
    let szoveg;
    if (enyem.soha) {
        szoveg = tr('hn_never_card', 'Még sosem csináltad');
    } else {
        const napok = napokOta(enyem.utoljara);
        szoveg = napok >= rekord ? rekordSzoveg(napok, rekord) : tr('hn_sub', 'rekord {n}, még {d} nap', { n: rekord, d: rekord - napok });
    }
    const sablon = sablonok.find(x => x.id === enyem.sablon_id);
    if (sablon && !sablon.jovahagyva) szoveg += ', ' + tr('pending_approval_lc', 'jóváhagyásra vár');
    return szoveg;
}

function szamlaloSor({ k, enyem, sorok }, sorszam, sablonok, muveletek) {
    const helyek = helyezesek(sorok);
    // a mostani sorozat is lehet már hosszabb, mint az elmentett rekord
    const rekord = enyem && !enyem.soha ? Math.max(enyem.rekord, napokOta(enyem.utoljara)) : 0;
    const kartya = elem('div', `hn-kartya${enyem ? '' : ' hn-tobbi'}${enyem?.soha ? ' hn-soha' : ''}`);

    const fej = elem('button', 'hn-fej');
    fej.type = 'button';
    const szam = elem('span', 'hn-szam', enyem ? (enyem.soha ? '' : napokOta(enyem.utoljara)) : sorok.length);
    if (enyem?.soha) szam.innerHTML = CSILLAG;
    const szoveg = elem('span', 'hn-fej-szoveg');
    szoveg.append(
        elem('b', 'hn-nev', szamlaloNev(sorok[0], sablonok)),
        elem('span', 'hn-al', alcim(enyem, rekord, sablonok)));
    const nyil = elem('span', 'hn-nyil');
    nyil.innerHTML = NYIL;
    fej.append(szoveg, szam, nyil);
    if (enyem && !enyem.soha) fej.append(sav(napokOta(enyem.utoljara), rekord));

    const reszlet = elem('div', 'hn-reszlet');
    reszlet.id = `hn-reszlet-${enyem ? 'sajat' : 'csoport'}-${sorszam}`;
    reszlet.append(...rangsor(sorok, helyek), ...(enyem ? gombok(enyem, muveletek) : []));

    const allit = (nyitva) => {
        fej.setAttribute('aria-expanded', String(nyitva));
        reszlet.hidden = !nyitva;
    };
    fej.setAttribute('aria-controls', reszlet.id);
    allit(nyitottak()[k] ?? !!(enyem && !enyem.soha && sorok.length > 1));
    fej.addEventListener('click', () => {
        allit(reszlet.hidden);
        nyitottMentes(k, !reszlet.hidden);
    });
    kartya.append(fej, reszlet);
    return kartya;
}

// ---------- Az oldal ----------

// Még nincs saját számláló: hat népszerű közül egy bökéssel indítható (mai kezdéssel), vagy jöhet saját
function uresOldal(sablonok, muveletek) {
    const otletek = sablonok.filter(x => x.jovahagyva).slice(0, 6);
    return uresKartya({
        cim: tr('hn_empty_title', 'Még nincs számlálód'),
        leiras: tr('hn_empty_text', 'Válassz egyet, és már indul is a számolás. Később a többiekkel is összevetheted.'),
        otletCim: tr('hn_popular', 'Népszerű számlálók'),
        otletek: otletek.map(sablonNev),
        onOtlet: (i, gomb) => muveletek.indul(otletek[i], gomb),
        gomb: tr('hn_own_counter', 'Saját számláló'),
        katt: () => document.getElementById('hn-uj-nyito').click(),
    });
}

export function kirajzolas(osszes, sablonok, muveletek) {
    const en = sajatAzonosito();
    // számlálónként: sablonos a sablon_id, a régi (sablon nélküli) a neve szerint
    const csoportok = new Map();
    osszes.forEach(h => {
        const k = h.sablon_id || kulcs(h.mit);
        if (!csoportok.has(k)) csoportok.set(k, { k, sorok: [] });
        csoportok.get(k).sorok.push(h);
    });
    const mind = [...csoportok.values()].map(c => ({ ...c, enyem: c.sorok.find(h => h.user_id === en) }));
    // a "sosem csináltam" saját számlálók a lista aljára, a csoporté közül a népszerűbbek előre
    const sajat = mind.filter(c => c.enyem).sort((a, b) => Number(a.enyem.soha) - Number(b.enyem.soha));
    const tobbi = mind.filter(c => !c.enyem).sort((a, b) => b.sorok.length - a.sorok.length);

    document.getElementById('sajat-szamlalok').replaceChildren(...(sajat.length
        ? sajat.map((c, i) => szamlaloSor(c, i, sablonok, muveletek))
        : [uresOldal(sablonok, muveletek)]));
    document.getElementById('csoport-szamlalok').hidden = !tobbi.length;
    document.getElementById('csoport-sorok').replaceChildren(...tobbi.map((c, i) => szamlaloSor(c, i, sablonok, muveletek)));
}

export function uzenet(szoveg) {
    document.getElementById('sajat-szamlalok').replaceChildren(elem('p', 'hn-ures', szoveg));
}
