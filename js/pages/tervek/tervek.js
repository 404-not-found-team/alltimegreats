import { betolt } from "../../segedek/adat-gyorsitotar.js";
import { tervekLekerese, tervHozzaadasa, tervTorlese, tervAllapotMentese } from './tervek-adat.js';
import { kezdoLepesKesz } from '../../segedek/kezdo-lepesek.js';
import { listaKirajzolasa } from './tervek-megjelenites.js';

window.addEventListener('load', async function () {
    ujTervAblakBekotese();
    if (window.goatsAuth) await window.goatsAuth.ready;
    loadTervek(true);
});

// aktualisGroupId(): lásd js/segedek/csoport-kod.js (közös, minden klasszikus oldalscript használja)

// Oldalbetöltéskor (elsoBetoltes) előbb az utoljára látott lista jelenik meg azonnal, a friss a háttérben
// érkezik (js/segedek/adat-gyorsitotar.js); módosítás utáni újratöltésnél csak a friss
async function loadTervek(elsoBetoltes = false) {
    const lekero = () => tervekLekerese(aktualisGroupId());
    const megjelenito = (data) => listaKirajzolasa(data, { torleskor: deleteTerv, pipalaskor: pipaMentese });
    await betolt('tervek', lekero, megjelenito, { taroltElobb: elsoBetoltes });
};

// ---------- Új terv ablak (a fejléc "Új terv" / "+" gombjára nyílik) ----------
// A közös goatsAblak.nyit/zar (js/segedek/ablakok.js) intézi a háttérre kattintást, az Esc-et és azt,
// hogy bezáráskor a fókusz visszakerüljön a megnyitó gombra.

async function add() {
    const inputField = document.getElementById('tervInput');
    const szoveg = inputField.value.trim();

    if (szoveg === '') return;
    if (!await tervHozzaadasa(aktualisGroupId(), szoveg)) return;
    kezdoLepesKesz('program');

    zardUjTervModal();
    loadTervek();
}

// Terv törlése Supabase-ből
async function deleteTerv(id) {
    if (!await tervTorlese(id, aktualisGroupId())) {
        goatsAblak.toast(tr('err_deleting', 'Nem sikerült törölni. Próbáld újra.'), 'hiba');
        return;
    }
    loadTervek();
}

async function pipaMentese(id, kesz) {
    if (!await tervAllapotMentese(id, aktualisGroupId(), kesz)) {
        return false;
    }
    loadTervek();
    return true;
}

function nyisdUjTervModal() {
    if (window.goatsKapcsolok && !window.goatsKapcsolok.funkcioEngedelyezett('funkcio_terv_felvetel')) {
        goatsAblak.toast(window.goatsKapcsolok.TILTVA_SZOVEG, 'info');
        return;
    }
    goatsAblak.nyit('ujTervModal', { bezaras: zardUjTervModal, fokusz: '#tervInput' });
}

function zardUjTervModal() {
    document.getElementById('tervInput').value = '';
    goatsAblak.zar('ujTervModal');
}

// Enter a mezőben = Hozzáad
function ujTervAblakBekotese() {
    document.getElementById('tervInput')?.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        add();
    });
}

// a HTML data-katt attribútumai (js/segedek/html-esemenyek.js) a window-on keresik a függvényeket
Object.assign(window, {
    nyisdUjTervModal, zardUjTervModal, add
});
