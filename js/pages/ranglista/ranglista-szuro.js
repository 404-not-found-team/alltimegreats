// Ranglista szűrő: mely kategóriák látszanak. A beállítás csak a saját böngészőben él (localStorage),
// csoportonként külön, és újratöltés után is megmarad. Alapból minden kategória látszik.

import { K, ujElem } from './ranglista-seged.js';
import { allapot, ujSajatSzuro } from './ranglista-allapot.js';
import { frissitsSavokat } from './ranglista-kartyak.js';

const ZERO_ERTEKEK = ['mind', 'zero', 'nem_zero'];
const ZERO_FELIRAT = { mind: tr('zero_all', 'Mind'), zero: tr('sugar_free_label', 'Cukormentes'), nem_zero: tr('with_sugar', 'Cukros') };

// ---------- Ablak ----------

// A közös nyit/zar (js/segedek/ablakok.js) intézi a háttérre kattintást, az Esc-et és a fókuszt
export function nyisdSzuroModal() {
    renderSajatSzuro();
    goatsAblak.nyit('szuro-modal', { bezaras: zardSzuroModal });
}

export function zardSzuroModal() {
    goatsAblak.zar('szuro-modal');
}

// ---------- Tárolás ----------

// Csoportonként külön kulcs, kijelentkezve a "vendeg"
function szuroKulcs() {
    return `goats_ranglista_szuro_${aktualisGroupCode() || 'vendeg'}`;
}

export function betoltSajatSzuro() {
    allapot.sajatSzuro = ujSajatSzuro();
    try {
        const adat = JSON.parse(localStorage.getItem(szuroKulcs()) || 'null');
        if (Array.isArray(adat?.kategoriak_ki)) allapot.sajatSzuro.kategoriak_ki = adat.kategoriak_ki;
        if (adat?.zero && typeof adat.zero === 'object') allapot.sajatSzuro.zero = adat.zero;
    } catch { /* sérült vagy nem elérhető tároló: marad az alaphelyzet */ }
}

function mentSajatSzuro() {
    try { localStorage.setItem(szuroKulcs(), JSON.stringify(allapot.sajatSzuro)); } catch { /* privát mód: csak most él */ }
}

// ---------- Az ablak tartalma ----------

// Mind / Cukormentes / Cukros választó egy kategóriához
function zeroValaszto(ertek, valtas) {
    const sor = ujElem('div', 'szuro-zero');
    sor.setAttribute('role', 'radiogroup');
    sor.setAttribute('aria-label', tr('sugar', 'Cukor'));
    ZERO_ERTEKEK.forEach(z => {
        const gomb = ujElem('button', 'szuro-zero-gomb', ZERO_FELIRAT[z]);
        gomb.type = 'button';
        gomb.setAttribute('role', 'radio');
        gomb.setAttribute('aria-checked', String(z === ertek));
        gomb.classList.toggle('aktiv', z === ertek);
        gomb.addEventListener('click', () => valtas(z));
        sor.appendChild(gomb);
    });
    return sor;
}

// Egy kategória sora: név és pipa; bekapcsolva (pipával) látszik
function kategoriaSor(fo, lathato, valtas) {
    const sor = ujElem('label', 'ablak-sor ablak-valaszto');
    sor.classList.toggle('aktiv', lathato);

    const pipa = ujElem('input');
    pipa.type = 'checkbox';
    pipa.checked = lathato;
    pipa.addEventListener('change', valtas);

    const jel = ujElem('span', 'ablak-pipa');
    jel.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"></path></svg>';

    sor.append(pipa, ujElem('span', 'ablak-sor-szoveg', K().nevForditva(fo)), jel);
    return sor;
}

// Minden változás után: mentés, az ablak újrarajzolása és a kártyák szűrése
function valtozott() {
    mentSajatSzuro();
    renderSajatSzuro();
    alkalmazSzurot();
}

