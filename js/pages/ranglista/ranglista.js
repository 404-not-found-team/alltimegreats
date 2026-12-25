// Ranglista oldal: az italok tier-listája (S–D), szűrőkkel, új ital javaslásával és szerkesztésével.
// Modul: az adatréteg (ranglista-adat.js) végzi a Supabase-hívásokat; ez a fájl a felület és a vezérlés.

import { ranglistaLekerese, szavazatMentese, szavazatTorlese, csoportSzintLekerese } from './ranglista-adat.js';
import { kezdoLepesKesz } from '../../segedek/kezdo-lepesek.js';
import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { allapot, osszetevokItalonkent } from './ranglista-allapot.js';
import { alkalmazSzurot, betoltSajatSzuro, nyisdSzuroModal, zardSzuroModal } from './ranglista-szuro.js';
import { K } from './ranglista-seged.js';
import { frissitsRadVar, gyorsErtekelesBekotese, nyisdGyorsErtekeles, zardGyorsErtekeles } from './ranglista-gyors.js';
import { addItalKartyaToUI, epitForrasDobozok, epitTierek, forrasKontener, rendezKartyakatContainerben, tierKontener, zardSzintAblakot } from './ranglista-kartyak.js';
import { frissitsItalLapot, italLapBekotese, lapGombokTiltasa, mutasdEredmenyt, zardItalErtekelesModal } from './ital-lap.js';
import { szinekBeallit } from '../tartozasok/tartozasok-tagok.js';
import { epitFormaValaszto, epitKategoriaValaszto, epitKiszerelesValaszto, kategoriaValtozasCheck, kategoriaValtozott, kepElonezetFrissit, masodikSzinValtozott, markaValtozott, mentUjItal, nevValtozott, nyisdSzerkesztesModal, nyisdUjItalModal, ujHozzavaloSor, valtsModot, zardUjItalModal } from './ranglista-urlap.js';

// Ital ranglista (ranglista.html).
// Adatok: ital.katalogus (katalógus), ital.kategoriak (fő- és alkategóriák, lásd
// js/segedek/ital-kategoriak.js), public.ital_osszetevok (koktél/fröccs recept),
// ital.csoport_szintek (a csoport eredménye: a szavazatok átlaga, az adatbázis számolja),
// public.ital_szavazatok (mindenki saját szavazata). Fent a Csoport | Saját kapcsoló váltja, melyik látszik.
// Szűrés: mindenki maga választja ki, mely kategóriák látszanak (ranglista-szuro.js, böngészőben tárolva).

// ---------- Betöltés ----------

async function inicializalas() {
    if (window.goatsAuth) await window.goatsAuth.ready;
    // Globálisan kikapcsolt italjavaslat (FELADAT15): a gomb letiltva, a szerver is elutasítaná
    window.goatsKapcsolok?.funkcioGombTiltas(document.getElementById('uj-ital-gomb'), 'funkcio_italjavaslat');
    window.goatsKapcsolok?.funkcioGombTiltas(document.getElementById('uj-ital-gomb-rovid'), 'funkcio_italjavaslat');
    // Minden lekérdezés párhuzamosan (ranglista-adat.js)
    const lekero = () => ranglistaLekerese(window.goatsAuth?.getState()?.group?.id || null);
    nezetValasztoBekotese();

    // Bejelentkezve előbb az utoljára látott állapot jelenik meg azonnal, a friss a háttérben érkezik
    // (js/segedek/adat-gyorsitotar.js); kijelentkezve nincs tárolás, ott csak a friss adat
    if (window.goatsAuth?.getState()?.user) {
        await betolt('ranglista', lekero, teljesKirajzolas);
        // a főoldal "Rád vár" kártyájáról jöttél (?ertekeles=1): egyből a gyors értékelés nyílik
        const cim = new URL(location.href);
        if (cim.searchParams.has('ertekeles')) {
            cim.searchParams.delete('ertekeles');
            history.replaceState(history.state, '', cim);
            nyisdGyorsErtekeles();
        }
        hatterFrissitesIndit(lekero);
    } else {
        const adat = await lekero();
        if (adat !== undefined) teljesKirajzolas(adat);
    }
}

