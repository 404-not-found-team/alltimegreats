import { ready, getState, onChange, isDeveloper, oldalEngedelyezett } from './hitelesites.js';
import { jeloles } from './segedek/teljesitmeny.js';
import { OLDALAK, DEVELOPER_OLDAL, MENUK } from './segedek/oldalak.js';
import { ut, aktualisOldal } from './segedek/utvonal.js';

// Az alsó sáv ikonjai: a menüpont kulcsa -> az img/nav/<alapnev>.webp fajl.
// Az aktualis oldalon a "<alapnev>_filled.webp" (kitoltott) valtozat jelenik meg.
const NAV_IKON = {
    index: 'home',
    tartozasok: 'debts',
    ranglista: 'drinks',
    tervek: 'plans',
    jatekok: 'games',
    tesztelok: 'testers',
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
    const { user, group } = getState();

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
    // csakAndroid: csak androidos eszközön jelenik meg (pl. a Play Áruházas zárt teszt oldala)
    const android = /Android/i.test(navigator.userAgent);
    const lathatoOldalak = OLDALAK.filter(o => o.navban !== false && (!o.csakAndroid || android) && lathato(o));
    // az azonos "menu" kulcsú oldalak egy menüpontba kerülnek (az első látható tag helyén)
    const menuOldalak = [];
    for (const o of lathatoOldalak) {
        if (!o.menu) { menuOldalak.push(o); continue; }
        if (menuOldalak.some(m => m.kulcs === o.menu)) continue;
        const tagok = lathatoOldalak.filter(t => t.menu === o.menu);
        menuOldalak.push({ ...MENUK[o.menu], fajl: tagok[0].fajl, tagok });
    }
    if (developer) menuOldalak.push(DEVELOPER_OLDAL);

    const menuAzonosito = JSON.stringify([!!user, menuOldalak.map(o => [o.kulcs, (o.tagok || []).map(t => t.kulcs)])]);
    if (menuAzonosito === kirajzoltMenu) return;
    kirajzoltMenu = menuAzonosito;

    const aktualisUtvonal = aktualisOldal();
    navBar.innerHTML = '';

    // A "Több" menü: alsó lap, ami a menüsáv TETEJÉN ül (a sáv végig látszik és felette marad), mögüle
    // csúszik fel. Becsukás: lehúzás, kívülre koppintás, a "Több" újbóli megnyomása, ×, Esc, vissza gomb.
    let drawer = document.getElementById('nav-more-drawer');
    if (!drawer) {
        drawer = document.createElement('div');
        drawer.id = 'nav-more-drawer';
        drawer.className = 'nav-more-drawer';
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-modal', 'true');
        drawer.setAttribute('aria-labelledby', 'nav-more-cim');
        drawer.innerHTML = `
            <span class="drawer-fogantyu" aria-hidden="true"></span>
            <div class="drawer-header">
                <h2 id="nav-more-cim" class="drawer-cim">${tr('more_menu_items', 'További menüpontok')}</h2>
                <button type="button" class="ablak-bezar drawer-close" aria-label="${tr('close', 'Bezárás')}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>
            </div>
            <ul id="drawer-list" class="drawer-list"></ul>
        `;
        document.body.appendChild(drawer);
        drawer.querySelector('.drawer-close').addEventListener('click', () => fiokBezar());
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && drawer.classList.contains('open')) fiokBezar();
        });

        const overlay = document.createElement('div');
        overlay.id = 'nav-drawer-overlay';
        overlay.className = 'nav-drawer-overlay';
        overlay.addEventListener('click', () => fiokBezar());
        document.body.appendChild(overlay);

        fiokBekotese(drawer, navBar);
    }

    const drawerList = document.getElementById('drawer-list');
    if (drawerList) drawerList.innerHTML = '';

    let vanExtraOldal = false;

    for (const o of menuOldalak) {
        // A "Kezdőlap" fül bejelentkezve az app/ oldalra visz (ott az alkalmazás), kijelentkezve
        // (vagy ha még nincs session) az index.html-re (a bejelentkezési oldalra).
        const celFajl = o.kulcs === 'index' ? (user ? 'app/' : 'index.html') : o.fajl;
        const isMainTab = !!o.fo;

        const oldal = document.createElement('li');
        const link = document.createElement('a');
        const teljesNev = document.createElement('span');
        const emojiNev = document.createElement('span');

        // Az "app.html" is a "Kezdőlap" fület jelöli aktívnak, nem csak az "index.html"
        const aktivE = aktualisUtvonal === celFajl || (o.kulcs === 'index' && aktualisUtvonal === 'app/')
            || !!o.tagok?.some(t => t.fajl === aktualisUtvonal);
        if (aktivE) oldal.className = "active";

        teljesNev.textContent = o.nev;
        teljesNev.className = "teljes-szoveg";
        link.appendChild(teljesNev);

        emojiNev.className = "rovid-szoveg";
        const ikonAlap = NAV_IKON[o.kulcs];
        if (ikonAlap) {
            // a kép csak maszk (forma); a színét a CSS adja a link színéből (currentColor),
            // így minden témán jól látszik
            const ikon = document.createElement('span');
            // a képet az osztály választja ki (navbar.css: .nav-ikon-<név>), aktív oldalon a _filled változatot
            ikon.className = `nav-ikon nav-ikon-${ikonAlap}`;
            ikon.setAttribute('aria-hidden', 'true');
            emojiNev.appendChild(ikon);
        } else {
            emojiNev.textContent = o.emoji; // tartalek, ha az oldalhoz nincs nav-kep
        }
        link.appendChild(emojiNev);

        link.href = ut(celFajl);
        oldal.appendChild(link);

        if (isMainTab) {
            navBar.appendChild(oldal);
        } else {
            // Másodlagos oldal: mobilon a fiókba, asztali nézetben a sávba
            vanExtraOldal = true;
            if (drawerList) drawerList.appendChild(oldal.cloneNode(true));
            oldal.classList.add('desktop-only-item');
            navBar.appendChild(oldal);
        }
    }

    oldalFulekKirajzolasa(menuOldalak, aktualisUtvonal);

    // oldalra húzás telefonon: az alsó sáv fő oldalai között (Kezdőlap, Tartozások, Ranglista)
    lapozhatoOldalak = menuOldalak.filter(o => o.fo).map(o => (o.kulcs === 'index' ? (user ? 'app/' : 'index.html') : o.fajl));
    lapozasBekotese();

    // A "Több" gomb (a haver hamburger rajza), ha van extra oldal; nyitott fióknál a kitöltött változat
    if (vanExtraOldal) {
        const moreLi = document.createElement('li');
        moreLi.className = 'mobile-more-btn';
        moreLi.innerHTML = `
            <a href="#" aria-controls="nav-more-drawer" aria-expanded="false">
                <span class="rovid-szoveg"><span class="nav-ikon nav-ikon-hamburger" aria-hidden="true"></span></span>
                <span class="teljes-szoveg">${tr('more', 'Több')}</span>
            </a>
        `;
        moreLi.querySelector('a').setAttribute('aria-expanded', String(fiokNyitva()));
        moreLi.querySelector('a').addEventListener('click', (e) => {
            e.preventDefault();
            window.toggleNavDrawer();
        });
        navBar.appendChild(moreLi);
    }
    jeloles('nav-kirajzolva');
}