function renderSajatSzuro() {
    const kontener = document.getElementById('sajat-szuro-kategoriak');
    if (!kontener) return;
    const szuro = allapot.sajatSzuro;

    const lista = ujElem('div', 'szuro-csempek');
    K().fo.forEach(fo => {
        lista.appendChild(kategoriaSor(fo, kategoriaLathato(fo.kod), () => {
            const ki = szuro.kategoriak_ki;
            szuro.kategoriak_ki = ki.includes(fo.kod) ? ki.filter(k => k !== fo.kod) : [...ki, fo.kod];
            valtozott();
        }));
    });

    // A cukor-választó csak a bekapcsolt, zero-szűrős kategóriákhoz (pl. energiaital) kell
    const zeroDobozok = K().fo
        .filter(fo => fo.zero_szuro && kategoriaLathato(fo.kod))
        .map(fo => {
            const doboz = ujElem('div', 'szuro-finom');
            doboz.append(
                ujElem('b', '', K().nevForditva(fo)),
                zeroValaszto(szuro.zero[fo.kod] || 'mind', (z) => { szuro.zero[fo.kod] = z; valtozott(); }),
            );
            return doboz;
        });

    kontener.replaceChildren(lista, ...zeroDobozok);
}

// ---------- A szűrés alkalmazása ----------

function kategoriaLathato(kod) {
    return !allapot.sajatSzuro.kategoriak_ki.includes(kod);
}

// a gyors értékelés (ranglista-gyors.js) is ezzel nézi, melyik ital fér bele a szűrőbe
export function kartyaLathato(kartya) {
    const fo = kartya.dataset.kategoria;
    if (!kategoriaLathato(fo)) return false;
    if (kartya.dataset.zeroSzuro !== '1') return true;

    const zero = allapot.sajatSzuro.zero[fo] || 'mind';
    const zeroE = kartya.dataset.zero === '1';
    if (zero === 'zero') return zeroE;
    if (zero === 'nem_zero') return !zeroE;
    return true;
}

export function alkalmazSzurot() {
    document.querySelectorAll('.ital-kartya').forEach(kartya => {
        kartya.hidden = !kartyaLathato(kartya);
    });
    frissitsSzamlalokat();
}

// A forrásdobozok számlálója (látható / összes) és az üres dobozok, alcsoportok elrejtése.
// Az "összes" a kategória minden kártyája, a már tier-sorba tetteket is beleértve, így a szám
// azt mutatja, mennyi van még hátra a rangsorolásból.
function frissitsSzamlalokat() {
    document.querySelectorAll('.forras-doboz').forEach(doboz => {
        const lista = doboz.querySelector('.ital-lista');
        if (!lista) return;
        const kategoria = lista.dataset.kategoria;
        const kartyak = Array.from(lista.getElementsByClassName('ital-kartya'));
        const lathato = kartyak.filter(k => !k.hidden).length;
        const osszesen = kategoria
            ? document.querySelectorAll(`.ital-kartya[data-kategoria="${kategoria}"]`).length
            : kartyak.length;
        const szamlalo = doboz.querySelector('.ital-szamlalo');
        // ha még egy sincs rangsorolva: "53 ital", különben "43 hátra" (ennyi vár még rangsorolásra);
        // a sáv alatta a hátralévőt mutatja: tele indul, és fogy, ahogy rangsoroltok
        if (szamlalo) szamlalo.textContent = lathato === osszesen
            ? tr('drinks_count', '{n} ital', { n: osszesen })
            : tr('n_left', '{n} hátra', { n: lathato });
        const haladas = doboz.querySelector('.forras-haladas');
        if (haladas) {
            haladas.max = Math.max(osszesen, 1);
            haladas.value = lathato;
        }
        doboz.hidden = lathato === 0;
        lista.querySelectorAll('.ital-alcsoport').forEach(cs => {
            cs.hidden = !cs.querySelector('.ital-kartya:not([hidden])');
        });
    });
    // üres ranglistánál (új csoport) a tier-sorok fölött egy tipp, hogyan kerül ital a sorokba
    const tipp = document.getElementById('rl-ures-tipp');
    if (tipp) tipp.hidden = !!document.querySelector('#kategoriak-kontener .ital-kartya');
    // a "Még nincs a listán" cím csak akkor, ha van még rangsorolatlan ital
    const szakasz = document.getElementById('rl-forras-cim');
    if (szakasz) szakasz.hidden = !document.querySelector('.forras-doboz:not([hidden])');
    frissitsSavokat();
}
