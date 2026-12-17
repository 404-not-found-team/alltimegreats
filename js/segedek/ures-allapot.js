// Közös üres állapot: ikon, cím, egy mondat és (ha van) egy gomb, ami oda visz, ahol el lehet kezdeni.
// A kinézet a css/base/segedosztalyok.css-ben van (.ures-allapot). Minden szöveg textContent-tel kerül
// be (felhasználói adat nincs benne, de így biztosan nem lesz belőle HTML); az ikon a mi SVG-nk.

export const IKONOK = {
    lista: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
    // a haver rajzai (img/nav/*.webp maszkként, css/base/segedosztalyok.css .rajz-ikon)
    ora: '<span class="rajz-ikon rajz-ora" aria-hidden="true"></span>',
    kep: '<span class="rajz-ikon rajz-kep" aria-hidden="true"></span>',
    // csoport (két alak): csoport nélküli oldal (js/segedek/csoport-nelkul.js)
    csoport: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14a6.5 6.5 0 0 1 3 6"/></svg>',
    // ajtó nyíllal: belépés
    belepes: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M3 12h11M10 8l4 4-4 4"/></svg>',
    serleg: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4"/></svg>',
};

const PLUSZ = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

/**
 * @param {{ ikon: string, cim: string, szoveg: string, gomb?: string, katt?: () => void, beagyazott?: boolean, plusz?: boolean }} o
 *   ikon: az IKONOK egyik kulcsa; beagyazott: egy másik kártyán belül (keret és háttér nélkül);
 *   plusz: false esetén a gombon nincs + jel (ha a gomb nem új elemet vesz fel, pl. Belépés)
 */
export function uresAllapot({ ikon, cim, szoveg, gomb, katt, beagyazott = false, plusz = true }) {
    const doboz = document.createElement('div');
    doboz.className = 'ures-allapot' + (beagyazott ? ' beagyazott' : '');

    const ikonHely = document.createElement('span');
    ikonHely.className = 'ures-allapot-ikon';
    ikonHely.innerHTML = IKONOK[ikon] || '';

    const cimElem = document.createElement('p');
    cimElem.className = 'ures-allapot-cim';
    cimElem.textContent = cim;

    const szovegElem = document.createElement('p');
    szovegElem.className = 'ures-allapot-szoveg';
    szovegElem.textContent = szoveg;

    doboz.append(ikonHely, cimElem, szovegElem);

    if (gomb && katt) {
        const gombElem = document.createElement('button');
        gombElem.type = 'button';
        gombElem.className = 'ures-allapot-gomb';
        if (plusz) gombElem.innerHTML = PLUSZ;
        const felirat = document.createElement('span');
        felirat.textContent = gomb;
        gombElem.append(felirat);
        gombElem.addEventListener('click', katt);
        doboz.append(gombElem);
    }
    return doboz;
}
