// Developer oldal – adatréteg: a developer fülek (kapcsolók, javaslatok, jelentések, kategóriák) összes
// Supabase-művelete. A felülethez nem nyúl. Hiba esetén a hibaVan naplóz; mivel a developer felület szinte
// mindenhol kiírja a hibaüzenetet vagy a hibakódot, a függvények egységesen { data, error }-t adnak vissza.
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';
import { torolCsoportKepei } from '../../segedek/csoport-kepek.js';

// Naplózás után a Supabase-válasz { data, error } része változatlanul
function eredmeny({ data, error }, muvelet) {
    hibaVan(error, muvelet);
    return { data, error };
}

// ---------- Globális kapcsolók (developer.js) ----------

// Mindig friss lekérdezés (nem a munkamenet-gyorsítótárból)
export async function kapcsolokLekerese() {
    return eredmeny(await client.schema('rendszer').from('kapcsolok').select('kulcs, ertek'), 'a kapcsolók betöltésekor');
}

export async function beallitasMentese(kulcs, ertek) {
    return eredmeny(await client.rpc('developer_beallitas_mentese', { kulcs_in: kulcs, ertek_in: ertek }), 'a beállítás mentésekor');
}

// ---------- Italjavaslatok és Hány napja-sablonok (developer-javaslatok.js) ----------

export async function italJavaslatokLekerese() {
    return eredmeny(await client.rpc('list_pending_drinks'), 'a javaslatok betöltésekor');
}

// A javasolt italok részletei az új táblákból (a developer a jóvá nem hagyottakat is látja):
// { italok, receptek } (hibánál üres tömbök)
export async function italJavaslatReszletei(azonositok) {
    const [italRes, receptRes] = await Promise.all([
        client.schema('ital').from('katalogus').select('id, kategoria_id, alkohol_fok, kiszereles, recept_mod').in('id', azonositok),
        client.schema('ital').from('osszetevok').select('ital_id, sorrend, nev, mennyiseg, egyseg').in('ital_id', azonositok).order('sorrend'),
    ]);
    hibaVan(italRes.error, 'a javaslatok részleteinek betöltésekor');
    hibaVan(receptRes.error, 'a javaslatok receptjeinek betöltésekor');
    return { italok: italRes.data || [], receptek: receptRes.data || [] };
}

// Jóváhagyás vagy elutasítás (rpc: 'approve_drink' / 'reject_drink' stb.)
export async function italJavaslatDontes(rpc, italId) {
    return eredmeny(await client.rpc(rpc, { drink_id: italId }), `a(z) ${rpc} hívásakor`);
}

// Jóváhagyás előtti javítás: a javasolt ital neve és márkája
export async function italSzerkesztese(id, valtozas) {
    return eredmeny(await client.schema('ital').from('katalogus').update(valtozas).eq('id', id), 'az ital mentésekor');
}

// A katalógus (jóváhagyott italok) és italonként a szavazatok / csoportok száma:
// { italok: { data, error }, hasznalat: Map(ital_id -> { szavazatok, csoportok }) }
export async function katalogusLekerese() {
    const [italok, hasznalat] = await Promise.all([
        client.schema('ital').from('katalogus').select('id, nev, marka, kategoria_id').eq('jovahagyva', true).order('nev').range(0, 1999),
        client.rpc('developer_ital_hasznalat'),
    ]);
    hibaVan(hasznalat.error, 'az italok használatának betöltésekor');
    return {
        italok: eredmeny(italok, 'a katalógus betöltésekor'),
        hasznalat: new Map((hasznalat.data || []).map(h => [h.ital_id, h])),
    };
}

// Jóváhagyott ital végleges törlése a szavazataival, receptjével és ranglista-helyeivel (developer_ital_torlese)
export async function italTorlese(id) {
    return eredmeny(await client.rpc('developer_ital_torlese', { drink_id: id }), 'az ital törlésekor');
}

// Sablononként hány számláló használja: Map(sablon_id -> szám)
export async function sablonHasznalat() {
    const { data, error } = await client.rpc('developer_hn_sablon_hasznalat');
    hibaVan(error, 'a sablonok használatának betöltésekor');
    return new Map((data || []).map(h => [h.sablon_id, h.szamlalok]));
}

// Jóváhagyott sablon törlése a belőle készült számlálókkal együtt (developer_hn_sablon_torlese)
export async function sablonTorlese(id) {
    return eredmeny(await client.rpc('developer_hn_sablon_torlese', { template_id: id }), 'a sablon törlésekor');
}

// { fuggo: { data, error }, jovahagyott: { data, error } }
export async function sablonokLekerese() {
    const [fuggo, jovahagyott] = await Promise.all([
        client.rpc('list_pending_hn_templates'),
        client.schema('hanynapja').from('sablonok').select('id, nev, nev_en, nev_de').eq('jovahagyva', true).order('nev'),
    ]);
    return {
        fuggo: eredmeny(fuggo, 'a sablonjavaslatok betöltésekor'),
        jovahagyott: eredmeny(jovahagyott, 'a jóváhagyott sablonok betöltésekor'),
    };
}

