// Tartozások: az Új tartozás ablak (a natív app paneljének mintájára). Összeg, mire ment, ki fizette, alatta a
// tagok pipával és a rájuk jutó összeggel. Alapból egyenlően oszlik el; az összeg átírható, az átírt rögzül,
// a maradék a többi bejelölt között oszlik el. A számolás a tartozasok-elosztas.js-ben van.
import { kiadasMentese } from './tartozasok-adat.js';
import { eloszt, formatSzam, miHianyzik, tartozasHiba, tartozasSorok } from './tartozasok-elosztas.js';
import { aktualisTagok, elem, sajatAzonosito, tagAvatar, teVagyNev } from './tartozasok-tagok.js';
import { lapHuzas } from '../../segedek/lap-huzas.js';

const ABLAK = 'uj-tartozas-modal';
const OSSZEG_JEGY = 9; // ennél hosszabb szám nem írható be

const $ = (id) => document.getElementById(id);
let kijelolt = new Set();
let atirt = new Map(); // azonosító -> átírt összeg (aki nincs benne, annak egyenlően jut)
let sorok = new Map(); // azonosító -> a tag sorának elemei
let mentesUtan = () => {};
let mentes = false;    // épp fut a mentés

// Gépelés közben is tagolt szám ("7 500"); a kurzor ugyanannyi számjegy után marad
function szamMezo(mezo, valtozott) {
    mezo.addEventListener('input', () => {
        const elotte = mezo.value.slice(0, mezo.selectionStart).replace(/\D/g, '').length;
        const jegyek = mezo.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, OSSZEG_JEGY);
        mezo.value = jegyek ? formatSzam(jegyek) : '';
        let hely = 0;
        for (let n = 0; n < elotte && hely < mezo.value.length; hely++) if (/\d/.test(mezo.value[hely])) n++;
        mezo.setSelectionRange(hely, hely);
        valtozott(jegyek ? Number(jegyek) : null);
    });
}

function adatok() {
    return {
        osszeg: Number($('mennyiertInput').value.replace(/\D/g, '')) || 0,
        miert: $('miertInput').value.trim(),
        fizeto: $('ki-fizette').value,
        resztvevok: aktualisTagok().map(t => t.user_id).filter(id => kijelolt.has(id)),
        atirt,
    };
}

function felvetelTiltva() {
    return !!window.goatsKapcsolok && !window.goatsKapcsolok.funkcioEngedelyezett('funkcio_tartozas_felvetel');
}

// A sorok összegei, a hiányzó adat mondata és a Mentés gomb állapota
function frissites() {
    const a = adatok();
    const { osszegek } = eloszt(a);
    for (const [id, s] of sorok) {
        const benne = kijelolt.has(id);
        s.sor.classList.toggle('kijelolt', benne);
        s.pipa.checked = benne;
        s.osszegDoboz.hidden = !benne;
        s.osszeg.placeholder = formatSzam(osszegek.get(id) || 0);
        if (!atirt.has(id)) s.osszeg.value = '';
        s.osszegDoboz.classList.toggle('atirt', atirt.has(id));
        s.fizetett.hidden = id !== a.fizeto;
        s.atirva.hidden = !atirt.has(id);
    }
    $('ujra-egyenloen').hidden = atirt.size === 0;
    const hianyzik = miHianyzik(a);
    const uzenet = $('uj-tartozas-uzenet');
    uzenet.textContent = hianyzik || '';
    uzenet.classList.toggle('hiba', !!hianyzik && a.osszeg > 0); // amíg nincs összeg, csak halvány segítség
    $('tartozasHozzaadGomb').disabled = !!hianyzik || mentes || felvetelTiltva();
}

