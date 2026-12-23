// Ranglista: „Rád vár” és a gyors értékelés.
// Rád vár = olyan ital, amit a csoport már besorolt, de te még nem szavaztál rá. A ranglista tetején egy sáv
// mutatja, hány ilyen van; rábökve kártyapakliként jönnek, és egy bökéssel szavazol.
// A csoport helyezése csak a szavazatod után látszik, hogy ne befolyásoljon.
// A „Nem ittam” (vagy a kártya balra húzása) csak ebből a sorból veszi ki az italt (a böngészőben, csoportonként
// megjegyezve). Ha már csak ilyenek maradtak, a sáv halványabban megmarad, és azokat hozza elő. A kategóriaszűrő itt is érvényes (ranglista-szuro.js).

import { allapot } from './ranglista-allapot.js';
import { adatDobozok, italAdat, italSzinOsztaly, nagyKep, osszetetel, receptje } from './ital-adatok.js';
import { ujElem } from './ranglista-seged.js';
import { kartyaLathato } from './ranglista-szuro.js';
import { nemIttamHozzaad, nemIttamLista, rejtettMentese } from './ranglista-nem-ittam.js';

const TIER_SORREND = ['S', 'A', 'B', 'C', 'D'];
const EREDMENY_IDO = 900; // ennyi ideig látszik a "Te: A · Csoport: B", mielőtt jön a következő
const REPULES_IDO = 200; // a balra elhúzott kártya ennyi idő alatt tűnik el

let szavazFn = null; // (elemId, italId, tier) => csoport szintje | null | false (hiba); a ranglista.js adja
let sor = [];        // a még hátralévő kártyák id-ja ('ital-12')
let osszesen = 0;
let foglalt = false;

const sajatId = () => window.goatsAuth?.getState()?.user?.id || null;
const vanCsoport = () => !!window.goatsAuth?.getState()?.group?.id;

// ---------- Melyik ital vár rád ----------

// kihagyottakkal: a "Nem ittam"-mal kivett italok is bekerülnek, a sor végére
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

// A sáv a ranglista tetején: hány ital vár rád; ha csak "Nem ittam"-mal kihagyottak maradtak, halványabban azok
export function frissitsRadVar() {
    const sav = document.getElementById('rl-rad-var');
    if (!sav) return;
    const uj = radVarItalok().length;
    const n = uj || radVarItalok(true).length;
    sav.hidden = n === 0;
    sav.classList.toggle('halvany', uj === 0);
    document.getElementById('rl-rad-var-cim').textContent = uj
        ? tr('waiting_for_you', '{n} ital vár rád', { n })
        : tr('skipped_drinks', '{n} italt még nem ittál', { n });
    document.getElementById('rl-rad-var-alcim').textContent = uj
        ? tr('rate_quickly', 'Értékeld őket gyorsan')
        : tr('skipped_drinks_sub', 'Ha közben megkóstoltad, értékeld');
}

// ---------- Az ablak ----------

export function gyorsErtekelesBekotese(szavaz) {
    szavazFn = szavaz;
    document.querySelectorAll('#gyors-ertekeles .gyors-tier').forEach(gomb => {
        gomb.addEventListener('click', () => szavazas(gomb.dataset.tier));
    });
    document.getElementById('gyors-nem-ittam').addEventListener('click', nemIttam);
    kartyaHuzas(document.getElementById('gyors-pakli'));
}

export function nyisdGyorsErtekeles() {
    if (!vanCsoport()) return;
    sor = radVarItalok();
    if (!sor.length) sor = radVarItalok(true);
    osszesen = sor.length;
    if (!osszesen) {
        goatsAblak.toast(tr('all_rated', 'Mindent értékeltél'), 'siker');
        return;
    }
    kirajzol();
    goatsAblak.nyit('gyors-ertekeles', { bezaras: zardGyorsErtekeles });
}

export function zardGyorsErtekeles() {
    goatsAblak.zar('gyors-ertekeles');
    frissitsRadVar();
}

function gombokTiltasa(tiltva) {
    document.querySelectorAll('#gyors-ertekeles .gyors-tier, #gyors-nem-ittam').forEach(g => { g.disabled = tiltva; });
}

