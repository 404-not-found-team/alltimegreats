// Profil oldal: a fejléc (név, e-mail, csoport), a Név sor, a csatlakozás, a kijelentkezés és a fiók törlése.
import { getState, onChange, signOut, deleteMyAccount, callRpc } from '../../hitelesites.js';
import { torolCsoportKepei } from '../../segedek/csoport-kepek.js';
import { updateMyDisplayName } from '../../admin-muveletek.js';
import { debounce } from '../../segedek/keslelteto.js';
import { fokuszAllit } from '../../segedek/modal-fokusz.js';
import { leiratkozas } from '../../settings/ertesitesek.js';
import { profilkepRa, sajatProfilkepUrl } from '../../segedek/profilkep.js';
import { ut } from '../../segedek/utvonal.js';

export function initFiok() {
  const get = id => document.getElementById(id);

  const STATUS_OSZTALY = { '#ef4444': 'status-hiba', '#10b981': 'status-ok', '#3b82f6': 'status-info' };
  const setStatus = (msg, color = '') => {
    const s = get('profile-details-status');
    if (s) { s.textContent = msg || ''; s.className = `pr-allapot ${STATUS_OSZTALY[color] || ''}`; }
  };
  const setNameStatus = (msg, color = '') => {
    const s = get('own-name-status');
    if (s) { s.textContent = msg || ''; s.className = `beall-mezo-allapot ${STATUS_OSZTALY[color] || ''}`; }
  };

  let utolsoMentettNev = null;
  function fill() {
    const s = getState();
    const nev = s.displayName || tr('no_name', 'Nincs név');
    get('pr-avatar').textContent = nev.charAt(0).toUpperCase();
    profilkepRa(get('pr-avatar'), sajatProfilkepUrl());
    get('pr-nev').textContent = nev;
    get('pr-nev-ertek').textContent = nev;
    get('pr-adatok').textContent = [s.user?.email, s.group?.group_name].filter(Boolean).join(' · ');

    // A saját név mezőt csak akkor írjuk felül, ha épp nem gépelünk bele (pl. egy másik fülön módosult)
    const ownName = get('own-name-input');
    if (ownName && document.activeElement !== ownName) {
      ownName.value = s.displayName || '';
      utolsoMentettNev = s.displayName || '';
    }
  }

  onChange(fill);
  fill();

  get('open-join-group-btn').addEventListener('click', () => {
    const ablak = get('auth-modal');
    ablak.hidden = false;
    fokuszAllit(ablak);
  });

  // Kijelentkezés
  get('logout-btn')?.addEventListener('click', async () => {
    if (!await goatsAblak.megerosites(tr('confirm_logout', 'Biztosan ki szeretnél jelentkezni?'), { gomb: tr('logout', 'Kijelentkezés') })) return;
    // az eszköz ne kapja tovább ennek a fióknak az értesítéseit (ha nem sikerül, a kijelentkezés akkor is megy)
    await leiratkozas().catch(err => console.error('Leiratkozási hiba:', err));
    await signOut();
    location.replace(ut('index.html')); // kijelentkezve a kezdőlapra
  });

  // Saját megjelenített név: automatikus mentés gépelés közben, nincs külön "Mentés" gomb.
  // Mentés előtt egy gyors (kb. 400 ms) kényelmi ellenőrzés fut az is_display_name_available
  // RPC-vel ("van-e már ilyen nevű tag a csoportomban?") — a valódi védelem a szerveren (trigger)
  // van, ez csak előre jelez, hogy ne kelljen a trigger hibájára (alert) várni.
  let ellenorzesSorszam = 0;
  async function mentNevet() {
    const input = get('own-name-input');
    if (!input) return;
    const nev = input.value.trim();
    if (nev === utolsoMentettNev) return;
    if (nev.length < 2 || nev.length > 30) {
      return setNameStatus(tr('err_name_2_30', 'A név 2–30 karakter legyen.'), '#ef4444');
    }

    const sajatSorszam = ++ellenorzesSorszam;
    setNameStatus(tr('checking', 'Ellenőrzés...'), '#3b82f6');
    try {
      const szabad = await callRpc('is_display_name_available', { p_name: nev });
      if (sajatSorszam !== ellenorzesSorszam) return; // közben újabb gépelés indult, ez elavult
      if (!szabad) {
        return setNameStatus(tr('err_name_taken', 'Ebben a csoportban már van ilyen nevű tag.'), '#ef4444');
      }
    } catch (err) {
      // Ha az ellenőrzés hibázik (pl. hálózat), a mentést a szerveri trigger úgyis védi
      console.warn('Névütközés-ellenőrzés sikertelen, mentés megkísérelve:', err);
    }
    if (sajatSorszam !== ellenorzesSorszam) return;

    setNameStatus(tr('saving', 'Mentés...'), '#3b82f6');
    const ok = await updateMyDisplayName(nev);
    if (sajatSorszam !== ellenorzesSorszam) return;
    if (ok) {
      utolsoMentettNev = nev;
      setNameStatus(tr('saved_check', 'Mentve ✓'), '#10b981');
    } else {
      setNameStatus(tr('err_save', 'A mentés nem sikerült.'), '#ef4444');
    }
  }
  const mentNevetKesleltetve = debounce(mentNevet, 400);
  get('own-name-input')?.addEventListener('input', () => {
    setNameStatus('');
    mentNevetKesleltetve();
  });
  get('own-name-input')?.addEventListener('blur', () => mentNevetKesleltetve.flush());

  // Fiók végleges törlése (Google Play követelmény: az appban is elérhető legyen)
  get('delete-account-btn')?.addEventListener('click', async () => {
    // a törlés gomb csak a megerősítő szó beírása után nyomható (js/segedek/ablakok.js)
    const megerositve = await goatsAblak.begepeloMegerosites({
      cim: tr('btn_delete_account', 'Fiók törlése'),
      szoveg: tr('confirm_delete_account', 'A fiókod végleg törlődik (profil, csoporttagság). Ha te vagy a csoport utolsó tagja, a csoport és adatai is törlődnek.\n\nA megerősítéshez írd be: {word}', { word: tr('delete_word', 'TÖRLÉS') }),
      szo: tr('delete_word', 'TÖRLÉS'),
      gomb: tr('btn_delete_account', 'Fiók törlése'),
    });
    if (!megerositve) return;

    setStatus(tr('deleting_account', 'Fiók törlése...'), '#3b82f6');
    try {
      // Utolsó tagként a csoport képei is törlődnek (a fiók törlése után már nincs jogunk)
      const { group, members } = getState();
      if (group && members.length === 1) {
        const hibak = await torolCsoportKepei(group.id, group.group_code);
        if (hibak.length) console.warn('Néhány kép nem törlődött a fiók törlésekor:', hibak);
      }
      await deleteMyAccount();
      goatsAblak.toast(tr('account_deleted', 'A fiókod törölve lett.'), 'ok');
      // a toast még látsszon az újratöltés előtt
      setTimeout(() => location.replace(ut('index.html')), 1500);
    } catch (err) {
      setStatus(err.message || tr('err_account_delete', 'A fiók törlése nem sikerült.'), '#ef4444');
    }
  });
}
