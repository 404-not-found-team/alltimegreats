// Három téma: Világos, Sötét (alap) és Rendszer (a készülék beállítása szerint). A választás a localStorage
// goats_theme kulcsában van: 'light', 'graphite' vagy 'rendszer'. A 2026-12-24-én megszűnt témák (Naplemente,
// Mélylila, a régi Sötét) helyett a Sötét érvényes.
const keszulekSotet = window.matchMedia('(prefers-color-scheme: dark)');

function temaValasztas() {
    let mentett = null;
    try { mentett = localStorage.getItem('goats_theme'); } catch { /* privát mód: az alap téma */ }
    return ['light', 'rendszer'].includes(mentett) ? mentett : 'graphite';
}

function temaAlkalmazasa() {
    const valasztas = temaValasztas();
    const tema = valasztas === 'rendszer' ? (keszulekSotet.matches ? 'graphite' : 'light') : valasztas;
    document.documentElement.setAttribute('data-theme', tema);
}
temaAlkalmazasa();
// Rendszer témánál a készülék átváltását is követi
keszulekSotet.addEventListener('change', temaAlkalmazasa);

// a Profil oldal témaválasztója (js/pages/profil/profil-tema.js) ezt hívja
window.goatsTema = {
    valasztas: temaValasztas,
    valaszt(tema) {
        try { localStorage.setItem('goats_theme', tema); } catch { /* privát mód: csak az alap téma marad meg */ }
        temaAlkalmazasa();
    },
};

// A rendszersáv (iPhone-on az óra és a notch sávja, Androidon a felső sáv) a téma hátterének színét kapja,
// így indításkor és témaváltáskor sem villan fehér vagy fekete csík. A szín a css/base/valtozok.css-ből jön.
function rendszersavSzine() {
    const stilus = getComputedStyle(document.documentElement);
    // a belépő képernyő teteje sárga (css/pages/fooldal.css), máshol az oldal háttere
    const szin = (stilus.getPropertyValue('--rendszersav') || stilus.getPropertyValue('--bg-color')).trim();
    if (!szin) return;
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        document.head.appendChild(meta);
    }
    meta.content = szin;
}
rendszersavSzine();
// a Profil oldalon választott új téma azonnal a rendszersávra is átkerül
new MutationObserver(rendszersavSzine).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
