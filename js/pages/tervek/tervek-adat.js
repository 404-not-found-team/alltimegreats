import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

export async function tervekLekerese(groupId) {
    const { data, error } = await client
        .from('tervek')
        .select('*')
        .eq('group_id', groupId)
        .order('id', { ascending: false });

    if (hibaVan(error, 'betöltéskor')) return;

    return data || [];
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