function tagSor(id) {
    const nev = teVagyNev(id);
    const sor = elem('div', 'uj-tag');
    const valaszto = elem('label', 'uj-tag-valaszto');
    const pipa = elem('input', 'uj-tag-pipa');
    pipa.type = 'checkbox';
    pipa.value = id;
    const szoveg = elem('span', 'uj-tag-szoveg');
    const jelek = elem('span', 'uj-tag-jelek');
    const fizetett = elem('span', 'uj-tag-fizetett', tr('payer_tag', 'fizetett'));
    const atirva = elem('span', 'uj-tag-atirva', tr('edited_tag', 'átírva'));
    jelek.append(fizetett, atirva);
    szoveg.append(elem('span', 'uj-tag-nev', nev), jelek);
    valaszto.append(pipa, tagAvatar(id), szoveg);

    const osszegDoboz = elem('label', 'uj-tag-osszeg');
    const osszeg = elem('input');
    osszeg.type = 'text';
    osszeg.inputMode = 'numeric';
    osszeg.autocomplete = 'off';
    osszeg.setAttribute('aria-label', tr('amount_of', '{name} összege', { name: nev }));
    osszegDoboz.append(osszeg, elem('span', '', 'Ft'));
    sor.append(valaszto, osszegDoboz);

    pipa.addEventListener('change', () => {
        atirt.delete(id); // ki- vagy bejelölve tiszta lappal, egyenlően indul
        if (pipa.checked) kijelolt.add(id);
        else kijelolt.delete(id);
        frissites();
    });
    szamMezo(osszeg, (szam) => {
        // ha kitörli, visszaáll az egyenlő részre
        if (szam === null) atirt.delete(id);
        else atirt.set(id, szam);
        frissites();
    });
    sorok.set(id, { sor, pipa, osszeg, osszegDoboz, fizetett, atirva });
    return sor;
}

// Tiszta űrlap: én fizettem, senki nincs kijelölve; a tagok közt én vagyok az első
function alaphelyzet() {
    const en = sajatAzonosito();
    const tagok = aktualisTagok().sort((a, b) =>
        (b.user_id === en) - (a.user_id === en) || a.display_name.localeCompare(b.display_name, goatsNyelv.locale()));
    kijelolt = new Set();
    atirt = new Map();
    sorok = new Map();
    $('mennyiertInput').value = '';
    $('miertInput').value = '';
    $('ki-fizette').replaceChildren(...tagok.map(t => new Option(teVagyNev(t.user_id), t.user_id)));
    if (tagok.some(t => t.user_id === en)) $('ki-fizette').value = en;
    goatsAblak.lenyiloFrissit($('ki-fizette'));
    $('uj-tagok').replaceChildren(...tagok.map(t => tagSor(t.user_id)));
    frissites();
}

function nyisdUjTartozasModal() {
    if (felvetelTiltva()) {
        goatsAblak.toast(window.goatsKapcsolok.TILTVA_SZOVEG, 'info');
        return;
    }
    // ha közben nem változott a taglista, a félbehagyott űrlap megmarad
    const ujTagok = aktualisTagok();
    if (ujTagok.length !== sorok.size || ujTagok.some(t => !sorok.has(t.user_id))) alaphelyzet();
    goatsAblak.nyit(ABLAK, { fokusz: '#mennyiertInput' });
}

async function addTartozas() {
    const a = adatok();
    if (mentes || felvetelTiltva() || miHianyzik(a)) return;
    mentes = true;
    frissites();
    // Egy hívás: vagy minden sor bekerül, vagy egy sem (nincs részleges mentés)
    const hiba = await kiadasMentese({
        groupId: aktualisGroupId(), leiras: a.miert, hitelezoId: a.fizeto, teljesOsszeg: a.osszeg,
        resztvevokSzama: a.resztvevok.length, egyedi: atirt.size > 0, sorok: tartozasSorok(a),
    });
    mentes = false;
    if (hiba) {
        frissites();
        goatsAblak.toast(tartozasHiba(hiba), 'hiba');
        return;
    }
    goatsAblak.zar(ABLAK);
    alaphelyzet();
    mentesUtan();
}

export function ujTartozasBeallit({ mentve }) {
    mentesUtan = mentve;
    const zar = () => goatsAblak.zar(ABLAK);
    szamMezo($('mennyiertInput'), frissites);
    $('miertInput').addEventListener('input', frissites);
    // Enter: az összegből a leírásba, a leírásból mentés (ha már minden megvan)
    $('mennyiertInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('miertInput').focus(); });
    $('miertInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') addTartozas(); });
    $('ki-fizette').addEventListener('change', frissites);
    $('ujra-egyenloen').addEventListener('click', () => {
        atirt.clear();
        frissites();
        $('mennyiertInput').focus();
    });
    goatsAblak.lenyilo($('ki-fizette'));
    lapHuzas($(ABLAK), zar);
    // a HTML data-katt gombjai (js/segedek/html-esemenyek.js) a window-on keresik
    Object.assign(window, { nyisdUjTartozasModal, zardUjTartozasModal: zar, addTartozas });
}