// ---------- A "Több" fiók nyitása, zárása, lehúzása ----------
// A fiók a menüsáv magasságában ül (--nav-magassag), záráskor a sáv mögé csúszik le. Nyitáskor egy history
// bejegyzés kerül fel, így a telefon "vissza" gombja/mozdulata a fiókot csukja be, nem az oldalt hagyja el.
const FIOK_ALLAPOT = 'tobbMenu';
const LEHUZAS_ELEG = 80;        // ennyi px lehúzás után csukódik be elengedéskor
const LEHUZAS_SEBESSEG = 0.5;   // vagy ha ennél gyorsabb (px/ms) a lefelé húzás
const fiokLap = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, fiokLap];
let fiokHuzas = 0;
let fiokBejegyzes = null; // a nyitáskor felrakott history bejegyzés azonosítója (újratöltés után sem téveszthető össze)
let huzasUtan = false;    // lehúzás után az elengedés ne számítson koppintásnak

// a változók egy saját (adoptált) stíluslapon: így nincs inline stílus
function fiokValtozok(navMagassag = fiokValtozok.nav || 0) {
    fiokValtozok.nav = navMagassag;
    fiokLap.replaceSync(`:root { --nav-magassag: ${navMagassag}px; --fiok-huzas: ${fiokHuzas}px; }`);
}

