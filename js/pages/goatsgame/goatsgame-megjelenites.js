// Tabella – megjelenítés: az Állás (rangsor), a Meccsek és az üres oldal. Minden az állapotból épül
// újra, így az összpont sosem csúszik el. Az adatbázist nem ismeri; a gombok a vezérlőtől kapott
// callbackeket hívják:
//   muveletek = { ujMeccs(), ujJatek(), jatekFelvesz(nev, gomb), meccsMenu(jatek, meccs) }
// A színek CSS-osztályként kerülnek az elemekre (window.szinOsztaly), nem inline stílusként; a sávok
// hossza is osztály (sav-0 … sav-20, 5%-os lépésekben, css/pages/goatsgame.css).
// A felhasználói szövegek (játéknév, játékosnév) textContent-tel kerülnek be, nem innerHTML-lel (XSS).
import { uresKartya } from '../../segedek/ures-kartya.js';
import { elem, rovidDatum, tagAvatar, teVagyNev } from '../tartozasok/tartozasok-tagok.js';

const PONTOK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>'; // statikus, saját rajz
const ALAP_SZIN = '#4caf50'; // akinek (vagy aminek) nincs saját színe
const MECCS_LAP = 15; // ennyi meccs látszik, a "Továbbiak" ennyivel bővíti

// a megjelenítés saját állapota: kinek látszik a játékonkénti bontása, melyik játékra szűr a Meccsek lista,
// és hány meccs látszik
const kinyitva = new Set();
let szuroJatekId = null;
let mutatott = MECCS_LAP;

export function szinBeallitasa(e, szin) {
    e.classList.add('szines', window.szinOsztaly(szin || ALAP_SZIN));
}

// Kerek szűrő- vagy választógomb; a játék színe pöttyként látszik rajta
export function csip(felirat, valasztott, katt, szin, osztaly = 'meccs-csip') {
    const g = elem('button', osztaly);
    g.type = 'button';
    g.setAttribute('aria-pressed', String(valasztott));
    if (szin) {
        const potty = elem('span', 'jatek-potty');
        szinBeallitasa(potty, szin);
        g.append(potty);
    }
    g.append(felirat);
    g.addEventListener('click', katt);
    return g;
}

export function meccsSzamSzoveg(db) {
    return tr('match_count', '{n} meccs', { n: db });
}

// Az egész oldal újrarajzolása az állapotból
export function tablaKirajzolasa(allapot, muveletek) {
    const vanJatek = allapot.jatekok.length > 0;
    document.getElementById('allas').hidden = !vanJatek;
    document.getElementById('meccsek').hidden = !vanJatek;
    document.getElementById('tabella-ures').hidden = vanJatek;
    if (!vanJatek) {
        uresKirajzolasa(muveletek);
        return;
    }
    allasKirajzolasa(allapot);
    meccsekKirajzolasa(allapot, muveletek);
}

function uresKirajzolasa(muveletek) {
    const otletek = [
        tr('idea_foosball', 'Csocsó'), 'Darts', tr('idea_billiards', 'Biliárd'), 'FIFA', tr('idea_pingpong', 'Pingpong'), 'Beer pong',
    ];
    document.getElementById('tabella-ures').replaceChildren(uresKartya({
        cim: tr('games_empty_title', 'Még nincs játék'),
        leiras: tr('games_empty_text', 'Koppints arra, amit játszani szoktatok, aztán rögzítsétek a meccseket.'),
        otletCim: tr('games_common', 'Gyakori játékok'),
        otletek,
        onOtlet: (i, gomb) => muveletek.jatekFelvesz(otletek[i], gomb),
        gomb: tr('other_game', 'Más játék'),
        katt: muveletek.ujJatek,
    }));
}

// a sáv hossza a legnagyobb értékhez mérve, 5%-os lépésekben (0 pontnál üres)
function sav(ertek, max) {
    const lepes = max > 0 && ertek > 0 ? Math.max(1, Math.round((ertek / max) * 20)) : 0;
    const kulso = elem('span', 'sav');
    kulso.append(elem('span', `sav-tolt sav-${lepes}`));
    return kulso;
}

