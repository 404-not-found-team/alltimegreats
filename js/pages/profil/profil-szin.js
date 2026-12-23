// Profil oldal → Fiók → A színed: a saját színed a csoportban (goatgame_szinek, ugyanaz, mint a Tabelláé).
// A Tabellán és a Tartozásoknál ez a színed. Csak csoporttagnak látszik; választáskor azonnal ment.
import { getState } from '../../hitelesites.js';
import { client } from '../../supabase-client.js';
import { hibaVan } from '../../supabase_hibakezeles.js';
import { sajatSzinBeallit } from '../../settings/sajat-avatar.js';
import { SZINEK, szinPottyok, szinezes } from '../../segedek/szin-pottyok.js';

export function initSajatSzin(state) {
    const blokk = document.getElementById('sajat-szin-blokk');
    const doboz = document.getElementById('sajat-szin');
    const allapot = document.getElementById('sajat-szin-allapot');
    if (!blokk || !doboz) return;
    blokk.hidden = !state?.user || !state.group;
    if (blokk.hidden) return;

    const potty = document.getElementById('pr-szin-ertek');
    const mutat = (szin) => { szinezes(potty, szin); potty.hidden = false; };

    const pottyok = szinPottyok(doboz, {
        ertek: SZINEK[0],
        cimkeId: 'sajat-szin-cim',
        valtozas: async (szin) => {
            const { user, group } = getState();
            allapot.className = 'beall-mezo-allapot';
            allapot.textContent = tr('saving', 'Mentés...');
            const { error } = await client.from('goatgame_szinek')
                .upsert({ group_id: group.id, user_id: user.id, szin }, { onConflict: 'group_id,user_id' });
            const hiba = hibaVan(error, 'a szín mentésekor');
            allapot.textContent = hiba ? tr('err_save', 'A mentés nem sikerült.') : tr('saved_check', 'Mentve ✓');
            if (!hiba) { mutat(szin); sajatSzinBeallit(szin); }
            allapot.classList.add(hiba ? 'status-hiba' : 'status-ok');
        },
    });

    // a jelenlegi színed (ha még nincs, az első kész szín látszik kijelölve, de nem mentjük)
    client.from('goatgame_szinek').select('szin')
        .eq('group_id', state.group.id).eq('user_id', state.user.id).maybeSingle()
        .then(({ data }) => { if (data?.szin) { pottyok.beallit(data.szin); mutat(data.szin); } });
}
