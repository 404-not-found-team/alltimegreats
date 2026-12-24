// GoatsGame – adatréteg: minden Supabase-művelet itt van, a felülethez nem nyúl.
// Táblák: tabella.jatekok (csoport játékai), tabella.meccsek (lejátszott meccsek, a játékhoz kötve),
// tabella.pontok (meccsenként és játékosonként egy pont), public.goatgame_szinek (játékosszínek csoportonként).
// A lekérdezés az oszlopokat az app megszokott mezőneveire fordítja (app neve:oszlop neve).
// Hiba esetén a hibaVan naplóz; mivel a felület a hibaüzenetet (error.message) is kiírja,
// a módosítások magát a hibát adják vissza (sikernél null), ahol új adat is jön, ott { data, error }-t.
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

// A teljes tábla: játékosszínek + játékok a meccseikkel és pontjaikkal.
// A nyers lekérdezési eredményt adja vissza (ezt tárolja a gyorsítótár is); hibánál undefined.
export async function tabellaLekerese(groupId) {
    const [szinRes, jatekRes] = await Promise.all([
        client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId),
        client.schema('tabella').from('jatekok')
            .select('id, nev, szin, created_at:letrehozva, goatgame_meccsek:meccsek(id, created_at:letrehozva, goatgame_pontok:pontok(user_id:felhasznalo_id, pont))')
            .eq('csoport_id', groupId)
            .order('letrehozva', { ascending: true }),
    ]);

    hibaVan(szinRes.error, 'a színek betöltésekor');
    if (hibaVan(jatekRes.error, 'a játékok betöltésekor')) return;
    return { szinek: szinRes.data || [], jatekok: jatekRes.data || [] };
}

// Az új játék sora is kell a hívónak (az id-ja), ezért az adatot és a hibát is visszaadja
export async function jatekFelvetele(groupId, nev, szin) {
    const { data, error } = await client
        .schema('tabella').from('jatekok')
        .insert({ csoport_id: groupId, nev, szin })
        .select('id, nev, szin')
        .single();
    hibaVan(error, 'a játék mentésekor');
    return { data, error };
}

// A meccs és a pontok egy tranzakcióban mentődnek (RPC), így nem maradhat félig mentett meccs.
// pontok: [{ user_id, pont }]; a data az új meccs azonosítója.
export async function meccsMentese(jatekId, pontok) {
    const { data, error } = await client.rpc('goatgame_meccs_mentese', { p_jatek_id: jatekId, p_pontok: pontok });
    hibaVan(error, 'a pontok mentésekor');
    return { data, error };
}

// Egy meccs pontjainak javítása (RPC, egy tranzakcióban): csak az elküldött játékosok pontja cserélődik,
// így a csoportból azóta kilépett tagok pontja megmarad. pontok: [{ user_id, pont }]
export async function meccsModositasa(meccsId, pontok) {
    const { error } = await client.rpc('goatgame_meccs_modositasa', { p_meccs_id: meccsId, p_pontok: pontok });
    hibaVan(error, 'a meccs módosításakor');
    return error;
}

export async function meccsTorlese(meccsId) {
    const { error } = await client.schema('tabella').from('meccsek').delete().eq('id', meccsId);
    hibaVan(error, 'a meccs törlésekor');
    return error;
}

// A meccsek és a pontok az adatbázisban kaszkádoltan törlődnek a játékkal együtt
export async function jatekTorlese(jatekId) {
    const { error } = await client.schema('tabella').from('jatekok').delete().eq('id', jatekId);
    hibaVan(error, 'a játék törlésekor');
    return error;
}
