// Tartozások – adatréteg: minden Supabase-művelet itt van, a felülethez nem nyúl (a tartozasok.js és az
// egyenlítés-modul, a tartozasok-egyenlites.js is innen hív). Hiba esetén a hibaVan naplóz; a
// visszatérési érték mondja meg a hívónak, mi történt (ahol a felület kiírja az üzenetet, ott magát a hibát).
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';

// A nyitott tételek az adataikkal, a legújabb elöl: [{ id, ados_id, hitelezo_id, nyitott, eredeti, miert,
// felvetel_ideje, felvette_id, kiadas: { teljes_osszeg, resztvevok_szama } | null }]; hibánál undefined.
// Az állapot (mennyi nyitott) nézetből jön, a leírás és a közös költség külön lekérdezésből.
async function nyitottTetelek(groupId) {
    const { data: allapotok, error } = await client
        .schema('penz').from('tartozasok_allapota')
        .select('id, kiadas_id, ados_id, hitelezo_id, eredeti_osszeg, nyitott_osszeg')
        .eq('csoport_id', groupId)
        .eq('rendezve', false);
    if (hibaVan(error, 'a nyitott tételek betöltésekor')) return undefined;
    // a párosítatlan régi sorok külön listában vannak (legacy)
    const nyitottak = allapotok.filter(a => a.ados_id && a.hitelezo_id && Number(a.nyitott_osszeg) > 0);
    if (!nyitottak.length) return [];

    const kiadasIdk = [...new Set(nyitottak.map(a => a.kiadas_id).filter(Boolean))];
    const [tetelRes, kiadasRes] = await Promise.all([
        client.schema('penz').from('tartozasok')
            .select('id, miert:leiras, felvetel_ideje:letrehozva, felvette_id:letrehozo_id').in('id', nyitottak.map(a => a.id)),
        kiadasIdk.length
            ? client.schema('penz').from('kiadasok').select('id, teljes_osszeg, resztvevok_szama').in('id', kiadasIdk)
            : Promise.resolve({ data: [], error: null }),
    ]);
    if (hibaVan(tetelRes.error, 'a tételek leírásának betöltésekor')) return undefined;
    hibaVan(kiadasRes.error, 'a közös költségek betöltésekor');
    const leirasok = new Map(tetelRes.data.map(t => [t.id, t]));
    const kiadasok = new Map((kiadasRes.data || []).map(k => [k.id, k]));
    return nyitottak.map(a => ({
        ...leirasok.get(a.id),
        id: a.id,
        ados_id: a.ados_id,
        hitelezo_id: a.hitelezo_id,
        nyitott: Number(a.nyitott_osszeg),
        eredeti: Number(a.eredeti_osszeg),
        kiadas: kiadasok.get(a.kiadas_id) || null,
    })).sort((a, b) => new Date(b.felvetel_ideje || 0) - new Date(a.felvetel_ideje || 0));
}

// Az oldal minden adata: { osszesites (ki kinek mennyivel tartozik, RPC), tetelek (nyitott tételek), legacy (régi,
// azonosító nélküli tételek), egyenlitesek (az utolsó kifizetések és beszámítások), szinek }.
// Ha az összesítés vagy a tételek nem jöttek le, undefined (marad, ami a képernyőn van).
export async function tartozasokLekerese(groupId) {
    if (!groupId) return undefined;
    const [osszesites, tetelek, legacyRes, egyenlitesRes, szinek] = await Promise.all([
        osszesitesLekerese(),
        nyitottTetelek(groupId),
        client
            .schema('penz').from('tartozasok')
            .select('id, miert:leiras, mennyiert:osszeg, ados_id, hitelezo_id')
            .eq('csoport_id', groupId)
            .or('ados_id.is.null,hitelezo_id.is.null')
            .order('id', { ascending: false }),
        client
            .schema('penz').from('egyenlitesek')
            .select('id, fel_a, fel_b, osszeg, tipus, letrehozta:letrehozo_id, letrehozva')
            .eq('csoport_id', groupId)
            .not('visszavonva', 'is', true)
            .order('letrehozva', { ascending: false })
            .limit(15),
        // a tagok saját színe (a Tabellával közös, goatgame_szinek); a monogramok ezt használják
        tagSzinekLekerese(groupId),
    ]);
    if (!osszesites || !tetelek) return undefined;
    hibaVan(legacyRes.error, 'a régi tartozások betöltésekor');
    hibaVan(egyenlitesRes.error, 'az egyenlítések betöltésekor');
    return { osszesites, tetelek, legacy: legacyRes.data || [], egyenlitesek: egyenlitesRes.data || [], szinek };
}

// Csak az összesítés (ki kinek mennyivel tartozik) (a Kezdőlap egyenleg-kártyája is ezt hívja); hibánál undefined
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
        .schema('penz').from('tartozasok')
        .delete()
        .eq('id', id)
        .eq('csoport_id', groupId);
    return !hibaVan(error, 'a tartozás törlésekor');
}

// Egy adós–hitelező pár tételei és az egyenlítési előzményeik: { tetelek, elozmenyek }; hibánál undefined
export async function reszletekLekerese(adosId, hitelezoId) {
    const [reszletekRes, elozmenyekRes] = await Promise.all([
        client.rpc('tartozas_reszletek', { p_a: adosId, p_b: hitelezoId }),
        client
            .schema('penz').from('egyenlitesek')
            .select('id, fel_a, fel_b, osszeg, tipus, letrehozta:letrehozo_id, letrehozva, visszavonva')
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

