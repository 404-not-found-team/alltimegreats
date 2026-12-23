import { ready, getState } from './hitelesites.js';
import { injectUserNavHTML } from './settings/beallitasok-sablonok.js';
import { initAuthModal } from './settings/belepes-modal.js';
import { initLangPicker } from './settings/nyelv-valaszto.js';
import { gepesLeiratkozas } from './settings/ertesitesek.js';
import { ertesitesFelajanlas } from './settings/ertesites-felajanlas.js';
import { initTosUjraelfogadas } from './settings/tos-ujraelfogadas.js';
import { ujTagProfilFelajanlas } from './settings/uj-tag-profil.js';
import { initSajatAvatar } from './settings/sajat-avatar.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Megvárjuk a session betöltését, hogy a felület már a valós állapotot mutassa
  await ready;
  const state = getState();

  injectUserNavHTML(state);

  initAuthModal();
  initLangPicker();
  initSajatAvatar();
  gepesLeiratkozas(state);
  // csatlakozás / új csoport után előbb a név és a szín; az értesítések felajánlása ilyenkor a következő megnyitásra marad
  if (!ujTagProfilFelajanlas(state)) ertesitesFelajanlas(state);
  initTosUjraelfogadas();

  const get = id => document.getElementById(id);

  // A közös ablakokat az X, az Esc és a háttérre kattintás bezárja. A tos-ujraelfogadas-modal szándékosan
  // kimarad: annak nincs bezáró útja, csak az "Elfogadom". (A profil és a beállítások külön oldal: profil/.)
  const ESC_HATTER_KIVETEL = new Set(['tos-ujraelfogadas-modal']);

  function bezar(modalId) {
    const m = get(modalId);
    if (!m || m.hidden) return;
    m.hidden = true;
  }

  get('close-auth-btn')?.addEventListener('click', () => bezar('auth-modal'));

  // Esc: a jelenleg látható (nem kivételezett) sm-overlay modalra ugyanaz a szabály, mint az X-re
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const nyitott = [...document.querySelectorAll('.sm-overlay')]
      .find((m) => !m.hidden && !ESC_HATTER_KIVETEL.has(m.id));
    if (nyitott) bezar(nyitott.id);
  });

  // Háttérre kattintás: ugyanaz a szabály, mint az X-re (a kártyán belüli kattintás nem számít,
  // mert az eseményt a kártya gyermekei nem buborékoltatják el az overlay sima kattintásaként,
  // itt az e.target === overlay ellenőrzés zárja ki azt)
  document.querySelectorAll('.sm-overlay').forEach((overlay) => {
    if (ESC_HATTER_KIVETEL.has(overlay.id)) return;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) bezar(overlay.id);
    });
  });

  // Belépés ablak nyitása (a gombot több oldal is tartalmazhatja)
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('#open-auth-modal-btn')) {
      get('auth-modal').hidden = false;
    }
  });

  // Bejelentkezett, de csoport nélküli felhasználó: egyszer / fül megkínáljuk a csatlakozást.
  // allapotHiba esetén a group=null NEM megbízható (lehet, hogy csak a lekérdezés hibázott),
  // ilyenkor nem ugratjuk fel a modalt - inkább a háttérben sikeres frissítésre bízzuk.
  if (state.user && !state.group && !state.allapotHiba && !sessionStorage.getItem('goats_auth_prompted')) {
    sessionStorage.setItem('goats_auth_prompted', '1');
    get('auth-modal').hidden = false;
  }
});