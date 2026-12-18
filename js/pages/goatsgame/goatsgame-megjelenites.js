// GoatsGame – megjelenítés: az Állás (rangsor), a Meccsek kártyái, a játéklista és az új játék ablaka.
// Minden az állapotból épül újra, így az összpont sosem csúszik el. Az adatbázist nem ismeri; a gombok a
// vezérlőtől kapott callbackeket hívják:
//   muveletek = { szinValtaskor(userId, picker), meccsHozzaadasakor(jatek, gomb),
//                 meccsModositasakor(jatek, meccs, pontok) → Promise<bool>,
//                 meccsTorlesekor(jatek, meccs), jatekTorlesekor(jatek, gomb) }
// Meccs módosítása helyben (C terv): a ceruzára a kártya −/+ mezőkre vált, alul Mégse / Mentés.
// A színek CSS-osztályként kerülnek az elemekre (window.szinOsztaly), nem inline stílusként; a sávok
// hossza is osztály (sav-0 … sav-20, 5%-os lépésekben, css/pages/goatsgame.css).
// A felhasználói szövegek (játéknév, játékosnév) textContent-tel kerülnek be, nem innerHTML-lel (XSS).

import { uresAllapot } from '../../segedek/ures-allapot.js';

const KUKA = '<span class="rajz-ikon rajz-kuka" aria-hidden="true"></span>' // a haver rajza (img/nav/bin.webp), css/base/segedosztalyok.css;

const CERUZA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>'; // statikus, saját rajz
const PONT_HATAR = 1000000; // mint az adatbázis CHECK-je és a pontbeíró ablak

export const ALAP_SZIN = '#4caf50';

// a megjelenítés saját állapota: kinek látszik a játékonkénti bontása, és melyik játékra szűr a Meccsek lista
const kinyitva = new Set();
let szuroJatekId = null;
let utolsoAllapot = null;
let utolsoMuveletek = null;
// a helyben szerkesztett meccs: { meccsId, pontok: Map(user_id -> beírt szöveg) }; a beírt értékek
// egy háttérbeli újrarajzolást (friss adat érkezése) is túlélnek
let szerkesztes = null;

// a vezérlő hívja sikeres mentés után, a következő újrarajzolás már a sima kártyát mutatja
export function meccsSzerkesztesVege() {
    szerkesztes = null;
}

function pontErtek(szoveg) {
    const pont = Math.round(Number(szoveg));
    return Number.isFinite(pont) ? Math.max(-PONT_HATAR, Math.min(PONT_HATAR, pont)) : 0;
}

function szerkesztesInditasa(meccs, jatekosok) {
    szerkesztes = {
        meccsId: meccs.id,
        pontok: new Map(jatekosok.map(j => [j.user_id, String(meccs.pontok.get(j.user_id) ?? 0)])),
    };
    meccsekKirajzolasa(utolsoAllapot, utolsoMuveletek);
    document.querySelector('#meccsLista .meccs-szerkeszto .app-pont-mezo')?.focus();
}

function szerkesztesMegszakitasa(meccsId) {
    szerkesztes = null;
    meccsekKirajzolasa(utolsoAllapot, utolsoMuveletek);
    document.querySelector(`#meccsLista [data-meccs-id="${meccsId}"] .szerkeszt-gomb`)?.focus();
}

function ikonGomb(osztaly, ikonSvg, cimke, katt) {
    const g = elem('button', osztaly);
    g.type = 'button';
    g.title = cimke;
    g.setAttribute('aria-label', cimke);
    g.innerHTML = ikonSvg; // statikus, saját rajz
    g.addEventListener('click', katt);
    return g;
}

