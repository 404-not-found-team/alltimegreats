// A régi oldalcímeket az új helyükre küldi tovább: minden oldal a saját mappájában van (kepek/,
// jogi/privacy/), így a régi linkek, könyvjelzők és a Play Console-ban megadott címek is működnek.
// Régi alakok: a mappa nélküli (pl. .../kepek.html, .../privacy.html), az oldalak/ és jogi/ mappás
// (pl. .../oldalak/kepek.html, .../jogi/privacy.html) és a html/pages/, html/jogi/ mappás
// (pl. .../html/pages/kepek.html, .../html/jogi/privacy.html).
// A 404.html tölti be (a GitHub Pages minden nem létező címre azt adja), és a gyökérben maradt
// privacy.html és fiok-torles.html is. Klasszikus, szinkron script a <head>-ben: még a kirajzolás előtt átirányít. Az app
// gyökerét e script helyéből számoljuk (js/segedek/ -> ../../), lásd js/segedek/utvonal.js.
(function () {
    const GYOKER = new URL('../../', document.currentScript.src);
    const OLDALAK = ['app', 'developer', 'goatsgame', 'hanynapja', 'kepek', 'ranglista',
        'tartozasok', 'tervek', 'ujdonsagok'];
    const JOGI = ['privacy', 'felhasznalasi-feltetelek', 'fiok-torles', 'impresszum'];

    const UJ_HELY = {
        'jogi.html': 'jogi/', 'jogi/index.html': 'jogi/',
        'html/jogi': 'jogi/', 'html/jogi/': 'jogi/', 'html/jogi/index.html': 'jogi/',
    };
    for (const o of OLDALAK) {
        for (const regi of [`${o}.html`, `oldalak/${o}.html`, `html/pages/${o}.html`]) UJ_HELY[regi] = `${o}/`;
        UJ_HELY[o] = `${o}/`;
    }
    // az Admin oldal neve Developer lett: a régi admin címek is oda visznek
    for (const regi of ['admin', 'admin/', 'admin/index.html', 'admin.html', 'oldalak/admin.html', 'html/pages/admin.html']) {
        UJ_HELY[regi] = 'developer/';
    }
    // a tesztelői oldal megszűnt (a Play-es app már nem a weboldal): a régi linkjei a kezdőlapra visznek
    for (const regi of ['tesztelok', 'tesztelok/', 'tesztelok/index.html', 'tesztelok.html', 'oldalak/tesztelok.html', 'html/pages/tesztelok.html']) {
        UJ_HELY[regi] = './';
    }
    // a Játékszabályok oldal megszűnt: a régi linkjei a kezdőlapra visznek
    for (const regi of ['jatekszabalyok', 'jatekszabalyok/', 'jatekszabalyok/index.html', 'jatekszabalyok.html', 'oldalak/jatekszabalyok.html', 'html/pages/jatekszabalyok.html']) {
        UJ_HELY[regi] = './';
    }
    for (const j of JOGI) {
        for (const regi of [`${j}.html`, `jogi/${j}.html`, `html/jogi/${j}.html`]) UJ_HELY[regi] = `jogi/${j}/`;
        UJ_HELY[`jogi/${j}`] = `jogi/${j}/`;
    }

    const regi = location.pathname.slice(GYOKER.pathname.length);
    const uj = UJ_HELY[regi];
    if (uj) location.replace(new URL(uj, GYOKER).href + location.search + location.hash);
})();
