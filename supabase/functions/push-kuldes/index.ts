// Push-értesítések kiküldése. Adatbázis-triggerek hívják (pg_net), nem a kliens:
//   { "tipus": "tartozas" | "jelentes" | "ital" | "esemeny" | "hn_sablon" | "hanynapja", "idk": [<a sorok azonosítói>] }
// - Hitelesítés: az "x-push-titok" fejléc; a push_titok_ellenorzes() RPC veti össze a Vaultban tárolt
//   titokkal (csak a service role hívhatja). Ezért a függvény JWT-ellenőrzés nélkül fut (verify_jwt: false).
// - A részleteket (összeg, név, nyelv) a service role-lal maga kérdezi le az azonosítók alapján,
//   a hívó által küldött szövegben nem bízik.
// - Címzettek: tartozásnál az adós (ha nem ő maga vette fel); jelentésnél és jóváhagyásra váró italnál
//   a developerek (profiles.system_role = 'developer'); új naptáreseménynél a csoport tagjai, kivéve
//   aki felvette (esemenyek.felvette_id); Hány napja sablonnál függő javaslatkor a developerek, jóváhagyáskor
//   a javasló; Hány napja mérföldkőnél (1, 2, 4 hét, 2, 3, 6 hónap, majd évente; a napi pg_cron feladat jelzi) a számláló gazdája.
// - Nyelv (magyar, angol, német): profiles.language, ha üres, a feliratkozáskor rögzített eszköznyelv,
//   végül magyar.
// - A lejárt (404/410) feliratkozásokat törli.
// - A natív Android app tokenjeire (push_tokenek) Firebase Cloud Messaginggel (FCM HTTP v1) küld, "data" üzenetként.
// Titkos beállítások: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:...),
//   FCM_SERVICE_ACCOUNT (a Firebase service account JSON teljes tartalma; ha nincs, az FCM-küldés kimarad).
// Telepítés: supabase functions deploy push-kuldes --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { importPKCS8, SignJWT } from 'npm:jose@5.9.6';

type Nyelv = 'hu' | 'en' | 'de';
const NYELVEK: Nyelv[] = ['hu', 'en', 'de'];
const LOCALE: Record<Nyelv, string> = { hu: 'hu-HU', en: 'en-GB', de: 'de-DE' };
// a három nyelvű szövegek közül a címzett nyelvén lévő
const sz = (ny: Nyelv, hu: string, en: string, de: string) => (ny === 'hu' ? hu : ny === 'de' ? de : en);
type Uzenet = { cim: string; szoveg: string; url: string; tag: string };

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
});

webpush.setVapidDetails(
    Deno.env.get('VAPID_SUBJECT') || 'mailto:hello@alltimegreats.me',
    Deno.env.get('VAPID_PUBLIC_KEY')!,
    Deno.env.get('VAPID_PRIVATE_KEY')!,
);

const valasz = (statusz: number, adat: Record<string, unknown>) =>
    new Response(JSON.stringify(adat), { status: statusz, headers: { 'Content-Type': 'application/json' } });

// Magyar -nak/-nek rag (ugyanaz a szabály, mint a js/pages/tartozasok.js getNakNek-je)
const nakNek = (nev: string) => nev + (/[aáoóuú]/i.test(nev) ? 'nak' : 'nek');

const osszeg = (ertek: number, nyelv: Nyelv) =>
    `${new Intl.NumberFormat(LOCALE[nyelv], { maximumFractionDigits: 0 }).format(ertek)} Ft`;

// Régi sorok leírásának végén "(10 000 Ft / 4 fő)" vagy "(3 000 Ft, egyedi összegek)" záradék lehet: itt felesleges.
// Csak ezt a mintát vágjuk le, a felhasználó saját zárójelét nem (js/pages/tartozasok/tartozasok-adat.js).
const alapMiert = (miert: string) =>
    String(miert || '').replace(/\s*\(\d[\d\s]* Ft(?: \/ \d+ fő|, egyedi összegek)\)\s*$/, '');

