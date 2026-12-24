// Hány napja – adatréteg: minden Supabase-művelet itt van, a felülethez nem nyúl.
// Hiba esetén a hibaVan naplóz; a visszatérési érték mondja meg a hívónak, mi történt:
// - lekérések: a sorok tömbje (számlálóknál hibánál undefined)
// - ahol a hívónak a hibakód is kell (23505 = már létezik): maga a hiba (sikernél null)
// - a többi módosítás: true, ha sikerült
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

// Az adatbázis új oszlopneveit a lekérdezések az app megszokott mezőneveire fordítják (app neve:oszlop neve)
const SABLON_MEZOK = 'id, nev, nev_en, nev_de, jovahagyva, javasolta_id:letrehozo_id';

export async function szamlalokLekerese(groupId) {
    const { data, error } = await client.schema('hanynapja').from('szamlalok')
        .select('id, user_id:felhasznalo_id, mit:nev, utoljara:utolso_datum, rekord:rekord_nap, lathato_csoportnak, sablon_id, soha')
        .eq('csoport_id', groupId)
        .order('letrehozva', { ascending: false })
        .limit(50);
    if (hibaVan(error, 'a számlálók betöltésekor')) return;
    return data || [];
}

// a tagok színei a névbetűs körökhöz; hiba esetén az alapszínek maradnak
export async function szinekLekerese(groupId) {
    const { data, error } = await client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId);
    hibaVan(error, 'a színek betöltésekor');
    return data || [];
}

// a jóváhagyott sablonok + a saját függő javaslataid (az RLS csak ezeket adja vissza)
export async function sablonokLekerese() {
    const { data, error } = await client.schema('hanynapja').from('sablonok')
        .select(SABLON_MEZOK)
        .order('nev');
    hibaVan(error, 'a sablonok betöltésekor');
    return data || [];
}

// Új sablonjavaslat; az új sor is kell a hívónak, ezért az adatot és a hibát is visszaadja
export async function sablonJavaslasa(nev) {
    const { data, error } = await client.schema('hanynapja').from('sablonok')
        .insert({ nev })
        .select(SABLON_MEZOK)
        .single();
    hibaVan(error, 'a javaslat beküldésekor');
    return { data, error };
}

// { mit, utoljara, group_id } + a változatlan nevű mezők: sablon_id, soha, lathato_csoportnak
export async function szamlaloFelvetele({ mit, utoljara, group_id, ...tobbi }) {
    const { error } = await client.schema('hanynapja').from('szamlalok').insert({ nev: mit, utolso_datum: utoljara, csoport_id: group_id, ...tobbi });
    hibaVan(error, 'a számláló felvételekor');
    return error;
}

export async function szamlaloUjrakezdese(id, datum, rekord) {
    const { error } = await client.schema('hanynapja').from('szamlalok')
        .update({ utolso_datum: datum, rekord_nap: rekord, soha: false })
        .eq('id', id);
    return !hibaVan(error, 'az újrakezdéskor');
}

export async function szamlaloTorlese(id) {
    const { error } = await client.schema('hanynapja').from('szamlalok').delete().eq('id', id);
    return !hibaVan(error, 'a számláló törlésekor');
}

// A Kezdőlap számlálóihoz: csak a saját számlálóid (legfeljebb 12), a sablon nevével együtt
export async function sajatSzamlalokLekerese(groupId, userId) {
    const { data, error } = await client.schema('hanynapja').from('szamlalok')
        .select('id, mit:nev, utoljara:utolso_datum, rekord:rekord_nap, sablon:sablonok(nev, nev_en, nev_de)')
        .eq('csoport_id', groupId)
        .eq('felhasznalo_id', userId)
        .eq('soha', false)
        .order('letrehozva', { ascending: false })
        .limit(12);
    if (hibaVan(error, 'a főoldali számlálók betöltésekor')) return;
    return data || [];
}