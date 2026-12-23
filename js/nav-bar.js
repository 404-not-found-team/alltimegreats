import { ready, getState, onChange, isDeveloper, oldalEngedelyezett } from './hitelesites.js';
import { jeloles } from './segedek/teljesitmeny.js';
import { OLDALAK, DEVELOPER_OLDAL, MENUK } from './segedek/oldalak.js';
import { ut, aktualisOldal } from './segedek/utvonal.js';
import { szinezes } from './segedek/szin-pottyok.js';
import { tartozasJelveny } from './segedek/tartozas-jelveny.js';

// A menü egy lebegő sáv (css/elemek/navbar.css): telefonon alul, a kiválasztott oldal ikonnal és névvel,
// a többi csak ikonnal; a sor végén a saját kör nyitja a "Több" kártyát (profil és a további oldalak).
// Gépen felül, minden oldal a nevével, a sor végén a profil. Ha az oldalnak van "új" gombja a fejlécben
// ([data-sav-plusz]), telefonon az a sáv mellé kerül egy kerek + gombnak.

// A sáv ikonjai: a menüpont kulcsa -> az img/nav/<alapnev>.webp fajl.
// Az aktualis oldalon a "<alapnev>_filled.webp" (kitoltott) valtozat jelenik meg.
const NAV_IKON = {
    index: 'home',
    tartozasok: 'debts',
    ranglista: 'drinks',
    hanynapja: 'clock',
    tervek: 'plans',
    kepek: 'picture',
    jatekok: 'games',
    developer: 'developer',
};

// Az utoljára kirajzolt menü azonosítója: a háttérfrissítés (onChange) csak változáskor rajzol újra
let kirajzoltMenu = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!document.getElementById("navBar")) return;

    // Az állapot a helyben tárolt pillanatképből azonnal megvan (lásd hitelesites.js); a háttérben
    // érkező friss állapot (csoport, globális kapcsolók) változásakor újrarajzoljuk
    await ready;
    rajzol();
    onChange(rajzol);
});

function rajzol() {
    const navBar = document.getElementById("navBar");
    if (!navBar) return;
    const { user, group, displayName } = getState();

    // Egy oldal látszik, ha (developer) VAGY a globális kapcsolója be van kapcsolva. Csoport nélkül
    // (kijelentkezve vagy még nincs csoport) csak a publikus oldalak. A Developer oldal csak developernek.
    // (A groups.enabled_pages csoportonkénti listáját már nem nézzük: abba az új oldalak nem kerültek
    // bele maguktól, így a globálisan bekapcsolt új oldal sem jelent meg a csoportoknál.)
    const developer = isDeveloper();
    const lathato = (o) => {
        if (developer) return true;
        if (!group) return !!o.publikus;
        return oldalEngedelyezett(o.kulcs);
    };
    const lathatoOldalak = OLDALAK.filter(o => lathato(o));
    // az azonos "menu" kulcsú oldalak egy menüpontba kerülnek (az első látható tag helyén)
    const menuOldalak = [];
    for (const o of lathatoOldalak) {
        if (!o.menu) { menuOldalak.push(o); continue; }
        if (menuOldalak.some(m => m.kulcs === o.menu)) continue;
        const tagok = lathatoOldalak.filter(t => t.menu === o.menu);
        // ha csak egy tagja látszik, a menüpont annak a nevét viseli (pl. csak a Szabályok)
        const nev = tagok.length === 1 ? tagok[0].nev : MENUK[o.menu].nev;
        menuOldalak.push({ ...MENUK[o.menu], nev, fajl: tagok[0].fajl, tagok });
    }
    if (developer) menuOldalak.push(DEVELOPER_OLDAL);

    const menuAzonosito = JSON.stringify([!!user, displayName, menuOldalak.map(o => [o.kulcs, (o.tagok || []).map(t => t.kulcs)])]);
    if (menuAzonosito === kirajzoltMenu) return;
    kirajzoltMenu = menuAzonosito;

    const aktualisUtvonal = aktualisOldal();
    navBar.innerHTML = '';

    const drawer = document.getElementById('nav-more-drawer') || tobbKartya();
    const drawerList = drawer.querySelector('#drawer-list');
    drawerList.replaceChildren();
    profilSorKirajzolasa(drawer, user, displayName);

    let aktivTovabbi = null; // a "Több" kártyáról nyíló, éppen látható oldal

    for (const o of menuOldalak) {
        // A "Kezdőlap" fül bejelentkezve az app/ oldalra visz (ott az alkalmazás), kijelentkezve
        // (vagy ha még nincs session) az index.html-re (a bejelentkezési oldalra).
        const celFajl = o.kulcs === 'index' ? (user ? 'app/' : 'index.html') : o.fajl;
        // Az "app.html" is a "Kezdőlap" fület jelöli aktívnak, nem csak az "index.html"
        const aktivE = aktualisUtvonal === celFajl || (o.kulcs === 'index' && aktualisUtvonal === 'app/')
            || !!o.tagok?.some(t => t.fajl === aktualisUtvonal);

        const oldal = menupont(o, ut(celFajl), aktivE);
        if (!o.fo) {
            // további oldal: telefonon a "Több" kártyán, gépen a sávban
            drawerList.appendChild(menupont(o, ut(celFajl), aktivE, true));
            oldal.classList.add('desktop-only-item');
            if (aktivE) aktivTovabbi = o;
        }
        navBar.appendChild(oldal);
    }

    oldalFulekKirajzolasa(menuOldalak, aktualisUtvonal);

    // oldalra húzás telefonon: az alsó sáv fő oldalai között (Kezdőlap, Tartozások, Ranglista)
    lapozhatoOldalak = menuOldalak.filter(o => o.fo).map(o => (o.kulcs === 'index' ? (user ? 'app/' : 'index.html') : o.fajl));
    lapozasBekotese();

    if (user) {
        navBar.append(tobbGomb(aktivTovabbi, displayName), profilGomb(displayName));
        tartozasJelveny(jelvenyKirajzolasa);
    }
    pluszGomb();
    jeloles('nav-kirajzolva');
}

