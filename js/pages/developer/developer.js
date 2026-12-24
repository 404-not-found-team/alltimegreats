// Developer oldal (developer/), csak developernek (FELADAT15).
// - Belépő védelem: session nélkül index.html, nem developernek app.html (location.replace),
//   a developer oldal adatai addig nem töltődnek be. A profil későbbi változásakor (onChange) is.
// - Globális kapcsolók: rendszer.kapcsolok; mentés a developer_beallitas_mentese RPC-vel, amit a
//   szerver is ellenőriz (csak developer). Hiba esetén a kapcsoló visszaáll.
// - Italjavaslatok: js/pages/developer-javaslatok.js; italkategóriák: js/pages/developer-kategoriak.js;
//   statisztika: js/pages/developer/developer-statisztika.js.
import { ready, getState, isDeveloper, onChange } from '../../hitelesites.js';
import { OLDALAK, FUNKCIOK } from '../../segedek/oldalak.js';
import { ut } from '../../segedek/utvonal.js';
// az adatréteg (developer-adat.js): a developer fülek összes Supabase-hívása
import * as adat from './developer-adat.js';

const $ = (id) => document.getElementById(id);

// Oldal-kapcsolók (a Kezdőlap nem kapcsolható) és funkció-kapcsolók egy listában
const KAPCSOLOK = [
    ...OLDALAK.filter(o => o.kapcsolo).map(o => ({ kulcs: o.kapcsolo, nev: o.nev, leiras: null, csoport: 'developerOldalak' })),
    ...FUNKCIOK.map(f => ({ kulcs: f.kulcs, nev: f.nev, leiras: f.leiras, csoport: 'developerFunkciok' })),
    // Beállítás (alapból ki): a ranglista pontozásának kerekítése; az adatbázis (ital_csoport_szint) olvassa,
    // és átállításkor minden csoport ranglistáját újraszámolja (ranglista_kerekites_valtozas trigger)
    {
        kulcs: 'ranglista_lefele_kerekites',
        nev: tr('sw_round_down', 'Ranglista: lefelé kerekítés'),
        leiras: tr('sw_round_down_desc', 'A csoport szintje a szavazatok átlaga. Ha az átlag pont két szint között van (pl. egy A és egy B), bekapcsolva az alsóra (B), kikapcsolva a felsőre (A) kerül. Minden csoportra vonatkozik, átállításkor azonnal újraszámolódik.'),
        csoport: 'developerBeallitasok',
        figyelmeztet: false,
    },
    // Beállítás (alapból ki): a ranglistán a Csoport | Saját kapcsoló. Kikapcsolva mindenki csak a csoport
    // ranglistáját látja (ranglista.js); a szavazás ettől függetlenül megy.
    {
        kulcs: 'ranglista_sajat_nezet',
        nev: tr('sw_own_view', 'Ranglista: Saját nézet'),
        leiras: tr('sw_own_view_desc', 'Bekapcsolva a ranglista tetején megjelenik a Csoport | Saját kapcsoló, és mindenki a saját szavazatai szerinti listát is megnézheti. Kikapcsolva mindenki csak a csoport ranglistáját látja.'),
        csoport: 'developerBeallitasok',
        figyelmeztet: false,
        alapbolKi: true,
    },
];

// Egy kapcsoló értéke; ami még nincs az adatbázisban, az alapból be van kapcsolva, kivéve az alapbolKi-t
const kapcsoloBe = (k) => (k.alapbolKi ? ertekek[k.kulcs] === true : ertekek[k.kulcs] !== false);

let ertekek = {}; // kulcs -> boolean (a szerver szerinti állapot)

// Igaz, ha továbbirányítottunk (ilyenkor semmit nem töltünk be)
function jogosultsagEllenorzes() {
    if (!getState().user) {
        location.replace(ut('index.html'));
        return true;
    }
    if (!isDeveloper()) {
        location.replace(ut('app/'));
        return true;
    }
    return false;
}

function allapot(szoveg, tipus) {
    const elem = $('developerAllapot');
    elem.textContent = szoveg;
    elem.className = `developer-allapot ${tipus ? `allapot-${tipus}` : ''}`;
}

function figyelmeztetesFrissites() {
    const kikapcsolt = KAPCSOLOK.filter(k => k.figyelmeztet !== false && ertekek[k.kulcs] === false).map(k => k.nev);
    const doboz = $('developerFigyelmeztetes');
    doboz.hidden = kikapcsolt.length === 0;
    doboz.textContent = kikapcsolt.length ? tr('currently_off', 'Jelenleg kikapcsolva: {list}', { list: kikapcsolt.join(', ') }) : '';
}

function sor(k) {
    const li = document.createElement('li');
    li.className = 'developer-sor';

    const szoveg = document.createElement('div');
    szoveg.className = 'developer-sor-szoveg';
    const cim = document.createElement('span');
    cim.className = 'developer-sor-nev';
    cim.id = `kapcsolo-${k.kulcs}-cim`;
    cim.textContent = k.nev;
    szoveg.appendChild(cim);
    if (k.leiras) {
        const leiras = document.createElement('span');
        leiras.className = 'developer-sor-leiras';
        leiras.textContent = k.leiras;
        szoveg.appendChild(leiras);
    }

    const cimke = document.createElement('label');
    cimke.className = 'developer-kapcsolo';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.setAttribute('aria-labelledby', cim.id);
    input.checked = kapcsoloBe(k);
    input.dataset.kulcs = k.kulcs;
    input.addEventListener('change', () => mentes(input, k));
    const csuszka = document.createElement('span');
    csuszka.className = 'developer-kapcsolo-csuszka';
    csuszka.setAttribute('aria-hidden', 'true');
    cimke.append(input, csuszka);

    li.append(szoveg, cimke);
    return li;
}

