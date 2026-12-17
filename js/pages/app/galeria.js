// Főoldali galéria: csak lapozható nézegető, kis képekkel (nagyítás nincs, FELADAT12).
// Feltöltés, törlés, jelentés és a feltöltő neve a Képek oldalon van (kepek/, js/pages/kepek/kepek.js).
// A képeket a helyi gyorsítótár (js/segedek/kep-gyorsitotar.js) adja blob URL-ként.

let kepekLista = []; // { name, path } elemek
let currentIndex = 0;
let megjelenitesSorszam = 0; // gyors lapozásnál a régebbi, később befutó betöltést eldobjuk
// ugyanaz a határ, mint a css/pages/bejelentkezes.css-ben (.kepek img.messze)
const telefonNezet = window.matchMedia?.('(max-width: 600px)');

// aktualisGroupCode(): lásd js/segedek/csoport-kod.js (közös, minden klasszikus oldalscript használja)

// A képek mappája a csoport azonosítója (groups.id), a kódcsere után sem változik
function aktualisGroupId() {
    return window.goatsAuth?.getState()?.group?.id || null;
}

// A korábbi, sessionStorage-os aláírtURL-gyorsítótár maradványa (FELADAT12 óta nem használjuk)
try { sessionStorage.removeItem('goats_kep_url'); } catch { /* nem kritikus */ }

// Előbb az utoljára látott képlista (azonnal, a képek a helyi gyorsítótárból jönnek), majd a friss
// lista a háttérben (js/segedek/adat-gyorsitotar.js)
async function betoltKepek() {
    const groupId = aktualisGroupId();
    const groupCode = aktualisGroupCode();

    if (!groupId) {
        kepekLista = [];
        frissitGaleria();
        return;
    }

    // A csoport mappái: a csoport azonosítója (és átmenetileg a régi, kód alapú mappa), párhuzamosan
    const lekero = async () => {
        let hiba = false;
        const mappak = await Promise.all(window.goatsKepek.csoportMappak(groupId, groupCode).map(mappa =>
            window.goatsKepek.mappaFajljai(mappa).catch(error => {
                console.error('Hiba a képek listázásakor:', error);
                hiba = true;
                return [];
            })
        ));
        return hiba ? undefined : mappak.flat();
    };
    const megjelenito = (utak) => {
        kepekLista = utak.map(u => ({ name: u.split('/').pop(), path: u }));
        if (currentIndex >= kepekLista.length) {
            currentIndex = Math.max(0, kepekLista.length - 1);
        }
        frissitGaleria();
        automataUtemezes();
    };

    if (window.goatsAdatTar) await window.goatsAdatTar.betolt('galeria', lekero, megjelenito);
    else {
        const utak = await lekero();
        if (utak !== undefined) megjelenito(utak);
    }
}

// Üres galéria: a közös üres állapot (css/base/segedosztalyok.css, .ures-allapot) a képsáv kártyáján belül;
// a gomb a Képek oldalra visz, ahol fel lehet tölteni
function uresAllapot(lathato) {
    const placeholder = document.getElementById('galeria-placeholder');
    if (!placeholder) return;
    placeholder.hidden = !lathato;
    if (lathato && !placeholder.hasChildNodes()) {
        const ikon = document.createElement('span');
        ikon.className = 'ures-allapot-ikon';
        const rajz = document.createElement('span'); // a haver rajza (img/nav/picture.webp)
        rajz.className = 'rajz-ikon rajz-kep';
        rajz.setAttribute('aria-hidden', 'true');
        ikon.appendChild(rajz);
        const cim = document.createElement('p');
        cim.className = 'ures-allapot-cim';
        cim.textContent = tr('no_pictures_yet', 'Még nincsenek képek');
        const leiras = document.createElement('p');
        leiras.className = 'ures-allapot-szoveg';
        leiras.textContent = tr('home_pictures_empty_text', 'A legfrissebb közös fotó itt jelenik meg.');
        const gomb = document.createElement('a');
        gomb.className = 'ures-allapot-gomb';
        gomb.href = '../kepek/'; // a főoldal (app/) mellől
        gomb.textContent = tr('upload_picture', 'Kép feltöltése');
        placeholder.append(ikon, cim, leiras, gomb);
    }
}

