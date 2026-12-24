// Ranglista (italok tier-listája) – adatréteg: minden Supabase-művelet itt van, a felülethez nem nyúl.
// Kijelentkezve is működik (publikus katalógus): ilyenkor nincs csoport, a csoportos lekérések üresek.
// Hiba esetén a hibaVan naplóz; a visszatérési érték mondja meg a hívónak, mi történt.
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

const K = () => window.italKategoriak;

// az italok oszlopai, amiket a lista és a kártyák használnak (javasolta_id: az app neve, letrehozo_id: az oszlopé)
export const ITAL_MEZOK = 'id, marka, nev, kategoria_id, alkategoria_id, alkategoria_kezi, zero, alkohol_fok, kiszereles, recept_mod, jovahagyva, javasolta_id:letrehozo_id, kep_forma, kep_minta, kep_szin_1, kep_szin_2, kep_szin_3';

// Az oldal teljes adatcsomagja (minden lekérdezés párhuzamosan):
// { kategoriak, katalogus, osszetevok, ranglista, szavazatok, szinek }; ha a kategóriák vagy a
// katalógus nem jött le, undefined
export async function ranglistaLekerese(groupId = null) {
    const [kategoriak, katalogusRes, osszetevoRes, rangRes, szavazatRes, szinRes] = await Promise.all([
        K().lekeres(client).catch(err => ({ hiba: err })),
        client.schema('ital').from('katalogus')
            .select(ITAL_MEZOK)
            .order('nev', { ascending: true })
            .range(0, 1999),
        client.schema('ital').from('osszetevok')
            .select('ital_id, sorrend, nev, mennyiseg, egyseg')
            .order('sorrend', { ascending: true }),
        groupId
            ? client.schema('ital').from('csoport_szintek').select('ital_id, szint').eq('csoport_id', groupId)
            : Promise.resolve({ data: [], error: null }),
        // a csoport tagjainak személyes szavazatai (public.ital_szavazatok); a csoport eredménye
        // (ital.csoport_szintek) ezekből számolódik az adatbázisban (ital_csoport_szint)
        groupId
            ? client.from('ital_szavazatok').select('ital_id, user_id, tier').eq('group_id', groupId)
            : Promise.resolve({ data: [], error: null }),
        // a tagok saját színe (a Tabellával közös) a szavazók monogramjához
        groupId
            ? client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId)
            : Promise.resolve({ data: [], error: null }),
    ]);

    if (hibaVan(kategoriak.hiba, 'a kategóriák betöltésekor')) return undefined;
    if (hibaVan(katalogusRes.error, 'a katalógus betöltésekor')) return undefined;

    hibaVan(osszetevoRes.error, 'a receptek betöltésekor');
    hibaVan(rangRes.error, 'a ranglista betöltésekor');
    hibaVan(szavazatRes.error, 'a szavazatok betöltésekor');
    hibaVan(szinRes.error, 'a színek betöltésekor');

    return {
        kategoriak,
        katalogus: katalogusRes.data || [],
        osszetevok: osszetevoRes.data || [],
        ranglista: (rangRes.data || []).map(csoportHely),
        szavazatok: szavazatRes.data || [],
        szinek: szinRes.data || [],
    };
}

// Az adatbázis sora ({ ital_id, szint }) a felület formájára: { id: 'ital-12', kategoria: 'A' }
// (a felületen az 'ital-12' a kártya azonosítója, az adatbázisban már igazi hivatkozás van)
function csoportHely(sor) {
    return { id: `ital-${sor.ital_id}`, kategoria: sor.szint };
}

// A saját szavazat egy italra (S–D); a csoport szintjét az adatbázis számolja újra (trigger). true, ha sikerült
export async function szavazatMentese(groupId, italId, tier, userId) {
    const { error } = await client
        .from('ital_szavazatok')
        .upsert({ group_id: groupId, ital_id: italId, user_id: userId, tier, updated_at: new Date().toISOString() },
            { onConflict: 'group_id,ital_id,user_id' });
    return !hibaVan(error, 'a szavazat mentésekor');
}

// A saját szavazat visszavonása (az ital visszakerül a "Még nincs a listán" részbe, nálad)
export async function szavazatTorlese(groupId, italId, userId) {
    const { error } = await client
        .from('ital_szavazatok')
        .delete()
        .eq('group_id', groupId).eq('ital_id', italId).eq('user_id', userId);
    return !hibaVan(error, 'a szavazat törlésekor');
}

// Egy ital csoport-szintje szavazás után (null, ha senki nem szavaz rá); undefined hibánál
export async function csoportSzintLekerese(groupId, italId) {
    const { data, error } = await client
        .schema('ital').from('csoport_szintek').select('szint').eq('csoport_id', groupId).eq('ital_id', italId).maybeSingle();
    if (hibaVan(error, 'a csoport-szint betöltésekor')) return undefined;
    return data?.szint || null;
}

// Meglévő ital módosítása; { data: a frissített sor, error }
export async function italModositasa(italId, valtozas) {
    const { data, error } = await client.schema('ital').from('katalogus').update(valtozas).eq('id', italId).select(ITAL_MEZOK).single();
    hibaVan(error, 'az ital módosításakor');
    return { data, error };
}

// Új ital (jóváhagyásig nem látszik a közös katalógusban); { data: az új sor, error }
export async function ujItalMentese({ javasolta_id, ...ital }) {
    const { data, error } = await client.schema('ital').from('katalogus').insert([{ ...ital, letrehozo_id: javasolta_id }]).select(ITAL_MEZOK).single();
    hibaVan(error, 'az új ital mentésekor');
    return { data, error };
}

// Az ital receptjének cseréje: a régi hozzávalók törlése (nem blokkoló), majd az újak beszúrása.
// true, ha az új hozzávalók bekerültek (üres listánál is true).
export async function receptMentese(italId, hozzavalok, regiTorlese) {
    if (regiTorlese) {
        const { error: delError } = await client.schema('ital').from('osszetevok').delete().eq('ital_id', italId);
        hibaVan(delError, 'a régi hozzávalók törlésekor');
    }
    if (hozzavalok.length === 0) return true;
    const { error } = await client.schema('ital').from('osszetevok').insert(hozzavalok.map(h => ({ ...h, ital_id: italId })));
    return !hibaVan(error, 'a recept mentésekor');
}

// A főoldal "Rád vár" kártyájának: a csoport besorolt italai és a saját szavazataid.
// { besorolt: ['ital-12', ...], szavazott: [12, ...] }; hibánál undefined
export async function radVarAdatLekerese(groupId, userId) {
    const [rangRes, szavazatRes] = await Promise.all([
        client.schema('ital').from('csoport_szintek').select('ital_id').eq('csoport_id', groupId),
        client.from('ital_szavazatok').select('ital_id').eq('group_id', groupId).eq('user_id', userId),
    ]);
    if (hibaVan(rangRes.error, 'a ranglista betöltésekor') || hibaVan(szavazatRes.error, 'a szavazatok betöltésekor')) return undefined;
    return {
        besorolt: (rangRes.data || []).map(r => `ital-${r.ital_id}`).sort(),
        szavazott: (szavazatRes.data || []).map(r => r.ital_id).sort((a, b) => a - b),
    };
}
