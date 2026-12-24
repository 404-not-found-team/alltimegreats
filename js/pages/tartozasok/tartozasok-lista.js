// Tartozások: a Legutóbbi tételek (sorok; balra húzva vagy egérrel fölé állva Kifizettem / Törlés, rábökve a
// részletek), a Mind | Saját kapcsoló és az Előzmények. A gombok műveleteit a tartozasok.js adja át (listaBeallit).
import { formatFt } from './tartozasok-elosztas.js';
import { elem, rovidDatum, sajatAzonosito, tagAvatar, tagNev, teVagyNev } from './tartozasok-tagok.js';
import { nakNek } from '../../segedek/ragozas.js';
import { zaradekNelkul } from './tartozasok-adat.js';
import { lapHuzas } from '../../segedek/lap-huzas.js';

const PIPA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"></path></svg>';
const KUKA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path></svg>';
const CSERE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h15l-4-4M20 15H5l4 4"></path></svg>';

let muveletek = { kifizet: async () => {}, torol: async () => {} };
let tetelek = [];
let csakSajat = false;
let nyitottTetel = null; // az a tétel, amelyiknek a részletei nyitva vannak

// hozzám hogyan viszonyul: "ki" (én tartozom), "be" (nekem tartoznak), "mas" (mások egymás közt)
function irany(t) {
    const en = sajatAzonosito();
    return t.ados_id === en ? 'ki' : t.hitelezo_id === en ? 'be' : 'mas';
}

const osszegSzoveg = (t) => ({ ki: '−', be: '+', mas: '' })[irany(t)] + formatFt(t.nyitott);
// "Te tartozol Ferinek", "Feri tartozik neked", "Feri tartozik Rékának"
const kiKinek = (t) => ({
    ki: () => tr('item_you_owe', 'Te tartozol {name}', { name: nakNek(tagNev(t.hitelezo_id)) }),
    be: () => tr('they_owe_you', '{name} tartozik neked', { name: tagNev(t.ados_id) }),
    mas: () => tr('item_other', '{a} tartozik {b}', { a: tagNev(t.ados_id), b: nakNek(tagNev(t.hitelezo_id)) }),
})[irany(t)]();
const kifizetesFelirat = (t) => (irany(t) === 'ki' ? tr('paid_by_me', 'Kifizettem') : tr('paid_by_them', 'Kifizette'));

// ikonSvg: csak saját, állandó SVG, soha nem felhasználói adat
function muveletGomb(osztaly, ikonSvg, felirat, cimke, katt) {
    const gomb = elem('button', `tetel-muvelet ${osztaly}`);
    gomb.type = 'button';
    gomb.innerHTML = ikonSvg;
    gomb.append(elem('span', 'tetel-muvelet-felirat', felirat));
    gomb.setAttribute('aria-label', cimke);
    gomb.title = felirat;
    gomb.addEventListener('click', katt);
    return gomb;
}

function tetelSor(t) {
    const hova = irany(t);
    const nev = zaradekNelkul(t.miert);
    const sor = elem('div', `tetel ${hova}`);

    const kartya = elem('button', 'tetel-kartya');
    kartya.type = 'button';
    const par = elem('span', 'tetel-par');
    par.append(tagAvatar(t.ados_id), tagAvatar(t.hitelezo_id));
    const szoveg = elem('span', 'tetel-szoveg');
    szoveg.append(
        elem('span', 'tetel-nev', nev),
        elem('span', 'tetel-al', kiKinek(t)));
    const jobb = elem('span', 'tetel-jobb');
    jobb.append(elem('b', 'tetel-ft', osszegSzoveg(t)), elem('span', 'tetel-al', rovidDatum(t.felvetel_ideje) || ''));
    kartya.append(par, szoveg, jobb);
    kartya.addEventListener('click', () => reszletekNyitasa(t));
    sor.append(kartya);

    // mások egymás közti tételét itt csak megnézni lehet
    if (hova !== 'mas') {
        const gombok = elem('span', 'tetel-muveletek');
        gombok.append(
            muveletGomb('fizet', PIPA, kifizetesFelirat(t), tr('pay_item_aria', 'Kifizetve: {what}', { what: nev }), () => muveletek.kifizet(t)),
            muveletGomb('torol', KUKA, tr('delete', 'Törlés'), tr('delete_item_aria', 'Törlés: {what}', { what: nev }), () => muveletek.torol(t)));
        sor.append(gombok);
    }
    return sor;
}

function listaRajzol() {
    const lista = document.getElementById('tetelek');
    const latszik = csakSajat ? tetelek.filter(t => irany(t) !== 'mas') : tetelek;
    lista.replaceChildren(...latszik.map(tetelSor));
    if (!latszik.length) lista.append(elem('p', 'tetelek-ures', tr('no_open_items', 'Nincs nyitott tétel.')));
}

export function rajzolTeteleket(ujTetelek) {
    tetelek = ujTetelek;
    listaRajzol();
}

