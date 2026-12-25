// Cache verzió: minden éles kiadás után EMELD (pl. 'goats-v8'), hogy a felhasználók
// eszközén a régi, lecserélt fájlok biztosan frissüljenek.
const CACHE_NEV = 'goats-v267';

// Az italok rétegképei (a ?v= verzióval együtt) külön, tartós tárba kerülnek: onnan azonnal jönnek,
// nem kérjük le őket újra minden megnyitáskor, és a CACHE_NEV emelésekor sem törlődnek (az activate a
// goats-kepek- kezdetű tárakat meghagyja). Új kép: a ?v= (KEP_VERZIO az ital-kep.js-ben) változik.
const ITALKEP_CACHE = 'goats-kepek-italok-v1';
const ITALKEP_MAPPAK = ['/img/formak/', '/img/formak-kicsi/', '/img/mintak/', '/img/mintak-kicsi/'];

// Előgyorsítótár: az alkalmazás összes oldala, szkriptje és stíluslapja, hogy már az első
// indítás után minden oldal azonnal (és offline is) betöltsön. Új fájl felvételekor ide is írd be
// (ha kimarad, az első használatkor a futás közbeni gyorsítótárba kerül, csak lassabban).
// A fájlok csoportonként vannak felsorolva: közös alap, közös stílusok és scriptek, majd oldalanként
// (az oldal HTML-je, CSS-e és JS-e együtt). A végén a ... (spread) operátor fűzi őket egy listába.

// Kezdőoldal, manifest, ikonok, nyelvi fájlok
const ALAP = [
    './',
    'index.html',
    'manifest.json',
    'favicon.ico',
    'img/favicon-192.png',
    'img/icon-192.png',
    'img/apple-touch-icon.png',
    'img/ertesites-jelveny.png',
    'img/nav/home.webp',
    'img/nav/home_filled.webp',
    'img/nav/debts.webp',
    'img/nav/debts_filled.webp',
    'img/nav/drinks.webp',
    'img/nav/drinks_filled.webp',
    'img/nav/plans.webp',
    'img/nav/plans_filled.webp',
    'img/nav/games.webp',
    'img/nav/games_filled.webp',
    'img/nav/testers.webp',
    'img/nav/testers_filled.webp',
    'img/nav/developer.webp',
    'img/nav/developer_filled.webp',
    'img/nav/bin.webp',
    'img/nav/bell.webp',
    'img/nav/bell_filled.webp',
    'img/nav/clock.webp',
    'img/nav/clock_filled.webp',
    'img/nav/picture.webp',
    'img/nav/picture_filled.webp',
    'nyelvek/de.json',
    'nyelvek/en.json',
    'nyelvek/hu.json',
];

// Minden oldal által használt stílusok
const KOZOS_CSS = [
    'css/main.css',
    'css/base/segedosztalyok.css',
    'css/base/valtozok.css',
    'css/base/visszaallitas.css',
    'css/elemek/ital-szinezes.css',
    'css/elemek/lebego-cimke.css',
    'css/elemek/modals.css',
    'css/elemek/navbar.css',
    'css/elemek/oldal-fejlec.css',
    'css/elemek/oldal-atmenet.css',
    'css/elemek/ios-telepites.css',
    'css/elemek/ablakok.css',
    'css/elemek/ablak.css',
    'css/elemek/ures-kartya.css',
    'css/elemek/szinvalaszto.css',
    'css/elemek/tartozasok-egyenlitese.css',
    'css/elemek/telepites.css',
    'css/elemek/kapcsolo.css',
    'css/kulso/barlow/barlow-latin-400-normal.woff2',
    'css/kulso/barlow/barlow-latin-ext-400-normal.woff2',
    'css/kulso/barlow/barlow-latin-500-normal.woff2',
    'css/kulso/barlow/barlow-latin-ext-500-normal.woff2',
    'css/kulso/barlow/barlow-latin-600-normal.woff2',
    'css/kulso/barlow/barlow-latin-ext-600-normal.woff2',
    'css/kulso/barlow/barlow-latin-700-normal.woff2',
    'css/kulso/barlow/barlow-latin-ext-700-normal.woff2',
    'css/kulso/fontawesome-6.5.1/css/fontawesome.min.css',
    'css/kulso/fontawesome-6.5.1/css/solid.min.css',
    'css/kulso/fontawesome-6.5.1/webfonts/fa-solid-900.woff2',
];

