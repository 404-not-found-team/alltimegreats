// Tabella – az alulról felcsúszó lapok: a + gomb választéka, új meccs / pontok szerkesztése, új játék,
// a játékok kezelése és egy meccs ⋮ menüje. Az adatbázist nem ismeri; a mentést és a törlést a vezérlő végzi:
//   muveletek = { meccsMentes(jatekId, pontok), meccsModositas(jatek, meccs, pontok), meccsTorles(jatek, meccs),
//                 jatekMentes(nev, szin), jatekTorles(jatek) }  (a mentések true-t adnak vissza, ha sikerült)
import { lapHuzas } from '../../segedek/lap-huzas.js';
import { szinPottyok } from '../../segedek/szin-pottyok.js';
import { elem, tagAvatar, teVagyNev } from '../tartozasok/tartozasok-tagok.js';
import { csip, meccsSzamSzoveg, szinBeallitasa } from './goatsgame-megjelenites.js';

const PONT_HATAR = 1000000; // mint az adatbázis CHECK-je

const $ = (id) => document.getElementById(id);
const LAPOK = ['felvetel-lap', 'meccs-lap', 'uj-jatek-lap', 'jatekok-lap', 'meccs-menu'];

let muveletek = null;
let ujJatekSzin = null;     // a színpöttyök vezérlője
let nyitottMeccs = null;    // { jatek, meccs }: amelyiknek a menüje vagy a pontjai nyitva vannak
let valasztottJatekId = null;

export function lapokBekotese(kapott) {
    muveletek = kapott;
    LAPOK.forEach(id => {
        const bezar = () => goatsAblak.zar(id);
        $(id).querySelector('[data-bezar]').addEventListener('click', bezar);
        lapHuzas($(id), bezar);
    });

    const nev = $('uj-jatek-nev');
    ujJatekSzin = szinPottyok($('uj-jatek-szinek'), { cimkeId: 'uj-jatek-szin-cim' });
    nev.addEventListener('input', () => { $('uj-jatek-ment').disabled = !nev.value.trim(); });
    nev.addEventListener('keydown', (e) => { if (e.key === 'Enter') jatekMentese(); });
    $('uj-jatek-ment').addEventListener('click', jatekMentese);
    $('meccs-ment').addEventListener('click', meccsMentese);
}

// Egy lapról a másikra: előbb az elsőt zárjuk, hogy bezáráskor a fókusz az eredeti gombra kerüljön vissza
function atlepes(honnan, tovabb) {
    return () => {
        goatsAblak.zar(honnan);
        tovabb();
    };
}

// ---------- + gomb: mit veszel fel? ----------

export function felvetelNyitasa({ vanJatek, ujMeccs, ujJatek, kezeles }) {
    $('felvetel-meccs').disabled = $('felvetel-kezeles').disabled = !vanJatek;
    $('felvetel-meccs-leiras').textContent = vanJatek
        ? tr('new_match_desc', 'Pontok egy lejátszott meccshez')
        : tr('new_match_need_game', 'Előbb vegyél fel egy játékot');
    $('felvetel-meccs').onclick = atlepes('felvetel-lap', ujMeccs);
    $('felvetel-jatek').onclick = atlepes('felvetel-lap', ujJatek);
    $('felvetel-kezeles').onclick = atlepes('felvetel-lap', kezeles);
    goatsAblak.nyit('felvetel-lap');
}

// ---------- Meccs: új, vagy egy meglévő pontjai ----------

export function meccsLapNyitasa(jatekok, jatekosok, szerkesztett = null) {
    nyitottMeccs = szerkesztett;
    valasztottJatekId = (szerkesztett?.jatek || jatekok[0]).id;
    $('meccs-lap-cim').textContent = szerkesztett ? tr('edit_points', 'Pontok szerkesztése') : tr('new_match', 'Új meccs');
    jatekValasztoKirajzolasa(szerkesztett ? [szerkesztett.jatek] : jatekok);
    $('meccs-pontok').replaceChildren(...jatekosok.map(j => pontSor(j.user_id, szerkesztett?.meccs.pontok.get(j.user_id) ?? 0)));
    $('meccs-ment').disabled = false;
    goatsAblak.nyit('meccs-lap', { fokusz: '[data-bezar]' });
}

