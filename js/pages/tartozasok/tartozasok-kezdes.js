// Tartozások: "Kezdjük el" útmutató, amíg a csoportban még nem volt tétel: 1. meghívás, 2. első tétel, 3. egyenlítés.
// Ha még egyedül vagy, a meghívás az aktív lépés (benne a gomb), különben az első tétel.
import { getState } from '../../hitelesites.js';
import { kezdoLepesKesz } from '../../segedek/kezdo-lepesek.js';
import { meghivoMegosztasa } from '../../segedek/meghivo.js';
import { aktualisTagok, elem } from './tartozasok-tagok.js';

const PIPA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"></path></svg>';

async function meghivas() {
    const { group } = getState();
    if (!group) return;
    const eredmeny = await meghivoMegosztasa(group.group_code, group.group_name);
    if (eredmeny === 'masolva') goatsAblak.toast(tr('invite_link_copied', 'A meghívó link a vágólapra került.'), 'ok');
    if (eredmeny === 'hiba') goatsAblak.toast(tr('err_copy', 'A másolás nem sikerült, jelöld ki kézzel.'), 'hiba');
    if (eredmeny === 'masolva' || eredmeny === 'megosztva') kezdoLepesKesz('meghivo');
}

// allapot: 'kesz' | 'aktiv' | 'var'; a gomb csak az aktív lépésen látszik
function lepes(szam, allapot, cim, leiras, gombFelirat, katt) {
    const sor = elem('li', `kezdes-lepes ${allapot}`);
    if (allapot === 'aktiv') sor.setAttribute('aria-current', 'step');
    const jel = elem('span', allapot === 'kesz' ? 'pipa-jel' : 'kezdes-szam', allapot === 'kesz' ? '' : szam);
    if (allapot === 'kesz') jel.innerHTML = PIPA;
    const szoveg = elem('div', 'kezdes-szoveg');
    szoveg.append(elem('b', '', cim), elem('span', '', leiras));
    if (allapot === 'aktiv') {
        const gomb = elem('button', 'kezdes-gomb', gombFelirat);
        gomb.type = 'button';
        gomb.addEventListener('click', katt);
        szoveg.append(gomb);
    }
    sor.append(jel, szoveg);
    return sor;
}

export function rajzolKezdest(latszik) {
    document.getElementById('kezdes').hidden = !latszik;
    if (!latszik) return;
    const tagok = aktualisTagok().length;
    const egyedul = tagok <= 1;
    document.getElementById('kezdes-lepesek').replaceChildren(
        lepes(1, egyedul ? 'aktiv' : 'kesz', tr('start_invite', 'Hívd meg a barátaidat'),
            egyedul ? tr('start_alone', 'Még csak te vagy a csoportban.') : tr('start_members', '{n} tag van a csoportban.', { n: tagok }),
            tr('start_invite_btn', 'Meghívó link küldése'), meghivas),
        lepes(2, egyedul ? 'var' : 'aktiv', tr('start_item', 'Vedd fel az első tételt'), tr('start_item_text', 'Ki mit fizetett, kinek.'),
            tr('start_item_btn', '+ Első tétel'), () => window.nyisdUjTartozasModal()),
        lepes(3, 'var', tr('start_settle', 'Egyenlítsetek'), tr('start_settle_text', 'Mi megmondjuk, ki kinek mennyit.')));
}