// Háttérfrissítés: amíg az oldal látszik, félpercenként (és amikor visszaváltasz rá) újra lekéri az adatot,
// és csak akkor rajzol újra, ha változott (adat-gyorsitotar.js). Így ha valaki más szavaz vagy visszavonja
// a szavazatát (és egy italon nem marad szavazat), az ital oldalfrissítés nélkül kerül a helyére.
// Nyitott ablaknál kihagyja a kört, hogy ne mozduljon el semmi a kezed alatt.
const FRISSITES_IDO = 30 * 1000;
function hatterFrissitesIndit(lekero) {
    const frissit = () => {
        if (document.hidden || document.querySelector('.ablak-hatter:not([hidden])')) return;
        betolt('ranglista', lekero, teljesKirajzolas, { csakHaValtozott: true });
    };
    setInterval(frissit, FRISSITES_IDO);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) frissit(); });
}

// Az egész oldal felépítése egy adatcsomagból (tárolt vagy friss). Újrarajzoláskor a nyitott
// forrásdobozok nyitva maradnak.
function teljesKirajzolas(adat) {
    const nyitottDobozok = new Set([...document.querySelectorAll('.forras-doboz:not(.csukva)')].map(d => d.dataset.kategoria));

    K().beallit(adat.kategoriak);
    epitForrasDobozok();
    epitKategoriaValaszto();
    epitKiszerelesValaszto();
    epitFormaValaszto();
    document.querySelectorAll('.forras-doboz').forEach(d => {
        if (!nyitottDobozok.has(d.dataset.kategoria)) return;
        d.classList.remove('csukva');
        d.querySelector('.forras-fejlec')?.setAttribute('aria-expanded', 'true');
    });

    document.querySelectorAll('.ranglista-dropzone .ital-kartya').forEach(k => k.remove());
    osszetevokItalonkent.clear();
    adat.osszetevok.forEach(o => {
        if (!osszetevokItalonkent.has(o.ital_id)) osszetevokItalonkent.set(o.ital_id, []);
        osszetevokItalonkent.get(o.ital_id).push(o);
    });

    adat.katalogus.forEach(ital => addItalKartyaToUI(ital, false));
    document.querySelectorAll('.ital-lista, .ital-alcsoport-lista').forEach(rendezKartyakatContainerben);

    allapot.csoportHelyek = new Map(adat.ranglista.map(item => [item.id, item.kategoria]));
    allapot.szavazatok = adat.szavazatok || [];
    szinekBeallit(adat.szinek);

    betoltSajatSzuro();
    elhelyezes();
}

// ---------- Pontozás: Csoport | Saját nézet ----------

const NEZET_KULCS = 'goats_ranglista_nezet';
const sajatId = () => window.goatsAuth?.getState()?.user?.id || null;
const csoportId = () => window.goatsAuth?.getState()?.group?.id || null;

// A kártyák helye a választott nézet szerint: a csoport eredménye, vagy a saját szavazataid.
// Ami nincs besorolva (nálad / a csoportnál), az a "Még nincs a listán" részbe kerül.
function elhelyezes() {
    const helyek = new Map();
    if (allapot.nezet === 'sajat') {
        const en = sajatId();
        allapot.szavazatok.filter(sz => sz.user_id === en).forEach(sz => helyek.set(`ital-${sz.ital_id}`, sz.tier));
    } else {
        allapot.csoportHelyek.forEach((tier, id) => helyek.set(id, tier));
    }
    const erintett = new Set();
    document.querySelectorAll('.ital-kartya').forEach(kartya => {
        const tier = helyek.get(kartya.id);
        const cel = tier && tier !== 'forras' ? tierKontener(tier) : forrasKontener(kartya);
        if (cel && kartya.parentElement !== cel) {
            if (kartya.parentElement) erintett.add(kartya.parentElement);
            cel.appendChild(kartya);
            erintett.add(cel);
        }
    });
    erintett.forEach(rendezKartyakatContainerben);
    alkalmazSzurot();
    frissitsRadVar();
}

// A kapcsoló csak csoporttagnak látszik (kijelentkezve / csoport nélkül nincs kinek a szavazata), és csak ha
// a developer bekapcsolta (rendszer.kapcsolok: ranglista_sajat_nezet, alapból ki). Kikapcsolva mindenki a csoport
// ranglistáját látja, a korábban megjegyzett "Saját" választás sem érvényes.
function nezetValasztoBekotese() {
    const doboz = document.getElementById('rl-nezet');
    if (!doboz) return;
    const sajatEngedve = window.goatsAuth?.getState()?.beallitasok?.ranglista_sajat_nezet === true;
    doboz.hidden = !csoportId() || !sajatEngedve;
    allapot.nezet = 'csoport';
    if (sajatEngedve) {
        try { if (localStorage.getItem(NEZET_KULCS) === 'sajat') allapot.nezet = 'sajat'; } catch { /* nem kritikus */ }
    }
    doboz.querySelectorAll('input[name="rl-nezet"]').forEach(input => {
        input.checked = input.value === allapot.nezet;
        input.addEventListener('change', () => {
            if (!input.checked) return;
            allapot.nezet = input.value;
            try { localStorage.setItem(NEZET_KULCS, input.value); } catch { /* nem kritikus */ }
            elhelyezes();
        });
    });
}

