// Főoldal: a "Kezdő lépések" kártya (js/segedek/kezdo-lepesek.js). Csak csoporttagnak, és csak ha be van
// kapcsolva (most csatlakozott / most hozott létre csoportot). A kész lépések áthúzva, pipával.
import { ready, getState, onChange } from '../../hitelesites.js';
import { kezdoLepesek, kezdoLepesKesz, kezdoLepesekBezaras, LEPESEK } from '../../segedek/kezdo-lepesek.js';
import { meghivoMegosztasa } from '../../segedek/meghivo.js';

const kartya = document.getElementById('kezdo-lepesek');

function kirajzol() {
    if (!kartya) return;
    const adat = kezdoLepesek();
    const { group } = getState();
    kartya.hidden = !adat || !group;
    if (kartya.hidden) return;
    let keszDb = 0;
    LEPESEK.forEach(lepes => {
        const kesz = !!adat.kesz?.[lepes];
        if (kesz) keszDb++;
        kartya.querySelector(`[data-lepes="${lepes}"]`)?.classList.toggle('kesz', kesz);
    });
    const sav = document.getElementById('kezdo-sav');
    if (sav) {
        sav.max = LEPESEK.length;
        sav.value = keszDb;
    }
    const allas = document.getElementById('kezdo-allas');
    if (allas) allas.textContent = tr('n_of_m', '{n} / {m}', { n: keszDb, m: LEPESEK.length });
}

document.getElementById('kezdo-bezar')?.addEventListener('click', () => {
    kezdoLepesekBezaras();
    kirajzol();
});

document.getElementById('kezdo-meghivo')?.addEventListener('click', async () => {
    const { group } = getState();
    if (!group) return;
    const eredmeny = await meghivoMegosztasa(group.group_code, group.group_name);
    if (eredmeny === 'masolva') window.goatsAblak?.toast(tr('invite_link_copied', 'A meghívó link a vágólapra került.'), 'ok');
    if (eredmeny === 'hiba') window.goatsAblak?.toast(tr('err_copy', 'A másolás nem sikerült, jelöld ki kézzel.'), 'hiba');
    if (eredmeny === 'masolva' || eredmeny === 'megosztva') kezdoLepesKesz('meghivo');
});

window.addEventListener('goats:kezdo-lepesek', kirajzol);
onChange(kirajzol);
ready.then(kirajzol);