export async function sablonAtnevezese(id, nev) {
    return eredmeny(await client.schema('hanynapja').from('sablonok').update({ nev }).eq('id', id), 'a sablon átnevezésekor');
}

export async function sablonMentese(id, nev, nevEn, nevDe) {
    return eredmeny(await client.schema('hanynapja').from('sablonok')
        .update({ nev, nev_en: nevEn, nev_de: nevDe })
        .eq('id', id), 'a sablon mentésekor');
}

// Sablon jóváhagyása vagy elutasítása (rpc: 'approve_hn_template' / 'reject_hn_template')
export async function sablonDontes(rpc, parameterek) {
    return eredmeny(await client.rpc(rpc, parameterek), `a(z) ${rpc} hívásakor`);
}

// ---------- Jelentések (developer-jelentesek.js) ----------

export async function jelentesekLekerese(csakNyitott) {
    return eredmeny(await client.rpc('developer_jelentesek', { csak_nyitott: csakNyitott }), 'a jelentések betöltésekor');
}

// Aláírt (10 percig érvényes) link egy képhez; ha nem sikerül, null
export async function alairtLink(bucket, utvonal) {
    const { data } = await client.storage.from(bucket).createSignedUrl(utvonal, 600);
    return data?.signedUrl || null;
}

// A data a törlendő képfájl útvonala (ha kepTorlese)
export async function jelentesLezarasa(jelentesId, kepTorlese) {
    return eredmeny(await client.rpc('developer_jelentes_lezarasa', { jelentes_id: jelentesId, kep_torlese: kepTorlese }), 'a jelentés lezárásakor');
}

export async function kepfajlTorlese(bucket, utvonal) {
    return eredmeny(await client.storage.from(bucket).remove([utvonal]), 'a képfájl törlésekor');
}

// ---------- Italkategóriák (developer-kategoriak.js) ----------

// A kategóriák a közös window.italKategoriak tárba töltődnek (js/segedek/ital-kategoriak.js)
export async function kategoriakBetoltese() {
    await window.italKategoriak.betolt(client);
}

export async function italokLekerese() {
    return eredmeny(await client
        .schema('ital').from('katalogus')
        .select('id, marka, nev, kategoria_id, alkategoria_id, alkategoria_kezi, zero, jovahagyva')
        .order('nev', { ascending: true })
        .range(0, 1999), 'az italok betöltésekor');
}

// Két alkategória sorrendjének cseréje; true, ha mindkettő sikerült
export async function sorrendCsere(a, b) {
    const [r1, r2] = await Promise.all([
        client.schema('ital').from('kategoriak').update({ sorrend: b.sorrend }).eq('id', a.id),
        client.schema('ital').from('kategoriak').update({ sorrend: a.sorrend }).eq('id', b.id),
    ]);
    return !(hibaVan(r1.error, 'a sorrend mentésekor') | hibaVan(r2.error, 'a sorrend mentésekor'));
}

export async function alkategoriaModositasa(id, valtozas) {
    return eredmeny(await client.schema('ital').from('kategoriak').update(valtozas).eq('id', id), 'az alkategória mentésekor');
}

// A kézzel ide sorolt italok visszakerülnek a szabály szerinti besorolásra, utána törlődik az alkategória
export async function alkategoriaTorlese(id) {
    const vissza = eredmeny(await client
        .schema('ital').from('katalogus')
        .update({ alkategoria_kezi: false, alkategoria_id: null })
        .eq('alkategoria_id', id), 'az italok visszaállításakor');
    if (vissza.error) return vissza;
    return eredmeny(await client.schema('ital').from('kategoriak').delete().eq('id', id), 'az alkategória törlésekor');
}

export async function alkategoriaLetrehozasa(sor) {
    return eredmeny(await client.schema('ital').from('kategoriak').insert(sor), 'az alkategória létrehozásakor');
}

export async function italBesorolasMentese(id, valtozas) {
    return eredmeny(await client.schema('ital').from('katalogus').update(valtozas).eq('id', id), 'az ital besorolásának mentésekor');
}

// ---------- Statisztika (developer-statisztika.js) ----------

// Összesített statisztika egy jsonb-ben; napok: 7, 30 vagy null (az indulás óta, havi bontás)
export async function statisztikaLekerese(napok) {
    return eredmeny(await client.rpc('developer_statisztika', { napok_in: napok }), 'a statisztika betöltésekor');
}

// Egy csoport részletei (developer_csoport_statisztika RPC, csak developer)
export async function csoportStatisztika(groupId) {
    return eredmeny(await client.rpc('developer_csoport_statisztika', { group_id_in: groupId }), 'a csoport statisztikájának betöltésekor');
}

// Csoport törlése a Statisztika fülről (developer): előbb a képei a tárhelyről (a kepek_superdeveloper_torol
// szabály engedi), utána a csoport és minden adata a meglévő delete_group RPC-vel (developernek bármelyik
// csoportot engedi). { data, error, kepHibak }: a kép-hibák nem állítják meg a törlést.
export async function csoportTorlese(groupId) {
    const kepHibak = await torolCsoportKepei(groupId);
    const valasz = eredmeny(await client.rpc('delete_group', { group_id_input: groupId }), 'a csoport törlésekor');
    return { ...valasz, kepHibak };
}