const JELENTES_OK: Record<string, Record<Nyelv, string>> = {
    gyermekbiztonsag: { hu: 'gyermekbiztonság', en: 'child safety', de: 'Kinderschutz' },
    jogellenes: { hu: 'jogellenes tartalom', en: 'illegal content', de: 'illegaler Inhalt' },
    zaklatas: { hu: 'zaklatás', en: 'harassment', de: 'Belästigung' },
    egyeb: { hu: 'egyéb', en: 'other', de: 'Sonstiges' },
};

async function nevek(idk: string[]): Promise<Map<string, string>> {
    if (idk.length === 0) return new Map();
    const { data } = await admin.schema('fiok').from('profilok').select('id, display_name:nev').in('id', idk);
    return new Map((data || []).map(p => [p.id, p.display_name || '?']));
}

async function developerek(): Promise<string[]> {
    const { data } = await admin.schema('fiok').from('profilok').select('id').eq('rendszer_szerep', 'developer');
    return (data || []).map(p => p.id);
}

// Címzettenként egy üzenet-készítő függvény (nyelv -> üzenet)
type Kuldendo = { userId: string; uzenet: (nyelv: Nyelv) => Uzenet };

async function tartozasok(idk: number[]): Promise<Kuldendo[]> {
    const { data, error } = await admin.schema('penz').from('tartozasok')
        .select('id, miert:leiras, mennyiert:osszeg, hitelezo_id, ados_id, felvette_id:letrehozo_id').in('id', idk);
    if (error) throw error;
    const sorok = (data || []).filter(t => t.ados_id && t.ados_id !== t.felvette_id);
    const nevTar = await nevek([...new Set(sorok.map(t => t.hitelezo_id).filter(Boolean))]);
    return sorok.map(t => {
        const hitelezo = nevTar.get(t.hitelezo_id) || '?';
        const miert = alapMiert(t.miert);
        return {
            userId: t.ados_id,
            uzenet: (ny) => ({
                cim: sz(ny, 'Új tartozás', 'New debt', 'Neue Schuld'),
                szoveg: sz(ny,
                    `Tartozol ${nakNek(hitelezo)} ${osszeg(Number(t.mennyiert) || 0, ny)}-tal: ${miert}`,
                    `You owe ${hitelezo} ${osszeg(Number(t.mennyiert) || 0, ny)}: ${miert}`,
                    `Du schuldest ${hitelezo} ${osszeg(Number(t.mennyiert) || 0, ny)}: ${miert}`),
                url: 'oldalak/tartozasok.html',
                tag: `tartozas-${t.id}`,
            }),
        };
    });
}

async function jelentesek(idk: string[]): Promise<Kuldendo[]> {
    const { data, error } = await admin.schema('rendszer').from('jelentesek').select('id, ok, cel_tipus').in('id', idk);
    if (error) throw error;
    const cimzettek = await developerek();
    return (data || []).flatMap(j => cimzettek.map(userId => ({
        userId,
        uzenet: (ny: Nyelv) => ({
            cim: sz(ny, 'Új jelentés', 'New report', 'Neue Meldung'),
            szoveg: sz(ny,
                `Egy felhasználó jelentett egy ${j.cel_tipus === 'kep' ? 'képet' : 'tartalmat'} (${JELENTES_OK[j.ok]?.hu || j.ok}).`,
                `A user reported ${j.cel_tipus === 'kep' ? 'a picture' : 'some content'} (${JELENTES_OK[j.ok]?.en || j.ok}).`,
                `Ein Nutzer hat ${j.cel_tipus === 'kep' ? 'ein Bild' : 'einen Inhalt'} gemeldet (${JELENTES_OK[j.ok]?.de || j.ok}).`),
            url: 'developer/#jelentesek',
            tag: `jelentes-${j.id}`,
        }),
    })));
}

