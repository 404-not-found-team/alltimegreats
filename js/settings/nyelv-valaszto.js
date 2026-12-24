// Nyelvválasztó a Profil oldalon (szöveges fülek) + a választás szinkronizálása a fiókkal (fiok.profilok.nyelv).
// Maga a nyelvváltás a js/segedek/nyelv.js-ben van (window.goatsNyelv), ami minden oldalon fut.
// - Amíg senki nem választott, a nyelvet a készülék (böngésző/telefon) beállítása adja magától, és az
//   látszik kiválasztva; a fiókban ilyenkor nincs nyelv (null).
// - Egy fülre kattintva kézi választás lesz: helyben (localStorage) azonnal érvényes, és a fiókba is mentjük.
// - Ha ezen az eszközön még nem választottak, de a fiókban van választás (másik eszközről), az érvényes.
// - Ha itt kézzel választottak, és a fiókban más van, a helyi választás kerül a fiókba.

import { szovegFulek } from '../segedek/szoveg-fulek.js';
import { hibaVan } from '../supabase_hibakezeles.js';

const NYELVEK = [
    { id: 'hu', name: 'Magyar' },
    { id: 'en', name: 'English' },
    { id: 'de', name: 'Deutsch' },
];

const nyelv = () => window.goatsNyelv;
const kliens = () => window._supabase || null;

// getSession: helyi munkamenet, nem hív hálózatot (a getUser minden hívásnál a szerverhez fordul)
async function felhasznaloId() {
    const c = kliens();
    if (!c) return null;
    const { data } = await c.auth.getSession();
    return data?.session?.user?.id || null;
}

async function mentesFiokba(kod) {
    const userId = await felhasznaloId();
    if (!userId) return;
    const { error } = await kliens().schema('fiok').from('profilok').update({ nyelv: kod }).eq('id', userId);
    hibaVan(error, 'a nyelv fiókba mentésekor');
}

async function szinkronFiokkal() {
    const userId = await felhasznaloId();
    if (!userId) return;
    const { data, error } = await kliens().schema('fiok').from('profilok').select('language:nyelv').eq('id', userId).maybeSingle();
    if (hibaVan(error, 'a fiók nyelvének lekérdezésekor')) return;
    const fiokNyelve = NYELVEK.some(n => n.id === data?.language) ? data.language : null;
    if (nyelv()?.automatikus()) {
        // másik eszközön választott nyelv: ezen az eszközön is az legyen (újratölt, ha más)
        if (fiokNyelve && fiokNyelve !== nyelv().aktualis()) await nyelv().valt(fiokNyelve);
        return;
    }
    const helyi = nyelv()?.aktualis();
    if (helyi && fiokNyelve !== helyi) await mentesFiokba(helyi);
}

export function initLangPicker() {
    const doboz = document.getElementById('nyelv-kartyak');
    let kijelol = null;

    function jelol() {
        const aktualis = nyelv()?.aktualis() || 'hu';
        kijelol?.(aktualis);
        const ertek = document.getElementById('pr-nyelv-ertek');
        if (ertek) ertek.textContent = NYELVEK.find(n => n.id === aktualis)?.name || '';
    }

    async function valaszt(id) {
        // előbb a fiókba (a valt utána újratölti az oldalt, ha más a nyelv)
        await mentesFiokba(id);
        if (id === nyelv()?.aktualis()) {
            nyelv().valt(id, { ujratoltes: false }); // ugyanaz a nyelv, de mostantól kézi választás
            jelol();
        } else {
            await nyelv()?.valt(id);
        }
    }

    if (doboz) kijelol = szovegFulek(doboz, NYELVEK.map(({ id, name }) => ({ id, nev: name, lang: id })), valaszt);

    // a beillesztett ablakok is tartalmazhatnak fordítandó szöveget, és a választónak a mostani nyelvet kell mutatnia
    nyelv()?.alkalmaz();
    jelol();
    nyelv()?.onValtozas(jelol);

    szinkronFiokkal();
}
