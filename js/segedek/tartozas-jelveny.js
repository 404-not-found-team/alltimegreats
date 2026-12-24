// A menü Tartozások ikonján a szám: hány nyitott tételben te vagy az adós (mint a natív appban).
// Előbb az utoljára látott szám jelenik meg, a friss a háttérben érkezik; a Tartozások oldal egy
// módosítás után a "goats:tartozasok-valtoztak" eseménnyel kéri az újraszámolást. A nav-bar.js használja.
import { client } from '../supabase-client.js';
import { getState, oldalEngedelyezett } from '../hitelesites.js';
import { hibaVan } from '../supabase_hibakezeles.js';
import { betolt } from './adat-gyorsitotar.js';

async function nyitottTetelek(groupId, userId) {
    const { count, error } = await client.schema('penz').from('tartozasok_allapota')
        .select('id', { count: 'exact', head: true })
        .eq('csoport_id', groupId)
        .eq('ados_id', userId)
        .eq('rendezve', false);
    if (hibaVan(error, 'a nyitott tartozások számolásakor')) return undefined;
    return count ?? 0;
}

let kirajzolo = null;

function frissites(beallitas) {
    const { user, group } = getState();
    if (!user || !group || !oldalEngedelyezett('tartozasok')) return;
    betolt('tartozas_jelveny', () => nyitottTetelek(group.id, user.id), kirajzolo, beallitas);
}

export function tartozasJelveny(rajzol) {
    const elso = !kirajzolo;
    kirajzolo = rajzol;
    if (elso) window.addEventListener('goats:tartozasok-valtoztak', () => frissites({ taroltElobb: false }));
    frissites();
}
