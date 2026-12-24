// Hibajelentés a natív appból (telefon rázása vagy Profil -> Hiba jelentése): emailt küld.
//
// - Csak bejelentkezett csoporttag küldhet. A nevet és a csoportot a szerver olvassa ki
//   a felhasználó JWT-jével (RLS), az app nem adhat meg mást.
// - A címzett a szerveren van rögzítve, így a function nem használható más címre küldésre.
// - Az adatbázisba és a tárhelyre semmi nem kerül: a leírás és a kép csak az emailben van meg.
// - Kell hozzá a RESEND_API_KEY titok. A Resend teszt feladója (onboarding@resend.dev) csak a
//   Resend-fiók saját címére küld, ezért a fiókot a CIMZETT címmel kell regisztrálni.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CIMZETT = 'hello@alltimegreats.me';
const FELADO = 'All-Time Greats <onboarding@resend.dev>';
const MAX_LEIRAS = 2000;
const MAX_KEP = 3_000_000; // base64 karakter, kb. 2,2 MB-os kép

function valasz(statusz: number, adat: Record<string, unknown>) {
    return new Response(JSON.stringify(adat), {
        status: statusz,
        headers: { 'Content-Type': 'application/json' },
    });
}

// Egysoros, rövid szöveg (a tárgyba is kerül, ezért sortörés nem maradhat benne)
function rovid(ertek: unknown, max: number): string {
    if (typeof ertek !== 'string') return '';
    return ertek.replace(/\s+/g, ' ').trim().slice(0, max);
}

function html(szoveg: string): string {
    return szoveg
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Csak JPEG mehet (a base64 alakja mindig /9j/-vel kezdődik)
function ervenyesKep(kep: unknown): kep is string {
    return typeof kep === 'string' && kep.length <= MAX_KEP && kep.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(kep);
}

Deno.serve(async (req) => {
    if (req.method !== 'POST') return valasz(405, { hiba: 'metodus' });

    const auth = req.headers.get('Authorization');
    if (!auth) return valasz(401, { hiba: 'bejelentkezes' });

    let adat: Record<string, unknown>;
    try {
        adat = await req.json();
    } catch {
        return valasz(400, { hiba: 'ervenytelen' });
    }

    const leiras = typeof adat?.leiras === 'string' ? adat.leiras.trim().slice(0, MAX_LEIRAS) : '';
    if (!leiras) return valasz(400, { hiba: 'ures' });
    const kep = adat.kep ?? null; // null = a felhasználó kivette a képet
    if (kep !== null && !ervenyesKep(kep)) return valasz(400, { hiba: 'kep' });

    // Ki küldi, és melyik csoportból
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
        global: { headers: { Authorization: auth } },
        auth: { persistSession: false },
    });
    const { data: { user } } = await db.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
    if (!user) return valasz(401, { hiba: 'bejelentkezes' });

    const { data: tagsag } = await db.schema('csoport').from('tagok').select('group_id:csoport_id').eq('felhasznalo_id', user.id).limit(1).maybeSingle();
    if (!tagsag) return valasz(403, { hiba: 'nincs_csoport' });
    const [{ data: csoport }, { data: profil }] = await Promise.all([
        db.schema('csoport').from('csoportok').select('group_name:nev').eq('id', tagsag.group_id).maybeSingle(),
        db.schema('fiok').from('profilok').select('display_name:nev').eq('id', user.id).maybeSingle(),
    ]);

    const csoportNev = rovid(csoport?.group_name, 80) || 'ismeretlen csoport';
    const kepernyo = rovid(adat.kepernyo, 40) || 'ismeretlen képernyő';
    const sorok: [string, string][] = [
        ['Csoport', csoportNev],
        ['Ki küldte', rovid(profil?.display_name, 80) || 'ismeretlen'],
        ['Képernyő', kepernyo],
        ['App', rovid(adat.app_verzio, 40) || '?'],
        ['Telefon', rovid(adat.telefon, 80) || '?'],
        ['Mikor', new Date().toLocaleString('hu-HU', { timeZone: 'Europe/Budapest' })],
    ];

    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: FELADO,
            to: [CIMZETT],
            subject: `[ATG hiba] ${csoportNev} · ${kepernyo}`,
            text: `${leiras}\n\n${sorok.map(([cim, ertek]) => `${cim}: ${ertek}`).join('\n')}`,
            html:
                `<p style="font-size:16px;white-space:pre-wrap">${html(leiras)}</p>` +
                `<table cellpadding="4">${sorok.map(([cim, ertek]) => `<tr><td>${cim}</td><td><b>${html(ertek)}</b></td></tr>`).join('')}</table>` +
                (kep ? '<p><img src="cid:kepernyokep" width="320" alt="Képernyőkép"></p>' : ''),
            ...(kep
                ? { attachments: [{ filename: 'kepernyokep.jpg', content: kep, content_type: 'image/jpeg', content_id: 'kepernyokep' }] }
                : {}),
        }),
    });
    if (!res.ok) {
        // 429 = elfogyott a napi keret; a pontos ok a function naplójában
        console.error('Az email küldése nem sikerült:', res.status, await res.text());
        return valasz(res.status === 429 ? 429 : 502, { hiba: 'kuldes' });
    }
    return valasz(200, { ok: true });
});
