// Alulról felcsúszó lap (.ablak-hatter.alulrol, css/elemek/ablak.css) telefonon: a fejlécénél lefelé húzva
// bezárul, és a billentyűzet fölé tolódik, hogy az alján lévő gomb gépelés közben is látsszon.
// A húzás állása egy saját (adoptált) stíluslapon van, így nincs inline stílus.
const BEZARAS_ELEG = 90; // ennyi px lefelé húzás után zár be

const lap = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, lap];
let huzas = 0;
let billentyuzet = 0;

function frissites() {
    lap.replaceSync(`:root { --lap-huzas: ${huzas}px; --billentyuzet: ${billentyuzet}px; }`);
}

window.visualViewport?.addEventListener('resize', () => {
    // a nagyítás (csippentés) is kisebb nézetet ad, az nem billentyűzet
    const v = window.visualViewport;
    billentyuzet = v.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - v.height));
    frissites();
});

export function lapHuzas(hatter, bezar) {
    const fej = hatter.querySelector('.ablak-fej');
    let kezdet = null;
    fej.addEventListener('touchstart', (e) => {
        kezdet = window.innerWidth <= 600 && e.touches.length === 1 ? e.touches[0].clientY : null;
    }, { passive: true });
    fej.addEventListener('touchmove', (e) => {
        if (kezdet === null) return;
        e.preventDefault(); // a lap mozogjon, ne az oldal
        huzas = Math.max(0, e.touches[0].clientY - kezdet);
        hatter.classList.add('huz');
        frissites();
    }, { passive: false });
    const vege = (e) => {
        if (kezdet === null) return;
        const eleg = e.type === 'touchend' && huzas > BEZARAS_ELEG;
        kezdet = null;
        huzas = 0;
        hatter.classList.remove('huz');
        if (eleg) bezar();
        frissites();
    };
    fej.addEventListener('touchend', vege);
    fej.addEventListener('touchcancel', vege);
}