// Egy menüpont: ikon (a kép csak maszk, a színét a CSS adja; az aktív oldalon a _filled változat) és név;
// a "Több" kártyán alatta egy rövid leírás
function menupont(o, href, aktiv, leirassal = false) {
    const li = document.createElement('li');
    li.dataset.oldal = o.kulcs;
    if (aktiv) li.className = 'active';
    const link = document.createElement('a');
    link.href = href;
    link.draggable = false; // a kártyát lehúzó egér ne a linket vigye
    if (aktiv) link.setAttribute('aria-current', 'page');

    const ikonHely = document.createElement('span');
    ikonHely.className = 'rovid-szoveg';
    ikonHely.appendChild(navIkon(o));

    const nev = document.createElement('span');
    nev.className = 'teljes-szoveg';
    nev.textContent = o.nev;
    link.append(ikonHely, nev);
    if (leirassal && o.leiras) {
        const leiras = document.createElement('span');
        leiras.className = 'drawer-leiras';
        leiras.textContent = o.leiras;
        nev.appendChild(leiras);
    }
    li.appendChild(link);
    return li;
}

function navIkon(o) {
    const ikon = document.createElement('span');
    ikon.setAttribute('aria-hidden', 'true');
    if (NAV_IKON[o.kulcs]) ikon.className = `nav-ikon nav-ikon-${NAV_IKON[o.kulcs]}`;
    else ikon.textContent = o.emoji; // tartalék, ha az oldalhoz nincs rajz
    return ikon;
}

// A saját kör: a név első betűje a saját színeddel. A színt a js/settings/csoport-adatok.js frissíti
// (.sajat-avatar), itt az utoljára látott kerül rá azonnal.
function sajatAvatar(nev) {
    const kor = document.createElement('span');
    kor.className = 'sajat-avatar';
    kor.setAttribute('aria-hidden', 'true');
    kor.textContent = (nev || '?').charAt(0).toUpperCase();
    const { user, group } = getState();
    let szin = null;
    try { szin = localStorage.getItem(`goats_sajat_szin:${group?.id}:${user?.id}`); } catch { /* nem kritikus */ }
    if (szin) {
        szinezes(kor, szin);
        kor.classList.add('sajat-szin');
    }
    return kor;
}

