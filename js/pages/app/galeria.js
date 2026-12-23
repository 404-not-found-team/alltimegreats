// Kezdőlap: a legfrissebb képek kicsiben. Telefonon egy sor négyzet, ami magától lassan úszik és körbeér
// (érintésre, egérre, fókuszra megáll, 3 másodperc múlva folytatja; csökkentett mozgásnál áll); gépen rács.
// Feltöltés, törlés, jelentés és a feltöltő neve a Képek oldalon van (kepek/, js/pages/kepek/kepek.js).
// A képeket a helyi gyorsítótár (js/segedek/kep-gyorsitotar.js) adja blob URL-ként.
import { ready, getState, isDeveloper, oldalEngedelyezett, onChange } from '../../hitelesites.js';
import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { csoportMappak, mappaFajljai } from '../../segedek/csoport-kepek.js';
import { kepUrlek } from '../../segedek/kep-gyorsitotar.js';

const KEPEK_DB = 12;         // ennyi legfrissebb kép van a sorban (gépen a CSS az első hatot mutatja)
const SEBESSEG = 28;         // px / másodperc
const SZUNET_MS = 3000;      // érintés után ennyi idő múlva indul újra

const sav = document.getElementById('fo-kepsav');
const gep = window.matchMedia('(min-width: 960px)');
const kevesebbMozgas = window.matchMedia('(prefers-reduced-motion: reduce)');
let sorszam = 0; // a régebbi, később befutó betöltést eldobjuk

function kepElem(url, alt) {
    const img = document.createElement('img');
    img.className = 'fo-kep';
    img.width = 150;
    img.height = 150;
    img.decoding = 'async';
    img.alt = alt;
    img.src = url;
    return img;
}

async function kirajzol(utak) {
    const sajat = ++sorszam;
    uresAllapot(!utak.length);
    if (!utak.length) return;
    const frissek = utak.slice(-KEPEK_DB).reverse(); // a lista feltöltési sorrendben jön
    let urlek;
    try {
        urlek = await kepUrlek(frissek);
    } catch (err) {
        console.error('Hiba a képek betöltésekor:', err);
        return;
    }
    if (sajat !== sorszam) return;
    const kepek = frissek.map(u => urlek.get(u)).filter(Boolean);
    sav.replaceChildren(...kepek.map(url => kepElem(url, tr('home_picture_alt', 'Kép a csoporttól'))));
    korbeeres(kepek);
}

// ---------- Úszás ----------
// A sor után még egyszer ott vannak a képek (a képernyőolvasó elől rejtve): amikor az első sor kiúszott,
// a görgetés észrevétlenül visszaugrik az elejére. Ha a képek kiférnek, nincs mit úsztatni.
let sorHossz = 0;
let szunetVege = 0;
let futo = null;

function korbeeres(kepek) {
    const koz = parseFloat(getComputedStyle(sav).columnGap) || 0;
    sorHossz = kepek.length * (150 + koz);
    if (sorHossz - koz <= 640) sorHossz = 0;
    else {
        sav.append(...kepek.map(url => {
            const masolat = kepElem(url, '');
            masolat.classList.add('masolat');
            masolat.setAttribute('aria-hidden', 'true');
            return masolat;
        }));
    }
    uszasIndit();
}

function uszasIndit() {
    cancelAnimationFrame(futo);
    if (!sorHossz || gep.matches || kevesebbMozgas.matches) return;
    let hely = sav.scrollLeft; // törtben számoljuk: a scrollLeft-et van, ahol egészre kerekíti a böngésző
    let elozo = null;
    const lepes = (most) => {
        futo = requestAnimationFrame(lepes);
        const eltelt = elozo === null ? 0 : Math.min(most - elozo, 100);
        elozo = most;
        if (most < szunetVege) {
            hely = sav.scrollLeft;
            return;
        }
        hely += SEBESSEG * eltelt / 1000;
        if (hely >= sorHossz) hely -= sorHossz;
        sav.scrollLeft = hely;
    };
    futo = requestAnimationFrame(lepes);
}

const megall = () => { szunetVege = Infinity; };
const folytat = () => { szunetVege = performance.now() + SZUNET_MS; };

function uszasBekotese() {
    ['touchstart', 'mouseenter', 'focusin'].forEach(e => sav.addEventListener(e, megall, { passive: true }));
    ['touchend', 'touchcancel', 'mouseleave', 'focusout'].forEach(e => sav.addEventListener(e, folytat, { passive: true }));
    gep.addEventListener('change', uszasIndit);
    kevesebbMozgas.addEventListener('change', uszasIndit);
}

// ---------- Üres állapot ----------
// A közös üres állapot (css/base/segedosztalyok.css, .ures-allapot); a gomb a Képek oldalra visz,
// ahol fel lehet tölteni
function uresAllapot(lathato) {
    const placeholder = document.getElementById('galeria-placeholder');
    sav.hidden = lathato;
    placeholder.hidden = !lathato;
    if (!lathato || placeholder.hasChildNodes()) return;
    const ikon = document.createElement('span');
    ikon.className = 'ures-allapot-ikon';
    const rajz = document.createElement('span');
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

// Az "Összes" link ugyanakkor látszik, mint a menüben a Képek: developernek mindig, másnak ha az oldal
// be van kapcsolva
function osszesLinkFrissites() {
    document.getElementById('osszesKepLink').hidden = !getState().group
        || !(isDeveloper() || oldalEngedelyezett('kepek'));
}

async function indit() {
    if (!sav) return;
    await ready;
    osszesLinkFrissites();
    onChange(osszesLinkFrissites); // a háttérben érkező friss kapcsolók után is
    const { group } = getState();
    if (!group) {
        document.getElementById('fo-kepek').hidden = true;
        return;
    }
    uszasBekotese();
    let kesz = false;
    await betolt('galeria', async () => {
        try {
            return (await Promise.all(csoportMappak(group.id, group.group_code).map(mappaFajljai))).flat();
        } catch (err) {
            console.error('Hiba a képek listázásakor:', err);
            return undefined;
        }
    }, (utak) => {
        kesz = true;
        kirajzol(utak);
    });
    // nincs se tárolt, se friss lista (pl. nincs internet): ne maradjanak ott a helytartók
    if (!kesz) document.getElementById('fo-kepek').hidden = true;
}

indit();
