// A Tervek oldal („Bakancslista”), a natív app mintájára: felül nagyban a haladás, alatta, ami még vár
// (telefonon balra húzva törlés), majd kipipálva a megvalósultak; ha még nincs terv, egy bökéssel felvehető ötletek.
//   muveletek = { kesz(terv), torles(terv), menu(terv) }
import { elem, sajatAzonosito, tagAvatar, tagNev } from '../tartozasok/tartozasok-tagok.js';

const PIPA = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"></path></svg>';
const PONTOK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="12" cy="19" r="1.8"></circle></svg>';
const KUKA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path></svg>';

// ikonSvg: csak saját, állandó SVG, soha nem felhasználói adat
function ikonosGomb(osztaly, ikonSvg, cimke, katt) {
    const gomb = elem('button', osztaly);
    gomb.type = 'button';
    gomb.innerHTML = ikonSvg;
    gomb.setAttribute('aria-label', cimke);
    gomb.addEventListener('click', katt);
    return gomb;
}

// Mióta vár: "ma", "3 napja", "2 hete", "1 hónapja". Más nyelven a böngésző saját szövege ("2 weeks ago"),
// magyarul az "2 héttel ezelőtt" lenne.
const MAGYAR_MIOTA = { day: 'napja', week: 'hete', month: 'hónapja', year: 'éve' };

function mennyiIdeje(iso) {
    if (!iso) return '';
    const napok = Math.max(0, Math.floor((Date.now() - new Date(iso)) / 86400000));
    if (napok < 1) return tr('added_today', 'ma');
    const [n, egyseg] = napok < 7 ? [napok, 'day']
        : napok < 30 ? [Math.floor(napok / 7), 'week']
            : napok < 365 ? [Math.floor(napok / 30), 'month']
                : [Math.floor(napok / 365), 'year'];
    return goatsNyelv.aktualis() === 'hu'
        ? `${n} ${MAGYAR_MIOTA[egyseg]}`
        : new Intl.RelativeTimeFormat(goatsNyelv.locale()).format(-n, egyseg);
}

// "3 a 7-ből", "2 az 5-ből": magyarul a névelő és a rag a kimondott szám szerint változik
function szamBol(kesz, osszes) {
    if (goatsNyelv.aktualis() !== 'hu') return tr('bucket_n_of', '{done} / {n}', { done: kesz, n: osszes });
    const az = osszes === 1 || osszes === 5 || (osszes >= 50 && osszes < 60) || (osszes >= 500 && osszes < 600);
    // három, hat, nyolc; húsz, harminc, hatvan, nyolcvan; száz -> -ból
    const bol = osszes % 10 ? [3, 6, 8].includes(osszes % 10)
        : osszes % 100 ? [20, 30, 60, 80].includes(osszes % 100)
            : osszes % 1000 !== 0;
    return `${kesz} ${az ? 'az' : 'a'} ${osszes}-${bol ? 'ból' : 'ből'}`;
}

function rajzolHaladast(kesz, osszes) {
    const cim = document.getElementById('haladas-cim');
    cim.textContent = osszes ? szamBol(kesz, osszes) : tr('bucket_title', 'Bakancslista');
    cim.classList.toggle('ures', !osszes);
    const sav = document.getElementById('haladas-sav');
    sav.hidden = !osszes;
    sav.max = osszes || 1;
    sav.value = kesz;
    document.getElementById('haladas-szoveg').textContent =
        osszes === 0 ? tr('bucket_empty', 'Még üres. Mit csinálnátok együtt legközelebb?')
            : kesz === osszes ? tr('bucket_all_done', 'Mindet megcsináltátok. Jöhet a következő?')
                : tr('bucket_done', 'megvalósult, még {n} vár rátok', { n: osszes - kesz });
}

// "Barna írta fel, 3 napja"
function felvetelSzoveg(terv) {
    const when = mennyiIdeje(terv.created_at);
    if (!terv.felvette_id || !when) return when;
    return terv.felvette_id === sajatAzonosito()
        ? tr('plan_by_you', 'Te írtad fel, {when}', { when })
        : tr('plan_by', '{name} írta fel, {when}', { name: tagNev(terv.felvette_id), when });
}

function tervSor(terv, muveletek) {
    const sor = elem('li', 'terv-sor');
    const kartya = elem('div', 'terv-kartya');
    const szoveg = elem('div', 'terv-szoveg');
    szoveg.append(elem('b', '', terv.text), elem('span', '', felvetelSzoveg(terv)));
    kartya.append(
        ikonosGomb('terv-jelolo', PIPA, `${tr('plans_done', 'Megvalósult')}: ${terv.text}`, () => muveletek.kesz(terv)),
        szoveg);
    if (terv.felvette_id) kartya.append(tagAvatar(terv.felvette_id));
    kartya.append(ikonosGomb('terv-menu-gomb', PONTOK, `${tr('actions', 'Műveletek')}: ${terv.text}`, () => muveletek.menu(terv)));

    // telefonon balra húzva jön elő; billentyűzettel és egérrel a ⋮ menüben van ugyanez
    const torles = ikonosGomb('terv-huzott-torles', KUKA, `${tr('delete_plan', 'Terv törlése')}: ${terv.text}`, () => muveletek.torles(terv));
    torles.tabIndex = -1;
    torles.append(elem('span', '', tr('delete', 'Törlés')));
    sor.append(kartya, torles);
    return sor;
}

function keszSor(terv, muveletek) {
    const gomb = elem('button', 'kesz-sor');
    gomb.type = 'button';
    const jel = elem('span', 'kesz-jel');
    jel.innerHTML = PIPA;
    gomb.append(jel, elem('span', 'kesz-nev', terv.text));
    gomb.setAttribute('aria-haspopup', 'dialog');
    gomb.addEventListener('click', () => muveletek.menu(terv));
    const elemLi = elem('li');
    elemLi.append(gomb);
    return elemLi;
}

export function listaKirajzolasa(tervek, muveletek) {
    const varnak = tervek.filter(t => !t.completed);
    const kesz = tervek.filter(t => t.completed);
    rajzolHaladast(kesz.length, tervek.length);
    document.getElementById('varnak').hidden = !varnak.length;
    document.getElementById('varnak-lista').replaceChildren(...varnak.map(t => tervSor(t, muveletek)));
    document.getElementById('kesz-tervek').hidden = !kesz.length;
    document.getElementById('kesz-lista').replaceChildren(...kesz.map(t => keszSor(t, muveletek)));
    document.getElementById('terv-otletek').hidden = tervek.length > 0;
    document.querySelector('.tervek-oldal-tartalom').classList.add('betoltve');
}

// Egyszerre csak egy sor lehet elhúzva: amelyikhez hozzáérsz, azon kívül a többi visszacsúszik
export function huzasBekotese() {
    document.getElementById('varnak-lista').addEventListener('touchstart', (e) => {
        const erintett = e.target.closest('.terv-sor');
        document.querySelectorAll('.terv-sor').forEach(sor => {
            if (sor !== erintett && sor.scrollLeft > 0) sor.scrollTo({ left: 0, behavior: 'smooth' });
        });
    }, { passive: true });
}
