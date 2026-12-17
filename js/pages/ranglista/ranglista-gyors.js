// Ranglista: „Rád vár” és a gyors értékelés.
// Rád vár = olyan ital, amit a csoport már besorolt, de te még nem szavaztál rá. A ranglista tetején egy sáv
// mutatja, hány ilyen van; az „Értékelem” ablakban egyesével jönnek, és egy bökéssel szavazol (adatlap nélkül).
// A csoport helyezése csak a szavazatod után látszik, hogy ne befolyásoljon.
// A „Nem ittam” csak ebből a sorból veszi ki az italt (a böngészőben, csoportonként megjegyezve); az adatlapon
// később ugyanúgy szavazhatsz rá. A kategóriaszűrő itt is érvényes (ranglista-szuro.js).

import { allapot } from './ranglista-allapot.js';
import { italAdat, italFajtaNev, italKepElem } from './ranglista-kartyak.js';
import { kartyaLathato } from './ranglista-szuro.js';
import { nemIttamHozzaad, nemIttamLista, rejtettMentese } from './ranglista-nem-ittam.js';

const TIER_SORREND = ['S', 'A', 'B', 'C', 'D'];
const EREDMENY_IDO = 900; // ennyi ideig látszik a "Te: A · Csoport: B", mielőtt jön a következő

let szavazFn = null; // (elemId, italId, tier) => csoport szintje | null | false (hiba); a ranglista.js adja
let sor = [];        // a még hátralévő kártyák id-ja ('ital-12')
let osszesen = 0;
let foglalt = false;

const sajatId = () => window.goatsAuth?.getState()?.user?.id || null;
const vanCsoport = () => !!window.goatsAuth?.getState()?.group?.id;

// ---------- Melyik ital vár rád ----------

// kihagyottakkal: a "Nem ittam"-mal kivett italok is bekerülnek, a sor végére (a fejléc gombja így nyitja)
function radVarItalok(kihagyottakkal = false) {
    const en = sajatId();
    if (!vanCsoport() || !en) return [];
    const szavazott = new Set(allapot.szavazatok.filter(sz => sz.user_id === en).map(sz => `ital-${sz.ital_id}`));
    const kihagyott = new Set(nemIttamLista().map(id => `ital-${id}`));
    const lista = [];
    const kihagyottLista = [];
    const rejtett = [];
    allapot.csoportHelyek.forEach((tier, id) => {
        if (!TIER_SORREND.includes(tier)) return;
        const kartya = document.getElementById(id);
        if (!kartya || !kartyaLathato(kartya)) {
            rejtett.push(id); // a főoldal se számolja (ranglista-nem-ittam.js)
            return;
        }
        if (szavazott.has(id)) return;
        (kihagyott.has(id) ? kihagyottLista : lista).push({ id, tier, nev: kartya.dataset.nev || '' });
    });
    rejtettMentese(rejtett.sort());
    // a csoport legjobbjai elöl, azon belül ábécé
    const rendez = (a, b) => TIER_SORREND.indexOf(a.tier) - TIER_SORREND.indexOf(b.tier)
        || a.nev.localeCompare(b.nev, 'hu', { sensitivity: 'base' });
    lista.sort(rendez);
    kihagyottLista.sort(rendez);
    return [...lista, ...(kihagyottakkal ? kihagyottLista : [])].map(e => e.id);
}

// A sáv a ranglista tetején: csak akkor látszik, ha van mire szavazni
export function frissitsRadVar() {
    const sav = document.getElementById('rl-rad-var');
    if (!sav) return;
    const n = radVarItalok().length;
    sav.hidden = n === 0;
    document.getElementById('rl-rad-var-cim').textContent = tr('waiting_for_you', '{n} ital vár rád', { n });
    frissitsRadVarGombot(n);
}

// A fejléc gombja a szűrő mellett: csoporttagnak mindig látszik (0-nál a "Mindent értékeltél" nyílik),
// a kis szám a még értékeletlen italokat mutatja
function frissitsRadVarGombot(n) {
    const csoportban = vanCsoport() && !!sajatId();
    ['rad-var-gomb', 'rad-var-gomb-rovid'].forEach(id => {
        const gomb = document.getElementById(id);
        if (!gomb) return;
        gomb.hidden = !csoportban;
        gomb.title = tr('waiting_for_you', '{n} ital vár rád', { n });
    });
    const szam = document.getElementById('rad-var-szam');
    if (szam) {
        szam.hidden = n === 0;
        szam.textContent = n > 99 ? '99+' : String(n);
    }
}