// Az utolsó kifizetések és beszámítások (csak tájékoztató, nem vonható vissza)
export function rajzolElozmenyeket(egyenlitesek) {
    document.getElementById('elozmenyek').hidden = egyenlitesek.length === 0;
    document.getElementById('elozmeny-sorok').replaceChildren(...egyenlitesek.map(e => {
        const kifizetes = e.tipus === 'kifizetes';
        const sor = elem('div', 'elozmeny');
        const jel = elem('span', 'elozmeny-jel');
        jel.innerHTML = kifizetes ? PIPA : CSERE;
        const szoveg = elem('span', 'tetel-szoveg');
        const osszeg = kifizetes
            ? tr('history_paid', '{amount} kifizetve', { amount: formatFt(e.osszeg) })
            : tr('history_offset_short', '{amount} beszámítva', { amount: formatFt(e.osszeg) });
        szoveg.append(
            elem('span', 'elozmeny-kik', `${teVagyNev(e.fel_a)} ${kifizetes ? '→' : '↔'} ${teVagyNev(e.fel_b)}`),
            elem('span', 'tetel-al', [osszeg, rovidDatum(e.letrehozva)].filter(Boolean).join(' · ')));
        sor.append(jel, szoveg);
        return sor;
    }));
}

// ---------- Egy tétel részletei (telefonon alulról felcsúszó lap, gépen középső ablak) ----------

function reszletSor(cimke, ertek) {
    const sor = elem('div', 'tetel-reszlet');
    sor.append(elem('dt', '', cimke), elem('dd', '', ertek));
    return sor;
}

function reszletekNyitasa(t) {
    nyitottTetel = t;
    const hova = irany(t);
    const masik = hova === 'ki' ? t.hitelezo_id : t.ados_id;
    document.getElementById('tetel-avatar').replaceChildren(tagAvatar(masik));
    document.getElementById('tetel-cim').textContent = zaradekNelkul(t.miert);
    document.getElementById('tetel-alcim').textContent = {
        ki: tr('you_owe_them', 'Tartozol neki: {name}', { name: tagNev(t.hitelezo_id) }),
        be: tr('they_owe_you', '{name} tartozik neked', { name: tagNev(t.ados_id) }),
        mas: kiKinek(t),
    }[hova];
    const osszeg = document.getElementById('tetel-osszeg');
    osszeg.textContent = osszegSzoveg(t);
    osszeg.className = `tetel-nagy ${hova}`;

    // részben rendezett tételnél: mennyi van már kifizetve
    const resz = document.getElementById('tetel-resz');
    resz.hidden = !(t.eredeti > t.nyitott);
    if (!resz.hidden) {
        const csik = resz.querySelector('progress');
        csik.max = t.eredeti;
        csik.value = t.eredeti - t.nyitott;
        resz.querySelector('span').textContent = tr('paid_part', '{paid} / {total} kifizetve',
            { paid: formatFt(t.eredeti - t.nyitott), total: formatFt(t.eredeti) });
    }

    const datum = t.felvetel_ideje
        ? new Date(t.felvetel_ideje).toLocaleString(goatsNyelv.locale(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '–';
    document.getElementById('tetel-adatok').replaceChildren(...[
        reszletSor(tr('date_label', 'Dátum'), datum),
        reszletSor(tr('added_by_label', 'Felvette'), t.felvette_id ? teVagyNev(t.felvette_id) : '–'),
        t.kiadas && reszletSor(tr('shared_cost', 'Közös költség'), tr('shared_cost_value', '{amount}, {n} fő',
            { amount: formatFt(t.kiadas.teljes_osszeg), n: t.kiadas.resztvevok_szama })),
    ].filter(Boolean));

    document.getElementById('tetel-gombok').hidden = hova === 'mas';
    document.getElementById('tetel-fizet').textContent = kifizetesFelirat(t);
    goatsAblak.nyit('tetel-ablak', { fokusz: '#tetel-cim' });
}

function gombBekotes(id, muvelet) {
    document.getElementById(id).addEventListener('click', () => {
        const t = nyitottTetel;
        goatsAblak.zar('tetel-ablak');
        muveletek[muvelet](t);
    });
}

export function listaBeallit(ujMuveletek) {
    muveletek = ujMuveletek;
    document.querySelectorAll('input[name="tetel-szuro"]').forEach(r => r.addEventListener('change', () => {
        csakSajat = r.value === 'sajat';
        listaRajzol();
    }));

    // egyszerre csak egy sor lehet elhúzva: amelyikhez hozzáérsz, azon kívül a többi visszacsúszik
    document.getElementById('tetelek').addEventListener('touchstart', (e) => {
        const erintett = e.target.closest('.tetel');
        document.querySelectorAll('#tetelek .tetel').forEach(sor => {
            if (sor !== erintett && sor.scrollLeft > 0) sor.scrollTo({ left: 0, behavior: 'smooth' });
        });
    }, { passive: true });

    gombBekotes('tetel-fizet', 'kifizet');
    gombBekotes('tetel-torol', 'torol');
    document.getElementById('tetel-bezar').addEventListener('click', () => goatsAblak.zar('tetel-ablak'));
    lapHuzas(document.getElementById('tetel-ablak'), () => goatsAblak.zar('tetel-ablak'));
}
