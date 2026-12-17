// Főoldal: két rövid kártya. A Rád vár a képek alatt, az Egyenleg a Közelgő események alatt.
// - Rád vár: hány italt sorolt be már a csoport, amire te még nem szavaztál (a "Nem ittam"-okat és a ranglistán
//   a szűrőd által elrejtetteket nem számolva; ezeket a ranglista menti el, ranglista-nem-ittam.js).
//   Rákattintva a ranglista egyből a gyors értékeléssel nyílik (ranglista.html?ertekeles=1). 0-nál nem látszik.
// - Egyenleg: a saját nettó egyenleged és kinek tartozol / ki tartozik neked; rákattintva a Tartozások oldal.
// Mindkettő csak csoporttagnak, és csak ha az admin nem kapcsolta ki az oldalát. Betöltéskor előbb az
// utoljára látott adat jelenik meg (js/segedek/adat-gyorsitotar.js), a friss a háttérben érkezik.
import { ready, getState, oldalEngedelyezett } from '../../hitelesites.js';
import { betolt } from '../../segedek/adat-gyorsitotar.js';
import { ut } from '../../segedek/utvonal.js';
import { nakNek, tolTol } from '../../segedek/ragozas.js';
import { radVarAdatLekerese } from '../ranglista/ranglista-adat.js';
import { nemIttamLista, rejtettLista } from '../ranglista/ranglista-nem-ittam.js';
import { osszesitesLekerese } from '../tartozasok/tartozasok-adat.js';
import { formatFt } from '../tartozasok/tartozasok-elosztas.js';

const EGYENLEG_SOROK = 3; // ennyi pár látszik a kártyán, a többi a Tartozások oldalon

// ---------- Rád vár ----------

function radVarKirajzol(adat) {
    const kartya = document.getElementById('fo-rad-var');
    if (!kartya) return;
    const szavazott = new Set(adat.szavazott.map(id => `ital-${id}`));
    // amit kivettél (Nem ittam), és amit a ranglistán a szűrőd elrejt: ugyanannyi, mint a ranglista sávján
    const kihagyott = new Set([...nemIttamLista().map(id => `ital-${id}`), ...rejtettLista()]);
    const n = adat.besorolt.filter(id => !szavazott.has(id) && !kihagyott.has(id)).length;
    document.getElementById('fo-rad-var-cim').textContent = tr('waiting_for_you', '{n} ital vár rád', { n });
    kartya.href = ut('ranglista/?ertekeles=1');
    kartya.hidden = n === 0;
}

// ---------- Egyenleg ----------

function egyenlegKirajzol(osszesites) {
    const kartya = document.getElementById('fo-egyenleg');
    if (!kartya) return;
    const { user, members = [] } = getState();
    const nev = (id) => members.find(m => m.user_id === id)?.display_name || tr('deleted_member', 'Törölt tag');
    const nyitott = osszesites.filter(s => Number(s.nyitott_osszeg) > 0);
    const tartozom = nyitott.filter(s => s.ados_id === user.id);
    const nekem = nyitott.filter(s => s.hitelezo_id === user.id);
    const osszesen = (sorok) => sorok.reduce((a, s) => a + Number(s.nyitott_osszeg), 0);
    const netto = osszesen(nekem) - osszesen(tartozom);

    const nettoElem = document.getElementById('fo-egyenleg-netto');
    nettoElem.textContent = (netto > 0 ? '+' : netto < 0 ? '−' : '') + formatFt(Math.abs(netto));
    nettoElem.classList.toggle('fo-plusz', netto > 0);
    nettoElem.classList.toggle('fo-minusz', netto < 0);

    // "Ferinek és Ákostól", a nagyobb összegek elöl
    const sorok = [
        ...tartozom.map(s => ({ osszeg: Number(s.nyitott_osszeg), plusz: false, szoveg: nakNek(nev(s.hitelezo_id)) })),
        ...nekem.map(s => ({ osszeg: Number(s.nyitott_osszeg), plusz: true, szoveg: tolTol(nev(s.ados_id)) })),
    ].sort((a, b) => b.osszeg - a.osszeg);

    const lista = document.getElementById('fo-egyenleg-sorok');
    if (!sorok.length) {
        const ures = document.createElement('span');
        ures.className = 'fo-egyenleg-ures';
        ures.textContent = tr('home_balance_ok', 'Rendben vagy, senkinek nem tartozol.');
        lista.replaceChildren(ures);
    } else {
        const elemek = sorok.slice(0, EGYENLEG_SOROK).map(s => {
            const sor = document.createElement('span');
            sor.className = `fo-egyenleg-sor ${s.plusz ? 'fo-plusz' : 'fo-minusz'}`;
            // összeg nélkül, csak kitől / kinek (a szín mutatja az irányt, az összegek a Tartozások oldalon)
            sor.textContent = s.szoveg;
            return sor;
        });
        // "Zalántól és Ákostól" / "Zalántól, Ákostól és Feritől" (a nyelv szerinti felsorolás, Intl.ListFormat);
        // ha több van, a végén "…, Feritől és még 2" (a "és még" a fordításban van)
        const tobbDb = sorok.length - EGYENLEG_SOROK;
        let reszek;
        if (tobbDb > 0) {
            const tobb = document.createElement('span');
            tobb.className = 'fo-egyenleg-ures';
            tobb.textContent = tr('home_balance_more', 'és még {n}', { n: tobbDb });
            reszek = [...elemek.flatMap((e, i) => (i ? [', ', e] : [e])), ' ', tobb];
        } else {
            const felsorolas = new Intl.ListFormat(goatsNyelv.locale(), { type: 'conjunction' });
            let i = 0;
            reszek = felsorolas.formatToParts(elemek.map(e => e.textContent))
                .map(r => (r.type === 'element' ? elemek[i++] : r.value));
        }
        lista.replaceChildren(...reszek);
    }
    kartya.href = ut('tartozasok/');
    kartya.hidden = false;
}

async function indit() {
    await ready;
    const { user, group } = getState();
    if (!user || !group) return;

    if (oldalEngedelyezett('ranglista')) {
        betolt('fooldal_rad_var', () => radVarAdatLekerese(group.group_code, group.id, user.id), radVarKirajzol);
    }
    if (oldalEngedelyezett('tartozasok')) {
        betolt('fooldal_egyenleg', osszesitesLekerese, egyenlegKirajzol);
    }
}

indit();
