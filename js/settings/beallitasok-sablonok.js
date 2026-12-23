// Minden oldalon elérhető ablakok (belépés / csoport, feltételek újraelfogadása), ablakonként külön sablonban (statikus HTML, felhasználói szöveg nincs
// benne: a neveket, adatokat a modulok textContent-tel írják be). A feliratok tr()-rel a kiválasztott
// nyelven kerülnek be (a nyelvi fájlból, ezért HTML-ként beilleszthetők). Az injectUserNavHTML() fűzi be őket.
// A jogi oldalak linkjei az ut()-tal teljes címek, mert a modal az app minden mappájának oldalain megnyílik.
import { ut } from '../segedek/utvonal.js';

// Kis vonalas ikonok (SVG) a gombokhoz: emoji helyett, a téma szövegszínét veszik fel
const IKON = {
  pontok: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  pipa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
};
export { IKON };

// Az ablak fejléce a közös ablak (css/elemek/ablak.css) sávja:
// balra × bezárás (mint minden ablakban), középen a cím
const X_IKON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
const visszaFejlec = (cim, cimId, bezarId) => `
      <div class="ablak-fej">
        <button type="button" id="${bezarId}" class="ablak-bezar" aria-label="${tr('close', 'Bezárás')}">${X_IKON}</button>
        <h2 id="${cimId}" class="ablak-cim">${cim}</h2>
        <p></p>
      </div>`;

const BELEPES_MODAL = `
  <!-- BELÉPÉS / CSOPORT (a közös ablak alapján: telefonon teljes képernyő, gépen középső kártya).
       Három lépés, egyszerre egy látszik (belepes-modal.js): belépés, csoport (csatlakozás vagy új), kész (az új kód). -->
  <div id="auth-modal" class="sm-overlay ablak-hatter beall-ablak" hidden>
    <div class="ablak" role="dialog" aria-modal="true" aria-labelledby="auth-title">${visszaFejlec(tr('login', 'Belépés'), 'auth-title', 'close-auth-btn')}
      <div class="ablak-torzs beall-torzs">

        <!-- 1. lépés: Google bejelentkezés (ha nincs session) -->
        <div id="auth-step-login">
          <p class="auth-leiras">${tr('login_intro', 'Jelentkezz be Google-fiókkal, utána csatlakozhatsz egy csoporthoz vagy létrehozhatsz egy újat.')}</p>
          <button id="google-login-btn" type="button" class="gomb-google">
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" class="ikon-20">
            ${tr('login_google', 'Bejelentkezés Google-fiókkal')}
          </button>
          <p class="szoveg-kicsi auth-jogi">
            ${tr('login_agreement_prefix', 'A bejelentkezéssel elfogadod a')}
            <a href="${ut('jogi/felhasznalasi-feltetelek/')}" target="_blank" rel="noopener" class="link-akcent">${tr('the_terms_link', 'Felhasználási feltételeket')}</a>
            ${tr('login_agreement_middle', 'és az')}
            <a href="${ut('jogi/privacy/')}" target="_blank" rel="noopener" class="link-akcent">${tr('the_privacy_link', 'Adatvédelmi tájékoztatót')}</a>${tr('login_agreement_suffix', ', és kijelented, hogy elmúltál 18 éves.')}
          </p>
        </div>

        <!-- 2. lépés: csoport (ha van session, de nincs csoport) -->
        <div id="auth-step-group" hidden>
          <p id="auth-user-line" class="auth-user-line"></p>

          <!-- Meghívó linkkel érkezett (js/segedek/meghivo.js): egy koppintásos csatlakozás a meghívó csoportjába -->
          <div id="auth-meghivo" class="auth-meghivo" hidden>
            <span id="auth-meghivo-betu" class="meghivo-betu" aria-hidden="true"></span>
            <p class="meghivo-kicsi">${tr('invite_you_were_invited', 'Meghívtak ide:')}</p>
            <p id="auth-meghivo-nev" class="meghivo-nev"></p>
            <button id="auth-meghivo-csatlakozas" type="button" class="auth-gomb auth-gomb-fo">${tr('join_btn', 'Csatlakozás')}</button>
            <button id="auth-meghivo-elvetes" type="button" class="beall-link">${tr('invite_decline', 'Inkább másik csoport vagy új csoport')}</button>
          </div>

          <div id="auth-csoport-urlap">
          <label class="sm-label" for="auth-group-code-input">${tr('join_group_title', 'Csatlakozás egy csoporthoz')}</label>
          <div class="beall-doboz beall-mezo-sor">
            <input type="text" id="auth-group-code-input" class="beall-input beall-kod" placeholder="${tr('group_code_placeholder', 'Csoportkód')}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="auth-kod-sugo" />
          </div>
          <p id="auth-kod-sugo" class="szoveg-kicsi beall-leiras">${tr('join_group_hint', 'Kérd el valakitől a csoportból. Nála a Profil → Csoport adatok alatt van.')}</p>
          <button id="auth-submit-btn" type="button" class="auth-gomb auth-gomb-fo">${tr('join_btn', 'Csatlakozás')}</button>

          <p class="auth-vagy"><span>${tr('or', 'vagy')}</span></p>

          <label class="sm-label" for="new-group-name-input">${tr('new_group_title', 'Új csoport')}</label>
          <div class="beall-doboz beall-mezo-sor">
            <input type="text" id="new-group-name-input" class="beall-input" placeholder="${tr('group_name_placeholder', 'Csoport neve, pl. Buli Csapat')}" maxlength="40" autocomplete="off" aria-describedby="auth-uj-sugo" />
          </div>
          <p id="auth-uj-sugo" class="szoveg-kicsi beall-leiras">${tr('new_group_hint', 'Te leszel a csoport adminja. Utána kapsz egy kódot, amivel a többiek csatlakozhatnak.')}</p>
          <button id="create-group-btn" type="button" class="auth-gomb">${tr('create_btn', 'Csoport létrehozása')}</button>
          </div>
        </div>

        <!-- 3. lépés: kész az új csoport, a kód megosztása -->
        <div id="auth-step-kesz" class="auth-kesz" hidden>
          <span class="auth-kesz-ikon" aria-hidden="true">${IKON.pipa}</span>
          <p class="auth-kesz-cim">${tr('group_ready_title', 'Kész a csoport')}</p>
          <p class="szoveg-kicsi beall-leiras">${tr('group_ready_text_invite', 'Küldj meghívót a többieknek: a linkkel egy koppintással csatlakoznak. A kódot később a Csoport adatoknál is megtalálod.')}</p>
          <p id="auth-kesz-kod" class="auth-kesz-kod"></p>
          <div class="auth-gombsor">
            <button id="auth-kod-masol-btn" type="button" class="auth-gomb">${tr('send_invite', 'Meghívó küldése')}</button>
            <button id="auth-tovabb-btn" type="button" class="auth-gomb auth-gomb-fo">${tr('continue', 'Tovább')}</button>
          </div>
        </div>

        <p id="auth-status" class="auth-allapot" role="status" aria-live="polite"></p>
      </div>
    </div>
  </div>
`;