function kirajzolas() {
    $('developerOldalak').replaceChildren(...KAPCSOLOK.filter(k => k.csoport === 'developerOldalak').map(sor));
    $('developerFunkciok').replaceChildren(...KAPCSOLOK.filter(k => k.csoport === 'developerFunkciok').map(sor));
    $('developerBeallitasok').replaceChildren(...KAPCSOLOK.filter(k => k.csoport === 'developerBeallitasok').map(sor));
    figyelmeztetesFrissites();
}

// ---- Fülek: a gombok a fejlécben vannak (#developerFulek, stílus: css/elemek/oldal-fejlec.css),
// a tartalmuk a .sm-tab-content (css/elemek/modals.css) ----
function fulekBekotese() {
    const gombok = document.querySelectorAll('#developerFulek .oldal-ful');
    gombok.forEach(gomb => {
        gomb.addEventListener('click', () => {
            gombok.forEach(g => { g.classList.remove('active'); g.setAttribute('aria-selected', 'false'); });
            document.querySelectorAll('.sm-tab-content').forEach(c => c.classList.remove('active'));
            gomb.classList.add('active');
            gomb.setAttribute('aria-selected', 'true');
            $(gomb.dataset.tab)?.classList.add('active');
        });
    });
    // developer/#jelentesek / #javaslatok: a megfelelő fül nyílik meg (pl. egy push-értesítésből)
    const cel = location.hash.slice(1);
    if (cel) document.querySelector(`#developerFulek .oldal-ful[data-tab="tab-${CSS.escape(cel)}"]`)?.click();
}

async function betoltes() {
    // Mindig friss lekérdezés (nem a munkamenet-gyorsítótárból)
    const { data, error } = await adat.kapcsolokLekerese();
    if (error) {
        allapot(tr('err_switches_load', 'A kapcsolók betöltése nem sikerült. Lefutott már a FELADAT15 SQL-je?'), 'hiba');
        return;
    }
    ertekek = Object.fromEntries((data || []).map(r => [r.kulcs, r.ertek]));
    const hianyzo = KAPCSOLOK.filter(k => !(k.kulcs in ertekek)).map(k => k.kulcs);
    if (hianyzo.length) allapot(tr('err_missing_setting', 'Hiányzó beállítás a táblában: {list}', { list: hianyzo.join(', ') }), 'hiba');
    kirajzolas();
}

async function mentes(input, k) {
    const uj = input.checked;
    input.disabled = true;
    allapot(tr('saving_item', 'Mentés: {name}…', { name: k.nev }), null);
    const { error } = await adat.beallitasMentese(k.kulcs, uj);
    input.disabled = false;

    if (error) {
        input.checked = !uj; // visszaáll a szerver szerinti állapotra
        allapot(error.code === '42501'
            ? tr('err_no_permission_settings', 'Nincs jogosultságod a beállítások módosításához.')
            : tr('err_save_item', 'A mentés nem sikerült ({name}). Próbáld újra.', { name: k.nev }), 'hiba');
        return;
    }

    ertekek[k.kulcs] = uj;
    // A saját állapotban is frissítjük, hogy a többi oldal (pillanatkép) ne régi értéket mutasson
    const allapotObj = getState();
    allapotObj.beallitasok = { ...allapotObj.beallitasok, [k.kulcs]: uj };
    try { sessionStorage.removeItem('goats_snapshot'); } catch { /* nem kritikus */ }
    allapot(uj ? tr('switch_on_x', '{name}: bekapcsolva.', { name: k.nev }) : tr('switch_off_x', '{name}: kikapcsolva.', { name: k.nev }), 'ok');
    figyelmeztetesFrissites();
}

await ready;
if (!jogosultsagEllenorzes()) {
    $('developerTartalom').hidden = false;
    $('developerFulek').hidden = false;
    fulekBekotese();
    betoltes();
    // Italjavaslatok, italkategóriák és az italok besorolása (csak az ellenőrzés után töltődnek be)
    import('./developer-javaslatok.js')
        .then(m => m.indit())
        .catch(err => console.error('Az italjavaslatok betöltése nem sikerült:', err));
    import('./developer-kategoriak.js')
        .then(m => m.indit())
        .catch(err => console.error('Az italkategóriák betöltése nem sikerült:', err));
    import('./developer-jelentesek.js')
        .then(m => m.indit())
        .catch(err => console.error('A jelentések betöltése nem sikerült:', err));
    import('./developer-statisztika.js')
        .then(m => m.indit())
        .catch(err => console.error('A statisztika betöltése nem sikerült:', err));
}
// Ha a profil később változik (pl. kijelentkezés másik fülön, szerepkör-váltás), újra ellenőrzünk
onChange(() => {
    if (jogosultsagEllenorzes()) {
        $('developerTartalom').hidden = true;
        $('developerFulek').hidden = true;
    }
});