// Telefonon a sáv utolsó eleme: a saját kör, vagy ha egy további oldalon vagy, annak az ikonja és neve
function tobbGomb(aktivOldal, nev) {
    const li = document.createElement('li');
    li.className = `mobile-more-btn${aktivOldal ? ' active' : ''}`;
    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.setAttribute('aria-controls', 'nav-more-drawer');
    gomb.setAttribute('aria-expanded', String(fiokNyitva()));
    const ikonHely = document.createElement('span');
    ikonHely.className = 'rovid-szoveg';
    ikonHely.appendChild(aktivOldal ? navIkon(aktivOldal) : sajatAvatar(nev));
    const felirat = document.createElement('span');
    felirat.className = 'teljes-szoveg';
    felirat.textContent = aktivOldal ? aktivOldal.nev : tr('more', 'Több');
    if (aktivOldal) gomb.setAttribute('aria-label', `${tr('more', 'Több')}: ${aktivOldal.nev}`);
    gomb.append(ikonHely, felirat);
    gomb.addEventListener('click', () => window.toggleNavDrawer());
    li.appendChild(gomb);
    return li;
}

// Gépen a sáv végén a profil (a menüjét a js/settings/profil-modal.js nyitja)
function profilGomb(nev) {
    const li = document.createElement('li');
    li.className = 'nav-profil';
    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.id = 'open-profile-modal-btn';
    gomb.className = 'nav-profile-btn';
    gomb.title = tr('profile', 'Profil');
    gomb.setAttribute('aria-label', tr('profile', 'Profil'));
    gomb.appendChild(sajatAvatar(nev));
    li.appendChild(gomb);
    return li;
}

// Hány nyitott tételben te vagy az adós: piros szám a Tartozások ikonján
function jelvenyKirajzolasa(db) {
    const hely = document.querySelector('#navBar > [data-oldal="tartozasok"] .rovid-szoveg');
    if (!hely) return;
    hely.querySelector('.nav-jelveny')?.remove();
    if (!db) return;
    const jel = document.createElement('span');
    jel.className = 'nav-jelveny';
    jel.textContent = db > 99 ? '99+' : db;
    const felirat = document.createElement('span');
    felirat.className = 'csak-olvaso';
    felirat.textContent = ` ${tr('nav_open_debts', 'nyitott tartozás')} `;
    jel.appendChild(felirat);
    hely.appendChild(jel);
}

// Az oldal "új" gombja telefonon a sáv mellett: a fejléc gombját nyomja meg, és követi, ha az rejtett
// vagy kikapcsolt lesz (pl. a developer kikapcsolta a funkciót)
function pluszGomb() {
    const eredeti = document.querySelector('[data-sav-plusz]');
    const kontenet = document.querySelector('.jobb-kontenet');
    if (!eredeti || !kontenet || kontenet.querySelector('.nav-plusz')) return;
    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.className = 'nav-plusz';
    gomb.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>';
    gomb.addEventListener('click', () => eredeti.click());
    const masol = () => {
        gomb.setAttribute('aria-label', eredeti.getAttribute('aria-label') || tr('add', 'Hozzáadás'));
        gomb.title = eredeti.title;
        gomb.hidden = eredeti.hidden;
        gomb.disabled = eredeti.disabled;
        gomb.classList.toggle('funkcio-kikapcsolva', eredeti.classList.contains('funkcio-kikapcsolva'));
    };
    masol();
    new MutationObserver(masol).observe(eredeti, { attributes: true, attributeFilter: ['hidden', 'disabled', 'class', 'title', 'aria-label'] });
    kontenet.appendChild(gomb);
    document.body.classList.add('van-plusz');
}

// A "Több" kártya a sáv fölött: a profil sora, alatta a további oldalak. Becsukás: kívülre koppintás,
// lehúzás, a "Több" újbóli megnyomása, Esc, vissza gomb.
function tobbKartya() {
    const drawer = document.createElement('div');
    drawer.id = 'nav-more-drawer';
    drawer.className = 'nav-more-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', tr('more', 'Több'));
    drawer.innerHTML = '<div class="drawer-profil-hely"></div><ul id="drawer-list" class="drawer-list"></ul>';
    document.body.appendChild(drawer);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && fiokNyitva()) fiokBezar();
    });

    const overlay = document.createElement('div');
    overlay.id = 'nav-drawer-overlay';
    overlay.className = 'nav-drawer-overlay';
    overlay.addEventListener('click', () => fiokBezar());
    document.body.appendChild(overlay);

    fiokBekotese(drawer);
    return drawer;
}

