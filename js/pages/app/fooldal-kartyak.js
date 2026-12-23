// Kezdőlap: az áttekintő kártya felső sora, a saját nettó egyenleged és azok köre, akikkel nyitott
// tartozásotok van; rábökve a Tartozások oldal nyílik. Csak csoporttagnak, és csak ha az oldal nincs
// kikapcsolva. Betöltéskor előbb az utoljára látott adat jelenik meg (js/segedek/adat-gyorsitotar.js),
// a friss a háttérben érkezik.
import { ready, getState, oldalEngedelyezett } from '../../hitelesites.js';
import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { szinOsztaly } from '../../segedek/szin-pottyok.js';
import { osszesitesLekerese, tagSzinekLekerese } from '../tartozasok/tartozasok-adat.js';
import { formatFt } from '../tartozasok/tartozasok-elosztas.js';

const KOROK = 4; // ennyi tag köre látszik, a többi "+N"

function kor(tag, szin) {
    const elem = document.createElement('span');
    elem.className = `fo-tag ${szin ? szinOsztaly(szin) : ''}`;
    elem.textContent = (tag || '?').trim().charAt(0).toUpperCase();
    return elem;
}

function egyenlegKirajzol({ osszesites, szinek }) {
    const { user, members = [] } = getState();
    const nev = (id) => members.find(m => m.user_id === id)?.display_name || tr('deleted_member', 'Törölt tag');
    const szinTar = new Map(szinek.map(s => [s.user_id, s.szin]));

    // tagonként az egyenlegünk: plusz, ha ő tartozik nekem
    const parok = new Map();
    let netto = 0;
    for (const s of osszesites) {
        const osszeg = Number(s.nyitott_osszeg);
        if (!(osszeg > 0)) continue;
        const [masik, elojel] = s.ados_id === user.id ? [s.hitelezo_id, -1] : s.hitelezo_id === user.id ? [s.ados_id, 1] : [];
        if (!masik) continue;
        parok.set(masik, (parok.get(masik) || 0) + elojel * osszeg);
        netto += elojel * osszeg;
    }

    const nettoElem = document.getElementById('fo-egyenleg-netto');
    nettoElem.textContent = (netto > 0 ? '+' : netto < 0 ? '−' : '') + formatFt(Math.abs(netto));
    nettoElem.classList.toggle('fo-plusz', netto > 0);
    nettoElem.classList.toggle('fo-minusz', netto < 0);

    // a nagyobb összegek elöl
    const tagok = [...parok].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([id]) => id);
    const elemek = tagok.slice(0, KOROK).map(id => kor(nev(id), szinTar.get(id)));
    if (tagok.length > KOROK) {
        const tobb = document.createElement('span');
        tobb.className = 'fo-tag-tobb';
        tobb.textContent = `+${tagok.length - KOROK}`;
        elemek.push(tobb);
    }
    const hely = document.getElementById('fo-egyenleg-tagok');
    hely.replaceChildren(...elemek);
    if (tagok.length) {
        hely.setAttribute('role', 'img');
        hely.setAttribute('aria-label', new Intl.ListFormat(goatsNyelv.locale(), { type: 'conjunction' }).format(tagok.map(nev)));
    }
}

async function indit() {
    const sor = document.getElementById('fo-egyenleg');
    if (!sor) return;
    await ready;
    const { user, group } = getState();
    if (!user || !group || !oldalEngedelyezett('tartozasok')) {
        sor.hidden = true;
        return;
    }
    let kesz = false;
    await betolt('fooldal_egyenleg_2', async () => {
        const [osszesites, szinek] = await Promise.all([osszesitesLekerese(), tagSzinekLekerese(group.id)]);
        return osszesites && { osszesites, szinek };
    }, (adat) => {
        kesz = true;
        egyenlegKirajzol(adat);
    });
    // nincs se tárolt, se friss adat (pl. nincs internet): ne maradjon ott a helytartó
    if (!kesz) document.getElementById('fo-egyenleg-netto').textContent = '–';
}

indit();