// ---------- Az ablak ----------

export function gyorsErtekelesBekotese(szavaz) {
    szavazFn = szavaz;
    document.querySelectorAll('#gyors-ertekeles .gyors-tier').forEach(gomb => {
        gomb.addEventListener('click', () => szavazas(gomb.dataset.tier));
    });
    document.getElementById('gyors-nem-ittam')?.addEventListener('click', nemIttam);
}

// A fejléc gombja: a még értékeletlenek, utánuk a korábban "Nem ittam"-mal kihagyottak is
export function nyisdRadVarLista() {
    nyisdGyorsErtekeles(true);
}

export function nyisdGyorsErtekeles(kihagyottakkal = false) {
    sor = radVarItalok(kihagyottakkal === true);
    osszesen = sor.length;
    if (!osszesen && !vanCsoport()) return;
    kirajzol(); // ha nincs mit értékelni, a "Mindent értékeltél" jelenik meg
    goatsAblak.nyit('gyors-ertekeles', { bezaras: zardGyorsErtekeles });
}

export function zardGyorsErtekeles() {
    goatsAblak.zar('gyors-ertekeles');
    frissitsRadVar();
}

function gombokTiltasa(tiltva) {
    document.querySelectorAll('#gyors-ertekeles .gyors-tier, #gyors-nem-ittam').forEach(g => { g.disabled = tiltva; });
}

// Az aktuális ital (vagy ha elfogyott, a "Mindent értékeltél")
function kirajzol() {
    const elemId = sor[0];
    const ital = elemId ? italAdat(elemId) : null;
    const kesz = !ital;
    document.getElementById('gyors-ital').hidden = kesz;
    document.getElementById('gyors-tierek').hidden = kesz;
    document.getElementById('gyors-nem-ittam').hidden = kesz;
    document.getElementById('gyors-kesz').hidden = !kesz;

    const haladas = document.getElementById('gyors-haladas');
    haladas.max = Math.max(osszesen, 1);
    haladas.value = osszesen - sor.length;
    document.getElementById('gyors-szamlalo').textContent = kesz ? ''
        : tr('n_of_m', '{n} / {m}', { n: osszesen - sor.length + 1, m: osszesen });
    if (kesz) return;

    const kep = italKepElem(ital);
    kep.id = 'gyors-kep';
    document.getElementById('gyors-kep-hely').replaceChildren(kep);
    window.italKep.kitoltes(ital.kep_forma);
    document.getElementById('gyors-nev').textContent = ital.nev || '';
    document.getElementById('gyors-fajta').textContent = italFajtaNev(ital);
    // ha korábban "Nem ittam"-mal kihagytad, ezt egy sor jelzi
    document.getElementById('gyors-eredmeny').textContent = nemIttamLista().includes(ital.id)
        ? tr('skipped_earlier', 'Korábban: nem ittam') : '';
    gombokTiltasa(false);
}

async function szavazas(tier) {
    if (foglalt || !szavazFn || !sor.length) return;
    const elemId = sor[0];
    const ital = italAdat(elemId);
    foglalt = true;
    gombokTiltasa(true);
    const csoportSzint = await szavazFn(elemId, ital.id, tier);
    if (csoportSzint === false) { // a hibaüzenetet a ranglista.js már kiírta
        foglalt = false;
        gombokTiltasa(false);
        return;
    }
    document.getElementById('gyors-eredmeny').textContent = csoportSzint
        ? tr('quick_result', 'Te: {mine} · Csoport: {group}', { mine: tier, group: csoportSzint })
        : tr('your_vote_tier', 'a te szavazatod: {tier}', { tier });
    await new Promise(r => setTimeout(r, EREDMENY_IDO));
    sor.shift();
    foglalt = false;
    kirajzol();
}

function nemIttam() {
    if (foglalt || !sor.length) return;
    nemIttamHozzaad(italAdat(sor[0]).id);
    sor.shift();
    kirajzol();
    frissitsRadVar();
}