// Szint választása az ital lapján = a SAJÁT szavazatod ('forras' = visszavonás). A csoport szintje az
// adatbázisban újraszámolódik; a lap nyitva marad, és megmutatja az eredményt és a többiek szavazatát.
async function kategoriatValaszt(tier) {
    const elemId = allapot.aktivElemId;
    const italId = allapot.aktivItalAdat?.id;
    if (!elemId || italId == null) return;

    if (!csoportId() || !sajatId()) {
        // csoport nélkül (kijelentkezve): csak helyben, mentés nélkül
        zardItalErtekelesModal();
        const kartya = document.getElementById(elemId);
        const cel = tier === 'forras' ? forrasKontener(kartya) : tierKontener(tier);
        if (kartya && cel) { cel.appendChild(kartya); rendezKartyakatContainerben(cel); }
        alkalmazSzurot();
        return;
    }

    lapGombokTiltasa(true);
    const csoportSzint = await sajatSzavazat(elemId, italId, tier);
    lapGombokTiltasa(false);
    // közben bezárhatták, vagy másik italt nyithattak
    if (csoportSzint === false || allapot.aktivElemId !== elemId) return;
    frissitsItalLapot();
    if (tier !== 'forras' && csoportSzint) {
        mutasdEredmenyt(tr('quick_result', 'Te: {mine} · Csoport: {group}', { mine: tier, group: csoportSzint }));
    }
}

// A saját szavazat mentése (vagy 'forras'-szal törlése), utána a csoport új szintje és az újrarajzolás.
// Az ital lapja és a gyors értékelés (ranglista-gyors.js) is ezt hívja. Visszaadja a csoport szintjét
// (null, ha nincs), hiba esetén false-t.
async function sajatSzavazat(elemId, italId, tier) {
    const groupId = csoportId();
    const en = sajatId();
    const ok = tier === 'forras'
        ? await szavazatTorlese(groupId, italId, en)
        : await szavazatMentese(groupId, italId, tier, en);
    if (!ok) {
        goatsAblak.toast(tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'), 'hiba');
        return false;
    }
    allapot.szavazatok = allapot.szavazatok.filter(sz => !(sz.ital_id === italId && sz.user_id === en));
    if (tier !== 'forras') {
        allapot.szavazatok.push({ ital_id: italId, user_id: en, tier });
        kezdoLepesKesz('ital');
    }

    // a csoport új szintje (az adatbázis már újraszámolta)
    const csoportSzint = await csoportSzintLekerese(groupId, italId);
    if (csoportSzint !== undefined) {
        if (csoportSzint) allapot.csoportHelyek.set(elemId, csoportSzint);
        else allapot.csoportHelyek.delete(elemId);
    }
    elhelyezes();
    return csoportSzint || null;
}

document.addEventListener('DOMContentLoaded', () => {
    epitTierek();
    italLapBekotese();
    gyorsErtekelesBekotese(sajatSzavazat);

    // Szűrő ablak: a × és a Kész gomb (a háttér és az Esc a közös goatsAblak.nyit-ból jön)
    document.querySelectorAll('#szuro-modal .szuro-bezar').forEach(g => g.addEventListener('click', zardSzuroModal));
    document.getElementById('uj-ital-nev')?.addEventListener('input', nevValtozott);
});

window.addEventListener('DOMContentLoaded', inicializalas);

// ---------- Globális elérés ----------
// Modulként a függvények nem kerülnek automatikusan a window-ra; a HTML data-katt / data-valtozas /
// data-bevitel attribútumai (js/segedek/html-esemenyek.js) viszont a window-on keresik őket.
Object.assign(window, {
    nyisdSzuroModal, nyisdGyorsErtekeles, zardGyorsErtekeles, nyisdUjItalModal, zardUjItalModal, nyisdSzerkesztesModal, zardItalErtekelesModal, zardSzintAblakot, kategoriatValaszt,
    kategoriaValtozasCheck, kategoriaValtozott, kepElonezetFrissit, masodikSzinValtozott, valtsModot, ujHozzavaloSor, mentUjItal, markaValtozott,
});
