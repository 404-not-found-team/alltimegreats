// A beállítások menü modaljai, modalonként külön sablonban (statikus HTML, felhasználói szöveg nincs
// benne: a neveket, adatokat a modulok textContent-tel írják be). A feliratok tr()-rel a kiválasztott
// nyelven kerülnek be (a nyelvi fájlból, ezért HTML-ként beilleszthetők). Az injectUserNavHTML() fűzi be őket.
// A jogi oldalak linkjei az ut()-tal teljes címek, mert a modal az app minden mappájának oldalain megnyílik.
import { ut } from '../segedek/utvonal.js';

// Kis vonalas ikonok (SVG) a gombokhoz: emoji helyett, a téma szövegszínét veszik fel
const IKON = {
  szem: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.4 18.4 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
  szemKi: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  masol: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  ceruza: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  frissit: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  pontok: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  pipa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
};
export { IKON };

// Az al-ablakok (Csoport adatok, Beállítások) fejléce a közös ablak (css/elemek/ablak.css) sávja:
// balra × bezárás (mint minden ablakban), középen a cím
//const NYIL_VISSZA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>';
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

const PROFIL_MODAL = `
  <!-- PROFIL MENÜ: lenyíló menü a profilgomb alatt (gépen az oldalsáv profilkártyája, telefonon a jobb
       felső kör alatt; a helyét a profil-modal.js állítja be). Kívülre kattintva vagy Esc-re bezárul. -->
  <div id="profile-modal" class="sm-overlay profil-lenyilo" role="dialog" aria-modal="true" aria-labelledby="profile-display-name" hidden>
    <div class="google-profile-card">
      <div class="google-user-header">
        <div id="group-avatar-badge" class="google-avatar-circle large"></div>
        <div class="google-user-info">
          <h3 id="profile-display-name">${tr('no_name', 'Nincs név')}</h3>
          <span id="profile-group-name" class="profil-csoportnev"></span>
        </div>
      </div>

      <div class="profil-menu-lista">
        <button id="open-group-details-btn" class="profil-menu-sor"><span>${tr('group_details', 'Csoport adatok')}</span><span class="arrow-icon">›</span></button>
        <button id="open-join-group-btn" class="profil-menu-sor" hidden><span>${tr('join_or_new_group', 'Csatlakozás / új csoport')}</span><span class="arrow-icon">›</span></button>
        <button id="open-settings-btn" class="profil-menu-sor"><span>${tr('settings', 'Beállítások')}</span><span class="arrow-icon">›</span></button>
        <span class="profil-menu-elvalaszto" aria-hidden="true"></span>
        <button id="logout-btn" class="profil-menu-sor veszely"><span>${tr('logout', 'Kijelentkezés')}</span></button>
      </div>
      <p id="profile-status" class="sm-status sm-status-small"></p>
    </div>
  </div>
`;

