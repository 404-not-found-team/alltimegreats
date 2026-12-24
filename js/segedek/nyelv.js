// Nyelvkezelés minden oldalon (klasszikus, szinkron script a <head> elején, Supabase nélkül; defer NEM kell,
// mert a többi klasszikus script (pl. ital-kep.js) már futáskor a tr()-t hívja).
// - Betöltéskor AZONNAL alkalmazza a kiválasztott nyelvet (localStorage: goats_lang; ha nincs, a készülék nyelvét) a helyben eltárolt
//   fordításból, hálózatra várás nélkül; utána a háttérben frissíti a nyelvi fájlt (nyelvek/<kod>.json).
// - A [data-i18n="kulcs"] elemek szövegét cseréli, a [data-i18n-attr="placeholder:kulcs"] elemek attribútumát. Ha a fordításban HTML van (pl. <strong>, <i>, <a>),
//   csak engedélyezett elemeket és attribútumokat enged át (nincs nyers innerHTML).
// - window.goatsNyelv: { aktualis(), valt(kod), t(kulcs, alap, ertekek), locale(), onValtozas(fn) }
// - window.tr(kulcs, alap, ertekek): rövidítés a JS-ből kirakott szövegekhez, pl.
//   tr('group_new_code', 'Új csoportkód: {code}', { code })  -> a {code} helyére az érték kerül.
//   Ha a kulcs nincs a nyelvi fájlban, az alapszöveg (magyar) jelenik meg.
// - A script a <head> ELSŐ scriptje, hogy minden más (modulok is) már lefordított szöveget kapjon.
(function () {
    // a nyelvi fájlok helye az app gyökeréhez képest; a gyökér e script helyéből (js/segedek/ -> ../../),
    // mert az oldalak almappákban vannak (lásd js/segedek/utvonal.js)
    const GYOKER = new URL('../../', document.currentScript.src);
    const NYELVEK = ['hu', 'en', 'de'];
    const ALAP = 'hu';
    const TAROLO_NYELV = 'goats_lang';
    const TAROLO_FORDITAS = (kod) => `goats_forditas_${kod}`;
    const LOCALE = { hu: 'hu-HU', en: 'en-GB', de: 'de-DE' };

    const olvas = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    const ir = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privát mód, tele tár: nem kritikus */ } };

    // Automatikus nyelv: ha ezen az eszközön még nem választottak, a böngésző/telefon nyelvi beállítása
    // (navigator.languages) dönt: az első támogatott nyelv a listából; ha egyik sem támogatott, angol.
    function eszkozNyelve() {
        const lista = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
        for (const nyelv of lista) {
            const kod = String(nyelv || '').toLowerCase().split('-')[0];
            if (NYELVEK.includes(kod)) return kod;
        }
        return 'en';
    }

    const valasztott = () => (NYELVEK.includes(olvas(TAROLO_NYELV)) ? olvas(TAROLO_NYELV) : null);

    // A címben kért nyelv (?nyelv=de): a natív app így nyitja meg az Újdonságokat és a jogi oldalakat a saját
    // nyelvén. Csak ebben a böngészőfülben érvényes, a weben elmentett választást nem írja felül.
    function kertNyelv() {
        const cimbol = new URLSearchParams(location.search).get('nyelv');
        try {
            if (NYELVEK.includes(cimbol)) sessionStorage.setItem(TAROLO_NYELV, cimbol);
            const mentett = sessionStorage.getItem(TAROLO_NYELV);
            return NYELVEK.includes(mentett) ? mentett : null;
        } catch { return NYELVEK.includes(cimbol) ? cimbol : null; }
    }
    let aktualis = kertNyelv() || valasztott() || eszkozNyelve();
    let forditasok = null;
    const figyelok = [];

    function tarolt(kod) {
        try { return JSON.parse(olvas(TAROLO_FORDITAS(kod)) || 'null'); } catch { return null; }
    }

    // ---------- Biztonságos HTML: csak néhány formázó elem és attribútum ----------
    const ENGEDETT_ELEMEK = new Set(['STRONG', 'B', 'EM', 'I', 'BR', 'A', 'SPAN']);
    const ENGEDETT_ATTR = new Set(['placeholder', 'title', 'aria-label', 'alt']);
    function tisztit(forras, cel) {
        forras.childNodes.forEach(csomo => {
            if (csomo.nodeType === Node.TEXT_NODE) {
                cel.appendChild(document.createTextNode(csomo.textContent));
            } else if (csomo.nodeType === Node.ELEMENT_NODE && ENGEDETT_ELEMEK.has(csomo.tagName)) {
                const uj = document.createElement(csomo.tagName.toLowerCase());
                const osztaly = csomo.getAttribute('class');
                if (osztaly && /^[\w\s-]+$/.test(osztaly)) uj.className = osztaly;
                if (csomo.tagName === 'A') {
                    const href = csomo.getAttribute('href') || '';
                    if (/^(https?:|mailto:)/i.test(href)) uj.setAttribute('href', href);
                    if (csomo.getAttribute('target') === '_blank') {
                        uj.setAttribute('target', '_blank');
                        uj.setAttribute('rel', 'noopener');
                    }
                }
                tisztit(csomo, uj);
                cel.appendChild(uj);
            } else if (csomo.nodeType === Node.ELEMENT_NODE) {
                tisztit(csomo, cel); // nem engedett elem: csak a szövege marad meg
            }
        });
    }

    function beir(elem, szoveg) {
        if (elem.tagName === 'TITLE' || !szoveg.includes('<')) {
            elem.textContent = szoveg;
            return;
        }
        const doc = new DOMParser().parseFromString(`<body>${szoveg}</body>`, 'text/html');
        const darab = document.createDocumentFragment();
        tisztit(doc.body, darab);
        elem.replaceChildren(darab);
    }

    function alkalmaz(gyoker = document) {
        document.documentElement.lang = aktualis;
        if (!forditasok) return;
        gyoker.querySelectorAll('[data-i18n]').forEach(elem => {
            const szoveg = forditasok[elem.getAttribute('data-i18n')];
            if (typeof szoveg === 'string') beir(elem, szoveg);
        });
        // dátumok: <time datetime="2026-10-07" data-i18n-datum> a kiválasztott nyelv dátumformátumával
        gyoker.querySelectorAll('time[data-i18n-datum][datetime]').forEach(elem => {
            const datum = new Date(elem.getAttribute('datetime') + 'T12:00:00');
            if (!isNaN(datum)) elem.textContent = datum.toLocaleDateString(LOCALE[aktualis] || 'hu-HU', { year: 'numeric', month: 'long', day: 'numeric' });
        });
        // attribútumok: data-i18n-attr="placeholder:kulcs; aria-label:kulcs2" (csak engedett attribútumok, sima szövegként)
        gyoker.querySelectorAll('[data-i18n-attr]').forEach(elem => {
            elem.getAttribute('data-i18n-attr').split(';').forEach(par => {
                const [attr, kulcs] = par.split(':').map(x => x && x.trim());
                const szoveg = forditasok[kulcs];
                if (ENGEDETT_ATTR.has(attr) && typeof szoveg === 'string') elem.setAttribute(attr, szoveg);
            });
        });
    }

    async function betolt(kod) {
        const valasz = await fetch(new URL(`nyelvek/${kod}.json`, GYOKER), { cache: 'no-cache' });
        if (!valasz.ok) throw new Error(`Nem sikerült betölteni: nyelvek/${kod}.json`);
        const szoveg = await valasz.text();
        const adat = JSON.parse(szoveg);
        if (szoveg !== olvas(TAROLO_FORDITAS(kod))) ir(TAROLO_FORDITAS(kod), szoveg);
        return adat;
    }

    // Nyelvváltáskor az oldal újratöltődik (a nyelvi fájl addigra a helyi tárban van), mert a JS-ből
    // kirakott szövegek (tr()) és a dátumok a már kirajzolt elemekben csak így frissülnek mindenhol.
    async function valt(kod, { mentes = true, ujratoltes = true } = {}) {
        if (!NYELVEK.includes(kod)) return;
        const elozo = aktualis;
        aktualis = kod;
        if (mentes) {
            ir(TAROLO_NYELV, kod);
            try { sessionStorage.removeItem(TAROLO_NYELV); } catch { /* privát mód */ }
        }
        forditasok = tarolt(kod) || forditasok;
        alkalmaz();
        try {
            const friss = await betolt(kod);
            if (aktualis !== kod) return; // közben másik nyelvet választottak
            forditasok = friss;
            alkalmaz();
        } catch (hiba) {
            console.error('Hiba a nyelvi fájl betöltésekor:', hiba);
        }
        if (elozo === kod) return;
        if (ujratoltes) {
            location.reload();
            return;
        }
        figyelok.forEach(fn => { try { fn(kod); } catch (e) { console.error(e); } });
    }

    // JS-ből kirakott szövegekhez: a fordítás, vagy ha nincs, az alapszöveg; {nev} helyőrzők kitöltése
    function t(kulcs, alap = '', ertekek = null) {
        let szoveg = (forditasok && typeof forditasok[kulcs] === 'string') ? forditasok[kulcs] : alap;
        if (ertekek) szoveg = szoveg.replace(/\{(\w+)\}/g, (m, nev) => (nev in ertekek ? String(ertekek[nev]) : m));
        return szoveg;
    }


    window.goatsNyelv = {
        aktualis: () => aktualis,
        // true, ha ezen az eszközön nincs kézi választás (a nyelv a készülék beállításából jön)
        automatikus: () => !valasztott(),
        eszkozNyelve,
        valt,
        t,
        // dátum- és számformázáshoz (toLocaleString, Intl): a kiválasztott nyelv szerint
        locale: () => LOCALE[aktualis] || 'hu-HU',
        onValtozas: (fn) => figyelok.push(fn),
        alkalmaz,
    };
    window.tr = t;

    // Indulás: a magyar a HTML alapnyelve, ezért magyarnál nincs mit cserélni (és nincs mire várni).
    // Más nyelvnél a helyben tárolt fordítás azonnal, a friss fájl a háttérben.
    document.documentElement.lang = aktualis;
    if (aktualis !== ALAP) {
        forditasok = tarolt(aktualis);
        // Ha ezen az eszközön még nincs letöltve a nyelvi fájl (első indítás angolul), a betöltés után
        // egyszer újratöltjük az oldalt, hogy a JS-ből kirakott szövegek is lefordítva jelenjenek meg.
        const elsoLetoltes = !forditasok;
        const indul = async () => {
            await valt(aktualis, { mentes: false });
            if (elsoLetoltes && tarolt(aktualis)) location.reload();
        };
        if (document.readyState === 'loading') {
            if (forditasok) alkalmaz(); // ami már betöltődött a DOM-ból
            document.addEventListener('DOMContentLoaded', indul, { once: true });
        } else {
            indul();
        }
    }
})();