// A szerkesztő kártya teste: játékosonként név, −, szám, +; alul Mégse / Mentés
function szerkesztoSorok(kartya, jatek, meccs, jatekosok, muveletek) {
    kartya.classList.add('meccs-szerkeszto');
    const lista = elem('div', 'app-pont-lista');
    jatekosok.forEach(jatekos => {
        const sor = elem('div', 'app-pont-sor');
        const nev = jatekos.display_name;
        const minusz = elem('button', 'app-pont-gomb', '−');
        const plusz = elem('button', 'app-pont-gomb', '+');
        minusz.type = plusz.type = 'button';
        minusz.setAttribute('aria-label', tr('points_minus', '{name}: eggyel kevesebb', { name: nev }));
        plusz.setAttribute('aria-label', tr('points_plus', '{name}: eggyel több', { name: nev }));
        const mezo = elem('input', 'app-pont-mezo');
        mezo.type = 'number';
        mezo.inputMode = 'numeric';
        mezo.step = '1';
        mezo.value = szerkesztes.pontok.get(jatekos.user_id) ?? '0';
        mezo.setAttribute('aria-label', tr('points_of', '{name} pontja', { name: nev }));
        const beir = (ertek) => { mezo.value = ertek; szerkesztes?.pontok.set(jatekos.user_id, ertek); };
        mezo.addEventListener('input', () => beir(mezo.value));
        mezo.addEventListener('keydown', (e) => { if (e.key === 'Enter') mentes(); });
        minusz.addEventListener('click', () => beir(String(pontErtek(mezo.value) - 1)));
        plusz.addEventListener('click', () => beir(String(pontErtek(mezo.value) + 1)));
        sor.append(elem('span', 'app-pont-nev', nev), minusz, mezo, plusz);
        lista.append(sor);
    });

    const gombok = elem('div', 'meccs-szerkeszto-gombok');
    const megse = elem('button', 'app-gomb-masodlagos', tr('cancel', 'Mégse'));
    const ment = elem('button', 'app-gomb-fo', tr('save', 'Mentés'));
    megse.type = ment.type = 'button';
    megse.addEventListener('click', () => szerkesztesMegszakitasa(meccs.id));

    async function mentes() {
        if (!szerkesztes || ment.disabled) return;
        const pontok = jatekosok.map(j => ({ user_id: j.user_id, pont: pontErtek(szerkesztes.pontok.get(j.user_id)) }));
        megse.disabled = ment.disabled = true;
        const sikerult = await muveletek.meccsModositasakor(jatek, meccs, pontok);
        if (!sikerult) megse.disabled = ment.disabled = false;
    }
    ment.addEventListener('click', mentes);

    gombok.append(megse, ment);
    kartya.append(lista, gombok);
}

function szinBeallitasa(elem, szin) {
    [...elem.classList].filter(o => o.startsWith('szin-')).forEach(o => elem.classList.remove(o));
    const osztaly = typeof window.szinOsztaly === 'function' ? window.szinOsztaly(szin || ALAP_SZIN) : 'szin-ures';
    elem.classList.add('szines', osztaly);
}

export function jatekosSzine(jatekosSzinek, userId) {
    return jatekosSzinek.get(userId) || ALAP_SZIN;
}

// Egy játékos elemeinek átszínezése (újrarajzolás nélkül, pl. színválasztáskor)
export function jatekosSzinFrissitese(userId, szin) {
    document.querySelectorAll(`#allasLista [data-user-id="${userId}"], #meccsLista [data-user-id="${userId}"]`)
        .forEach(elem => szinBeallitasa(elem, szin));
}

// Az egész oldal újrarajzolása az állapotból: Állás, Meccsek és a játéklista
export function tablaKirajzolasa(allapot, muveletek) {
    utolsoAllapot = allapot;
    utolsoMuveletek = muveletek;
    allasKirajzolasa(allapot);
    meccsekKirajzolasa(allapot, muveletek);
    jatekListaKirajzolasa(allapot.jatekok, muveletek);
}

function elem(tag, osztaly, szoveg) {
    const e = document.createElement(tag);
    if (osztaly) e.className = osztaly;
    if (szoveg !== undefined) e.textContent = szoveg;
    return e;
}