function jatekValasztoKirajzolasa(jatekok) {
    $('meccs-jatekok').replaceChildren(...jatekok.map(j => csip(j.nev, j.id === valasztottJatekId, () => {
        valasztottJatekId = j.id;
        jatekValasztoKirajzolasa(jatekok);
        $('meccs-jatekok').querySelector('[aria-pressed="true"]').focus();
    }, j.szin)));
}

function pontErtek(szoveg) {
    const pont = Math.round(Number(szoveg));
    return Number.isFinite(pont) ? Math.max(-PONT_HATAR, Math.min(PONT_HATAR, pont)) : 0;
}

function pontSor(userId, pont) {
    const nev = teVagyNev(userId);
    const mezo = elem('input', 'pont-mezo');
    mezo.type = 'number';
    mezo.inputMode = 'numeric';
    mezo.value = String(pont);
    mezo.dataset.userId = userId;
    mezo.setAttribute('aria-label', tr('points_of', '{name} pontja', { name: nev }));
    mezo.addEventListener('focus', () => mezo.select());
    mezo.addEventListener('keydown', (e) => { if (e.key === 'Enter') meccsMentese(); });

    const leptet = (jel, d, cimke) => {
        const g = elem('button', 'pont-gomb', jel);
        g.type = 'button';
        g.setAttribute('aria-label', cimke);
        g.addEventListener('click', () => { mezo.value = String(pontErtek(pontErtek(mezo.value) + d)); });
        return g;
    };
    const sor = elem('div', 'pont-sor');
    sor.append(tagAvatar(userId), elem('span', 'pont-nev', nev),
        leptet('−', -1, tr('points_minus', '{name}: eggyel kevesebb', { name: nev })), mezo,
        leptet('+', 1, tr('points_plus', '{name}: eggyel több', { name: nev })));
    return sor;
}

async function meccsMentese() {
    const gomb = $('meccs-ment');
    if (gomb.disabled) return;
    const pontok = [...$('meccs-pontok').querySelectorAll('.pont-mezo')]
        .map(m => ({ user_id: m.dataset.userId, pont: pontErtek(m.value) }));
    gomb.disabled = true;
    const sikerult = nyitottMeccs
        ? await muveletek.meccsModositas(nyitottMeccs.jatek, nyitottMeccs.meccs, pontok)
        : await muveletek.meccsMentes(valasztottJatekId, pontok);
    gomb.disabled = false;
    if (sikerult) goatsAblak.zar('meccs-lap');
}

export function meccsMenuNyitasa(jatek, meccs, szerkesztes) {
    $('meccs-menu-cim').textContent = jatek.nev;
    $('meccs-szerkeszt').onclick = atlepes('meccs-menu', szerkesztes);
    $('meccs-torol').onclick = atlepes('meccs-menu', () => muveletek.meccsTorles(jatek, meccs));
    goatsAblak.nyit('meccs-menu', { fokusz: '#meccs-menu-cim' });
}

// ---------- Játékok ----------

export function ujJatekNyitasa(szin) {
    ujJatekSzin.beallit(szin);
    $('uj-jatek-nev').value = '';
    $('uj-jatek-ment').disabled = true;
    goatsAblak.nyit('uj-jatek-lap', { fokusz: '#uj-jatek-nev' });
}

async function jatekMentese() {
    const nev = $('uj-jatek-nev').value.trim();
    const gomb = $('uj-jatek-ment');
    if (!nev || gomb.disabled) return;
    gomb.disabled = true;
    const sikerult = await muveletek.jatekMentes(nev, ujJatekSzin.ertek());
    gomb.disabled = false;
    if (sikerult) goatsAblak.zar('uj-jatek-lap');
}

export function jatekokLapNyitasa(jatekok) {
    $('jatekok-lista').replaceChildren(...jatekok.map(jatek => {
        const sor = elem('div', 'jatekok-sor');
        const potty = elem('span', 'jatek-potty');
        szinBeallitasa(potty, jatek.szin);
        const szoveg = elem('span', 'jatekok-nev');
        szoveg.append(elem('strong', '', jatek.nev), elem('small', '', meccsSzamSzoveg(jatek.meccsek.length)));
        const torles = elem('button', 'lap-torles', tr('delete', 'Törlés'));
        torles.type = 'button';
        torles.setAttribute('aria-label', tr('delete_of', '{name} törlése', { name: jatek.nev }));
        torles.addEventListener('click', atlepes('jatekok-lap', () => muveletek.jatekTorles(jatek)));
        sor.append(potty, szoveg, torles);
        return sor;
    }));
    goatsAblak.nyit('jatekok-lap');
}