// ---------- Állás: rangsor összpont szerint, a sáv a vezetőhöz mért állás ----------

function allasKirajzolasa({ jatekosok, jatekosSzinek, jatekok }) {
    const lista = document.getElementById('allasLista');
    const meccsDb = jatekok.reduce((ossz, j) => ossz + j.meccsek.length, 0);
    document.getElementById('meccsSzam').textContent = meccsSzamSzoveg(meccsDb);
    document.getElementById('allasTipp').hidden = !meccsDb || !jatekosok.length;

    if (jatekosok.length === 0) {
        lista.replaceChildren(elem('p', 'gg-halvany', tr('err_members_load', 'A csoport tagjai nem tölthetők be.')));
        return;
    }

    const osszpontok = osszpontSzamitas(jatekok);
    const sorrend = jatekosok
        .map((j, i) => ({ ...j, pont: osszpontok.get(j.user_id) || 0, i }))
        .sort((a, b) => b.pont - a.pont || a.i - b.i);
    const max = Math.max(0, ...sorrend.map(j => j.pont));

    let helyezes = 0;
    lista.replaceChildren(...sorrend.flatMap((jatekos, idx) => {
        // holtversenyben ugyanaz a helyezés
        if (idx === 0 || jatekos.pont !== sorrend[idx - 1].pont) helyezes = idx + 1;
        return allasSor(jatekos, helyezes, max, jatekosSzinek.get(jatekos.user_id), jatekok);
    }));
}

function allasSor(jatekos, helyezes, max, szin, jatekok) {
    const sor = elem('button', 'allas-sor');
    sor.type = 'button';
    szinBeallitasa(sor, szin);

    const nevResz = elem('span', 'allas-nev');
    nevResz.append(elem('span', 'allas-nev-szoveg', teVagyNev(jatekos.user_id)), sav(jatekos.pont, max));
    sor.append(elem('span', 'allas-hely', String(helyezes)), tagAvatar(jatekos.user_id), nevResz,
        elem('span', 'allas-pont', String(jatekos.pont)));

    const bontas = bontasElem(jatekos.user_id, jatekok);
    bontas.id = 'bontas-' + jatekos.user_id;
    bontas.hidden = !kinyitva.has(jatekos.user_id);
    sor.setAttribute('aria-expanded', String(!bontas.hidden));
    sor.setAttribute('aria-controls', bontas.id);
    sor.addEventListener('click', () => {
        bontas.hidden = !bontas.hidden;
        sor.setAttribute('aria-expanded', String(!bontas.hidden));
        if (bontas.hidden) kinyitva.delete(jatekos.user_id); else kinyitva.add(jatekos.user_id);
    });
    return [sor, bontas];
}

// egy játékos pontjai játékonként (csak amelyik játékban már volt meccs)
function bontasElem(userId, jatekok) {
    const doboz = elem('div', 'allas-bontas');
    const lejatszott = jatekok.filter(j => j.meccsek.length);
    if (!lejatszott.length) doboz.append(elem('span', 'gg-halvany', tr('no_matches_yet', 'Még nincs meccs.')));
    lejatszott.forEach(jatek => {
        const pont = jatek.meccsek.reduce((s, m) => s + (m.pontok.get(userId) || 0), 0);
        const sor = elem('span', 'bontas-csip');
        const potty = elem('span', 'jatek-potty');
        szinBeallitasa(potty, jatek.szin);
        sor.append(potty, `${jatek.nev} ${pont}`);
        doboz.append(sor);
    });
    return doboz;
}

function osszpontSzamitas(jatekok) {
    const ossz = new Map();
    jatekok.forEach(j => j.meccsek.forEach(m => {
        m.pontok.forEach((pont, userId) => ossz.set(userId, (ossz.get(userId) || 0) + pont));
    }));
    return ossz;
}