function profilSorKirajzolasa(drawer, user, nev) {
    const hely = drawer.querySelector('.drawer-profil-hely');
    hely.replaceChildren();
    if (!user) return;
    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.className = 'drawer-profil';
    gomb.dataset.profilNyitas = '';
    const szoveg = document.createElement('span');
    szoveg.className = 'drawer-profil-szoveg';
    const nevElem = document.createElement('b');
    nevElem.textContent = nev || tr('no_name', 'Nincs név');
    const leiras = document.createElement('span');
    leiras.className = 'drawer-leiras';
    leiras.textContent = tr('more_profile_desc', 'Profil és beállítások');
    szoveg.append(nevElem, leiras);
    const nyil = document.createElement('span');
    nyil.className = 'drawer-nyil';
    nyil.setAttribute('aria-hidden', 'true');
    nyil.textContent = '›';
    gomb.append(sajatAvatar(nev), szoveg, nyil);
    hely.appendChild(gomb);
}

// ---------- A "Több" kártya nyitása, zárása, lehúzása ----------
// Nyitáskor egy history
// bejegyzés kerül fel, így a telefon "vissza" gombja/mozdulata a fiókot csukja be, nem az oldalt hagyja el.
const FIOK_ALLAPOT = 'tobbMenu';
const LEHUZAS_ELEG = 80;        // ennyi px lehúzás után csukódik be elengedéskor
const LEHUZAS_SEBESSEG = 0.5;   // vagy ha ennél gyorsabb (px/ms) a lefelé húzás
const fiokLap = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, fiokLap];
let fiokHuzas = 0;
let fiokBejegyzes = null; // a nyitáskor felrakott history bejegyzés azonosítója (újratöltés után sem téveszthető össze)
let huzasUtan = false;    // lehúzás után az elengedés ne számítson koppintásnak

// a lehúzás állása egy saját (adoptált) stíluslapon: így nincs inline stílus
function fiokValtozok() {
    fiokLap.replaceSync(`:root { --fiok-huzas: ${fiokHuzas}px; }`);
}

function fiokNyitva() {
    return !!document.getElementById('nav-more-drawer')?.classList.contains('open');
}

// Nyitáskor a fókusz az első sorra kerül, záráskor vissza a "Több" gombra (ha közben más nem vette át)
function fiokAllit(nyitva) {
    const drawer = document.getElementById('nav-more-drawer');
    const overlay = document.getElementById('nav-drawer-overlay');
    if (!drawer || !overlay) return;
    const fokuszBenne = drawer.contains(document.activeElement) || document.activeElement === document.body;
    drawer.classList.toggle('open', nyitva);
    overlay.classList.toggle('open', nyitva);
    document.body.classList.toggle('drawer-nyitva', nyitva);
    document.querySelector('.mobile-more-btn button')?.setAttribute('aria-expanded', String(nyitva));
    if (nyitva) drawer.querySelector('button, a')?.focus({ preventScroll: true });
    else if (fokuszBenne) document.querySelector('.mobile-more-btn button')?.focus({ preventScroll: true });
}

function fiokNyit() {
    if (fiokNyitva()) return;
    fiokAllit(true);
    fiokBejegyzes = `${Date.now()}`;
    history.pushState({ ...(history.state || {}), [FIOK_ALLAPOT]: fiokBejegyzes }, '');
}

// ha a fiók nyitásakor felkerült bejegyzés még ott van, a "vissza" veszi le (a popstate zár)
function fiokBezar() {
    if (!fiokNyitva()) return;
    if (fiokBejegyzes && history.state?.[FIOK_ALLAPOT] === fiokBejegyzes) history.back();
    else fiokAllit(false);
}

window.toggleNavDrawer = function () {
    if (fiokNyitva()) fiokBezar();
    else fiokNyit();
};

window.addEventListener('popstate', () => {
    if (fiokNyitva() && history.state?.[FIOK_ALLAPOT] !== fiokBejegyzes) {
        fiokBejegyzes = null;
        fiokAllit(false);
    }
});

