// Csoport- és profilkezelés. Minden módosítás szerveroldali RPC-n megy,
// a jogosultságot az adatbázis ellenőrzi (nem a kliens).
// Visszatérés: true siker esetén; hiba esetén alert + false.
import { client } from './supabase-client.js';
import { callRpc, refresh, getState } from './hitelesites.js';

async function run(fn) {
  try {
    await fn();
    await refresh();
    return true;
  } catch (err) {
    goatsAblak.toast(tr('err_prefix', 'Hiba: {msg}', { msg: err.message || err }), 'hiba');
    return false;
  }
}

// 1. Saját becenév frissítése. A hossz 2–30 karakter (lásd FELADAT8 2. pont); a tényleges
// egyediség-védelem a fiok.profilok táblán lévő trigger, ez a hívás attól még elbukhat (ha ütközik).
export function updateMyDisplayName(newDisplayName) {
  const name = (newDisplayName || '').trim();
  if (name.length < 2 || name.length > 30) {
    goatsAblak.toast(tr('err_name_2_30', 'A név 2–30 karakter legyen.'), 'hiba');
    return Promise.resolve(false);
  }
  const userId = getState().user?.id;
  if (!userId) return Promise.resolve(false);

  return run(async () => {
    // Csak a nev és a nyelv oszlop írható (oszlopszintű jog), az RLS csak a saját sort engedi
    const { error } = await client.schema('fiok').from('profilok').update({ nev: name }).eq('id', userId);
    if (error) throw error;
  });
}

// 2. Tag eltávolítása (csoportadmin vagy developer)
export function removeMember(targetUserId, groupId) {
  return run(() => callRpc('remove_group_member', {
    target_user_id: targetUserId,
    group_id_input: groupId,
  }));
}

// 3. Admin jog átadása
export function transferOwnership(newAdminUserId, groupId) {
  return run(() => callRpc('transfer_group_ownership', {
    new_admin_user_id: newAdminUserId,
    group_id_input: groupId,
  }));
}

// 4. Csoport átnevezése (admin)
export function renameGroup(groupId, newName) {
  return run(() => callRpc('rename_group', {
    group_id_input: groupId,
    new_name: (newName || '').trim(),
  }));
}

// 5. Új csoportkód generálása (admin) – a régi kód azonnal érvénytelen
export async function regenerateGroupCode(groupId) {
  let code = null;
  const ok = await run(async () => {
    code = await callRpc('regenerate_group_code', { group_id_input: groupId });
  });
  return ok ? code : null;
}

// 6. Csoport törlése (admin vagy developer) – a megerősítést a hívó végzi
export function deleteCurrentGroup(groupId) {
  return run(() => callRpc('delete_group', { group_id_input: groupId }));
}