// ---------- Meccsek: a legújabb felül, játékonként szűrhető ----------

function meccsekKirajzolasa(allapot, muveletek) {
    const { jatekok } = allapot;
    const lejatszott = jatekok.filter(j => j.meccsek.length);
    if (szuroJatekId && !lejatszott.some(j => j.id === szuroJatekId)) szuroJatekId = null;

    // "Mind" + egy fül minden lejátszott játékra; egy játéknál nincs mit szűrni
    const szuro = document.getElementById('meccsSzuro');
    const szur = (id) => () => {
        szuroJatekId = id;
        mutatott = MECCS_LAP;
        meccsekKirajzolasa(allapot, muveletek);
    };
    szuro.hidden = lejatszott.length < 2;
    szuro.replaceChildren(csip(tr('filter_all', 'Mind'), !szuroJatekId, szur(null), null, 'szoveg-ful'),
        ...lejatszott.map(j => csip(j.nev, szuroJatekId === j.id, szur(j.id), null, 'szoveg-ful')));

    const meccsek = lejatszott
        .filter(j => !szuroJatekId || j.id === szuroJatekId)
        .flatMap(jatek => jatek.meccsek.map((meccs, sorszam) => ({ jatek, meccs, sorszam })))
        .sort((a, b) => String(b.meccs.letrehozva || '').localeCompare(String(a.meccs.letrehozva || '')) || b.sorszam - a.sorszam);

    const lista = document.getElementById('meccsLista');
    if (!meccsek.length) {
        const elso = elem('button', 'ablak-lab-gomb', tr('first_match', 'Első meccs rögzítése'));
        elso.type = 'button';
        elso.addEventListener('click', muveletek.ujMeccs);
        lista.replaceChildren(elem('p', 'gg-halvany', tr('no_matches_yet', 'Még nincs meccs.')), elso);
        return;
    }

    lista.replaceChildren(...meccsek.slice(0, mutatott).map(({ jatek, meccs }) => meccsKartya(jatek, meccs, allapot, muveletek)));
    if (meccsek.length > mutatott) {
        const tobb = elem('button', 'meccs-tobb', tr('more_n', 'Továbbiak ({n})', { n: meccsek.length - mutatott }));
        tobb.type = 'button';
        tobb.addEventListener('click', () => {
            const elsoUj = mutatott;
            mutatott += MECCS_LAP;
            meccsekKirajzolasa(allapot, muveletek);
            lista.children[elsoUj]?.querySelector('button').focus();
        });
        lista.append(tobb);
    }
}

function meccsKartya(jatek, meccs, { jatekosok, jatekosSzinek }, muveletek) {
    const kartya = elem('article', 'meccs-kartya');

    const menu = elem('button', 'meccs-menu-gomb');
    menu.type = 'button';
    menu.setAttribute('aria-label', `${tr('actions', 'Műveletek')}: ${jatek.nev}`);
    menu.innerHTML = PONTOK; // statikus, saját rajz
    menu.addEventListener('click', () => muveletek.meccsMenu(jatek, meccs));

    const fej = elem('div', 'meccs-fej');
    fej.append(elem('h3', 'meccs-cim', jatek.nev), elem('span', 'gg-halvany', rovidDatum(meccs.letrehozva)), menu);
    kartya.append(fej);

    // csak azok, akiknek van pontja ebben a meccsben
    const resztvevok = jatekosok.filter(j => meccs.pontok.has(j.user_id));
    const max = Math.max(0, ...resztvevok.map(j => meccs.pontok.get(j.user_id)));
    resztvevok.forEach(jatekos => {
        const pont = meccs.pontok.get(jatekos.user_id);
        const sor = elem('div', 'meccs-sor');
        szinBeallitasa(sor, jatekosSzinek.get(jatekos.user_id));
        sor.append(elem('span', 'meccs-nev', teVagyNev(jatekos.user_id)), sav(pont, max), elem('span', 'meccs-pont', String(pont)));
        kartya.append(sor);
    });
    return kartya;
}
