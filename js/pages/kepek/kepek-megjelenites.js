// Képek – megjelenítés: a képek hónaponként mozaikban (lusta betöltéssel), egy kép menüje és nagy nézete,
// az állapotsor a feltöltéshez és a jelentés lapja. Az adatbázist nem ismeri; a képre bökés a vezérlőtől
// kapott menu(kep), az üres oldal gombja a feltoltes() callbacket hívja.
// A fájlok a helyi gyorsítótárból jönnek (js/segedek/kep-gyorsitotar.js, eszközönként egyszer letöltve, blob URL).
import { kepUrlek } from '../../segedek/kep-gyorsitotar.js';
import { funkcioGombTiltas } from '../../segedek/funkcio-kapcsolo.js';
import { uresKartya } from '../../segedek/ures-kartya.js';
import { elem, rovidDatum, sajatAzonosito, tagNev } from '../tartozasok/tartozasok-tagok.js';

const BETOLTES_KOTEG_MS = 50; // a láthatóvá vált csempéket ennyi ideig gyűjtjük egy aláírás-kötegbe

const $ = (id) => document.getElementById(id);

function feltoltoSzoveg(kep) {
    if (!kep.feltoltotteId) return tr('uploader_unknown', 'A feltöltő nem ismert');
    if (kep.feltoltotteId === sajatAzonosito()) return tr('uploaded_by_you', 'Te töltötted fel');
    return tr('uploaded_by', '{name} töltötte fel', { name: tagNev(kep.feltoltotteId) });
}

// A saját képét, és az ismeretlen feltöltőjűt (a FELADAT9 előtti képek) törölheti a felületen.
// A tényleges jogosultságot a szerver (RLS) dönti el.
function torolhetoKep(kep) {
    return !kep.feltoltotteId || kep.feltoltotteId === sajatAzonosito();
}

// ---------- Mozaik ----------

// Lusta betöltés: a láthatóvá váló csempék képeit kötegben kérjük le a helyi gyorsítótártól
const varakozo = new Map(); // útvonal -> img elem
let kotegIdozito = null;

const megfigyelo = 'IntersectionObserver' in window
    ? new IntersectionObserver((bejegyzesek) => {
        bejegyzesek.forEach(b => {
            if (!b.isIntersecting) return;
            megfigyelo.unobserve(b.target);
            varakozo.set(b.target.dataset.utvonal, b.target);
        });
        if (varakozo.size > 0) {
            clearTimeout(kotegIdozito);
            kotegIdozito = setTimeout(kotegBetoltes, BETOLTES_KOTEG_MS);
        }
    }, { rootMargin: '200px' })
    : null;

async function kotegBetoltes() {
    const koteg = new Map(varakozo);
    varakozo.clear();
    try {
        const urlek = await kepUrlek([...koteg.keys()]);
        koteg.forEach((img, utvonal) => {
            const url = urlek.get(utvonal);
            if (url) img.src = url;
            else img.closest('.kepek-csempe')?.classList.add('betoltesi-hiba');
        });
    } catch (err) {
        console.error('Hiba a képek betöltésekor:', err);
    }
}

// "december", más évben "2025. november"; a dátum nélküli (régi) képek a végén, együtt
function honapCim(kep) {
    if (!kep.letrehozva) return tr('pictures_older', 'Korábbi');
    const d = new Date(kep.letrehozva);
    const opciok = { month: 'long' };
    if (d.getFullYear() !== new Date().getFullYear()) opciok.year = 'numeric';
    return d.toLocaleDateString(goatsNyelv.locale(), opciok);
}

// Egy kép mérete és helye a mozaikban (css/pages/kepek.css). Telefonon hetesével: egy nagy és mellette két
// kicsi, a nagy felváltva balra és jobbra, alattuk négy egy sorban. Gépen tizennégyesével: két ilyen hármas
// egymás mellett, alattuk nyolc. Ha a végén kevesebb marad, egyforma képek jönnek.
function telefonHely(i, db) {
    const j = i % 7;
    if (j > 2) return 'tel-negyed';
    if (db - (i - j) < 3) return 'tel-fel';
    const oldal = Math.floor(i / 7) % 2 === 0 ? 'bal' : 'jobb';
    return j === 0 ? `tel-nagy-${oldal}` : `tel-kicsi-${oldal}`;
}

function gepHely(i, db) {
    const j = i % 14;
    if (db - (i - j) < 6) return 'gep-negyed';
    if (j > 5) return 'gep-nyolcad';
    return ['gep-nagy-bal', 'gep-kicsi-bal', 'gep-kicsi-bal', 'gep-nagy-jobb', 'gep-kicsi-jobb', 'gep-kicsi-jobb'][j];
}

function csempe(kep, i, db, menu) {
    const li = elem('li', `kepek-csempe ${telefonHely(i, db)} ${gepHely(i, db)}`);
    const gomb = elem('button', 'kepek-csempe-gomb');
    gomb.type = 'button';
    gomb.setAttribute('aria-label', [feltoltoSzoveg(kep), rovidDatum(kep.letrehozva)].filter(Boolean).join(', '));
    gomb.addEventListener('click', () => menu(kep));

    const img = elem('img', 'kepek-csempe-kep');
    img.alt = '';
    img.decoding = 'async';
    img.dataset.utvonal = kep.path;
    if (megfigyelo) megfigyelo.observe(img);
    else varakozo.set(kep.path, img);

    gomb.append(img);
    li.append(gomb);
    return li;
}