// a sáv hossza a legnagyobb értékhez mérve, 5%-os lépésekben (0 pontnál üres)
function savOsztaly(ertek, max) {
    if (!(max > 0) || !(ertek > 0)) return 'sav-0';
    return 'sav-' + Math.max(1, Math.round((ertek / max) * 20));
}

function sav(ertek, max) {
    const kulso = elem('span', 'sav');
    kulso.append(elem('span', 'sav-tolt ' + savOsztaly(ertek, max)));
    return kulso;
}

function monogram(nev) {
    const m = elem('span', 'monogram', (String(nev || '?').trim()[0] || '?').toUpperCase());
    m.setAttribute('aria-hidden', 'true');
    return m;
}

function meccsSzamSzoveg(db) {
    return tr('match_count', '{n} meccs', { n: db });
}

// --- Állás: rangsor összpont szerint, a sáv a vezetőhöz mért állás ---

function allasKirajzolasa({ jatekosok, jatekosSzinek, jatekok }) {
    const lista = document.getElementById('allasLista');
    const szamlalo = document.getElementById('meccsSzam');
    const tipp = document.getElementById('allasTipp');
    if (!lista) return;
    lista.replaceChildren();

    const meccsDb = jatekok.reduce((ossz, j) => ossz + j.meccsek.length, 0);
    if (szamlalo) szamlalo.textContent = meccsDb ? meccsSzamSzoveg(meccsDb) : '';
    if (tipp) tipp.hidden = !meccsDb || !jatekosok.length;

    if (jatekosok.length === 0) {
        lista.append(elem('p', 'ures-uzenet', tr('err_members_load', 'A csoport tagjai nem tölthetők be.')));
        return;
    }

    const osszpontok = osszpontSzamitas(jatekok);
    const sorrend = jatekosok
        .map((j, i) => ({ ...j, pont: osszpontok.get(j.user_id) || 0, i }))
        .sort((a, b) => b.pont - a.pont || a.i - b.i);
    const max = Math.max(0, ...sorrend.map(j => j.pont));

    let helyezes = 0;
    sorrend.forEach((jatekos, idx) => {
        // holtversenyben ugyanaz a helyezés
        if (idx === 0 || jatekos.pont !== sorrend[idx - 1].pont) helyezes = idx + 1;

        const sor = elem('button', 'allas-sor');
        sor.type = 'button';
        sor.dataset.userId = jatekos.user_id;
        szinBeallitasa(sor, jatekosSzine(jatekosSzinek, jatekos.user_id));

        const nevResz = elem('span', 'allas-nev');
        nevResz.append(elem('span', 'allas-nev-szoveg', jatekos.display_name), sav(jatekos.pont, max));
        sor.append(elem('span', 'allas-hely', String(helyezes)), monogram(jatekos.display_name), nevResz,
            elem('span', 'allas-pont', String(jatekos.pont)));

        const bontas = bontasElem(jatekos.user_id, jatekok);
        bontas.id = 'bontas-' + jatekos.user_id;
        const nyitva = kinyitva.has(jatekos.user_id);
        bontas.hidden = !nyitva;
        sor.setAttribute('aria-expanded', String(nyitva));
        sor.setAttribute('aria-controls', bontas.id);
        sor.addEventListener('click', () => {
            const most = bontas.hidden;
            bontas.hidden = !most;
            sor.setAttribute('aria-expanded', String(most));
            if (most) kinyitva.add(jatekos.user_id); else kinyitva.delete(jatekos.user_id);
        });

        lista.append(sor, bontas);
    });
}

