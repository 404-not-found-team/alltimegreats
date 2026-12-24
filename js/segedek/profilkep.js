// Profilképek: a Google-fiók képe a név kezdőbetűjét mutató körökön (.tag-avatar, .fo-tag, .sajat-avatar).
// A kép a betű fölé kerül, ezért amíg nem tölt be (vagy ha nincs, vagy hibás), a betű látszik.
// Csak a Google képszerveréről töltünk; a no-referrer miatt a Google nem kapja meg, melyik oldalról kérjük.
import { getState, onChange } from '../hitelesites.js';

const ENGEDETT = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//;
const hibas = new Set(); // ami ezen az oldalon már nem töltött be, azt nem próbáljuk újra

export function profilkepRa(kor, url) {
    if (!kor) return;
    const regi = kor.querySelector('.profil-foto');
    const jo = url && ENGEDETT.test(url) && !hibas.has(url);
    if (jo && regi?.getAttribute('src') === url) return;
    regi?.remove();
    if (!jo) return;
    const kep = document.createElement('img');
    kep.className = 'profil-foto';
    kep.alt = '';
    kep.draggable = false;
    kep.referrerPolicy = 'no-referrer';
    kep.addEventListener('error', () => {
        hibas.add(url);
        kep.remove();
    });
    kep.src = url;
    kor.appendChild(kep);
}

// Egy csoporttag képe (a hitelesites.js tölti a taglistához); a sajátod csoport nélkül is megvan
export function profilkepUrl(userId) {
    const { user, members = [] } = getState();
    return members.find(m => m.user_id === userId)?.avatar_url
        || (user && userId === user.id ? user.user_metadata?.avatar_url : null)
        || null;
}

// Egy tag köre: a kép rákerül, és ha a címe csak később érkezik meg, akkor is
export function tagKepRa(kor, userId) {
    kor.dataset.profilTag = userId || '';
    profilkepRa(kor, profilkepUrl(userId));
}

onChange(() => {
    document.querySelectorAll('[data-profil-tag]').forEach(kor => profilkepRa(kor, profilkepUrl(kor.dataset.profilTag)));
});

export const sajatProfilkepUrl = () => profilkepUrl(getState().user?.id);
