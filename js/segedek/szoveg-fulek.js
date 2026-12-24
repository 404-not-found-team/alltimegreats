// Választó szöveges fülekből (Profil: téma, nyelv): rádiógombokként működnek, a kijelölt alatt sárga vonal.
// Kinézet: css/base/segedosztalyok.css (.szoveg-fulek). A doboz role="radiogroup"-ja a HTML-ben van.

/**
 * @param {{ id: string, nev: string, lang?: string }[]} lehetosegek
 * @returns {(id: string) => void} a kijelölt fület állítja be
 */
export function szovegFulek(doboz, lehetosegek, valasztaskor) {
    doboz.replaceChildren(...lehetosegek.map(({ id, nev, lang }) => {
        const gomb = document.createElement('button');
        gomb.type = 'button';
        gomb.className = 'szoveg-ful';
        gomb.setAttribute('role', 'radio');
        gomb.dataset.ertek = id;
        gomb.textContent = nev;
        if (lang) gomb.lang = lang;
        gomb.addEventListener('click', () => valasztaskor(id));
        return gomb;
    }));
    return (id) => doboz.querySelectorAll('.szoveg-ful').forEach(g => g.setAttribute('aria-checked', String(g.dataset.ertek === id)));
}