async function italok(idk: number[]): Promise<Kuldendo[]> {
    const { data, error } = await admin.schema('ital').from('katalogus').select('id, nev, jovahagyva, javasolta_id:letrehozo_id').in('id', idk);
    if (error) throw error;
    const varakozok = (data || []).filter(i => !i.jovahagyva);
    if (varakozok.length === 0) return [];
    const cimzettek = await developerek();
    return varakozok.flatMap(i => cimzettek.filter(id => id !== i.javasolta_id).map(userId => ({
        userId,
        uzenet: (ny: Nyelv) => ({
            cim: sz(ny, 'Jóváhagyásra váró ital', 'Drink awaiting approval', 'Getränk wartet auf Freigabe'),
            szoveg: sz(ny, `Új italjavaslat: ${i.nev}`, `New drink suggestion: ${i.nev}`, `Neuer Getränkevorschlag: ${i.nev}`),
            url: 'developer/#javaslatok',
            tag: `ital-${i.id}`,
        }),
    })));
}

// A sablon neve a címzett nyelvén (ha nincs fordítás, a magyar)
type SablonNev = { nev: string; nev_en: string | null; nev_de: string | null };
const sablonNev = (s: SablonNev, ny: Nyelv) => (ny === 'en' ? s.nev_en : ny === 'de' ? s.nev_de : null) || s.nev;

async function hnSablonok(idk: string[]): Promise<Kuldendo[]> {
    const { data, error } = await admin.schema('hanynapja').from('sablonok').select('id, nev, nev_en, nev_de, jovahagyva, javasolta_id:letrehozo_id').in('id', idk);
    if (error) throw error;
    const sorok = data || [];
    const fuggok = sorok.filter(s => !s.jovahagyva);
    const cimzettek = fuggok.length ? await developerek() : [];
    return [
        ...fuggok.flatMap(s => cimzettek.filter(id => id !== s.javasolta_id).map(userId => ({
            userId,
            uzenet: (ny: Nyelv) => ({
                cim: sz(ny, 'Jóváhagyásra váró sablon', 'Template awaiting approval', 'Vorlage wartet auf Freigabe'),
                szoveg: sz(ny, `Új Hány napja javaslat: ${s.nev}`, `New counter suggestion: ${s.nev}`, `Neuer Zähler-Vorschlag: ${s.nev}`),
                url: 'developer/#javaslatok',
                tag: `hn-sablon-${s.id}`,
            }),
        }))),
        ...sorok.filter(s => s.jovahagyva && s.javasolta_id).map(s => ({
            userId: s.javasolta_id as string,
            uzenet: (ny: Nyelv) => ({
                cim: sz(ny, 'Jóváhagyták a javaslatodat', 'Your suggestion was approved', 'Dein Vorschlag wurde freigegeben'),
                szoveg: sz(ny, `„${s.nev}” már mindenkinek elérhető.`, `"${sablonNev(s, ny)}" is now available to everyone.`, `„${sablonNev(s, ny)}“ ist jetzt für alle verfügbar.`),
                url: 'oldalak/hanynapja.html',
                tag: `hn-sablon-${s.id}`,
            }),
        })),
    ];
}

// Hány napja mérföldkövek (napban) és a feliratuk nyelvenként. A fix listán túl minden teljes év
// (365 többszöröse) is mérföldkő, a feliratát a merfoldkoFelirat() generálja. A napszámokat a DB
// hn_elert_merfoldko() függvénye adja; a kettőnek szinkronban kell lennie.
const MERFOLDKO: Record<number, { hu: string; en: string; de: string }> = {
    7: { hu: '1 hete', en: '1 week', de: '1 Woche' },
    14: { hu: '2 hete', en: '2 weeks', de: '2 Wochen' },
    28: { hu: '4 hete', en: '4 weeks', de: '4 Wochen' },
    60: { hu: '2 hónapja', en: '2 months', de: '2 Monaten' },
    90: { hu: '3 hónapja', en: '3 months', de: '3 Monaten' },
    180: { hu: 'fél éve', en: '6 months', de: '6 Monaten' },
};