function fiokBekotese(drawer) {
    // Menüpontra koppintva a fiók bejegyzése helyére kerül az új oldal, így onnan egy "vissza" elég
    drawer.addEventListener('click', (e) => {
        if (huzasUtan) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        if (e.target.closest('[data-profil-nyitas]')) {
            fiokBezar();
            return;
        }
        const link = e.target.closest('.drawer-list a');
        if (!link || !fiokBejegyzes || history.state?.[FIOK_ALLAPOT] !== fiokBejegyzes || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        location.replace(link.href);
    });

    // Lehúzás: a kártyán bárhol, ha nincs legörgetve
    let kezdoY = null, utolsoY = 0, utolsoIdo = 0, sebesseg = 0, huz = false;
    drawer.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        kezdoY = utolsoY = e.clientY;
        utolsoIdo = e.timeStamp;
        sebesseg = 0;
        huz = false;
    });
    drawer.addEventListener('pointermove', (e) => {
        if (kezdoY === null) return;
        const dy = e.clientY - kezdoY;
        if (!huz) {
            if (dy < 8 || drawer.scrollTop > 0) {
                if (dy < -8) kezdoY = null; // felfelé: görgetés, nem húzás
                return;
            }
            huz = true;
            drawer.classList.add('huzas');
            drawer.setPointerCapture?.(e.pointerId);
        }
        const ido = e.timeStamp - utolsoIdo;
        if (ido > 0) sebesseg = (e.clientY - utolsoY) / ido;
        utolsoY = e.clientY;
        utolsoIdo = e.timeStamp;
        fiokHuzas = Math.max(0, dy);
        fiokValtozok();
    });
    const vege = () => {
        if (kezdoY === null) return;
        kezdoY = null;
        if (!huz) return;
        huz = false;
        huzasUtan = true;
        setTimeout(() => { huzasUtan = false; }, 0);
        drawer.classList.remove('huzas');
        const bezar = fiokHuzas > LEHUZAS_ELEG || sebesseg > LEHUZAS_SEBESSEG;
        fiokHuzas = 0;
        fiokValtozok();
        if (bezar) fiokBezar();
    };
    drawer.addEventListener('pointerup', vege);
    drawer.addEventListener('pointercancel', vege);
    // húzás közben a lista ne görgessen és a koppintás ne nyisson meg menüpontot
    drawer.addEventListener('touchmove', (e) => { if (huz) e.preventDefault(); }, { passive: false });
}

// Egy összevont menüpont oldalain (pl. Játékok: Szabályok / Tabella) a fejlécben a #oldal-fulek
// elem kapja meg a tagok linkjeit; csak a látható oldalak, és csak ha legalább kettő van
function oldalFulekKirajzolasa(menuOldalak, aktualisUtvonal) {
    const fulek = document.getElementById('oldal-fulek');
    if (!fulek) return;
    const tagok = menuOldalak.find(m => m.kulcs === fulek.dataset.menu)?.tagok || [];
    fulek.innerHTML = '';
    fulek.hidden = tagok.length < 2;
    tagok.forEach(t => {
        const link = document.createElement('a');
        link.className = 'oldal-ful';
        link.href = ut(t.fajl);
        link.textContent = t.nev;
        if (t.fajl === aktualisUtvonal) link.setAttribute('aria-current', 'page');
        fulek.appendChild(link);
    });
}

// ---------- Lapozás oldalra húzással (telefonon, mint az Instán) ----------
// Balra húzva a következő, jobbra húzva az előző fő oldal nyílik meg. Húzás közben a tartalom követi az ujjat
// és halványul, az alsó menüben a lila kiemelés („jelző”) arányosan átcsúszik a cél fül felé. Elég messzire
// (vagy gyorsan) húzva elengedéskor a jelző a helyére siklik, és megnyílik az új oldal (az átmenetet a
// js/segedek/oldal-atmenet.js és a css/elemek/oldal-atmenet.css adja, az irány a sessionStorage-ben megy át).
// Az alsó menü gombjainál ugyanez a jelző-csúszás és átmenet fut.
// Nem lapoz, ha a húzás egy beviteli mezőn, egy vízszintesen görgethető elemen indult, ha egy
// ablak vagy a fiók nyitva van, vagy ha a képernyő szélénél kezdődik (ott a telefon saját "vissza" mozdulata van).
let lapozhatoOldalak = [];
let lapozasBekotve = false;

