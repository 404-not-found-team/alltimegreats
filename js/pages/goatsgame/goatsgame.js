// Tabella: a csoport játékai, meccsei és összpontjai, Supabase-ben tárolva.
// Ez a vezérlő: az állapot (játékosok, színek, játékok) itt van, és ez köti össze az adatréteget
// (goatsgame-adat.js) a megjelenítéssel (goatsgame-megjelenites.js) és a lapokkal (goatsgame-lapok.js).
// Minden user_id-ra kulcsolt, így az átnevezés nem veszít adatot; a hozzáférést az RLS a csoporttagságra szűri.
import { ready, getState } from '../../hitelesites.js';
import { SZINEK } from '../../segedek/szin-pottyok.js';
import { betolt, ir } from '../../segedek/adat-gyorsitotar.js';
import { szinekBeallit } from '../tartozasok/tartozasok-tagok.js';
import { tabellaLekerese, jatekFelvetele, meccsMentese, meccsModositasa, meccsTorlese, jatekTorlese } from './goatsgame-adat.js';
import { tablaKirajzolasa } from './goatsgame-megjelenites.js';
import {
    felvetelNyitasa, jatekokLapNyitasa, lapokBekotese, meccsLapNyitasa, meccsMenuNyitasa, ujJatekNyitasa,
} from './goatsgame-lapok.js';

let jatekosok = [];          // [{ user_id, display_name }]
let jatekosSzinek = new Map(); // user_id -> '#rrggbb'
let jatekok = [];            // [{ id, nev, szin, meccsek: [{ id, letrehozva, pontok: Map(user_id -> pont) }] }]

function aktualisCsoportId() {
    return getState()?.group?.id || null;
}

function kirajzolas() {
    tablaKirajzolasa({ jatekosok, jatekosSzinek, jatekok }, {
        ujMeccs,
        ujJatek,
        jatekFelvesz: otletFelvetele,
        meccsMenu: (jatek, meccs) => meccsMenuNyitasa(jatek, meccs, () => meccsLapNyitasa(jatekok, jatekosok, { jatek, meccs })),
    });
}

