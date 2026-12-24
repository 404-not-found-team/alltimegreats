// Hány napja: a saját számlálóid és a csoporttársak megosztott számlálói (hanynapja.szamlalok).
// Minden számlálót a csoport is lát (lathato_csoportnak = true, ez az alapérték); a jogosultságot
// az RLS dönti el: a sajátod módosítható, a csoporttársakéi csak olvashatók.
//
// Ez a vezérlő: összeköti az adatréteget (hanynapja-adat.js), a megjelenítést (hanynapja-megjelenites.js)
// és az Új számláló lapot (hanynapja-uj.js). Itt dől el, mi történik egy gombnyomásra.
import { ready, getState } from '../../hitelesites.js';
import {
    szamlalokLekerese, sablonokLekerese, szinekLekerese, sablonJavaslasa,
    szamlaloFelvetele, szamlaloUjrakezdese, szamlaloTorlese,
} from './hanynapja-adat.js';
import { kirajzolas, uzenet } from './hanynapja-megjelenites.js';
import { csipekFrissitese, ujAllapot, ujBekotese, ujZar } from './hanynapja-uj.js';
import { szinekBeallit } from '../tartozasok/tartozasok-tagok.js';
import { szamlaloNev, maiDatum, napokKozott, kulcs } from './hanynapja-seged.js';

// a választható sablonok: a jóváhagyottak + a saját függő javaslataid (az RLS csak ezeket adja vissza)
let sablonok = [];

const MUVELETEK = { ma: maCsinaltam, masikNap: ujrakezdes, torles, indul: otletInditasa };

async function betoltes() {
    const { group, user } = getState();
    if (!group) {
        document.getElementById('hn-uj-nyito').hidden = true;
        uzenet(tr('err_join_group_first', 'Előbb lépj be egy csoportba.'));
        return;
    }

    const [szamlalok, sablonSorok, szinek] = await Promise.all([
        szamlalokLekerese(group.id), sablonokLekerese(), szinekLekerese(group.id),
    ]);
    szinekBeallit(szinek);
    sablonok = sablonSorok;
    if (szamlalok === undefined) {
        uzenet(tr('err_operation', 'Hiba a művelet során.'));
        return;
    }
    csipekFrissitese(szamlalok.filter(h => h.user_id === user?.id), sablonok);
    kirajzolas(szamlalok, sablonok, MUVELETEK);
}

// ---------- Műveletek ----------

// Dátum nélkül "még sosem". Hibánál a kiírandó szöveget adja vissza, sikernél null-t.
async function szamlaloMentese(sablon, datum) {
    const hiba = await szamlaloFelvetele({
        mit: sablon.nev,
        sablon_id: sablon.id,
        utoljara: datum || null,
        soha: !datum,
        group_id: getState().group.id,
        lathato_csoportnak: true,
    });
    if (!hiba) return null;
    return hiba.code === '23505'
        ? tr('hn_err_exists', 'Már van ilyen számlálód.')
        : tr('err_saving', 'Nem sikerült menteni. Próbáld újra.');
}

// Az üres oldal egy ötletére bökve a számláló rögtön indul, mai kezdéssel
async function otletInditasa(sablon, gomb) {
    gomb.disabled = true;
    const hiba = await szamlaloMentese(sablon, maiDatum());
    gomb.disabled = false;
    if (hiba) goatsAblak.toast(hiba, 'hiba');
    else await betoltes();
}

async function felvetel({ sablonId, nev, datum }) {
    const { group } = getState();
    if (!group) return;
    if (datum > maiDatum()) {
        ujAllapot(tr('hn_err_future', 'A dátum nem lehet a jövőben.'), true);
        return;
    }
    ujAllapot(tr('saving', 'Mentés...'));

    // új javaslat: előbb a sablon (jóváhagyásig csak nálad látszik), aztán a számláló
    let sablon = sablonId
        ? sablonok.find(x => x.id === sablonId)
        : sablonok.find(x => [x.nev, x.nev_en, x.nev_de].some(n => n && kulcs(n) === kulcs(nev)));
    if (!sablon) {
        const { data, error } = await sablonJavaslasa(nev);
        if (error) {
            ujAllapot(error.code === '23505'
                ? tr('hn_err_suggested', 'Ezt már valaki javasolta, jóváhagyás után választhatod.')
                : tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'), true);
            return;
        }
        sablon = data;
        sablonok.push(data);
    }

    const hiba = await szamlaloMentese(sablon, datum);
    if (hiba) {
        ujAllapot(hiba, true);
        return;
    }
    ujZar();
    if (!sablon.jovahagyva) {
        goatsAblak.toast(tr('hn_suggestion_sent', 'Elküldve jóváhagyásra. A számlálód közben már megy.'), 'ok');
    }
    await betoltes();
}

// "Ma csináltam": rákérdez, mert a mostani sorozat ezzel véget ér
async function maCsinaltam(h) {
    const name = szamlaloNev(h, sablonok);
    const igen = h.soha
        ? await goatsAblak.megerosites(tr('hn_ask_now', 'A(z) „{name}” mától számol.', { name }),
            { cim: tr('hn_ask_now_title', 'Most csináltad?'), gomb: tr('hn_did_now', 'Most csináltam') })
        : await goatsAblak.megerosites(
            tr('hn_ask_restart', 'A(z) „{name}” számláló újraindul. A mostani {n} nap a rekordba kerül, ha az a leghosszabb.',
                { name, n: Math.max(0, napokKozott(h.utoljara, maiDatum())) }),
            { cim: tr('hn_ask_restart_title', 'Újrakezded?'), gomb: tr('hn_btn_restart', 'Újrakezdés') });
    if (igen) await ujrakezdes(h, maiDatum());
}

// A sorozat a megadott napon indul újra. Ha a dátum későbbi az eddigi kezdetnél, a közte eltelt napok a rekordba
// kerülnek, ha az a leghosszabb; ha korábbi, csak a kezdőnapot javítjuk. Soha-számlálónál nincs korábbi sorozat.
async function ujrakezdes(h, datum) {
    if (!datum || datum > maiDatum()) {
        goatsAblak.toast(tr('hn_err_future', 'A dátum nem lehet a jövőben.'), 'hiba');
        return;
    }
    const napok = h.soha ? 0 : Math.max(0, napokKozott(h.utoljara, datum));
    if (!await szamlaloUjrakezdese(h.id, datum, Math.max(h.rekord, napok))) {
        goatsAblak.toast(tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'), 'hiba');
        return;
    }
    await betoltes();
}

async function torles(h) {
    const szoveg = tr('hn_ask_delete', 'A(z) „{name}” számláló törlődik.', { name: szamlaloNev(h, sablonok) });
    if (!await goatsAblak.megerosites(szoveg, { cim: tr('hn_ask_delete_title', 'Biztosan törlöd?'), gomb: tr('delete', 'Törlés'), veszely: true })) return;
    if (!await szamlaloTorlese(h.id)) {
        goatsAblak.toast(tr('err_deleting', 'Nem sikerült törölni. Próbáld újra.'), 'hiba');
        return;
    }
    await betoltes();
}

await ready;
ujBekotese(felvetel);
await betoltes();