// Közös scriptek: indítás, bejelentkezés, Supabase, hibakezelés, segédek
const KOZOS_JS = [
    'js/main.js',
    'js/hitelesites.js',
    'js/supabase-client.js',
    'js/admin-muveletek.js',
    'js/kulso/supabase-js-2.117.2.js',
    'js/kulso/qrcode-1.4.4.min.js',
    'js/supabase_hibakezeles.js',
    'js/segedek/ablakok.js',
    'js/segedek/adat-gyorsitotar.js',
    'js/segedek/csoport-kepek.js',
    'js/segedek/profilkep.js',
    'js/segedek/csoport-kod.js',
    'js/segedek/funkcio-kapcsolo.js',
    'js/segedek/gyors-atiranyitas.js',
    'js/segedek/html-esemenyek.js',
    'js/segedek/ital-kategoriak.js',
    'js/segedek/kep-gyorsitotar.js',
    'js/segedek/kep-tomorites.js',
    'js/segedek/keslelteto.js',
    'js/segedek/modal-fokusz.js',
    'js/segedek/nativ-vissza.js',
    'js/segedek/nyelv.js',
    'js/segedek/oldal-orzo.js',
    'js/segedek/oldalak.js',
    'js/segedek/oldal-atmenet.js',
    'js/segedek/sw-regisztracio.js',
    'js/segedek/szin-osztaly.js',
    'js/segedek/teljesitmeny.js',
    'js/segedek/tema.js',
    'js/segedek/ures-allapot.js',
    'js/segedek/ures-kartya.js',
    'js/segedek/csoport-nelkul.js',
    'js/segedek/esc.js',
    'js/segedek/offline-jelzo.js',
    'js/segedek/szinvalaszto.js',
    'js/segedek/meghivo.js',
    'js/segedek/kezdo-lepesek.js',
    'js/segedek/tartozas-jelveny.js',
    'js/segedek/lap-huzas.js',
    'js/pages/app/kezdo-lepesek-kartya.js',
    'js/pages/app/fooldal-kartyak.js',
    'js/pages/app/ios-telepito-sav.js',
    'js/segedek/ragozas.js',
    'js/segedek/utvonal.js',
];

// Közös felületelemek: menü, belépés, értesítés, nyelv (js/settings/)
const KOZOS_ELEMEK = [
    'js/nav-bar.js',
    'js/beallitasok-modal.js',
    'js/settings/beallitasok-sablonok.js',
    'js/settings/belepes-modal.js',
    'js/settings/sajat-avatar.js',
    'js/settings/ertesites-felajanlas.js',
    'js/settings/uj-tag-profil.js',
    'js/segedek/szin-pottyok.js',
    'js/segedek/szoveg-fulek.js',
    'js/settings/ertesitesek.js',
    'js/settings/nyelv-valaszto.js',
    'js/settings/tos-ujraelfogadas.js',
];

// --- Oldalanként ---

const BEJELENTKEZES = [
    'css/pages/bejelentkezes.css',
    'js/pages/bejelentkezes/bejelentkezes-oldal.js',
];

const FOOLDAL = [
    'app/',
    'css/pages/fooldal.css',
    'js/pages/app/app-orzo.js',
    'js/pages/app/galeria.js',
    'js/pages/app/naptar.js',
];

