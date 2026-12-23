// Nevek magyar ragozása (Ferinek, Bencének, Ákostól). Más nyelven a név változatlan, a mondatot ott a
// fordítás adja. A Tartozások oldal használja.

const magyar = () => !window.goatsNyelv || goatsNyelv.aktualis() === 'hu';

// Mély hangrendű-e: az utolsó magánhangzó dönt ("Ágnes" magas), de az i és az í semleges, azt átugorjuk
// ("Dani" mély, "Feri" magas); ha csak i van benne ("Imi"), magas
function mely(nev) {
    const hangzok = nev.toLowerCase().match(/[aáoóuúeéöőüű]/g);
    return !!hangzok && 'aáoóuú'.includes(hangzok[hangzok.length - 1]);
}

// a szóvégi a és e megnyúlik a rag előtt: "Réka" -> "Rékának", "Bence" -> "Bencének"
function to(nev) {
    return nev.replace(/[aeAE]$/, (b) => ({ a: 'á', e: 'é', A: 'Á', E: 'É' })[b]);
}

// részeshatározó (-nak/-nek): "Zalánnak", "Ferinek"
export function nakNek(nev) {
    if (!nev || !magyar()) return nev || '';
    const tiszta = nev.trim();
    return to(tiszta) + (mely(tiszta) ? 'nak' : 'nek');
}