const TOS_UJRAELFOGADAS_MODAL = `
  <!-- FELTÉTELEK ÚJRAELFOGADÁSA: csak akkor jelenik meg, ha a TOS_VERSION változott azóta,
       hogy a felhasználó utoljára elfogadta. Szándékosan nincs bezáró (X) gombja (blokkoló). -->
  <div id="tos-ujraelfogadas-modal" class="tos-ujra" role="dialog" aria-modal="true" aria-labelledby="tos-ujra-cim" hidden>
    <div class="tos-ujra-panel">
      <span class="tos-ujra-ikon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"></path><path d="M9 12l2 2 4-4"></path></svg></span>
      <h1 id="tos-ujra-cim" class="tos-ujra-cim">${tr('tos_updated_title', 'Frissültek a feltételeink')}</h1>
      <p class="tos-ujra-szoveg">${tr('tos_updated_text', 'A Felhasználási feltételeket azóta frissítettük, hogy utoljára elfogadtad. A továbbhasználathoz el kell fogadnod az új verziót.')}</p>
      <a href="${ut('jogi/felhasznalasi-feltetelek/')}" target="_blank" rel="noopener" class="tos-ujra-link">${tr('open_full_text', 'A teljes szöveg megnyitása')}</a>
      <button id="ujraelfogad-btn" type="button" class="tos-ujra-fo">${tr('i_accept', 'Elfogadom')}</button>
      <p id="ujraelfogadas-status" class="sm-status sm-status-small"></p>
    </div>
  </div>
`;

// A beillesztés sorrendje (a DOM-ban egymás után)
const MODALOK = [
  BELEPES_MODAL,
  TOS_UJRAELFOGADAS_MODAL,
];

// Bejelentkezve a profil a menüsávban van (js/nav-bar.js). Kijelentkezve a Belépés gomb a lap fejlécének
// sorába kerül; ahol nincs fejléc (pl. a belépési oldal), ott a jobb felső sarokba.
export function injectUserNavHTML(state) {
  if (!state?.user) {
    const belepes = document.createElement('div');
    belepes.className = 'top-user-nav';
    belepes.innerHTML = `
      <button id="open-auth-modal-btn" class="nav-auth-btn">${tr('login', 'Belépés')}</button>
    `;
    const fejlec = document.querySelector('.fejlec-gombok-tarolo');
    if (fejlec) belepes.classList.add('fejlec-profil');
    (fejlec || document.body).appendChild(belepes);
  }

  document.body.insertAdjacentHTML('beforeend', MODALOK.join('\n'));
}