const RANGLISTA = [
    'ranglista/',
    'css/pages/ranglista.css',
    'css/pages/ranglista-ablakok.css',
    'js/pages/ranglista/ranglista.js',
    'js/pages/ranglista/ranglista-adat.js',
    'js/pages/ranglista/ital-kep.js',
    'js/pages/ranglista/ital-adatok.js',
    'js/pages/ranglista/ital-lap.js',
    'js/pages/ranglista/ranglista-allapot.js',
    'js/pages/ranglista/ranglista-seged.js',
    'js/pages/ranglista/ranglista-kartyak.js',
    'js/pages/ranglista/ranglista-szuro.js',
    'js/pages/ranglista/ranglista-ures.js',
    'js/pages/ranglista/ranglista-gyors.js',
    'js/pages/ranglista/ranglista-nem-ittam.js',
    'js/pages/ranglista/ranglista-urlap.js',
];

const TARTOZASOK = [
    'tartozasok/',
    'css/pages/tartozasok.css',
    'js/pages/tartozasok/tartozasok.js',
    'js/pages/tartozasok/tartozasok-tagok.js',
    'js/pages/tartozasok/tartozasok-lista.js',
    'js/pages/tartozasok/tartozasok-uj.js',
    'js/pages/tartozasok/tartozasok-kezdes.js',
    'js/pages/tartozasok/tartozasok-elosztas.js',
    'js/pages/tartozasok/tartozasok-adat.js',
    'js/pages/tartozasok/tartozasok-egyenlites.js',
];

const PROFIL = [
    'profil/',
    'css/pages/profil.css',
    'js/pages/profil/profil.js',
    'js/pages/profil/profil-fiok.js',
    'js/pages/profil/profil-csoport.js',
    'js/pages/profil/profil-szin.js',
    'js/pages/profil/profil-tema.js',
    'js/pages/profil/profil-naptar.js',
];

const TERVEK = [
    'tervek/',
    'css/pages/tervek.css',
    'js/pages/tervek/tervek.js',
    'js/pages/tervek/tervek-adat.js',
    'js/pages/tervek/tervek-megjelenites.js',
];

const KEPEK = [
    'kepek/',
    'css/pages/kepek.css',
    'js/pages/kepek/kepek.js',
    'js/pages/kepek/kepek-adat.js',
    'js/pages/kepek/kepek-megjelenites.js',
    'js/pages/kepek/kepek-kivago.js',
];

const HANYNAPJA = [
    'hanynapja/',
    'css/pages/hanynapja.css',
    'js/pages/hanynapja/hanynapja.js',
    'js/pages/hanynapja/hanynapja-adat.js',
    'js/pages/hanynapja/hanynapja-megjelenites.js',
    'js/pages/hanynapja/hanynapja-uj.js',
    'js/pages/hanynapja/hanynapja-seged.js',
    'js/pages/hanynapja/hanynapja-fooldal.js',
];

const GOATSGAME = [
    'goatsgame/',
    'css/pages/goatsgame.css',
    'js/pages/goatsgame/goatsgame.js',
    'js/pages/goatsgame/goatsgame-adat.js',
    'js/pages/goatsgame/goatsgame-megjelenites.js',
    'js/pages/goatsgame/goatsgame-lapok.js',
];

const ADMIN = [
    'developer/',
    'css/pages/developer.css',
    'js/pages/developer/developer.js',
    'js/pages/developer/developer-adat.js',
    'js/pages/developer/developer-javaslatok.js',
    'js/pages/developer/developer-ital-urlap.js',
    'js/pages/developer/developer-jelentesek.js',
    'js/pages/developer/developer-kategoriak.js',
    'js/pages/developer/developer-statisztika.js',
];

const UJDONSAGOK = [
    'tesztelok/',
    'css/pages/tesztelok.css',
    'js/pages/tesztelok/tesztelok.js',
    'img/sziluett.svg',
    'ujdonsagok/',
    'js/pages/ujdonsagok/ujdonsagok.js',
    'js/pages/ujdonsagok/ujdonsagok-lista.js',
];

