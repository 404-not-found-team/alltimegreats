import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

// A csoport tervei (a legújabb elöl) és a tagok saját színe a felvevők monogramjához
export async function tervekLekerese(groupId) {
    const [tervek, szinek] = await Promise.all([
        client.schema('program').from('tervek')
            .select('id, text:szoveg, completed:kesz, felvette_id:letrehozo_id, created_at:letrehozva')
            .eq('csoport_id', groupId)
            .order('id', { ascending: false }),
        client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId),
    ]);

    if (hibaVan(tervek.error, 'betöltéskor')) return;
    hibaVan(szinek.error, 'a színek betöltésekor');

    return { tervek: tervek.data || [], szinek: szinek.data || [] };
}

export async function tervHozzaadasa(groupId, szoveg) {
    const { error } = await client
        .schema('program').from('tervek')
        .insert([{
            szoveg,
            kesz: false,
            csoport_id: groupId
        }]);

    return !hibaVan(error, 'mentéskor');
}

export async function tervTorlese(id, groupId) {
    const { error } = await client
        .schema('program').from('tervek')
        .delete()
        .eq('id', id)
        .eq('csoport_id', groupId);

    return !hibaVan(error, 'törléskor');
}

export async function tervAllapotMentese(id, groupId, kesz) {
    const { error } = await client
        .schema('program').from('tervek')
        .update({ kesz })
        .eq('id', id)
        .eq('csoport_id', groupId);

    return !hibaVan(error, 'frissítéskor');
}
