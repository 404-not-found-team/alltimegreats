// Csoport nélküli oldal: a csoport adatait mutató oldalakon (Tartozások, Tervek, Hány napja, Képek,
// Tabella) kijelentkezve vagy csoport nélkül eddig csak a fejléc látszott, alatta üres doboz
// (tesztelői visszajelzés, 2026-12-02). Ilyenkor az oldal tartalma helyett egy üres állapot jelenik
// meg (js/segedek/ures-allapot.js): mit talál itt, és egy gomb a Belépés / csoport ablakra.
// A tartalom elrejtése: body.csoport-nelkul + a css/base/segedosztalyok.css szabálya.
// Ha a profil lekérdezése hibázott (allapotHiba), a group=null nem megbízható: akkor nem mutatjuk.
// Modul: a main.js importálja.
import { ready, getState, onChange } from '../hitelesites.js';
import { uresAllapot } from './ures-allapot.js';

// oldal (body data-oldal) -> az oldal tartalma, ami elé az üres állapot kerül
const TARTALOM = {
    tartozasok: '.container-tartozasok',
    tervek: '.tervek-oldal-tartalom',
    hanynapja: '.hn-oldal',
    kepek: '.kepek-oldal',
    goatsgame: '.goatsgame-container',
    profil: '.profil-oldal',
};

let doboz = null;
let utolsoAllapot = null;

function belepesAblak() {
    const ablak = document.getElementById('auth-modal');
    if (ablak) ablak.hidden = false;
}

function frissites() {
    const tartalom = document.querySelector(TARTALOM[document.body?.dataset.oldal]);
    if (!tartalom) return;
    const { user, group, allapotHiba } = getState();
    // a Profil csoport nélkül is kell (név, csatlakozás, kijelentkezés), ott csak a belépés hiányozhat
    const csoportKell = document.body.dataset.oldal !== 'profil';
    const allapot = !user ? 'kijelentkezve' : (csoportKell && !group && !allapotHiba ? 'nincs-csoport' : null);
    if (allapot === utolsoAllapot) return;
    utolsoAllapot = allapot;

    doboz?.remove();
    doboz = null;
    document.body.classList.toggle('csoport-nelkul', !!allapot);
    if (!allapot) return;

    doboz = allapot === 'kijelentkezve'
        ? uresAllapot({
            ikon: 'belepes',
            cim: tr('nogrp_login_title', 'Ehhez be kell lépned'),
            szoveg: tr('nogrp_login_text', 'Itt a baráti társaságod közös dolgai látszanak: tartozások, tervek, képek, játékok. Lépj be a Google-fiókoddal, és csatlakozz a csoportotokhoz.'),
            gomb: tr('login', 'Belépés'),
            katt: belepesAblak,
            plusz: false,
        })
        : uresAllapot({
            ikon: 'csoport',
            cim: tr('nogrp_join_title', 'Még nincs csoportod'),
            szoveg: tr('nogrp_join_text', 'Kérd el a csoportkódot a barátaidtól, vagy hozz létre egy új csoportot, és hívd meg őket.'),
            gomb: tr('nogrp_join_btn', 'Csatlakozás vagy új csoport'),
            katt: belepesAblak,
        });
    doboz.classList.add('csoport-nelkul-doboz');
    tartalom.before(doboz);
}

ready.then(() => {
    frissites();
    onChange(frissites);
});