const JOGI = [
    'jogi/',
    'jogi/privacy/',
    'jogi/felhasznalasi-feltetelek/',
    'jogi/fiok-torles/',
    'jogi/impresszum/',
    'css/pages/jogi.css',
];

// Egyesével töltjük: ha egy fájl hiányzik, a telepítés attól még sikeres marad.
const ELOGYORSITOTT = [
    ...ALAP,
    ...KOZOS_CSS,
    ...KOZOS_JS,
    ...KOZOS_ELEMEK,
    ...BEJELENTKEZES,
    ...FOOLDAL,
    ...RANGLISTA,
    ...TARTOZASOK,
    ...PROFIL,
    ...TERVEK,
    ...KEPEK,
    ...HANYNAPJA,
    ...GOATSGAME,
    ...ADMIN,
    ...UJDONSAGOK,
    ...JOGI,
];

// A saját domain és a CDN-ek statikus fájljai: "stale-while-revalidate"
const STATIKUS_HOSTOK = new Set(['cdn.jsdelivr.net', 'cdnjs.cloudflare.com']);

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NEV).then((cache) =>
            // cache: 'reload': mindig a szerverről, különben a böngésző saját tára egy épp lecserélt, régi fájlt is adhat
            Promise.all(ELOGYORSITOTT.map((fajl) => cache.add(new Request(fajl, { cache: 'reload' })).catch(() => null)))
        )
    );
    // Azonnal aktiváljuk az új Service Workert, ne várakozzon
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((kulcsok) =>
            // a galériaképek helyi tárát (goats-kepek-*) a kep-gyorsitotar.js kezeli, azt nem töröljük
            Promise.all(kulcsok
                .filter((k) => k !== CACHE_NEV && !k.startsWith('goats-kepek-'))
                .map((k) => caches.delete(k)))
        ).then(() => clients.claim()) // Átveszi az irányítást az összes nyitott ablak felett
    );
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Az auth/adatbázis (REST/RPC) hívásokat SOHA ne cache-eljük: a válaszuk
    // felhasználónként/pillanatonként eltér, egy elcache-elt session vagy
    // csoportadat komoly hibákhoz vezetne.
    const supabaseApiKeres = url.hostname.endsWith('.supabase.co')
        && (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/rest/'));
    if (supabaseApiKeres || event.request.method !== 'GET') {
        event.respondWith(fetch(event.request, { cache: 'no-cache' }));
        return;
    }

    // A Supabase Storage kéréseket (aláírt kép-URL-ek) nem cache-eljük: az aláírt URL
    // minden aláíráskor új, így a cache-ben csak felhalmozódna. A galériaképeket a
    // js/segedek/kep-gyorsitotar.js tárolja a saját Cache Storage-ában (goats-kepek-v1)
    // az útvonal alapján, a SW ezt nem kezeli és nem is törli (lásd activate).
    const supabaseStorageKeres = url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/storage/');
    if (supabaseStorageKeres) {
        return; // nincs event.respondWith hívás -> a böngésző a sima, SW nélküli utat követi
    }

    // Oldalnavigáció: azonnal a gyorsítótárból (nincs fekete képernyő a hálózatra várva), a háttérben
    // frissítjük; a friss HTML a következő megnyitáskor látszik. Gyorsítótár nélkül a hálózat a válasz.
    if (event.request.mode === 'navigate') {
        event.respondWith(
            caches.open(CACHE_NEV).then((cache) =>
                cache.match(event.request, { ignoreSearch: true }).then((gyorsitott) => {
                    const frissites = fetch(event.request, { cache: 'no-cache' })
                        .then((valasz) => {
                            // paraméterek nélküli címmel tesszük el: a keresés (ignoreSearch) mindig az első
                            // találatot adja, így a ?...-es cím alá mentett friss oldal sosem kerülne sorra
                            if (valasz && valasz.ok && !valasz.redirected) cache.put(url.origin + url.pathname, valasz.clone());
                            return valasz;
                        })
                        .catch(() => null);
                    if (gyorsitott) {
                        event.waitUntil(frissites);
                        return gyorsitott;
                    }
                    return frissites.then((valasz) => valasz || Response.error());
                })
            )
        );
        return;
    }

    // Italképek: ha megvan a tárban, onnan (hálózat nélkül); ha nincs, letöltjük és eltesszük
    if (url.origin === self.location.origin && ITALKEP_MAPPAK.some((m) => url.pathname.includes(m))) {
        event.respondWith(
            caches.open(ITALKEP_CACHE).then((cache) =>
                cache.match(event.request).then((gyorsitott) => gyorsitott || fetch(event.request).then((valasz) => {
                    if (valasz && valasz.ok) cache.put(event.request, valasz.clone());
                    return valasz;
                }))
            )
        );
        return;
    }

    // Saját statikus fájlok és a CDN-ek: azonnal a gyorsítótárból, a háttérben frissítjük
    if (url.origin === self.location.origin || STATIKUS_HOSTOK.has(url.hostname)) {
        event.respondWith(
            caches.open(CACHE_NEV).then((cache) =>
                cache.match(event.request).then((gyorsitott) => {
                    const frissites = fetch(event.request, { cache: 'no-cache' })
                        .then((valasz) => {
                            if (valasz && valasz.ok) cache.put(event.request, valasz.clone());
                            return valasz;
                        })
                        .catch(() => null);
                    return gyorsitott || frissites.then((valasz) => valasz || Response.error());
                })
            )
        );
    }
    // Minden más (pl. egyéb harmadik fél) a böngésző normál útját követi
});

