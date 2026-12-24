// A saját kör (a menüsávban, a "Több" kártyán és a Profil oldalon: .sajat-avatar) színe: a saját színed ebben a
// csoportban (goatgame_szinek, amit az "Üdv a csoportban" ablakban vagy a Profil oldalon választottál).
// Az utoljára látottat a localStorage-ból azonnal kirakjuk, a frisset a háttérben kérjük le; ha nincs, marad a
// kiemelőszínű kör.
import { getState, onChange } from '../hitelesites.js';
import { client } from '../supabase-client.js';
import { profilkepRa, sajatProfilkepUrl } from '../segedek/profilkep.js';
import { szinezes } from '../segedek/szin-pottyok.js';

const kulcs = (group, user) => `goats_sajat_szin:${group.id}:${user.id}`;
let lekeres = null;

function szinez(szin) {
  document.querySelectorAll('.sajat-avatar').forEach(el => {
    if (szin) szinezes(el, szin);
    el.classList.toggle('sajat-szin', !!szin);
  });
}

// Új szín: minden saját körre rákerül, és megjegyezzük a következő megnyitásra
export function sajatSzinBeallit(szin) {
  const { group, user } = getState();
  if (!group || !user) return;
  try {
    if (szin) localStorage.setItem(kulcs(group, user), szin);
    else localStorage.removeItem(kulcs(group, user));
  } catch { /* nem kritikus */ }
  szinez(szin);
}

function frissites() {
  document.querySelectorAll('.sajat-avatar').forEach(el => profilkepRa(el, sajatProfilkepUrl()));
  const { group, user } = getState();
  if (!group || !user) { szinez(null); return; }
  let mentett = null;
  try { mentett = localStorage.getItem(kulcs(group, user)); } catch { /* nem kritikus */ }
  szinez(mentett);
  if (lekeres) return;
  lekeres = client.from('goatgame_szinek').select('szin').eq('group_id', group.id).eq('user_id', user.id).maybeSingle()
    .then(({ data, error }) => {
      const most = getState();
      if (!error && most.group?.id === group.id && most.user?.id === user.id) sajatSzinBeallit(data?.szin || null);
    })
    .finally(() => { lekeres = null; });
}

export function initSajatAvatar() {
  onChange(frissites);
  frissites();
}
