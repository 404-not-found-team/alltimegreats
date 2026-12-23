import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { lapHuzas } from '../../segedek/lap-huzas.js';
import { kezdoLepesKesz } from '../../segedek/kezdo-lepesek.js';
import { szinekBeallit } from '../tartozasok/tartozasok-tagok.js';
import { tervekLekerese, tervHozzaadasa, tervTorlese, tervAllapotMentese } from './tervek-adat.js';
import { huzasBekotese, listaKirajzolasa } from './tervek-megjelenites.js';

const MUVELETEK = { kesz: (terv) => allapotValtas(terv, true), torles: tervTorleseKerdessel, menu: nyisdTervMenu };

window.addEventListener('load', async function () {
    ablakokBekotese();
    huzasBekotese();
    if (window.goatsAuth) await window.goatsAuth.ready;
    loadTervek(true);
});

// aktualisGroupId(): lásd js/segedek/csoport-kod.js (közös, minden klasszikus oldalscript használja)

// Oldalbetöltéskor (elsoBetoltes) előbb az utoljára látott lista jelenik meg azonnal, a friss a háttérben
// érkezik (js/segedek/adat-gyorsitotar.js); módosítás utáni újratöltésnél csak a friss
async function loadTervek(elsoBetoltes = false) {
    const megjelenito = ({ tervek, szinek }) => {
        szinekBeallit(szinek);
        listaKirajzolasa(tervek, MUVELETEK);
    };
    await betolt('tervek-szinekkel', () => tervekLekerese(aktualisGroupId()), megjelenito, { taroltElobb: elsoBetoltes });
}

// ---------- Műveletek egy tervvel ----------

async function allapotValtas(terv, kesz) {
    if (!await tervAllapotMentese(terv.id, aktualisGroupId(), kesz)) {
        goatsAblak.toast(tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'), 'hiba');
        return;
    }
    loadTervek();
}

async function tervTorleseKerdessel(terv) {
    const szoveg = tr('plan_ask_delete', '„{name}” végleg eltűnik a csoport terveiből.', { name: terv.text });
    if (!await goatsAblak.megerosites(szoveg, { cim: tr('plan_ask_delete_title', 'Törlöd a tervet?'), gomb: tr('delete', 'Törlés'), veszely: true })) return;
    if (!await tervTorlese(terv.id, aktualisGroupId())) {
        goatsAblak.toast(tr('err_deleting', 'Nem sikerült törölni. Próbáld újra.'), 'hiba');
        return;
    }
    loadTervek();
}

// ---------- ⋮ menü ----------

let menuTerv = null; // az a terv, amelyiknek a menüje nyitva van

function nyisdTervMenu(terv) {
    menuTerv = terv;
    document.getElementById('terv-menu-cim').textContent = terv.text;
    document.getElementById('terv-menu-valt').textContent = terv.completed
        ? tr('plan_reopen', 'Vissza a tervek közé')
        : tr('plans_done', 'Megvalósult');
    goatsAblak.nyit('terv-menu', { fokusz: '#terv-menu-cim' });
}

function zardTervMenu() {
    goatsAblak.zar('terv-menu');
}

// ---------- Új terv (a fejléc / a sáv "+" gombjára nyílik) ----------
// A közös goatsAblak.nyit/zar (js/segedek/ablakok.js) intézi a háttérre kattintást, az Esc-et és azt,
// hogy bezáráskor a fókusz visszakerüljön a megnyitó gombra.

let mentesFolyik = false;

function felvetelTiltva() {
    if (!window.goatsKapcsolok || window.goatsKapcsolok.funkcioEngedelyezett('funkcio_terv_felvetel')) return false;
    goatsAblak.toast(window.goatsKapcsolok.TILTVA_SZOVEG, 'info');
    return true;
}

async function felvesz(szoveg) {
    if (szoveg === '' || mentesFolyik) return false;
    mentesFolyik = true;
    const sikerult = await tervHozzaadasa(aktualisGroupId(), szoveg);
    mentesFolyik = false;
    if (!sikerult) {
        goatsAblak.toast(tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'), 'hiba');
        return false;
    }
    kezdoLepesKesz('program');
    loadTervek();
    return true;
}

async function add() {
    if (await felvesz(document.getElementById('tervInput').value.trim())) zardUjTervModal();
}

function gombFrissites() {
    document.getElementById('tervHozzaadGomb').disabled = document.getElementById('tervInput').value.trim() === '';
}

function nyisdUjTervModal() {
    if (felvetelTiltva()) return;
    goatsAblak.nyit('ujTervModal', { bezaras: zardUjTervModal, fokusz: '#tervInput' });
}

function zardUjTervModal() {
    document.getElementById('tervInput').value = '';
    gombFrissites();
    goatsAblak.zar('ujTervModal');
}

function ablakokBekotese() {
    const mezo = document.getElementById('tervInput');
    mezo.addEventListener('input', gombFrissites);
    mezo.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        add();
    });
    lapHuzas(document.getElementById('ujTervModal'), zardUjTervModal);
    // üres oldalon az ötletek: egy bökés, és felkerül a listára
    document.querySelectorAll('.terv-otlet').forEach(gomb => gomb.addEventListener('click', () => {
        if (!felvetelTiltva()) felvesz(gomb.textContent.trim());
    }));

    document.getElementById('terv-menu-valt').addEventListener('click', () => {
        zardTervMenu();
        allapotValtas(menuTerv, !menuTerv.completed);
    });
    document.getElementById('terv-menu-torles').addEventListener('click', () => {
        zardTervMenu();
        tervTorleseKerdessel(menuTerv);
    });
    lapHuzas(document.getElementById('terv-menu'), zardTervMenu);
}

// a HTML data-katt attribútumai (js/segedek/html-esemenyek.js) a window-on keresik a függvényeket
Object.assign(window, {
    nyisdUjTervModal, zardUjTervModal, zardTervMenu, add
});