// Egy kártya a pakliban: nagy kép, név, adatdobozok, koktélnál az összetétel is
function pakliKartya(elemId, hanyadik) {
    const ital = italAdat(elemId);
    const kartya = ujElem('div', `gyors-kartya ital-szinu ${italSzinOsztaly(ital)}`);
    kartya.dataset.hely = hanyadik;
    kartya.dataset.theme = 'graphite'; // minden témában sötét, mint az ital lapja
    const kepHely = ujElem('div', 'gyors-kartya-kep');
    kepHely.append(nagyKep(ital));
    kartya.append(kepHely, ujElem('h3', 'gyors-kartya-nev', ital.nev || ''), adatDobozok(ital));
    if (receptje(ital).length) kartya.append(osszetetel(ital, 5));
    if (hanyadik > 0) {
        kartya.setAttribute('aria-hidden', 'true');
        return kartya;
    }
    // ha korábban "Nem ittam"-mal kihagytad, ezt egy sor jelzi; szavazás után itt az eredmény
    const eredmeny = ujElem('p', 'gyors-eredmeny', nemIttamLista().includes(ital.id) ? tr('skipped_earlier', 'Korábban: nem ittam') : '');
    eredmeny.id = 'gyors-eredmeny';
    eredmeny.setAttribute('aria-live', 'polite');
    kartya.append(eredmeny);
    return kartya;
}

// A pakli teteje (mögötte a következő kettő); ha elfogyott, magától bezárul
function kirajzol() {
    if (!sor.length) {
        zardGyorsErtekeles();
        if (!radVarItalok(true).length) goatsAblak.toast(tr('all_rated', 'Mindent értékeltél'), 'siker');
        return;
    }
    const kesz = osszesen - sor.length;
    const haladas = document.getElementById('gyors-haladas');
    haladas.max = osszesen;
    haladas.value = kesz;
    document.getElementById('gyors-szamlalo').textContent = tr('n_of_m', '{n} / {m}', { n: kesz + 1, m: osszesen });
    // hátulról előre, így a legfelső kártya kerül felülre
    document.getElementById('gyors-pakli').replaceChildren(...sor.slice(0, 3).map(pakliKartya).reverse());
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
    const eredmeny = document.getElementById('gyors-eredmeny');
    if (eredmeny) {
        eredmeny.textContent = csoportSzint
            ? tr('quick_result', 'Te: {mine} · Csoport: {group}', { mine: tier, group: csoportSzint })
            : tr('your_vote_tier', 'a te szavazatod: {tier}', { tier });
    }
    await varj(EREDMENY_IDO);
    foglalt = false;
    if (sor[0] !== elemId) return; // közben bezárták, és új sor indult
    sor.shift();
    if (!document.getElementById('gyors-ertekeles').hidden) kirajzol();
}

const varj = (ms) => new Promise(r => setTimeout(r, ms));

async function nemIttam() {
    if (foglalt || !sor.length) return;
    foglalt = true;
    nemIttamHozzaad(italAdat(sor[0]).id);
    document.querySelector('.gyors-kartya[data-hely="0"]')?.classList.add('elrepul');
    await varj(REPULES_IDO);
    foglalt = false;
    sor.shift();
    if (!document.getElementById('gyors-ertekeles').hidden) kirajzol();
    frissitsRadVar();
}

// ---------- A legfelső kártya balra húzása = "Nem ittam" ----------
// A húzás állása egy saját (adoptált) stíluslapon van, így nincs inline stílus.

function kartyaHuzas(pakli) {
    const lap = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, lap];
    let kezdet = null;
    let dx = 0;
    const allit = () => lap.replaceSync(`:root { --kartya-huzas: ${dx}px; --kartya-fordulas: ${(dx / 40).toFixed(2)}deg; }`);

    pakli.addEventListener('pointerdown', (e) => {
        if (foglalt || !e.isPrimary || !e.target.closest('.gyors-kartya[data-hely="0"]')) return;
        kezdet = e.clientX;
        pakli.setPointerCapture(e.pointerId);
        pakli.classList.add('huz');
    });
    pakli.addEventListener('pointermove', (e) => {
        if (kezdet === null) return;
        dx = Math.min(0, Math.round(e.clientX - kezdet)); // csak balra húzható
        allit();
    });
    const vege = (e) => {
        if (kezdet === null) return;
        const eleg = e.type === 'pointerup' && -dx > pakli.querySelector('[data-hely="0"]').offsetWidth * 0.35;
        kezdet = null;
        pakli.classList.remove('huz');
        if (eleg) nemIttam();
        dx = 0;
        allit();
    };
    pakli.addEventListener('pointerup', vege);
    pakli.addEventListener('pointercancel', vege);
}