const CSOPORT_ADATOK_MODAL = `
  <!-- CSOPORT ADATOK (a közös ablak alapján: telefonon teljes képernyő, gépen középső kártya).
       Lapos elrendezés: fejléc (név, létszám, ceruza), meghívó, kód, tagok (⋯ menü adminnak), kilépés/törlés. -->
  <div id="group-details-modal" class="sm-overlay ablak-hatter beall-ablak" hidden>
    <div class="ablak" role="dialog" aria-modal="true" aria-labelledby="group-details-cim">${visszaFejlec(tr('group_details', 'Csoport adatok'), 'group-details-cim', 'close-group-details-btn')}
      <div class="ablak-torzs beall-torzs">
        <p id="group-no-group" class="csoport-nelkul" hidden>${tr('no_group_yet', 'Még nem tartozol csoporthoz.')}</p>

        <div id="group-content">
          <div class="csoport-fej">
            <span id="csoport-fej-jel" class="csoport-fej-jel" aria-hidden="true"></span>
            <span class="csoport-fej-szoveg">
              <b id="csoport-fej-nev" class="csoport-fej-nev"></b>
              <span id="csoport-fej-info" class="szoveg-kicsi csoport-fej-info"></span>
            </span>
            <button id="csoport-atnevez-btn" type="button" class="beall-ikon-gomb lapos" aria-label="${tr('rename_group', 'Csoport átnevezése')}" hidden>${IKON.ceruza}</button>
          </div>
          <!-- átnevezés (csak admin, a ceruzára nyílik): gépelés közben automatikusan ment -->
          <div id="csoport-atnevez" class="beall-doboz beall-mezo-sor csoport-atnevez" hidden>
            <input type="text" id="group-name-display" class="beall-input" maxlength="40" aria-label="${tr('group_name', 'Csoport neve')}" />
            <span id="group-name-status" class="beall-mezo-allapot" role="status" aria-live="polite"></span>
          </div>

          <!-- Meghívó link (js/segedek/meghivo.js): bárki küldheti a csoportból -->
          <div class="csoport-meghivo-sor">
            <button id="meghivo-kuldes-btn" type="button" class="auth-gomb auth-gomb-fo csoport-meghivo-gomb">${tr('send_invite', 'Meghívó küldése')}</button>
            <!-- QR-kód a meghívó linkkel (js/kulso/qrcode-1.4.4.min.js, első kattintáskor töltődik be) -->
            <button id="meghivo-qr-btn" type="button" class="auth-gomb csoport-meghivo-gomb csoport-qr-gomb" aria-expanded="false" aria-controls="meghivo-qr">${tr('invite_qr', 'QR-kód')}</button>
          </div>
          <div id="meghivo-qr" class="meghivo-qr" hidden>
            <img id="meghivo-qr-kep" class="meghivo-qr-kep" width="220" height="220" alt="" />
            <p class="szoveg-kicsi beall-leiras">${tr('invite_qr_hint', 'Olvassa be a telefonja kamerájával, és egy koppintással csatlakozik.')}</p>
          </div>
          <p class="szoveg-kicsi beall-leiras">${tr('send_invite_hint', 'A linkkel egy koppintással csatlakoznak, nem kell begépelni a kódot.')}</p>

          <div class="csoport-kod-sor">
            <label class="csoport-kod-cimke" for="group-code-display">${tr('group_code', 'Csoportkód')}</label>
            <input type="password" id="group-code-display" class="beall-input beall-kod" readonly />
            <button id="toggle-group-code-visibility" type="button" class="beall-ikon-gomb lapos" aria-label="${tr('show_code', 'Kód mutatása')}">${IKON.szem}</button>
            <button id="copy-group-code-btn" type="button" class="beall-ikon-gomb lapos" aria-label="${tr('copy_code', 'Kód másolása')}">${IKON.masol}</button>
            <button id="regenerate-code-btn" type="button" class="beall-ikon-gomb lapos" aria-label="${tr('regenerate_code', 'Új csoportkód generálása')}" hidden>${IKON.frissit}</button>
          </div>

          <h3 id="tagok-cim" class="beall-szakasz">${tr('members', 'Tagok')}</h3>
          <div id="group-members-list" class="beall-tagok"></div>

          <h3 class="beall-szakasz">${tr('leave_or_delete', 'Csoport elhagyása')}</h3>
          <div class="beall-lista">
            <button id="leave-group-btn" type="button" class="beall-sor veszely">${tr('leave_group', 'Kilépés a csoportból')}</button>
            <button id="delete-group-btn" type="button" class="beall-sor veszely" hidden>${tr('delete_group', 'Csoport törlése')}</button>
          </div>
          <p id="group-details-status" class="sm-status sm-status-small"></p>
        </div>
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

const BEALLITASOK_MODAL = `
  <!-- BEÁLLÍTÁSOK (a közös ablak alapján): Fiók · Megjelenés (téma, nyelv) · Értesítések · Egyéb.
       Lapos elrendezés: szakaszcím, alatta sorok vékony vonallal; a téma és a nyelv kártyás választó marad. -->
  <div id="settings-modal" class="sm-overlay ablak-hatter beall-ablak" hidden>
    <div class="ablak" role="dialog" aria-modal="true" aria-labelledby="settings-cim">${visszaFejlec(tr('settings', 'Beállítások'), 'settings-cim', 'close-settings-btn')}
      <div class="ablak-torzs beall-torzs">
        <h3 class="beall-szakasz elso"><label for="own-name-input">${tr('account', 'Fiók')}</label></h3>
        <div class="beall-doboz beall-mezo-sor">
          <input type="text" id="own-name-input" class="beall-input" maxlength="30" autocomplete="off" aria-describedby="fiok-leiras" />
          <span id="own-name-status" class="beall-mezo-allapot" role="status" aria-live="polite"></span>
        </div>
        <p id="fiok-leiras" class="szoveg-kicsi beall-leiras">${tr('name_seen_hint', 'Így látnak a csoportod tagjai')}</p>

        <!-- a saját színed a csoportban (js/settings/sajat-szin.js): Tabella, Tartozások -->
        <div id="sajat-szin-blokk" hidden>
          <p id="sajat-szin-cim" class="beall-alcim">${tr('your_color', 'A színed')} <span id="sajat-szin-allapot" class="beall-mezo-allapot" role="status" aria-live="polite"></span></p>
          <div id="sajat-szin"></div>
          <p class="szoveg-kicsi beall-leiras">${tr('your_color_hint', 'Ezzel a színnel látszol a Tabellán és a Tartozásoknál.')}</p>
        </div>

        <h3 class="beall-szakasz">${tr('appearance', 'Megjelenés')}</h3>
        <p id="tema-cimke" class="beall-alcim">${tr('theme', 'Téma')}</p>
        <div id="tema-kartyak" class="valaszto-racs" role="radiogroup" aria-labelledby="tema-cimke"></div>
        <p id="nyelv-cimke" class="beall-alcim">${tr('language', 'Nyelv')}</p>
        <div id="nyelv-kartyak" class="valaszto-racs" role="radiogroup" aria-labelledby="nyelv-cimke"></div>

        <div id="ertesites-blokk">
          <h3 class="beall-szakasz">${tr('notifications_title', 'Értesítések')}</h3>
          <div class="beall-lista">
            <div id="ertesites-szakasz" class="beall-kapcsolo-sor" hidden>
              <span class="beall-kapcsolo-szoveg">
                <span id="ertesites-cimke" class="beall-sor-cim">${tr('push_title', 'Push értesítések')}</span>
                <span id="ertesites-leiras" class="szoveg-kicsi">${tr('push_desc_short', 'Tartozás vagy új esemény esetén. Telefononként külön.')}</span>
                <span id="ertesites-allapot" class="sm-status sm-status-small" role="status" aria-live="polite"></span>
              </span>
              <button id="ertesites-kapcsolo" type="button" class="ertesites-kapcsolo" role="switch" aria-checked="false" aria-labelledby="ertesites-cimke" aria-describedby="ertesites-leiras">
                <span class="ertesites-kapcsolo-sav" aria-hidden="true"><span class="ertesites-kapcsolo-gomb"></span></span>
                <span class="ertesites-kapcsolo-szoveg" hidden>${tr('push_off', 'Kikapcsolva')}</span>
              </button>
            </div>
            <div id="gnaptar-szakasz" class="beall-kapcsolo-sor" hidden>
              <span class="beall-kapcsolo-szoveg">
                <span id="gnaptar-cimke" class="beall-sor-cim">${tr('gcal_name', 'Google Naptár')}</span>
                <span id="gnaptar-leiras" class="szoveg-kicsi">${tr('gcal_desc_short', 'Külön „ATG” naptárban, az e-mail címeddel megosztva.')}</span>
                <span id="gnaptar-allapot" class="sm-status sm-status-small" role="status" aria-live="polite"></span>
              </span>
              <button id="gnaptar-kapcsolo" type="button" class="ertesites-kapcsolo" role="switch" aria-checked="false" aria-labelledby="gnaptar-cimke" aria-describedby="gnaptar-leiras">
                <span class="ertesites-kapcsolo-sav" aria-hidden="true"><span class="ertesites-kapcsolo-gomb"></span></span>
                <span class="ertesites-kapcsolo-szoveg" hidden>${tr('push_off', 'Kikapcsolva')}</span>
              </button>
            </div>
          </div>
        </div>

        <h3 class="beall-szakasz">${tr('other', 'Egyéb')}</h3>
        <div class="beall-lista">
          <a href="${ut('ujdonsagok/')}" class="beall-sor"><span>${tr('news_link', 'Újdonságok')}</span><span class="arrow-icon" aria-hidden="true">›</span></a>
          <a href="${ut('jogi/')}" class="beall-sor"><span>${tr('legal_information', 'Jogi információk')}</span><span class="arrow-icon" aria-hidden="true">›</span></a>
          <button id="delete-account-btn" type="button" class="beall-sor veszely">${tr('delete_profile', 'Fiók törlése')}</button>
        </div>
        <p id="profile-details-status" class="sm-status sm-status-small"></p>
      </div>
    </div>
  </div>