// Egy elért mérföldkő (napszám) felirata a három nyelven, vagy null, ha az érték nem mérföldkő.
// A fix listán kívül minden teljes év (365 többszöröse) is mérföldkő: „N éve" / „N years" / „N Jahren".
function merfoldkoFelirat(nap: number): { hu: string; en: string; de: string } | null {
    if (MERFOLDKO[nap]) return MERFOLDKO[nap];
    if (nap > 0 && nap % 365 === 0) {
        const ev = nap / 365;
        return {
            hu: ev === 1 ? '1 éve' : `${ev} éve`,
            en: ev === 1 ? '1 year' : `${ev} years`,
            de: ev === 1 ? '1 Jahr' : `${ev} Jahren`,
        };
    }
    return null;
}

async function hanynapja(idk: string[]): Promise<Kuldendo[]> {
    const { data, error } = await admin.schema('hanynapja').from('szamlalok').select('id, user_id:felhasznalo_id, mit:nev, sablon_id, ertesitett_merfoldko').in('id', idk);
    if (error) throw error;
    const sorok = (data || []).filter(h => merfoldkoFelirat(h.ertesitett_merfoldko));
    // a sablonos számláló neve a címzett nyelvén
    const sablonIdk = [...new Set(sorok.map(h => h.sablon_id).filter(Boolean))];
    const { data: sablonSorok } = sablonIdk.length
        ? await admin.schema('hanynapja').from('sablonok').select('id, nev, nev_en, nev_de').in('id', sablonIdk)
        : { data: [] };
    const sablonTar = new Map((sablonSorok || []).map(s => [s.id, s]));
    return sorok.map(h => {
        const m = merfoldkoFelirat(h.ertesitett_merfoldko)!;
        const sablon = h.sablon_id ? sablonTar.get(h.sablon_id) : null;
        const nev = (ny: Nyelv) => (sablon ? sablonNev(sablon, ny) : h.mit);
        return {
            userId: h.user_id,
            uzenet: (ny: Nyelv) => ({
                cim: sz(ny, 'Szép sorozat!', 'Nice streak!', 'Starke Serie!'),
                szoveg: sz(ny, `${nev(ny)}: már ${m.hu} tart a sorozatod.`, `${nev(ny)}: your streak is ${m.en} long.`, `${nev(ny)}: deine Serie läuft seit ${m.de}.`),
                url: 'oldalak/hanynapja.html',
                tag: `hanynapja-${h.id}`,
            }),
        };
    });
}