export function kepekKirajzolasa(kepek, { menu, feltoltes }) {
    if (megfigyelo) megfigyelo.disconnect();
    varakozo.clear();

    if (!kepek.length) {
        $('kepekHonapok').replaceChildren(uresKartya({
            cim: tr('no_pictures', 'Még nincs kép'),
            leiras: tr('upload_first_picture_text', 'Töltsétek fel az első közös emléket. A képek hónapok szerint rendeződnek, és a Kezdőlapon is úsznak.'),
            gomb: tr('upload_picture', 'Kép feltöltése'),
            katt: feltoltes,
        }));
        funkcioGombTiltas(document.querySelector('#kepekHonapok .ablak-lab-gomb'), 'funkcio_kepfeltoltes');
        return;
    }

    const honapok = new Map();
    [...kepek]
        .sort((a, b) => String(b.letrehozva || '').localeCompare(String(a.letrehozva || '')))
        .forEach(kep => {
            const cim = honapCim(kep);
            if (!honapok.has(cim)) honapok.set(cim, []);
            honapok.get(cim).push(kep);
        });

    $('kepekHonapok').replaceChildren(...[...honapok].map(([cim, lista]) => {
        const szakasz = elem('section', 'kepek-honap');
        const racs = elem('ul', 'kepek-racs');
        racs.append(...lista.map((kep, i) => csempe(kep, i, lista.length, menu)));
        szakasz.append(elem('h2', 'kepek-honap-cim', `${cim} · ${lista.length}`), racs);
        return szakasz;
    }));
    if (!megfigyelo) kotegBetoltes();
}

// ---------- Egy kép menüje és nagy nézete ----------

async function kepBeallitasa(img, kep) {
    img.removeAttribute('src');
    img.dataset.utvonal = kep.path;
    const url = (await kepUrlek([kep.path])).get(kep.path);
    if (url && img.dataset.utvonal === kep.path) img.src = url; // közben másik kép is nyílhatott
}

export function kepMenuNyitasa(kep) {
    $('kep-menu-cim').textContent = feltoltoSzoveg(kep);
    $('kep-menu-datum').textContent = rovidDatum(kep.letrehozva);
    $('kep-menu-torles').hidden = !torolhetoKep(kep);
    kepBeallitasa($('kep-menu-kep'), kep);
    goatsAblak.nyit('kep-menu', { fokusz: '#kep-menu-cim' });
}

export function kepNagybanNyitasa(kep) {
    $('kep-nagy-nev').textContent = feltoltoSzoveg(kep);
    $('kep-nagy-datum').textContent = rovidDatum(kep.letrehozva);
    kepBeallitasa($('kep-nagy-kep'), kep);
    goatsAblak.nyit('kep-nagy');
}

// ---------- Állapotsor (feltöltés, jelentés visszajelzése) ----------

let elonezetUrl = null;
let allapotRejtesIdozito = null;

export function allapotMutat(szoveg, tipus, elonezetBlob) {
    const doboz = $('kepFeltoltesAllapot');
    const elonezet = $('kepFeltoltesElonezet');
    doboz.hidden = false;
    doboz.classList.remove('allapot-hiba', 'allapot-ok');
    if (tipus) doboz.classList.add(`allapot-${tipus}`);
    $('kepFeltoltesSzoveg').textContent = szoveg;
    if (elonezetBlob !== undefined) {
        if (elonezetUrl) { URL.revokeObjectURL(elonezetUrl); elonezetUrl = null; }
        if (elonezetBlob) {
            elonezetUrl = URL.createObjectURL(elonezetBlob);
            elonezet.src = elonezetUrl;
            elonezet.hidden = false;
        } else {
            elonezet.removeAttribute('src');
            elonezet.hidden = true;
        }
    }
}

export function allapotRejtesKesobb(ms) {
    clearTimeout(allapotRejtesIdozito);
    allapotRejtesIdozito = setTimeout(() => {
        allapotMutat('', null, null);
        $('kepFeltoltesAllapot').hidden = true;
    }, ms);
}

// ---------- Jelentés lapja ----------

export function jelentesLapNyitasa() {
    $('jelentesUrlap').reset();
    $('jelentesHiba').hidden = true;
    $('jelentesKuld').disabled = false;
    goatsAblak.nyit('jelentes-lap', { fokusz: '.ablak-megse' });
}

// A kitöltött jelentés: { ok, leiras }
export function jelentesAdatai() {
    const urlap = $('jelentesUrlap');
    return { ok: urlap.elements.ok.value, leiras: urlap.elements.leiras.value.trim() };
}

export function jelentesHibaMutatasa(szoveg) {
    const hiba = $('jelentesHiba');
    hiba.textContent = szoveg;
    hiba.hidden = false;
}

export function jelentesKuldGomb(engedelyezve) {
    $('jelentesKuld').disabled = !engedelyezve;
}

export function jelentesLapZarasa() {
    goatsAblak.zar('jelentes-lap');
}

// A feltöltés közben letiltja, utána visszaengedi a gombokat (ha a funkció be van kapcsolva).
// A fejléc két gombja (lásd oldal-fejlec.css, .csak-rovid) és az üres oldalé.
export function feltoltesGombFoglalt(foglalt) {
    if (foglalt) clearTimeout(allapotRejtesIdozito);
    for (const gomb of [$('kepFeltoltesGomb'), $('kepFeltoltesGombRovid'), document.querySelector('#kepekHonapok .ablak-lab-gomb')]) {
        if (!gomb) continue;
        if (foglalt) {
            gomb.disabled = true;
            gomb.setAttribute('aria-busy', 'true');
        } else {
            funkcioGombTiltas(gomb, 'funkcio_kepfeltoltes');
            gomb.removeAttribute('aria-busy');
        }
    }
}
