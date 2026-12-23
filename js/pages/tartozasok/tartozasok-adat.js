// Tartozások – adatréteg: minden Supabase-művelet itt van, a felülethez nem nyúl (a tartozasok.js és az
// egyenlítés-modul, a tartozasok-egyenlites.js is innen hív). Hiba esetén a hibaVan naplóz; a
// visszatérési érték mondja meg a hívónak, mi történt (ahol a felület kiírja az üzenetet, ott magát a hibát).
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

// Az összesítés (ki kinek mennyivel tartozik, RPC) és a régi, azonosító nélküli tételek:
// és a Legutóbbi tételek nyers sorai (az utolsó felvett tartozás-sorok és egyenlítések):
// { osszesites, legacy, legutobbi: { tetelek, egyenlitesek } }; ha az összesítés nem jött le, undefined
const LEGUTOBBI_SOROK = 40; // egy közös költség több sor (fejenként egy), ezért több kell, mint amennyi látszik
export async function tartozasokLekerese(groupId) {
    const [osszesitesRes, legacyRes, tetelRes, egyenlitesRes, szinRes] = await Promise.all([
        client.rpc('tartozas_osszesites', { p_group: null }),
        client
            .from('tartozasok')
            .select('*')
            .eq('group_id', groupId)
            .or('ados_id.is.null,hitelezo_id.is.null')
            .order('id', { ascending: false }),
        client
            .from('tartozasok')
            .select('id, miert, mennyiert, hitelezo_id, ados_id, felvette_id, felvetel_ideje, kiadas_id')
            .eq('group_id', groupId)
            .not('hitelezo_id', 'is', null)
            .order('felvetel_ideje', { ascending: false })
            .limit(LEGUTOBBI_SOROK),
        groupId
            ? client
                .from('tartozas_egyenlitesek')
                .select('id, fel_a, fel_b, osszeg, tipus, letrehozta, letrehozva')
                .eq('group_id', groupId)
                .not('visszavonva', 'is', true)
                .order('letrehozva', { ascending: false })
                .limit(15)
            : Promise.resolve({ data: [], error: null }),
        // a tagok saját színe (a Tabellával közös, goatgame_szinek); a monogramok ezt használják
        groupId
            ? client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId)
            : Promise.resolve({ data: [], error: null }),
    ]);
    if (hibaVan(osszesitesRes.error, 'az összesítés betöltésekor')) return undefined;
    hibaVan(szinRes.error, 'a tagok színeinek betöltésekor');
    hibaVan(legacyRes.error, 'a régi tartozások betöltésekor');
    hibaVan(tetelRes.error, 'a legutóbbi tételek betöltésekor');
    hibaVan(egyenlitesRes.error, 'az egyenlítések betöltésekor');
    return {
        osszesites: osszesitesRes.data || [],
        legacy: legacyRes.data || [],
        legutobbi: { tetelek: tetelRes.data || [], egyenlitesek: egyenlitesRes.data || [] },
        szinek: szinRes.data || [],
    };
}

// Csak az összesítés (ki kinek mennyivel tartozik) a főoldal egyenleg-kártyájának; hibánál undefined
export async function osszesitesLekerese() {
    const { data, error } = await client.rpc('tartozas_osszesites', { p_group: null });
    if (hibaVan(error, 'az összesítés betöltésekor')) return undefined;
    return data || [];
}

// A tagok saját színe a csoportban (goatgame_szinek, a Tabellával közös); hibánál üres
export async function tagSzinekLekerese(groupId) {
    const { data, error } = await client.from('goatgame_szinek').select('user_id, szin').eq('group_id', groupId);
    hibaVan(error, 'a tagok színeinek betöltésekor');
    return data || [];
}

// Egy közös költség (kiadás) és a fejenkénti tartozás-sorai egy RPC-hívásban (kiadas_felvetele):
// vagy minden bekerül, vagy semmi. sorok: [{ adosId, osszeg }].
// Visszaadja a hibát (sikernél null), mert a felület a hibakód alapján ír üzenetet.
export async function kiadasMentese({ groupId, leiras, hitelezoId, teljesOsszeg, resztvevokSzama, egyedi, sorok }) {
    const { error } = await client.rpc('kiadas_felvetele', {
        p_group: groupId,
        p_leiras: leiras,
        p_hitelezo: hitelezoId,
        p_teljes_osszeg: teljesOsszeg,
        p_resztvevok_szama: resztvevokSzama,
        p_egyedi: egyedi,
        p_sorok: sorok.map(s => ({ ados_id: s.adosId, osszeg: s.osszeg })),
    });
    hibaVan(error, 'a tartozás mentésekor');
    return error;
}

// Régi sorok leírásának végén "(10 920 Ft / 4 fő)" vagy "(3 000 Ft, egyedi összegek)" záradék állhat
// (a kiadasok tábla előtt így tárolódott a felosztás; a napi takarítás ezeket is átrendezi).
// Csak ezt a mintát vágjuk le, a felhasználó saját zárójelét ("Pizza (nagy)") nem.
const REGI_ZARADEK = /\s*\(\d[\d\s]* Ft(?: \/ \d+ fő|, egyedi összegek)\)\s*$/;
export const zaradekNelkul = (miert) => String(miert || '').replace(REGI_ZARADEK, '');

// true, ha sikerült
export async function tartozasTorlese(id, groupId) {
    const { error } = await client
        .from('tartozasok')
        .delete()
        .eq('id', id)
        .eq('group_id', groupId);
    return !hibaVan(error, 'a tartozás törlésekor');
}

// Egy adós–hitelező pár tételei és az egyenlítési előzményeik: { tetelek, elozmenyek }; hibánál undefined
export async function reszletekLekerese(adosId, hitelezoId) {
    const [reszletekRes, elozmenyekRes] = await Promise.all([
        client.rpc('tartozas_reszletek', { p_a: adosId, p_b: hitelezoId }),
        client
            .from('tartozas_egyenlitesek')
            .select('*')
            .or(`and(fel_a.eq.${adosId},fel_b.eq.${hitelezoId}),and(fel_a.eq.${hitelezoId},fel_b.eq.${adosId})`)
            .order('letrehozva', { ascending: false }),
    ]);
    if (hibaVan(reszletekRes.error || elozmenyekRes.error, 'a tartozás-részletek betöltésekor')) return undefined;
    return { tetelek: reszletekRes.data || [], elozmenyek: elozmenyekRes.data || [] };
}

// Kölcsönös tartozások beszámítása (RPC); visszaadja a hibát (sikernél null)
export async function tartozasokEgyenlitese(aId, bId) {
    const { error } = await client.rpc('tartozasok_egyenlitese', { p_a: aId, p_b: bId });
    hibaVan(error, 'az egyenlítéskor');
    return error;
}

// Egy tétel kifizetettnek jelölése (RPC): a nyitott része egy 'kifizetes' típusú egyenlítésként kerül
// az előzményekbe (az appból nem vonható vissza). Visszaadja a hibát (sikernél null).
export async function tartozasKifizetese(tartozasId) {
    const { error } = await client.rpc('tartozas_kifizetese', { p_tartozas: tartozasId });
    hibaVan(error, 'a kifizetés rögzítésekor');
    return error;
}

