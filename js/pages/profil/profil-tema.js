// Profil oldal → Téma: Világos, Sötét vagy Rendszer, szöveges füleken. A választást a js/segedek/tema.js tárolja
// és alkalmazza (window.goatsTema), a színek a css/base/valtozok.css-ben vannak.
import { szovegFulek } from '../../segedek/szoveg-fulek.js';

export function initTemaValaszto() {
  const doboz = document.getElementById('tema-kartyak');
  if (!doboz) return;
  const temak = [
    { id: 'light', nev: tr('theme_light', 'Világos') },
    { id: 'graphite', nev: tr('theme_dark', 'Sötét') },
    { id: 'rendszer', nev: tr('theme_system', 'Rendszer') },
  ];
  const jelol = szovegFulek(doboz, temak, (id) => {
    window.goatsTema.valaszt(id);
    mutat();
  });
  function mutat() {
    const id = window.goatsTema.valasztas();
    jelol(id);
    document.getElementById('pr-tema-ertek').textContent = temak.find(t => t.id === id).nev;
  }
  mutat();
}
