// Profil oldal → Téma: minden téma egy kártya, ami a saját színeivel mutatja a témát
// (a kártya data-theme attribútumot kap, a színeket a css/base/valtozok.css adja; css/elemek/valaszto-kartyak.css).
// A téma helyben (localStorage: goats_theme) tárolódik; az alapértelmezett (grafit) a js/segedek/tema.js-ben is szerepel.

const ALAP_TEMA = 'graphite';

// Az első (az alap téma) a rács tetején egyedül, teljes szélességben, alatta a többi 2 × 2-ben
// (css/elemek/valaszto-kartyak.css)
const temak = () => [
  { id: 'graphite', name: tr('theme_graphite', 'Grafit') },
  { id: 'light', name: tr('theme_light', 'Világos') },
  { id: 'dark', name: tr('theme_dark', 'Sötét') },
  { id: 'sunset', name: tr('theme_sunset', 'Naplemente') },
  { id: 'deep-purple', name: tr('theme_purple', 'Mélylila') },
  //{ id: 'brown', name: tr('theme_brown', 'Barna') },
  //{ id: 'neon', name: tr('theme_neon', 'Neon') },
];

function aktualisTema() {
  try { return localStorage.getItem('goats_theme') || ALAP_TEMA; } catch { return ALAP_TEMA; }
}

function ujElem(tag, osztaly) {
  const e = document.createElement(tag);
  if (osztaly) e.className = osztaly;
  return e;
}

function temaKartya(tema) {
  const gomb = ujElem('button', 'valaszto-kartya tema-kartya');
  gomb.type = 'button';
  gomb.setAttribute('role', 'radio');
  gomb.dataset.theme = tema.id; // a kártyán belül ennek a témának a színei érvényesek
  gomb.dataset.tema = tema.id;

  const elonezet = ujElem('span', 'tema-elonezet');
  elonezet.setAttribute('aria-hidden', 'true');
  elonezet.append(ujElem('span', 'tema-elonezet-sor'), ujElem('span', 'tema-elonezet-sor rovid'), ujElem('span', 'tema-elonezet-gomb'));

  const nev = ujElem('span', 'valaszto-nev');
  nev.textContent = tema.name;

  gomb.append(elonezet, nev);
  return gomb;
}

export function initTemaValaszto() {
  const racs = document.getElementById('tema-kartyak');
  if (!racs) return;

  function jelol() {
    const aktualis = aktualisTema();
    racs.querySelectorAll('.tema-kartya').forEach(k =>
      k.setAttribute('aria-checked', String(k.dataset.tema === aktualis)));
    document.getElementById('pr-tema-ertek').textContent = temak().find(t => t.id === aktualis)?.name || '';
  }

  racs.replaceChildren(...temak().map(tema => {
    const kartya = temaKartya(tema);
    kartya.addEventListener('click', () => {
      document.documentElement.setAttribute('data-theme', tema.id);
      try { localStorage.setItem('goats_theme', tema.id); } catch { /* privát mód: csak erre a megnyitásra */ }
      jelol();
    });
    return kartya;
  }));
  jelol();
}
