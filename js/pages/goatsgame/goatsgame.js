// Goats Game: pontozótábla a csoport tagjainak, Supabase-ben tárolva.
// Ez a vezérlő: az állapot (játékosok, színek, játékok) itt van, és ez köti össze az adatréteget
// (goatsgame-adat.js) a megjelenítéssel (goatsgame-megjelenites.js).
// Minden user_id-ra kulcsolt, így az átnevezés nem veszít adatot; a hozzáférést az RLS a csoporttagságra szűri.
import { ready, getState } from '../../hitelesites.js';
import { SZINEK, szinPottyok } from '../../segedek/szin-pottyok.js';
import { betolt, ir } from '../../segedek/adat-gyorsitotar.js';
import {
    tabellaLekerese, jatekosSzinMentese, jatekFelvetele, meccsMentese, meccsModositasa, meccsTorlese, jatekTorlese,
} from './goatsgame-adat.js';
import {
    ALAP_SZIN, jatekosSzine, jatekosSzinFrissitese, tablaKirajzolasa, jatekListaKirajzolasa,
    ujJatekModalZarasa, meccsSzerkesztesVege,
} from './goatsgame-megjelenites.js';

const SZIN_MINTA = /^#[0-9a-f]{6}$/i;

let jatekosok = [];          // [{ user_id, display_name }]
let jatekosSzinek = new Map(); // user_id -> '#rrggbb'
let jatekok = [];            // [{ id, nev, szin, meccsek: [{ id, letrehozva, pontok: Map(user_id -> pont) }] }]

// amit a tábla és a játéklista gombjai hívnak (callbackek a megjelenítésnek)
const MUVELETEK = {
    szinValtaskor: frissitJatekosSzinet,
    meccsHozzaadasakor: ujMeccsHozzaadasa,
    meccsModositasakor: meccsPontjainakMentese,
    meccsTorlesekor: meccsTorlesKerese,
    jatekTorlesekor: jatekTorlesKerese,
};

function aktualisCsoportId() {
    return getState()?.group?.id || null;
}

function kirajzolas() {
    tablaKirajzolasa({ jatekosok, jatekosSzinek, jatekok }, MUVELETEK);
}

async function indit() {
    // az új játék ablak: színpöttyök, Enter, háttérre kattintás és Esc (eddig ez nem futott le, és a
    // háttérre kattintás egy nem létező függvényt hívott)
    ujJatekAblakBekotese();

    await ready;
    jatekosok = (getState()?.members || []).map(m => ({ user_id: m.user_id, display_name: m.display_name }));
    kirajzolas();
    await betoltes();
}

// Előbb az utoljára látott tábla jelenik meg azonnal, a friss adat a háttérben érkezik
// (js/segedek/adat-gyorsitotar.js). A tárolt formátum a nyers lekérdezési eredmény.
async function betoltes() {
    const groupId = aktualisCsoportId();
    if (!groupId) return;

    await betolt('goatsgame', () => tabellaLekerese(groupId), (adat) => {
        allapotBeallitasa(adat);
        kirajzolas();
    });
}

function allapotBeallitasa({ szinek, jatekok: jatekSorok }) {
    jatekosSzinek = new Map(szinek.map(sor => [sor.user_id, sor.szin]));
    jatekok = jatekSorok.map(j => ({
        id: j.id,
        nev: j.nev,
        szin: j.szin,
        meccsek: (j.goatgame_meccsek || [])
            .slice()
            .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
            .map(m => ({ id: m.id, letrehozva: m.created_at, pontok: new Map((m.goatgame_pontok || []).map(p => [p.user_id, p.pont])) })),
    }));
}

// Helyi módosítás után a tárolt példány is frissül (a következő betöltés a mostani állapotot mutatja)
function allapotTarolasa() {
    ir('goatsgame', {
        szinek: [...jatekosSzinek].map(([user_id, szin]) => ({ user_id, szin })),
        jatekok: jatekok.map(j => ({
            id: j.id,
            nev: j.nev,
            szin: j.szin,
            goatgame_meccsek: j.meccsek.map(m => ({
                id: m.id,
                created_at: m.letrehozva || '',
                goatgame_pontok: [...m.pontok].map(([user_id, pont]) => ({ user_id, pont })),
            })),
        })),
    });
}