const LAPOZAS_KIVETEL = 'input, textarea, select, [contenteditable="true"], .ital-kartya, [data-nem-lapoz]';
const NYITOTT_ABLAK = '.ablak-hatter:not([hidden]), .sm-overlay:not([hidden]), #modal-hatter:not([hidden]), .hn-uj-hatter.nyitva, .nav-more-drawer.open, .par-hatter:not([hidden]), dialog[open]';
const LAPOZAS_ELEG = 70;        // ennyi px húzás után vált oldalt
const JELZO_SIKLAS_MS = 140;    // a jelző ennyi idő alatt ér a cél fülre, utána nyílik az új oldal
const csokkentettMozgas = window.matchMedia('(prefers-reduced-motion: reduce)');

// a húzás állása CSS-változókban, egy saját (adoptált) stíluslapon: így nincs inline stílus
const lapozasLap = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, lapozasLap];

function vizszintesenGorgetheto(elem) {
    for (let e = elem; e && e !== document.body; e = e.parentElement) {
        if (e.scrollWidth > e.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true;
    }
    return false;
}

function aktualisIndex() {
    const aktualis = aktualisOldal();
    return lapozhatoOldalak.indexOf(aktualis === 'index.html' && lapozhatoOldalak.includes('app/') ? 'app/' : aktualis);
}

// a fő oldal menüpontja (a lila pirula) a címe alapján
function pirula(oldal) {
    const href = ut(oldal);
    return [...document.querySelectorAll('ul#navBar > li:not(.desktop-only-item) > a')].find(a => a.href === href) || null;
}

// a húzás közben mozgó jelző (a valódi aktív pirula háttere ilyenkor el van rejtve)
function jelzoElem() {
    const navBar = document.getElementById('navBar');
    let jelzo = navBar?.querySelector('.nav-jelzo');
    if (navBar && !jelzo) {
        jelzo = document.createElement('span');
        jelzo.className = 'nav-jelzo';
        jelzo.setAttribute('aria-hidden', 'true');
        navBar.appendChild(jelzo);
    }
    return jelzo;
}

// dx: a tartalom eltolása; arany: 0..1, mennyire jár a jelző a cél felé
function lapozasRajzol(dx, honnan, hova, arany) {
    const navBar = document.getElementById('navBar');
    let jelzoSzabaly = '';
    if (navBar && honnan) {
        const alap = navBar.getBoundingClientRect();
        const h = honnan.getBoundingClientRect();
        const c = (hova || honnan).getBoundingClientRect();
        const x = h.left + (c.left - h.left) * arany - alap.left;
        const szelesseg = h.width + (c.width - h.width) * arany;
        jelzoSzabaly = ` --jelzo-x: ${x}px; --jelzo-y: ${h.top - alap.top}px; --jelzo-w: ${szelesseg}px;`;
    }
    const halvanyitas = Math.min(Math.abs(dx) / (window.innerWidth * 0.9), 0.6);
    lapozasLap.replaceSync(`:root { --lapoz-x: ${dx}px; --lapoz-atlatszosag: ${1 - halvanyitas};${jelzoSzabaly} }`);
}

function lapozasVege() {
    document.body.classList.remove('lapoz-huz', 'lapoz-siklik');
    lapozasLap.replaceSync('');
}

function irany(celIndex) {
    try { sessionStorage.setItem('atmenet_irany', celIndex > aktualisIndex() ? 'balra' : 'jobbra'); } catch { /* privát mód */ }
}

// a jelző a cél fülre siklik, utána megnyílik az oldal
function lapozasCelra(celIndex, dx) {
    const cel = lapozhatoOldalak[celIndex];
    irany(celIndex);
    const honnan = pirula(lapozhatoOldalak[aktualisIndex()]);
    const hova = pirula(cel);
    if (csokkentettMozgas.matches || !honnan || !hova) {
        window.location.href = ut(cel);
        return;
    }
    jelzoElem();
    document.body.classList.add('lapoz-huz');
    lapozasRajzol(dx, honnan, hova, 0);
    requestAnimationFrame(() => {
        document.body.classList.add('lapoz-siklik');
        lapozasRajzol(dx, honnan, hova, 1);
        setTimeout(() => { window.location.href = ut(cel); }, JELZO_SIKLAS_MS);
    });
}

function lapozasBekotese() {
    if (lapozasBekotve) return;
    lapozasBekotve = true;
    const telefon = window.matchMedia('(max-width: 600px)');
    let kezdet = null;
    let huz = false;
    let dx = 0;

    // alsó menü gombjai: ugyanaz a jelző-csúszás és átmenet, mint húzásnál
    document.addEventListener('click', (e) => {
        const link = e.target.closest?.('ul#navBar > li:not(.desktop-only-item) > a');
        if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        const celIndex = lapozhatoOldalak.findIndex(o => ut(o) === link.href);
        const i = aktualisIndex();
        if (celIndex === -1 || i === -1 || celIndex === i) return;
        e.preventDefault();
        lapozasCelra(celIndex, 0);
    });

    document.addEventListener('touchstart', (e) => {
        kezdet = null;
        huz = false;
        dx = 0;
        if (!telefon.matches || e.touches.length !== 1) return;
        const t = e.touches[0];
        if (t.clientX < 24 || t.clientX > window.innerWidth - 24) return;
        if (e.target.closest?.(LAPOZAS_KIVETEL) || document.querySelector(NYITOTT_ABLAK)) return;
        if (vizszintesenGorgetheto(e.target)) return;
        if (aktualisIndex() === -1) return;
        kezdet = { x: t.clientX, y: t.clientY, ido: Date.now() };
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!kezdet) return;
        const t = e.touches[0];
        const ujDx = t.clientX - kezdet.x;
        const dy = t.clientY - kezdet.y;
        if (!huz) {
            if (Math.abs(ujDx) < 10 && Math.abs(dy) < 10) return;
            // inkább függőleges: görgetés, nem lapozás
            if (Math.abs(ujDx) < Math.abs(dy) * 1.5) { kezdet = null; return; }
            if (csokkentettMozgas.matches) return; // csökkentett mozgásnál nem követi, csak elengedéskor vált
            huz = true;
            jelzoElem();
            document.body.classList.add('lapoz-huz');
        }
        e.preventDefault();
        const i = aktualisIndex();
        const celIndex = i + (ujDx < 0 ? 1 : -1);
        const vanCel = celIndex >= 0 && celIndex < lapozhatoOldalak.length;
        // ha arra nincs több fül, csak rugalmasan enged egy kicsit
        dx = vanCel ? ujDx : ujDx * 0.2;
        const honnan = pirula(lapozhatoOldalak[i]);
        const hova = vanCel ? pirula(lapozhatoOldalak[celIndex]) : null;
        lapozasRajzol(dx, honnan, hova, vanCel ? Math.min(Math.abs(dx) / (window.innerWidth * 0.6), 1) : 0);
    }, { passive: false });

    document.addEventListener('touchcancel', () => {
        kezdet = null;
        if (huz) lapozasVege();
        huz = false;
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
        if (!kezdet) return;
        const t = e.changedTouches[0];
        const vegDx = t.clientX - kezdet.x;
        const dy = t.clientY - kezdet.y;
        const ido = Date.now() - kezdet.ido;
        kezdet = null;
        const volthuzas = huz;
        huz = false;

        const i = aktualisIndex();
        const celIndex = i + (vegDx < 0 ? 1 : -1);
        const gyors = ido < 300 && Math.abs(vegDx) > 40;   // gyors pöccintés: kisebb út is elég
        const eleg = (Math.abs(vegDx) >= LAPOZAS_ELEG || gyors) && Math.abs(vegDx) >= Math.abs(dy) * 1.5;
        const vanCel = i !== -1 && celIndex >= 0 && celIndex < lapozhatoOldalak.length;
        if (!eleg || !vanCel || window.getSelection?.()?.toString()) {
            // nem lapoz: a tartalom visszaúszik a helyére
            if (volthuzas) {
                document.body.classList.add('lapoz-siklik');
                lapozasRajzol(0, pirula(lapozhatoOldalak[i]), null, 0);
                setTimeout(lapozasVege, 200);
            }
            return;
        }
        lapozasCelra(celIndex, volthuzas ? dx : 0);
    }, { passive: true });

    // a böngésző gyorsítótárából visszatérve (bfcache) ne maradjon eltolva az oldal
    window.addEventListener('pageshow', lapozasVege);
}