// ---------- Push-értesítések (supabase/functions/push-kuldes küldi) ----------
// A tartalom JSON: { cim, szoveg, url, tag }. Az url az app egyik oldala, a gyökérhez viszonyítva
// (pl. "tartozasok/" vagy "developer/#jelentesek"). A régebbi alakokat is az új helyre fordítjuk: a mappa
// nélküli ("tartozasok.html"), az oldalak/ és a html/pages/ mappás ("oldalak/tartozasok.html") cím is
// a "tartozasok/" oldalra visz (a push-kuldes függvény és a régi értesítések még így küldhetik).
// Az Admin oldal neve Developer lett: a régi "admin" címek a "developer/" oldalra visznek.
const ertesitesCel = (url) => {
    const [, utvonal, tobbi] = (url || 'app/').match(/^([^?#]*)(.*)$/);
    const nev = utvonal.replace(/^(html\/pages\/|oldalak\/)/, '').replace(/\.html$/, '').replace(/^admin(\/?)$/, 'developer$1');
    if (!nev || nev === 'index') return './' + tobbi;
    return (nev.endsWith('/') ? nev : nev + '/') + tobbi;
};

self.addEventListener('push', (event) => {
    let adat = {};
    try { adat = event.data ? event.data.json() : {}; } catch { adat = { szoveg: event.data?.text() || '' }; }
    const cim = adat.cim || 'ATG';
    event.waitUntil(self.registration.showNotification(cim, {
        body: adat.szoveg || '',
        icon: 'img/icon-192.png',
        // a státuszsorban az Android csak az átlátszóságot nézi: fehér sziluett átlátszó háttéren kell
        badge: 'img/ertesites-jelveny.png',
        tag: adat.tag || undefined,
        data: { url: ertesitesCel(adat.url) },
    }));
});

// Koppintásra: ha az app már nyitva van, azt hozza előre és oda navigál; különben új ablakot nyit
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const cel = new URL(ertesitesCel(event.notification.data?.url), self.registration.scope).href;
    event.waitUntil((async () => {
        const ablakok = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const nyitott = ablakok.find(a => a.url.startsWith(self.registration.scope));
        if (nyitott) {
            await nyitott.focus();
            if (nyitott.url !== cel && 'navigate' in nyitott) await nyitott.navigate(cel);
            return;
        }
        await self.clients.openWindow(cel);
    })());
});
