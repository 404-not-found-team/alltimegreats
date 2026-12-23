// Profil oldal, a natív app mintájára: minden beállítás egy oldalon, a sorok helyben nyílnak le (<details>, a közös
// name miatt egyszerre csak egy). Gépen két oszlop: balra te és a csoportod (mindig nyitva), jobbra a beállítások.
// A részek: profil-fiok.js (fejléc, név, kijelentkezés, fiók törlése), profil-csoport.js, profil-szin.js,
// profil-tema.js, profil-naptar.js; a nyelv és az értesítés a js/settings/-ből jön, mert máshol is kell.
import { ready, getState } from '../../hitelesites.js';
import { initFiok } from './profil-fiok.js';
import { initCsoport } from './profil-csoport.js';
import { initSajatSzin } from './profil-szin.js';
import { initTemaValaszto } from './profil-tema.js';
import { initGoogleNaptar } from './profil-naptar.js';
import { initErtesitesek } from '../../settings/ertesitesek.js';

// Gépen a csoport nem a lenyíló sorok egyike: nyitva van, és a többi sor nyitása sem csukja be
function csoportNyitas() {
    const csoport = document.getElementById('pr-csoport');
    const szeles = window.matchMedia('(min-width: 960px)');
    const igazit = () => {
        if (szeles.matches) {
            csoport.removeAttribute('name');
            csoport.open = true;
        } else {
            csoport.open = false;
            csoport.setAttribute('name', 'profil');
        }
    };
    szeles.addEventListener('change', igazit);
    igazit();
}

// A vissza nyíl oda visz, ahonnan jöttél; ha közvetlenül nyílt meg az oldal, a Kezdőlapra (a link címe)
function visszaNyil() {
    document.getElementById('pr-vissza').addEventListener('click', (e) => {
        if (history.length < 2 || !document.referrer.startsWith(location.origin)) return;
        e.preventDefault();
        history.back();
    });
}

csoportNyitas();
visszaNyil();
await ready;
const allapot = getState();
if (allapot.user) {
    initFiok();
    initCsoport();
    initTemaValaszto();
    initSajatSzin(allapot);
    initErtesitesek(allapot);
    initGoogleNaptar(allapot);
}
