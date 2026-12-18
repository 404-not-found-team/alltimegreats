// Oldalak közti átmenet (cross-document View Transitions; iPhone-on iOS 18.2+, Androidon Chrome 126+).
// Az átmenet iránya az oldalak „mélységéből” jön: belépő → fő oldalak (alsó menü) → aloldalak (Újdonságok,
// Tesztelők, jogi oldalak). Mélyebbre lépve az új oldal jobbról csúszik be, visszafelé jobbra csúszik ki,
// a fő oldalak között gyors áttűnés van; a fő fülek közti lapozásnál (húzás, alsó menü) a tartalom
// kicsit a lapozás irányába csúszik és áttűnik, az alsó menü helyben marad.
// Sima (nem modul) szkript a <head>-ben, mert a pagereveal az első kirajzolás előtt fut le.
(() => {
    const KULCS = 'atmenet_elozo_ut';

    function melyseg(ut) {
        const reszek = ut.replace(/index\.html$/, '').split('/').filter(Boolean);
        if (!reszek.length) return 0;
        if (['ujdonsagok', 'tesztelok', 'jogi'].includes(reszek[0])) return 1 + reszek.length;
        return 1;
    }

    window.addEventListener('pageswap', () => {
        try { sessionStorage.setItem(KULCS, location.pathname); } catch { /* privát mód */ }
    });

    window.addEventListener('pagereveal', (e) => {
        if (!e.viewTransition) return;
        let elozo = null, lapozas = null;
        try {
            elozo = sessionStorage.getItem(KULCS);
            // a fő fülek közti váltásnál (húzás vagy alsó menü) a nav-bar.js megadja az irányt
            lapozas = sessionStorage.getItem('atmenet_irany');
            sessionStorage.removeItem('atmenet_irany');
        } catch { /* privát mód */ }
        if (lapozas === 'balra' || lapozas === 'jobbra') {
            e.viewTransition.types.add('lapoz-' + lapozas);
            return;
        }
        if (elozo === null) return;
        const kulonbseg = melyseg(location.pathname) - melyseg(elozo);
        e.viewTransition.types.add(kulonbseg > 0 ? 'elore' : kulonbseg < 0 ? 'vissza' : 'csere');
    });
})();

// Visszalépés a bal szélről húzva (a főképernyőről indított appban az iPhone nem ad ilyen gesztust).
// Csak ott, ahol van „‹ vissza” kapszula (.vissza-gomb). Húzás közben az oldal kicsit elmozdul, a bal szél lilán
// felizzik, és kiírja a célt; elég messzire húzva elengedéskor a kapszula linkjére lép (a fenti átmenettel).
// Böngészőben nem kapcsoljuk be, mert ott a Safari saját vissza-gesztusa működik (?huzas: teszteléshez).
(() => {
    const SZEL = 28;        // ennyi px-en belül kell kezdeni a bal széltől
    const ELEG = 90;        // ennyi vízszintes húzás után lép vissza
    const ELTOLAS = 0.35;   // az oldal ennyiszer mozdul az ujjhoz képest
    const onallo = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (!onallo && !new URLSearchParams(location.search).has('huzas')) return;

    let kezdX = 0, kezdY = 0, dx = 0, figyel = false, huz = false, gomb = null, el = null, cimke = null;


    function elemek() {
        if (el) return;
        el = document.createElement('div');
        el.className = 'huzas-el';
        el.setAttribute('aria-hidden', 'true');
        cimke = document.createElement('div');
        cimke.className = 'huzas-cimke';
        cimke.setAttribute('aria-hidden', 'true');
        // a <html>-be (nem a <body>-ba), mert a body húzás közben el van tolva, és a fix elemek vele mennének
        document.documentElement.append(el, cimke);
    }

    // a húzás állása CSS-változókban, egy saját (adoptált) stíluslapon: így nincs inline stílus
    const lap = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, lap];

    function rajzol(y) {
        const arany = Math.min(dx / ELEG, 1);
        lap.replaceSync(`:root { --huzas-x: ${dx * ELTOLAS}px; --huzas-y: ${y}px; --huzas-arany: ${arany}; }`);
        document.body.classList.add('huzas-aktiv');
        cimke.classList.toggle('eleg', dx >= ELEG);
    }

    function vissza(animalva) {
        document.body.classList.toggle('huzas-visszaall', animalva);
        document.body.classList.remove('huzas-aktiv');
        lap.replaceSync('');
    }

    window.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        gomb = document.querySelector('a.vissza-gomb');
        figyel = !!gomb && t.clientX <= SZEL;
        huz = false;
        dx = 0;
        kezdX = t.clientX;
        kezdY = t.clientY;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!figyel) return;
        const t = e.touches[0];
        const ujDx = t.clientX - kezdX;
        if (!huz) {
            // ha inkább függőleges a mozdulat, az görgetés: elengedjük
            if (Math.abs(t.clientY - kezdY) > Math.abs(ujDx)) { figyel = false; return; }
            if (ujDx < 8) return;
            huz = true;
            elemek();
            document.body.classList.remove('huzas-visszaall');
            cimke.textContent = '‹ ' + (gomb.textContent || '').trim();
        }
        e.preventDefault();
        dx = Math.max(0, ujDx);
        rajzol(t.clientY);
    }, { passive: false });

    function vege() {
        if (!figyel) return;
        figyel = false;
        if (!huz) return;
        if (dx >= ELEG) {
            vissza(false);
            gomb.click();
        } else {
            vissza(true);
        }
    }
    window.addEventListener('touchend', vege);
    window.addEventListener('touchcancel', vege);
    // a böngésző gyorsítótárából visszatérve (bfcache) ne maradjon eltolva az oldal
    window.addEventListener('pageshow', () => vissza(false));
})();
