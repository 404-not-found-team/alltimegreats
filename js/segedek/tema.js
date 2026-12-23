const savedTheme = localStorage.getItem('goats_theme') || 'graphite';
document.documentElement.setAttribute('data-theme', savedTheme);

// A rendszersáv (iPhone-on az óra és a notch sávja, Androidon a felső sáv) a téma hátterének színét kapja,
// így indításkor és témaváltáskor sem villan fehér vagy fekete csík. A szín a css/base/valtozok.css-ből jön.
function rendszersavSzine() {
    const szin = getComputedStyle(document.documentElement).getPropertyValue('--bg-color').trim();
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