// --- Műveletek ---

async function frissitJatekosSzinet(userId, picker) {
    const ujSzin = picker.value.toLowerCase();
    const regiSzin = jatekosSzine(jatekosSzinek, userId);
    if (!SZIN_MINTA.test(ujSzin) || ujSzin === regiSzin) return;

    const groupId = aktualisCsoportId();
    if (!groupId) return;

    // azonnal átszínezzük, hiba esetén visszaállítjuk
    jatekosSzinek.set(userId, ujSzin);
    jatekosSzinFrissitese(userId, ujSzin);

    const hiba = await jatekosSzinMentese(groupId, userId, ujSzin);
    if (hiba) {
        goatsAblak.toast(tr('err_color_save', 'Nem sikerült menteni a színt: {msg}', { msg: hiba.message }), 'hiba');
        jatekosSzinek.set(userId, regiSzin);
        picker.value = regiSzin;
        jatekosSzinFrissitese(userId, regiSzin);
        return;
    }
    allapotTarolasa();
}

async function mentUjJatek() {
    const nevInput = document.getElementById('ujJatekNevInput');
    const szinInput = document.getElementById('ujJatekSzinInput');

    const jatekNev = nevInput.value.trim();
    const szin = SZIN_MINTA.test(szinInput.value) ? szinInput.value.toLowerCase() : ALAP_SZIN;

    if (!jatekNev) {
        goatsAblak.toast(tr('err_game_name', 'Add meg a játék nevét.'), 'hiba');
        return;
    }

    const groupId = aktualisCsoportId();
    if (!groupId) {
        goatsAblak.toast(tr('err_game_add_need', 'A játék felvételéhez csoporttagság és internetkapcsolat kell.'), 'hiba');
        return;
    }

    const { data, error } = await jatekFelvetele(groupId, jatekNev, szin);
    if (error) {
        goatsAblak.toast(tr('err_game_add', 'Hiba történt a játék felvételekor: {msg}', { msg: error.message }), 'hiba');
        return;
    }

    jatekok.push({ id: data.id, nev: data.nev, szin: data.szin, meccsek: [] });
    allapotTarolasa();
    jatekListaKirajzolasa(jatekok, MUVELETEK);
    ujJatekModalZarasa();
}

async function ujMeccsHozzaadasa(jatek, gombElem) {
    if (jatekosok.length === 0) {
        goatsAblak.toast(tr('err_no_players', 'Nem sikerült betölteni a játékosokat.'), 'hiba');
        return;
    }

    // minden játékos pontja egy ablakban (js/segedek/ablakok.js), egész számra kerekítve és korlátozva
    const pontok = await goatsAblak.pontBekeres({
        cim: tr('match_new_title', 'Új meccs – {game}', { game: jatek.nev }),
        jatekosok: jatekosok.map(j => ({ user_id: j.user_id, nev: j.display_name })),
    });
    if (!pontok) return;

    gombElem.disabled = true;
    const { data: meccsId, error } = await meccsMentese(jatek.id, pontok);
    if (error) {
        goatsAblak.toast(tr('err_points_save', 'Hiba történt a pontok mentése során: {msg}', { msg: error.message }), 'hiba');
        gombElem.disabled = false;
        return;
    }

    jatek.meccsek.push({ id: meccsId, letrehozva: new Date().toISOString(), pontok: new Map(pontok.map(p => [p.user_id, p.pont])) });
    allapotTarolasa();
    kirajzolas();
}