function frissitGaleria() {
    if (!aktualisGroupId()) return;

    const vanKep = kepekLista.length > 0;
    document.querySelectorAll('.kepek .galeria-kep, .kepek .nyil, .kepek .kepek-hatterkep').forEach(el => { el.hidden = !vanKep; });
    uresAllapot(!vanKep);
    if (!vanKep) return;

    const n = kepekLista.length;
    const kep = (eltolas) => kepekLista[((currentIndex + eltolas) % n + n) % n];
    const aktualis = kep(0);

    const parok = [
        ['kepBal', kep(-1)],
        ['kepKozep', aktualis],
        ['kepJobb', kep(1)],
        ['kepek-hatterkep', aktualis], // a képsáv elmosott háttere
    ];
    // gépen a két szélső kép is (telefonon a CSS elrejti, ott be se töltjük)
    if (!telefonNezet?.matches) parok.push(['kepBal2', kep(-2)], ['kepJobb2', kep(2)]);
    kepekMegjelenitese(parok);
}

// A látható képek betöltése a helyi gyorsítótárból (hiányzónál egy aláírás + letöltés)
async function kepekMegjelenitese(parok) {
    const sorszam = ++megjelenitesSorszam;
    let urlek;
    try {
        urlek = await window.goatsKepGyorsitotar.kepUrlek(parok.map(([, kep]) => kep.path));
    } catch (err) {
        console.error('Hiba a képek betöltésekor:', err);
        return;
    }
    if (sorszam !== megjelenitesSorszam) return;
    parok.forEach(([id, kep]) => {
        const elem = document.getElementById(id);
        if (!elem) return;
        const url = urlek.get(kep.path);
        if (url) elem.src = url;
        else elem.removeAttribute('src');
    });
}

// Következő kép: a jobb oldali kép kerül középre (jobb nyíl, balra húzás, automatikus váltás)
function kovetkezoKep() {
    if (kepekLista.length === 0) return;
    currentIndex = (currentIndex + 1) % kepekLista.length;
    frissitGaleria();
    automataUtemezes(); // kézi lapozás után újra a teljes idő, mielőtt magától továbblép
}

// Előző kép: a bal oldali kép kerül középre (bal nyíl, jobbra húzás)
function elozoKep() {
    if (kepekLista.length === 0) return;
    currentIndex = (currentIndex - 1 + kepekLista.length) % kepekLista.length;
    frissitGaleria();
    automataUtemezes();
}

// ---------- Automatikus váltás és húzás ----------
// A képek 6 másodpercenként maguktól továbblépnek: a jobb oldali kép kerül középre. Megáll, amíg az egér a képsáv
// fölött van, a fókusz benne van, a lap nem látszik, vagy ha a rendszerben kérték a mozgás csökkentését.
// Telefonon a képsávon oldalra húzva is lehet lapozni (a nav-bar.js oldallapozása itt nem indul el).
const VALTAS_MS = 6000;
let automataIdozito = null;
let automataSzunetel = false;
const kevesebbMozgas = window.matchMedia?.('(prefers-reduced-motion: reduce)');

function automataUtemezes() {
    clearTimeout(automataIdozito);
    if (kepekLista.length < 2 || kevesebbMozgas?.matches) return;
    automataIdozito = setTimeout(() => {
        if (automataSzunetel || document.hidden) automataUtemezes();
        else kovetkezoKep();
    }, VALTAS_MS);
}

function automataBekotese() {
    const sav = document.querySelector('.kepek');
    if (!sav) return;
    sav.addEventListener('mouseenter', () => { automataSzunetel = true; });
    sav.addEventListener('mouseleave', () => { automataSzunetel = false; });
    sav.addEventListener('focusin', () => { automataSzunetel = true; });
    sav.addEventListener('focusout', () => { automataSzunetel = false; });

    let kezdet = null;
    sav.addEventListener('touchstart', (e) => {
        kezdet = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }, { passive: true });
    sav.addEventListener('touchend', (e) => {
        if (!kezdet) return;
        const dx = e.changedTouches[0].clientX - kezdet.x;
        const dy = e.changedTouches[0].clientY - kezdet.y;
        kezdet = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        if (dx < 0) kovetkezoKep(); else elozoKep(); // balra húzva a jobb oldali kép kerül középre
    }, { passive: true });
}

// Az "Összes kép" link ugyanakkor látszik, mint a menüben a Képek fül: developernek mindig,
// másnak ha a globális kapcsolója be van kapcsolva
function osszesKepLinkFrissites() {
    const link = document.getElementById('osszesKepLink');
    if (!link) return;
    const auth = window.goatsAuth;
    link.hidden = !aktualisGroupId()
        || !(auth?.isDeveloper?.() || auth?.oldalEngedelyezett?.('kepek') !== false);
}

document.addEventListener("DOMContentLoaded", async function () {
    if (window.goatsAuth) await window.goatsAuth.ready;
    osszesKepLinkFrissites();
    window.goatsAuth?.onChange(osszesKepLinkFrissites); // a háttérben érkező friss kapcsolók után is
    automataBekotese();
    telefonNezet?.addEventListener?.('change', frissitGaleria); // gépen szélesebbre húzva a szélső képek is kellenek
    betoltKepek();
});