// egy játékos pontjai játékonként (csak amelyik játékban már volt meccs)
function bontasElem(userId, jatekok) {
    const doboz = elem('div', 'allas-bontas');
    const sorok = jatekok
        .filter(j => j.meccsek.length)
        .map(j => ({ jatek: j, pont: j.meccsek.reduce((s, m) => s + (m.pontok.get(userId) || 0), 0) }));
    if (!sorok.length) {
        doboz.append(elem('span', 'ures-uzenet', tr('no_matches_yet', 'Még nincs lejátszott meccs.')));
        return doboz;
    }
    sorok.forEach(({ jatek, pont }) => {
        const chip = elem('span', 'bontas-chip');
        szinBeallitasa(chip, jatek.szin);
        chip.append(elem('span', 'bontas-potty'), document.createTextNode(`${jatek.nev} ${pont}`));
        doboz.append(chip);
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

// --- Meccsek: kártyánként a játékosok pontjai sávval, a legújabb felül, játékonként szűrhető ---

function datumSzoveg(iso) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    const locale = window.goatsNyelv?.locale?.() || document.documentElement.lang || 'hu';
    return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

function meccsekKirajzolasa({ jatekosok, jatekosSzinek, jatekok }, muveletek) {
    const lista = document.getElementById('meccsLista');
    const szuro = document.getElementById('meccsSzuro');
    if (!lista) return;
    lista.replaceChildren();

    const lejatszott = jatekok.filter(j => j.meccsek.length);
    if (szuroJatekId && !lejatszott.some(j => j.id === szuroJatekId)) szuroJatekId = null;
    if (szuro) szuroKirajzolasa(szuro, lejatszott);

    const meccsek = lejatszott
        .filter(j => !szuroJatekId || j.id === szuroJatekId)
        .flatMap(j => j.meccsek.map((m, sorszam) => ({ jatek: j, meccs: m, sorszam })))
        .sort((a, b) => String(b.meccs.letrehozva || '').localeCompare(String(a.meccs.letrehozva || '')) || b.sorszam - a.sorszam);

    // a szerkesztett meccs eltűnt (törölték, vagy a szűrő kiszűrte): a szerkesztés is véget ér
    if (szerkesztes && !meccsek.some(({ meccs }) => meccs.id === szerkesztes.meccsId)) szerkesztes = null;

    if (!meccsek.length) {
        lista.append(elem('p', 'ures-uzenet', tr('no_matches_yet', 'Még nincs lejátszott meccs.')));
        return;
    }

    meccsek.forEach(({ jatek, meccs }) => {
        const kartya = elem('article', 'meccs-kartya');
        szinBeallitasa(kartya, jatek.szin);

        const fej = elem('div', 'meccs-fej');
        const jobb = elem('span', 'meccs-fej-jobb');
        const datum = datumSzoveg(meccs.letrehozva);
        if (datum) jobb.append(elem('span', 'meccs-datum', datum));

        const szerkesztve = szerkesztes?.meccsId === meccs.id;
        kartya.dataset.meccsId = meccs.id;
        if (szerkesztes && !szerkesztve) kartya.classList.add('halvany');
        if (!szerkesztve) {
            jobb.append(
                ikonGomb('torles-gomb szerkeszt-gomb', CERUZA, tr('edit_match_of', '{game}: meccs módosítása', { game: jatek.nev }),
                    () => szerkesztesInditasa(meccs, jatekosok)),
                ikonGomb('torles-gomb', KUKA, tr('delete_match_of', '{game}: meccs törlése', { game: jatek.nev }),
                    () => muveletek.meccsTorlesekor(jatek, meccs)),
            );
        }
        fej.append(elem('h3', 'meccs-cim', jatek.nev), jobb);
        kartya.append(fej);

        if (szerkesztve) {
            szerkesztoSorok(kartya, jatek, meccs, jatekosok, muveletek);
            lista.append(kartya);
            return;
        }

        const max = Math.max(0, ...jatekosok.map(j => meccs.pontok.get(j.user_id) || 0));
        jatekosok.forEach(jatekos => {
            const pont = meccs.pontok.get(jatekos.user_id) ?? 0;
            const sor = elem('div', 'meccs-sor');
            sor.dataset.userId = jatekos.user_id;
            szinBeallitasa(sor, jatekosSzine(jatekosSzinek, jatekos.user_id));
            sor.append(elem('span', 'meccs-nev', jatekos.display_name), sav(pont, max), elem('span', 'meccs-pont', String(pont)));
            kartya.append(sor);
        });

        lista.append(kartya);
    });
}

// "Mind" + egy gomb minden lejátszott játékra; egy játéknál nincs mit szűrni, ilyenkor rejtve
function szuroKirajzolasa(szuro, lejatszott) {
    szuro.replaceChildren();
    szuro.hidden = lejatszott.length < 2;
    if (szuro.hidden) return;

    const gomb = (felirat, id) => {
        const g = elem('button', 'szuro-chip', felirat);
        g.type = 'button';
        g.setAttribute('aria-pressed', String(szuroJatekId === id));
        g.addEventListener('click', () => {
            szuroJatekId = id;
            if (utolsoAllapot) meccsekKirajzolasa(utolsoAllapot, utolsoMuveletek);
        });
        return g;
    };
    szuro.append(gomb(tr('filter_all', 'Mind'), null), ...lejatszott.map(j => gomb(j.nev, j.id)));
}

export function jatekListaKirajzolasa(jatekok, muveletek) {
    const jatekLista = document.getElementById('jatekLista');
    if (!jatekLista) return;
    jatekLista.replaceChildren();

    // még nincs játék: közös üres állapot a kártyán belül (keret nélkül), a gombja az "Új játék" ablakot nyitja
    if (!jatekok.length) {
        jatekLista.append(uresAllapot({
            ikon: 'serleg',
            cim: tr('games_empty_title', 'Még nincs játék'),
            szoveg: tr('games_empty_text', 'Vegyétek fel, mit szoktatok játszani (pl. darts, beer pong), és itt gyűlnek a pontok.'),
            gomb: tr('new_game', 'Új játék'),
            katt: ujJatekModalNyitasa,
            beagyazott: true,
        }));
        return;
    }

    jatekok.forEach(jatek => {
        const lejatszva = jatek.meccsek.length > 0;

        const jatekElem = document.createElement('div');
        jatekElem.className = 'jatek-elem';
        jatekElem.dataset.jatekId = jatek.id;

        const span = document.createElement('span');
        span.className = 'jatek-nev';
        const potty = document.createElement('span');
        potty.className = 'jatek-potty';
        szinBeallitasa(potty, jatek.szin);
        span.append(potty, document.createTextNode(jatek.nev));

        const gombokKontener = document.createElement('div');
        gombokKontener.className = 'jatek-gombok';

        const pontGomb = document.createElement('button');
        pontGomb.type = 'button';
        pontGomb.className = 'teljesit-gomb';
        pontGomb.textContent = lejatszva ? tr('done_check', 'Kész ✓') : tr('done', 'Kész');
        pontGomb.disabled = lejatszva;
        pontGomb.addEventListener('click', () => muveletek.meccsHozzaadasakor(jatek, pontGomb));

        const torlesGomb = document.createElement('button');
        torlesGomb.type = 'button';
        torlesGomb.className = 'torles-gomb';
        torlesGomb.title = tr('delete_game_title', 'Játék törlése');
        torlesGomb.setAttribute('aria-label', tr('delete_of', '{name} törlése', { name: jatek.nev }));
        torlesGomb.innerHTML = KUKA; // statikus, saját SVG
        torlesGomb.addEventListener('click', () => muveletek.jatekTorlesekor(jatek, torlesGomb));

        gombokKontener.append(pontGomb, torlesGomb);
        jatekElem.append(span, gombokKontener);
        jatekLista.appendChild(jatekElem);
    });
}

// --- Új játék ablak ---

export function ujJatekModalNyitasa() {
    const modal = document.getElementById('ujJatekModal');
    if (modal) {
        modal.hidden = false;
        document.getElementById('ujJatekNevInput').focus();
    }
}

export function ujJatekModalZarasa() {
    const modal = document.getElementById('ujJatekModal');
    if (modal) {
        modal.hidden = true;
        document.getElementById('ujJatekNevInput').value = '';
    }
}
