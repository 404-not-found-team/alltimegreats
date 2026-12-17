import { getState, refresh, onChange, leaveGroup } from '../hitelesites.js';
import { torolCsoportKepei } from '../segedek/csoport-kepek.js';
import {
  removeMember, transferOwnership, renameGroup, regenerateGroupCode, deleteCurrentGroup,
} from '../admin-muveletek.js';
import { debounce } from '../segedek/keslelteto.js';
import { IKON } from './beallitasok-sablonok.js';
import { ut } from '../segedek/utvonal.js';
import { meghivoMegosztasa, meghivoLink } from '../segedek/meghivo.js';
import { kezdoLepesKesz } from '../segedek/kezdo-lepesek.js';
import { client } from '../supabase-client.js';
import { szinezes } from '../segedek/szin-pottyok.js';

// Csoport nélkül (kilépés, törlés után) a Főoldalra megyünk, ahol a beallitasok-modal.js azonnal
// megnyitja a csatlakozás / új csoport ablakot (a "már megkínáltuk" jelzőt ezért töröljük)
function csatlakozasraUgras() {
  try { sessionStorage.removeItem('goats_auth_prompted'); } catch { /* nem kritikus */ }
  location.replace(ut('app/'));
}

export function initGroupDetails() {
  const get = id => document.getElementById(id);

  const STATUS_OSZTALY = { '#ef4444': 'status-hiba', '#10b981': 'status-ok', '#3b82f6': 'status-info' };
  const setStatus = (msg, color = '') => {
    const s = get('group-details-status');
    if (s) { s.textContent = msg || ''; s.className = STATUS_OSZTALY[color] || ''; }
  };

  let utolsoMentettCsoportnev = null;

  // A profil-avatar színe: a felhasználó saját színe ebben a csoportban (goatgame_szinek, amit az
  // "Üdv a csoportban" ablakban vagy a Tabellán választott). Az utoljára látottat a localStorage-ból
  // azonnal kirakjuk, a frisset a háttérben kérjük le; ha nincs, marad a keretes kiemelőszínű kör.
  const SZIN_KULCS = 'goats_sajat_szin';
  let szinLekeres = null;
  const avatarSzinezes = (szin) => {
    ['group-avatar-badge', 'header-user-avatar'].forEach(id => {
      const el = get(id);
      if (!el) return;
      if (szin) szinezes(el, szin);
      el.classList.toggle('sajat-szin', !!szin);
    });
  };
  const sajatSzin = (group, user) => {
    const kulcs = `${SZIN_KULCS}:${group.id}:${user.id}`;
    let mentett = null;
    try { mentett = localStorage.getItem(kulcs); } catch { /* nem kritikus */ }
    avatarSzinezes(mentett);
    if (szinLekeres) return;
    szinLekeres = client.from('goatgame_szinek').select('szin').eq('group_id', group.id).eq('user_id', user.id).maybeSingle()
      .then(({ data, error }) => {
        if (error) return;
        const szin = data?.szin || null;
        try { if (szin) localStorage.setItem(kulcs, szin); else localStorage.removeItem(kulcs); } catch { /* nem kritikus */ }
        const most = getState();
        if (most.group?.id === group.id && most.user?.id === user.id) avatarSzinezes(szin);
      })
      .finally(() => { szinLekeres = null; });
  };

  const updateAvatars = () => {
    const { group, user, displayName } = getState();
    // a profil-avatar (fejléc és a profil menü) a felhasználó nevének első betűje, nem a csoporté
    const sign = (displayName || '?').charAt(0).toUpperCase();
    if (get('group-avatar-badge')) get('group-avatar-badge').textContent = sign;
    if (get('header-user-avatar')) get('header-user-avatar').textContent = sign;
    if (group && user) sajatSzin(group, user);
    else avatarSzinezes(null);
    if (get('header-group-name')) get('header-group-name').textContent = group?.group_name || '';
    if (get('profile-group-name')) get('profile-group-name').textContent = group?.group_name || '';
  };

  // Melyik tag ⋯ menüje van nyitva (egyszerre csak egy) – csak a régi, beágyazott menünél (Popover API nélkül)
  let nyitottMenu = null;

  // A ⋯ menü lebegő popoverként nyílik, minden fölött (top layer), a gomb alatt jobbra igazítva;
  // ha lent nincs hely, fölötte. Kívülre bökve, Esc-re vagy görgetéskor bezárul.
  // A helyét egy saját stíluslap adja (CSP: nincs style attribútum, mint a js/segedek/szin-osztaly.js).
  const vanPopover = typeof HTMLElement.prototype.togglePopover === 'function'
    && 'adoptedStyleSheets' in Document.prototype && typeof CSSStyleSheet === 'function';
  let helyLap = null;
  function popoverHelye(gomb, menu) {
    if (!helyLap) {
      helyLap = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, helyLap];
    }
    const r = gomb.getBoundingClientRect();
    const jobb = Math.max(8, window.innerWidth - r.right);
    helyLap.replaceSync(`.tag-popover:popover-open { top: ${Math.round(r.bottom + 6)}px; right: ${Math.round(jobb)}px; }`);
    const m = menu.getBoundingClientRect();
    if (m.bottom > window.innerHeight - 8 && r.top - 6 - m.height > 8) {
      helyLap.replaceSync(`.tag-popover:popover-open { bottom: ${Math.round(window.innerHeight - r.top + 6)}px; right: ${Math.round(jobb)}px; }`);
    }
  }
  const gorgetesreZar = () => document.querySelector('.tag-popover:popover-open')?.hidePopover();

  // Egy tag sora: monogram, név, admin jelvény; adminnak a többiek mellett ⋯ menü
  // (Admin jog átadása, Eltávolítás a csoportból)
  function memberRow(m, me, isAdmin) {
    const wrap = document.createElement('div');
    wrap.className = 'tag-blokk';
    const row = document.createElement('div');
    row.className = 'tag-sor';

    const kor = document.createElement('span');
    kor.className = 'tag-kor';
    kor.setAttribute('aria-hidden', 'true');
    kor.textContent = (m.display_name || '?').charAt(0).toUpperCase();

    const name = document.createElement('span');
    name.className = 'nyujt';
    name.textContent = m.display_name + (m.user_id === me ? ` (${tr('you', 'te')})` : '');
    row.append(kor, name);

    if (m.group_role === 'admin') {
      const badge = document.createElement('span');
      badge.className = 'admin-jel';
      badge.textContent = 'admin';
      row.appendChild(badge);
    }
    wrap.appendChild(row);

    if (isAdmin && m.user_id !== me) {
      const menuId = `tag-menu-${m.user_id}`;
      const pontok = document.createElement('button');
      pontok.type = 'button';
      pontok.className = 'beall-ikon-gomb lapos tag-menu-gomb';
      pontok.innerHTML = IKON.pontok;
      pontok.setAttribute('aria-label', tr('member_actions', 'Műveletek: {name}', { name: m.display_name }));
      pontok.setAttribute('aria-expanded', String(!vanPopover && nyitottMenu === m.user_id));
      pontok.setAttribute('aria-controls', menuId);
      row.appendChild(pontok);

      const menu = document.createElement('div');
      menu.id = menuId;
      menu.className = 'tag-menu';
      const atad = document.createElement('button');
      atad.type = 'button';
      atad.textContent = tr('transfer_admin', 'Admin jog átadása');
      const eltavolit = document.createElement('button');
      eltavolit.type = 'button';
      eltavolit.className = 'veszely';
      eltavolit.textContent = tr('remove_from_group', 'Eltávolítás a csoportból');
      menu.append(atad, eltavolit);
      wrap.appendChild(menu);

      if (vanPopover) {
        menu.popover = 'auto';
        menu.classList.add('tag-popover');
        // a gombra bökve a light dismiss már bezárta: ilyenkor ne nyíljon újra
        let epp = false;
        pontok.addEventListener('pointerdown', () => { epp = menu.matches(':popover-open'); });
        pontok.addEventListener('click', () => {
          if (epp || menu.matches(':popover-open')) { epp = false; menu.hidePopover(); return; }
          menu.showPopover();
          popoverHelye(pontok, menu);
          atad.focus();
        });
        menu.addEventListener('toggle', (e) => {
          const nyitva = e.newState === 'open';
          pontok.setAttribute('aria-expanded', String(nyitva));
          if (nyitva) window.addEventListener('scroll', gorgetesreZar, { capture: true, once: true });
          else window.removeEventListener('scroll', gorgetesreZar, { capture: true });
        });
        atad.addEventListener('click', () => { menu.hidePopover(); adminAtadas(m); });
        eltavolit.addEventListener('click', () => { menu.hidePopover(); tagEltavolitasa(m); });
      } else {
        menu.hidden = nyitottMenu !== m.user_id;
        pontok.addEventListener('click', () => {
          nyitottMenu = nyitottMenu === m.user_id ? null : m.user_id;
          renderTagok();
          if (nyitottMenu) document.getElementById(menuId)?.querySelector('button')?.focus();
        });
        atad.addEventListener('click', () => adminAtadas(m));
        eltavolit.addEventListener('click', () => tagEltavolitasa(m));
      }
    }
    return wrap;
  }

  function renderTagok() {
    const { group, groupRole, user, members } = getState();
    const isAdmin = groupRole === 'admin';
    if (nyitottMenu && !members.some(m => m.user_id === nyitottMenu)) nyitottMenu = null;
    const list = get('group-members-list');
    if (list && group) {
      list.replaceChildren(...members.map(m => memberRow(m, user?.id, isAdmin)));
    }
    const cim = get('tagok-cim');
    if (cim && group) cim.textContent = tr('members_n', 'Tagok · {n}', { n: members.length });
  }

  async function tagEltavolitasa(m) {
    const { group } = getState();
    if (!group) return;
    if (!await goatsAblak.megerosites(tr('confirm_remove_members', 'Eltávolítod a csoportból: {names}?', { names: m.display_name }), { gomb: tr('btn_remove', 'Eltávolítás'), veszely: true })) return;
    setStatus(tr('removing', 'Eltávolítás...'), '#3b82f6');
    const ok = await removeMember(m.user_id, group.id);
    nyitottMenu = null;
    setStatus(ok ? tr('member_removed', '{name} eltávolítva.', { name: m.display_name }) : tr('err_members_remove', '{n} tag eltávolítása nem sikerült.', { n: 1 }), ok ? '#10b981' : '#ef4444');
    renderTagok();
  }

  async function adminAtadas(m) {
    const { group } = getState();
    if (!group) return;
    if (!await goatsAblak.megerosites(tr('confirm_transfer_admin', 'Átadod az admin jogot neki: {name}? Utána te sima tag leszel.', { name: m.display_name }), { gomb: tr('btn_transfer', 'Átadás') })) return;
    setStatus(tr('saving', 'Mentés...'), '#3b82f6');
    const ok = await transferOwnership(m.user_id, group.id);
    nyitottMenu = null;
    setStatus(ok ? tr('admin_transferred', 'Az admin jog átadva.') : tr('err_transfer', 'Az átadás nem sikerült.'), ok ? '#10b981' : '#ef4444');
    renderTagok();
  }

  function render() {
    const { group, groupRole, members } = getState();
    const isAdmin = groupRole === 'admin';

    const noGroup = get('group-no-group');
    const content = get('group-content');
    if (noGroup) noGroup.hidden = !!group;
    if (content) content.hidden = !group;
    updateAvatars();
    if (!group) return;

    // Fejléc: név, "4 tag · te vagy az admin", ceruza (csak adminnak)
    get('csoport-fej-jel').textContent = localStorage.getItem('goats_group_emoji') || (group.group_name || '?').charAt(0).toUpperCase();
    get('csoport-fej-nev').textContent = group.group_name || '';
    get('csoport-fej-info').textContent = isAdmin
      ? tr('n_members_you_admin', '{n} tag · te vagy az admin', { n: members.length })
      : tr('n_members', '{n} tag', { n: members.length });
    get('csoport-atnevez-btn').hidden = !isAdmin;
    if (!isAdmin) get('csoport-atnevez').hidden = true;

    // A név mezőt csak akkor írjuk felül, ha épp nem gépelünk bele
    const nameInput = get('group-name-display');
    if (nameInput && document.activeElement !== nameInput) {
      nameInput.value = group.group_name || '';
      utolsoMentettCsoportnev = group.group_name || '';
    }

    // a kód alapból rejtve (szem gombbal mutatható)
    const codeInput = get('group-code-display');
    if (codeInput && codeInput.value !== group.group_code) { codeInput.value = group.group_code; codeInput.type = 'password'; kodGombAllapot(false); }

    get('regenerate-code-btn')?.toggleAttribute('hidden', !isAdmin);
    get('delete-group-btn')?.toggleAttribute('hidden', !isAdmin);
    renderTagok();
  }

  onChange(render);
  render();

  // Megnyitáskor friss adat a szerverről
  get('open-group-details-btn')?.addEventListener('click', async () => {
    setStatus('');
    nyitottMenu = null;
    get('csoport-atnevez').hidden = true;
    const kod = get('group-code-display');
    if (kod) { kod.type = 'password'; kodGombAllapot(false); }
    render();
    await refresh();
  });

  // A csoport képeinek törlése a csoport törlése/utolsó tag kilépése ELŐTT (utána már nincs jogunk)
  async function csoportKepeinekTorlese(group) {
    const hibak = await torolCsoportKepei(group.id, group.group_code);
    if (hibak.length) setStatus(tr('err_some_images_delete', 'Néhány kép törlése nem sikerült, de a művelet folytatódik.'), '#ef4444');
  }

  // Kód mutatása/elrejtése, másolása (a gombokban SVG ikon van, ezért closest-tel keressük a gombot)
  function kodGombAllapot(lathato) {
    const gomb = get('toggle-group-code-visibility');
    if (!gomb) return;
    gomb.innerHTML = lathato ? IKON.szemKi : IKON.szem;
    gomb.setAttribute('aria-label', lathato ? tr('hide_code', 'Kód elrejtése') : tr('show_code', 'Kód mutatása'));
    gomb.setAttribute('aria-pressed', String(lathato));
  }
  let masolasIdozito = null;
  // Meghívó küldése: telefonon megosztás (Messenger, WhatsApp...), máshol a link a vágólapra
  get('meghivo-kuldes-btn')?.addEventListener('click', async () => {
    const { group } = getState();
    if (!group) return;
    const eredmeny = await meghivoMegosztasa(group.group_code, group.group_name);
    if (eredmeny === 'masolva') setStatus(tr('invite_link_copied', 'A meghívó link a vágólapra került.'), '#10b981');
    if (eredmeny === 'hiba') setStatus(tr('err_copy', 'A másolás nem sikerült, jelöld ki kézzel.'), '#ef4444');
    if (eredmeny === 'masolva' || eredmeny === 'megosztva') kezdoLepesKesz('meghivo');
  });

  // QR-kód a meghívó linkkel: a könyvtár (QRCode, MIT licenc) csak az első kattintáskor töltődik be.
  // Fekete-fehér, fehér kerettel, hogy minden telefon kamerája beolvassa (sötét témában is).
  let qrKonyvtar = null;
  function qrBetoltese() {
    if (window.QRCode) return Promise.resolve(window.QRCode);
    if (!qrKonyvtar) {
      qrKonyvtar = new Promise((siker, hiba) => {
        const script = document.createElement('script');
        script.src = ut('js/kulso/qrcode-1.4.4.min.js');
        script.onload = () => (window.QRCode ? siker(window.QRCode) : hiba(new Error('QRCode hiányzik')));
        script.onerror = () => { qrKonyvtar = null; hiba(new Error('A QR-könyvtár nem töltődött be')); };
        document.head.append(script);
      });
    }
    return qrKonyvtar;
  }
  get('meghivo-qr-btn')?.addEventListener('click', async (e) => {
    const gomb = e.currentTarget;
    const doboz = get('meghivo-qr');
    const { group } = getState();
    if (!doboz || !group) return;
    if (!doboz.hidden) {
      doboz.hidden = true;
      gomb.setAttribute('aria-expanded', 'false');
      return;
    }
    try {
      const QRCode = await qrBetoltese();
      // mindig a mostani kódból, így új kód generálása után sem a régi link látszik
      const kep = get('meghivo-qr-kep');
      kep.src = await QRCode.toDataURL(meghivoLink(group.group_code), {
        width: 440, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' },
      });
      kep.alt = tr('invite_qr_alt', 'Meghívó QR-kód: {group}', { group: group.group_name || '' });
      doboz.hidden = false;
      gomb.setAttribute('aria-expanded', 'true');
    } catch (err) {
      console.error('QR-kód hiba:', err);
      setStatus(tr('err_qr', 'A QR-kód elkészítése nem sikerült.'), '#ef4444');
    }
  });
  document.addEventListener('click', async (e) => {
    if (e.target.closest?.('#toggle-group-code-visibility')) {
      const input = get('group-code-display');
      if (!input) return;
      const lathato = input.type === 'password';
      input.type = lathato ? 'text' : 'password';
      kodGombAllapot(lathato);
    }
    const masolGomb = e.target.closest?.('#copy-group-code-btn');
    if (masolGomb) {
      const code = getState().group?.group_code;
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        // rövid visszajelzés a gombon: pipa, majd vissza a másolás ikonra
        masolGomb.innerHTML = IKON.pipa;
        masolGomb.setAttribute('aria-label', tr('copied', 'Másolva'));
        clearTimeout(masolasIdozito);
        masolasIdozito = setTimeout(() => {
          masolGomb.innerHTML = IKON.masol;
          masolGomb.setAttribute('aria-label', tr('copy_code', 'Kód másolása'));
        }, 1500);
      } catch {
        setStatus(tr('err_copy', 'A másolás nem sikerült, jelöld ki kézzel.'), '#ef4444');
      }
    }
  });

  // Csoportnév: automatikus mentés gépelés közben, csak admin (a mező a többieknek readonly)
  const setNameStatus = (msg, color = '') => {
    const s = get('group-name-status');
    if (s) { s.textContent = msg || ''; s.className = `beall-mezo-allapot ${STATUS_OSZTALY[color] || ''}`; }
  };
  async function mentCsoportnevet() {
    const { group, groupRole } = getState();
    if (groupRole !== 'admin' || !group) return;
    const name = (get('group-name-display')?.value || '').trim();
    if (name === utolsoMentettCsoportnev) return;
    if (name.length < 2 || name.length > 40) {
      return setNameStatus(tr('err_name_2_40', 'A név 2–40 karakter legyen.'), '#ef4444');
    }
    setNameStatus(tr('saving', 'Mentés...'), '#3b82f6');
    const ok = await renameGroup(group.id, name);
    if (ok) {
      utolsoMentettCsoportnev = name;
      setNameStatus(tr('saved_check', 'Mentve ✓'), '#10b981');
    } else {
      setNameStatus(tr('err_save', 'A mentés nem sikerült.'), '#ef4444');
    }
  }
  const mentCsoportnevetKesleltetve = debounce(mentCsoportnevet, 800);
  get('group-name-display')?.addEventListener('input', () => {
    setNameStatus('');
    mentCsoportnevetKesleltetve();
  });
  get('group-name-display')?.addEventListener('blur', () => mentCsoportnevetKesleltetve.flush());
  // ceruza: az átnevező mező ki/be
  get('csoport-atnevez-btn')?.addEventListener('click', () => {
    const mezo = get('csoport-atnevez');
    mezo.hidden = !mezo.hidden;
    get('csoport-atnevez-btn').setAttribute('aria-expanded', String(!mezo.hidden));
    if (!mezo.hidden) get('group-name-display')?.focus();
  });

  // Új kód (admin)
  get('regenerate-code-btn')?.addEventListener('click', async () => {
    if (!await goatsAblak.megerosites(tr('confirm_new_code', 'Új csoportkódot generálsz. A régi kód és a vele küldött meghívó linkek azonnal érvénytelenek lesznek, a meglévő tagok bent maradnak. Aki ezután csatlakozna, annak az új kódot vagy egy új meghívót kell küldened. A csoport képei nem változnak. Folytatod?'), { gomb: tr('btn_new_code', 'Új kód') })) return;
    const code = await regenerateGroupCode(getState().group.id);
    if (code) setStatus(tr('new_group_code', 'Új csoportkód: {code}', { code }), '#10b981');
  });

  // Csoport törlése (admin) – a csoport nevét kell begépelni
  get('delete-group-btn')?.addEventListener('click', async () => {
    const { group } = getState();
    // a törlés gomb csak a csoport nevének beírása után nyomható (js/segedek/ablakok.js)
    const megerositve = await goatsAblak.begepeloMegerosites({
      cim: tr('delete_group', 'Csoport törlése'),
      szoveg: tr('confirm_delete_group', 'A csoport és MINDEN adata (tartozások, tervek, események...) véglegesen törlődik.\n\nA megerősítéshez írd be a csoport nevét: {name}', { name: group.group_name }),
      szo: group.group_name,
      gomb: tr('delete_group', 'Csoport törlése'),
    });
    if (!megerositve) return;
    await csoportKepeinekTorlese(group);
    const ok = await deleteCurrentGroup(group.id);
    if (ok) csatlakozasraUgras();
  });

  // Kilépés (mindenkinek, nem csak adminnak)
  get('leave-group-btn')?.addEventListener('click', async () => {
    if (!await goatsAblak.megerosites(tr('confirm_leave_group', 'Biztosan kilépsz a csoportból?'), { gomb: tr('btn_leave', 'Kilépés'), veszely: true })) return;
    try {
      const { group, members } = getState();
      if (members.length === 1) await csoportKepeinekTorlese(group);
      await leaveGroup();
      csatlakozasraUgras();
    } catch (err) {
      setStatus(err.message, '#ef4444');
    }
  });
}
