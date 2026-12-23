import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

// A csoport tervei (a legújabb elöl) és a tagok saját színe a felvevők monogramjához
export async function tervekLekerese(groupId) {
    const [tervek, szinek] = await Promise.all([
        client.from('tervek')
            .select('id, text, completed, felvette_id, created_at')
            .eq('group_id', groupId)
            .order('id', { ascending: false }),
        client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId),
    ]);

    if (hibaVan(tervek.error, 'betöltéskor')) return;
    hibaVan(szinek.error, 'a színek betöltésekor');

    return { tervek: tervek.data || [], szinek: szinek.data || [] };
}

export async function tervHozzaadasa(groupId, szoveg) {
    const { error } = await client
        .from('tervek')
        .insert([{
            text: szoveg,
            completed: false,
            group_id: groupId
        }]);

    return !hibaVan(error, 'mentéskor');
}

export async function tervTorlese(id, groupId) {
    const { error } = await client
        .from('tervek')
        .delete()
        .eq('id', id)
        .eq('group_id', groupId);

    return !hibaVan(error, 'törléskor');
}

export async function tervAllapotMentese(id, groupId, kesz) {
    const { error } = await client
        .from('tervek')
        .update({ completed: kesz })
        .eq('id', id)
        .eq('group_id', groupId);

    return !hibaVan(error, 'frissítéskor');
}