function fiokNyitva() {
    return !!document.getElementById('nav-more-drawer')?.classList.contains('open');
}

// Nyitáskor a fókusz a × gombra kerül, záráskor vissza a "Több" gombra
function fiokAllit(nyitva) {
    const drawer = document.getElementById('nav-more-drawer');
    const overlay = document.getElementById('nav-drawer-overlay');
    if (!drawer || !overlay) return;
    drawer.classList.toggle('open', nyitva);
    overlay.classList.toggle('open', nyitva);
    document.body.classList.toggle('drawer-nyitva', nyitva);
    document.querySelector('.mobile-more-btn a')?.setAttribute('aria-expanded', String(nyitva));
    if (nyitva) drawer.querySelector('.drawer-close')?.focus({ preventScroll: true });
    else document.querySelector('.mobile-more-btn a')?.focus({ preventScroll: true });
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

function fiokBekotese(drawer, navBar) {
    // a menüsáv magassága (a biztonsági sávval együtt) változhat: forgatás, betűméret
    new ResizeObserver(() => fiokValtozok(navBar.offsetHeight)).observe(navBar);
    fiokValtozok(navBar.offsetHeight);

    // Menüpontra koppintva a fiók bejegyzése helyére kerül az új oldal, így onnan egy "vissza" elég
    drawer.addEventListener('click', (e) => {
        if (huzasUtan) {
            e.preventDefault();
            return;
        }
        const link = e.target.closest('.drawer-list a');
        if (!link || !fiokBejegyzes || history.state?.[FIOK_ALLAPOT] !== fiokBejegyzes || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        location.replace(link.href);
    });

    // Lehúzás: a fogantyúnál/fejlécnél bárhol, a listán csak ha a fiók nincs legörgetve
    let kezdoY = null, utolsoY = 0, utolsoIdo = 0, sebesseg = 0, huz = false;
    drawer.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest('.drawer-close')) return;
        kezdoY = utolsoY = e.clientY;
        utolsoIdo = e.timeStamp;
        sebesseg = 0;
        huz = false;
    });
    drawer.addEventListener('pointermove', (e) => {
        if (kezdoY === null) return;
        const dy = e.clientY - kezdoY;
        if (!huz) {
            const fejlecen = !!e.target.closest('.drawer-fogantyu, .drawer-header');
            if (dy < 8 || (!fejlecen && drawer.scrollTop > 0)) {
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
// Nem lapoz, ha a húzás egy beviteli mezőn, a galérián, egy vízszintesen görgethető elemen indult, ha egy
// ablak vagy a fiók nyitva van, vagy ha a képernyő szélénél kezdődik (ott a telefon saját "vissza" mozdulata van).
let lapozhatoOldalak = [];
let lapozasBekotve = false;

const LAPOZAS_KIVETEL = 'input, textarea, select, [contenteditable="true"], .kepek, .ital-kartya, [data-nem-lapoz]';
const NYITOTT_ABLAK = '.ablak-hatter:not([hidden]), .sm-overlay:not([hidden]), #modal-hatter:not([hidden]), .hn-uj-hatter.nyitva, .nav-more-drawer.open, dialog[open]';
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

// a fő oldal alsó menüs pirulája (ikon háttere) a menüpont címe alapján
function pirula(oldal) {
    const href = ut(oldal);
    const link = [...document.querySelectorAll('ul#navBar > li:not(.desktop-only-item) > a')].find(a => a.href === href);
    return link?.querySelector('.rovid-szoveg') || null;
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
        jelzoSzabaly = ` --jelzo-x: ${x}px; --jelzo-y: ${h.top - alap.top}px;`;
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
