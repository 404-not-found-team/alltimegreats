// Tesztelőtoborzó oldal (tesztelok/): nyilvános, bejelentkezés nélkül is működik. Itt csak a lábléci nyelvváltó van.
const gombok = document.querySelectorAll('[data-nyelv]');

for (const gomb of gombok) {
    gomb.setAttribute('aria-pressed', String(gomb.dataset.nyelv === window.goatsNyelv.aktualis()));
    gomb.addEventListener('click', () => window.goatsNyelv.valt(gomb.dataset.nyelv));
}