async function indit() {
    lapokBekotese({ meccsMentes, meccsModositas, meccsTorles, jatekMentes, jatekTorles });
    document.getElementById('felvetel-gomb').addEventListener('click', () => felvetelNyitasa({
        vanJatek: jatekok.length > 0,
        ujMeccs,
        ujJatek,
        kezeles: () => jatekokLapNyitasa(jatekok),
    }));

    await ready;
    jatekosok = (getState()?.members || []).map(m => ({ user_id: m.user_id, display_name: m.display_name }));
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
    szinekBeallit(szinek);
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

// ---------- Műveletek ----------

function ujMeccs() {
    if (jatekosok.length === 0) {
        goatsAblak.toast(tr('err_no_players', 'Nem sikerült betölteni a játékosokat.'), 'hiba');
        return;
    }
    meccsLapNyitasa(jatekok, jatekosok);
}

// Az első kész szín, amit még egyik játék sem használ
function szabadSzin() {
    const foglalt = new Set(jatekok.map(j => String(j.szin || '').toLowerCase()));
    return SZINEK.find(sz => !foglalt.has(sz)) || SZINEK[0];
}

// A játékfelvétel a developer oldalon kikapcsolható
function jatekFelvetelTiltva() {
    if (!window.goatsKapcsolok || window.goatsKapcsolok.funkcioEngedelyezett('funkcio_jatek_felvetel')) return false;
    goatsAblak.toast(window.goatsKapcsolok.TILTVA_SZOVEG, 'info');
    return true;
}

function ujJatek() {
    if (!jatekFelvetelTiltva()) ujJatekNyitasa(szabadSzin());
}

// Az üres oldal egy ötletére bökve rögtön felvesszük a játékot
async function otletFelvetele(nev, gomb) {
    if (jatekFelvetelTiltva()) return;
    gomb.disabled = true;
    await jatekMentes(nev, szabadSzin());
    gomb.disabled = false;
}

async function jatekMentes(nev, szin) {
    const groupId = aktualisCsoportId();
    if (!groupId) {
        goatsAblak.toast(tr('err_game_add_need', 'A játék felvételéhez csoporttagság és internetkapcsolat kell.'), 'hiba');
        return false;
    }
    const { data, error } = await jatekFelvetele(groupId, nev, szin);
    if (error) {
        goatsAblak.toast(tr('err_game_add', 'Hiba történt a játék felvételekor: {msg}', { msg: error.message }), 'hiba');
        return false;
    }
    jatekok.push({ id: data.id, nev: data.nev, szin: data.szin, meccsek: [] });
    allapotTarolasa();
    kirajzolas();
    return true;
}

async function meccsMentes(jatekId, pontok) {
    const { data: meccsId, error } = await meccsMentese(jatekId, pontok);
    if (error) {
        goatsAblak.toast(tr('err_points_save', 'Hiba történt a pontok mentése során: {msg}', { msg: error.message }), 'hiba');
        return false;
    }
    jatekok.find(j => j.id === jatekId)?.meccsek
        .push({ id: meccsId, letrehozva: new Date().toISOString(), pontok: new Map(pontok.map(p => [p.user_id, p.pont])) });
    allapotTarolasa();
    kirajzolas();
    return true;
}

async function meccsModositas(jatek, meccs, pontok) {
    const hiba = await meccsModositasa(meccs.id, pontok);
    if (hiba) {
        goatsAblak.toast(tr('err_match_edit', 'Nem sikerült módosítani a meccset: {msg}', { msg: hiba.message }), 'hiba');
        return false;
    }
    // közben friss adat érkezhetett, ezért a mostani állapotban keressük meg
    const mostani = jatekok.find(j => j.id === jatek.id)?.meccsek.find(m => m.id === meccs.id);
    if (mostani) pontok.forEach(p => mostani.pontok.set(p.user_id, p.pont));
    allapotTarolasa();
    kirajzolas();
    return true;
}

async function meccsTorles(jatek, meccs) {
    const szoveg = tr('match_ask_delete', '{game}: a meccs pontjai is törlődnek.', { game: jatek.nev });
    if (!await goatsAblak.megerosites(szoveg, { cim: tr('match_ask_delete_title', 'Törlöd a meccset?'), gomb: tr('delete', 'Törlés'), veszely: true })) return;

    const hiba = await meccsTorlese(meccs.id);
    if (hiba) {
        goatsAblak.toast(tr('err_match_delete', 'Nem sikerült törölni a meccset: {msg}', { msg: hiba.message }), 'hiba');
        return;
    }
    const mostani = jatekok.find(j => j.id === jatek.id);
    if (mostani) mostani.meccsek = mostani.meccsek.filter(m => m.id !== meccs.id);
    allapotTarolasa();
    kirajzolas();
}

async function jatekTorles(jatek) {
    const szoveg = jatek.meccsek.length
        ? tr('game_ask_delete', 'A játék mind a {n} meccsével és pontjaival együtt törlődik.', { n: jatek.meccsek.length })
        : tr('game_ask_delete_empty', 'Ehhez a játékhoz még nincs meccs.');
    const cim = tr('game_ask_delete_title', 'Törlöd: {name}?', { name: jatek.nev });
    if (!await goatsAblak.megerosites(szoveg, { cim, gomb: tr('delete', 'Törlés'), veszely: true })) return;

    const hiba = await jatekTorlese(jatek.id);
    if (hiba) {
        goatsAblak.toast(tr('err_game_delete', 'Nem sikerült törölni a játékot: {msg}', { msg: hiba.message }), 'hiba');
        return;
    }
    jatekok = jatekok.filter(j => j.id !== jatek.id);
    allapotTarolasa();
    kirajzolas();
}

indit();