// A naptár dátuma ("ÉÉÉÉ-HH-NN") olvasható formában, pl. "nov. 14., péntek" / "Fri, 14 Nov"
const datumSzoveg = (datum: string, nyelv: Nyelv) => {
    const d = new Date(`${datum}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return datum;
    return new Intl.DateTimeFormat(LOCALE[nyelv], {
        month: 'short', day: 'numeric', weekday: 'long', timeZone: 'UTC',
    }).format(d);
};

async function esemenyek(idk: string[]): Promise<Kuldendo[]> {
    const { data, error } = await admin.schema('program').from('esemenyek')
        .select('id, cim, datum:kezdo_datum, group_id:csoport_id, felvette_id:letrehozo_id').in('id', idk);
    if (error) throw error;
    const sorok = data || [];
    if (sorok.length === 0) return [];

    // csoport -> a csoport tagjai
    const csoportIdk = [...new Set(sorok.map(e => e.group_id).filter(Boolean))];
    const { data: tagsagok, error: tHiba } = csoportIdk.length
        ? await admin.schema('csoport').from('tagok').select('group_id:csoport_id, user_id:felhasznalo_id').in('csoport_id', csoportIdk)
        : { data: [], error: null };
    if (tHiba) throw tHiba;
    const csoportTagjai = new Map<string, string[]>();
    for (const t of tagsagok || []) {
        csoportTagjai.set(t.group_id, [...(csoportTagjai.get(t.group_id) || []), t.user_id]);
    }

    const nevTar = await nevek([...new Set(sorok.map(e => e.felvette_id).filter(Boolean))]);
    return sorok.flatMap(e => {
        const ki = e.felvette_id ? nevTar.get(e.felvette_id) : null;
        return (csoportTagjai.get(e.group_id) || []).filter(id => id !== e.felvette_id).map(userId => ({
            userId,
            uzenet: (ny: Nyelv) => ({
                cim: sz(ny, 'Új esemény', 'New event', 'Neuer Termin'),
                szoveg: sz(ny,
                    `${ki ? `${ki} felvette: ` : ''}${e.cim} – ${datumSzoveg(e.datum, ny)}`,
                    `${ki ? `${ki} added: ` : ''}${e.cim} – ${datumSzoveg(e.datum, ny)}`,
                    `${ki ? `${ki} hat hinzugefügt: ` : ''}${e.cim} – ${datumSzoveg(e.datum, ny)}`),
                url: 'oldalak/app.html',
                tag: `esemeny-${e.id}`,
            }),
        }));
    });
}

// --- FCM (natív Android app) ---
type FcmFiok = { project_id: string; client_email: string; private_key: string };
const fcmFiok: FcmFiok | null = (() => {
    try { return JSON.parse(Deno.env.get('FCM_SERVICE_ACCOUNT') || ''); } catch { return null; }
})();
let fcmHozzaferes: { ertek: string; lejar: number } | null = null;

// OAuth hozzáférési token a service accountból (1 óráig érvényes, addig újrahasználjuk)
async function fcmToken(): Promise<string | null> {
    if (!fcmFiok) return null;
    if (fcmHozzaferes && fcmHozzaferes.lejar > Date.now() + 60_000) return fcmHozzaferes.ertek;
    const kulcs = await importPKCS8(fcmFiok.private_key, 'RS256');
    const most = Math.floor(Date.now() / 1000);
    const jwt = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
        .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
        .setIssuer(fcmFiok.client_email)
        .setAudience('https://oauth2.googleapis.com/token')
        .setIssuedAt(most)
        .setExpirationTime(most + 3600)
        .sign(kulcs);
    const v = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
    });
    const adat = await v.json();
    if (!v.ok) { console.error('FCM hozzáférési hiba:', JSON.stringify(adat)); return null; }
    fcmHozzaferes = { ertek: adat.access_token, lejar: Date.now() + adat.expires_in * 1000 };
    return fcmHozzaferes.ertek;
}

// egy üzenet egy telefonra; 'lejart' = a token már nem érvényes (törölni kell)
async function fcmKuldes(token: string, u: Uzenet): Promise<'ok' | 'lejart' | 'hiba'> {
    const hozzaferes = await fcmToken();
    if (!hozzaferes || !fcmFiok) return 'hiba';
    const v = await fetch(`https://fcm.googleapis.com/v1/projects/${fcmFiok.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hozzaferes}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message: {
                token,
                data: { cim: u.cim, szoveg: u.szoveg, tag: u.tag, url: u.url },
                android: { priority: 'high', ttl: '86400s' },
            },
        }),
    });
    if (v.ok) return 'ok';
    const hiba = await v.json().catch(() => ({}));
    const kod = (hiba?.error?.details || []).map((d: { errorCode?: string }) => d.errorCode).find(Boolean);
    if (v.status === 404 || kod === 'UNREGISTERED') return 'lejart';
    console.error('FCM-küldési hiba:', v.status, JSON.stringify(hiba));
    return 'hiba';
}