// A helyben szerkesztett meccskártya Mentés gombja hívja; sikernél true (a kártya visszavált), hibánál
// false (a szerkesztő nyitva marad a beírt pontokkal)
async function meccsPontjainakMentese(jatek, meccs, pontok) {
    const hiba = await meccsModositasa(meccs.id, pontok);
    if (hiba) {
        goatsAblak.toast(tr('err_match_edit', 'Nem sikerült módosítani a meccset: {msg}', { msg: hiba.message }), 'hiba');
        return false;
    }

    pontok.forEach(p => meccs.pontok.set(p.user_id, p.pont));
    allapotTarolasa();
    meccsSzerkesztesVege();
    kirajzolas();
    return true;
}

async function meccsTorlesKerese(jatek, meccs) {
    if (!await goatsAblak.megerosites(tr('confirm_delete_match', 'Biztosan törlöd ezt a meccset ({game})?', { game: jatek.nev }), { gomb: tr('delete', 'Törlés'), veszely: true })) return;

    const hiba = await meccsTorlese(meccs.id);
    if (hiba) {
        goatsAblak.toast(tr('err_match_delete', 'Nem sikerült törölni a meccset: {msg}', { msg: hiba.message }), 'hiba');
        return;
    }

    jatek.meccsek = jatek.meccsek.filter(m => m.id !== meccs.id);
    allapotTarolasa();
    kirajzolas();
}

async function jatekTorlesKerese(jatek, gombElem) {
    if (!await goatsAblak.megerosites(tr('confirm_delete_game', 'Biztosan törölni szeretnéd ezt a játékot és a hozzá tartozó adatokat?'), { gomb: tr('delete', 'Törlés'), veszely: true })) return;

    gombElem.disabled = true;
    const hiba = await jatekTorlese(jatek.id);
    if (hiba) {
        goatsAblak.toast(tr('err_game_delete', 'Nem sikerült törölni a játékot: {msg}', { msg: hiba.message }), 'hiba');
        gombElem.disabled = false;
        return;
    }

    jatekok = jatekok.filter(j => j.id !== jatek.id);
    allapotTarolasa();
    kirajzolas();
}

function nyisdUjJatekModal() {
    if (window.goatsKapcsolok && !window.goatsKapcsolok.funkcioEngedelyezett('funkcio_jatek_felvetel')) {
        goatsAblak.toast(window.goatsKapcsolok.TILTVA_SZOVEG, 'info');
        return;
    }
    ujJatekNyito = document.activeElement;
    // új oszlop színe: az első kész szín, amit még egyik játék sem használ
    const foglalt = new Set(jatekok.map(j => String(j.szin || '').toLowerCase()));
    ujJatekSzinek.beallit(SZINEK.find(sz => !foglalt.has(sz)) || SZINEK[0]);
    document.getElementById('ujJatekSzinInput').value = ujJatekSzinek.ertek();
    document.getElementById('ujJatekNevInput').value = '';
    document.getElementById('ujJatekModal').hidden = false;
    document.getElementById('ujJatekNevInput')?.focus();
}

let ujJatekNyito = null;

function zardUjJatekModal() {
    document.getElementById('ujJatekModal').hidden = true;
    if (ujJatekNyito?.isConnected) ujJatekNyito.focus();
    ujJatekNyito = null;
}

let ujJatekSzinek = null;

function ujJatekAblakBekotese() {
    const ablak = document.getElementById('ujJatekModal');
    if (!ablak) return;
    ujJatekSzinek = szinPottyok(document.getElementById('ujJatekSzinek'), {
        cimkeId: 'uj-jatek-szin-cim',
        valtozas: (szin) => { document.getElementById('ujJatekSzinInput').value = szin; },
    });
    document.getElementById('ujJatekNevInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') mentUjJatek(); });
    ablak.addEventListener('click', (e) => { if (e.target === ablak) zardUjJatekModal(); });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || ablak.hidden || e.defaultPrevented) return;
        e.preventDefault();
        zardUjJatekModal();
    });
}

Object.assign(window, {
    nyisdUjJatekModal, zardUjJatekModal, ujJatekAblakBekotese, mentUjJatek
});
indit();