`;

// A beillesztés sorrendje (a DOM-ban egymás után)
const MODALOK = [
  BELEPES_MODAL,
  PROFIL_MODAL,
  CSOPORT_ADATOK_MODAL,
  TOS_UJRAELFOGADAS_MODAL,
  BEALLITASOK_MODAL,
];

// A profil a lap fejlécének sorába kerül (telefonon és gépen is): balra a cím, jobbra a gombok, a sor
// végén a profil – így a gombokkal egy sorban és egy magasságban van. Ha az oldalnak nincs fejléce,
// a .jobb-kontenet-ben marad.
function profilFejlecbe(profil) {
  const fejlec = document.querySelector('.fejlec-gombok-tarolo');
  if (!fejlec) return;
  fejlec.appendChild(profil);
  profil.classList.add('fejlec-profil');
}

export function injectUserNavHTML(state) {
  const isLogged = !!state?.user;

  const headerContainer = document.createElement('div');
  headerContainer.className = 'top-user-nav';

  if (!isLogged) {
    headerContainer.innerHTML = `
      <button id="open-auth-modal-btn" class="nav-auth-btn">${tr('login', 'Belépés')}</button>
    `;
  } else {
    headerContainer.innerHTML = `
      <button id="open-profile-modal-btn" class="nav-profile-btn" title="${tr('profile', 'Profil')}">
        <div id="header-user-avatar" class="google-avatar-circle"></div>
        <span class="profil-szoveg">
          <span id="header-user-name" class="profil-nev"></span>
          <span id="header-group-name" class="profil-csoport"></span>
        </span>
      </button>
    `;
    const emoji = localStorage.getItem('goats_group_emoji');
    const sign = emoji || (state.group?.group_name || state.displayName || '🐐').charAt(0).toUpperCase();
    headerContainer.querySelector('#header-user-avatar').textContent = sign;
    // a nevek felhasználói adatok: textContent-tel, nem HTML-ként
    headerContainer.querySelector('#header-user-name').textContent = state.displayName || '';
    headerContainer.querySelector('#header-group-name').textContent = state.group?.group_name || '';
  }

  // Ahol van menü (.jobb-kontenet), ott a profil a fejléc sorába kerül; ahol nincs (pl. a belépési oldal),
  // ott a régi helyén marad, a jobb felső sarokban
  const oldalsav = document.querySelector('.jobb-kontenet');
  if (oldalsav) {
    headerContainer.classList.add('sav-profil');
    oldalsav.prepend(headerContainer);
    profilFejlecbe(headerContainer);
  } else {
    document.body.appendChild(headerContainer);
  }

  document.body.insertAdjacentHTML('beforeend', MODALOK.join('\n'));
}