async function kuldes(lista: Kuldendo[]) {
    const userIdk = [...new Set(lista.map(k => k.userId))];
    if (userIdk.length === 0) return { kuldve: 0, torolve: 0 };
    const [{ data: feliratkozasok }, { data: profilok }, { data: tokenek }] = await Promise.all([
        admin.from('push_feliratkozasok').select('id, user_id, endpoint, p256dh, auth, nyelv').in('user_id', userIdk),
        admin.schema('fiok').from('profilok').select('id, language:nyelv').in('id', userIdk),
        fcmFiok ? admin.from('push_tokenek').select('id, user_id, token, nyelv').in('user_id', userIdk) : Promise.resolve({ data: [] }),
    ]);
    const fiokNyelv = new Map((profilok || []).map(p => [p.id, p.language]));
    let kuldve = 0;
    const lejart: number[] = [];
    const sikeres: number[] = [];

    await Promise.all(lista.flatMap(k => (feliratkozasok || []).filter(f => f.user_id === k.userId).map(async f => {
        const nyelvKod = fiokNyelv.get(f.user_id) || f.nyelv;
        const ny: Nyelv = NYELVEK.includes(nyelvKod) ? nyelvKod : 'hu';
        try {
            await webpush.sendNotification(
                { endpoint: f.endpoint, keys: { p256dh: f.p256dh, auth: f.auth } },
                JSON.stringify(k.uzenet(ny)),
                { TTL: 60 * 60 * 24 },
            );
            kuldve++;
            sikeres.push(f.id);
        } catch (err) {
            const kod = (err as { statusCode?: number }).statusCode;
            if (kod === 404 || kod === 410) lejart.push(f.id);
            else console.error('Push-küldési hiba:', kod, (err as Error).message);
        }
    })));

    // natív app (FCM)
    const fcmLejart: number[] = [];
    const fcmSikeres: number[] = [];
    await Promise.all(lista.flatMap(k => (tokenek || []).filter(t => t.user_id === k.userId).map(async t => {
        const nyelvKod = fiokNyelv.get(t.user_id) || t.nyelv;
        const ny: Nyelv = NYELVEK.includes(nyelvKod) ? nyelvKod : 'hu';
        const eredmeny = await fcmKuldes(t.token, k.uzenet(ny));
        if (eredmeny === 'ok') { kuldve++; fcmSikeres.push(t.id); }
        else if (eredmeny === 'lejart') fcmLejart.push(t.id);
    })));
    if (fcmLejart.length) await admin.from('push_tokenek').delete().in('id', [...new Set(fcmLejart)]);
    if (fcmSikeres.length) {
        await admin.from('push_tokenek').update({ utoljara_hasznalva: new Date().toISOString() }).in('id', [...new Set(fcmSikeres)]);
    }

    if (lejart.length) await admin.from('push_feliratkozasok').delete().in('id', lejart);
    if (sikeres.length) {
        await admin.from('push_feliratkozasok').update({ utoljara_hasznalva: new Date().toISOString() }).in('id', [...new Set(sikeres)]);
    }
    return { kuldve, torolve: lejart.length + fcmLejart.length };
}

Deno.serve(async (req) => {
    if (req.method !== 'POST') return valasz(405, { hiba: 'csak POST' });

    const titok = req.headers.get('x-push-titok') || '';
    const { data: ervenyes, error: titokHiba } = await admin.rpc('push_titok_ellenorzes', { titok_in: titok });
    if (titokHiba || ervenyes !== true) return valasz(401, { hiba: 'jogosulatlan' });

    let adat: { tipus?: string; idk?: unknown[] };
    try { adat = await req.json(); } catch { return valasz(400, { hiba: 'hibás JSON' }); }
    const idk = Array.isArray(adat.idk) ? adat.idk.slice(0, 500) : [];
    if (idk.length === 0) return valasz(200, { kuldve: 0 });

    try {
        let lista: Kuldendo[];
        if (adat.tipus === 'tartozas') lista = await tartozasok(idk.map(Number).filter(Number.isFinite));
        else if (adat.tipus === 'jelentes') lista = await jelentesek(idk.map(String));
        else if (adat.tipus === 'ital') lista = await italok(idk.map(Number).filter(Number.isFinite));
        else if (adat.tipus === 'esemeny') lista = await esemenyek(idk.map(String).filter(Boolean));
        else if (adat.tipus === 'hn_sablon') lista = await hnSablonok(idk.map(String).filter(Boolean));
        else if (adat.tipus === 'hanynapja') lista = await hanynapja(idk.map(String).filter(Boolean));
        else return valasz(400, { hiba: 'ismeretlen típus' });
        return valasz(200, await kuldes(lista));
    } catch (err) {
        console.error('push-kuldes hiba:', err);
        return valasz(500, { hiba: 'belső hiba' });
    }
});
