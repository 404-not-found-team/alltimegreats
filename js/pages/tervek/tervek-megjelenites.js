// A Tervek oldal („Bakancslista”), a natív app mintájára: felül a haladás gyűrűje, alatta számozva, ami még vár
// (telefonon balra húzva törlés), a megvalósultak zöld csempéken; ha még nincs terv, egy bökéssel felvehető ötletek.
//   muveletek = { kesz(terv), torles(terv), menu(terv) }
import { elem, tagAvatar, tagNev } from '../tartozasok/tartozasok-tagok.js';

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

function rajzolHaladast(kesz, osszes) {
    // a gyűrű kerülete 100 egység (pathLength a HTML-ben)
    document.getElementById('gyuru-iv').setAttribute('stroke-dasharray', `${osszes ? (kesz / osszes) * 100 : 0} 100`);
    document.getElementById('gyuru-iv').toggleAttribute('hidden', kesz === 0);
    document.getElementById('gyuru-szam').textContent = osszes ? `${kesz}/${osszes}` : '0';
    document.getElementById('haladas-szoveg').textContent =
        osszes === 0 ? tr('bucket_empty', 'Még üres. Mit csinálnátok együtt legközelebb?')
            : kesz === osszes ? tr('bucket_all_done', 'Mindet megcsináltátok. Jöhet a következő?')
                : kesz === 0 ? tr('bucket_waiting', '{n} terv vár rátok.', { n: osszes })
                    : tr('bucket_progress', '{done} megvalósult, még {n} vár rátok.', { done: kesz, n: osszes - kesz });
}

function tervSor(terv, sorszam, muveletek) {
    const sor = elem('li', 'terv-sor');
    const kartya = elem('div', 'terv-kartya');
    const szam = elem('span', 'terv-szam', String(sorszam).padStart(2, '0'));
    szam.setAttribute('aria-hidden', 'true');
    const szoveg = elem('div', 'terv-szoveg');
    szoveg.append(elem('b', '', terv.text), elem('span', '', mennyiIdeje(terv.created_at)));
    kartya.append(szam, szoveg);
    if (terv.felvette_id) {
        const ki = tr('added_by', 'Felvette: {who}', { who: tagNev(terv.felvette_id) });
        const avatar = tagAvatar(terv.felvette_id);
        avatar.title = ki;
        kartya.append(avatar, elem('span', 'csak-olvasonak', ki));
    }
    kartya.append(
        ikonosGomb('terv-jelolo', PIPA, `${tr('plans_done', 'Megvalósult')}: ${terv.text}`, () => muveletek.kesz(terv)),
        ikonosGomb('terv-menu-gomb', PONTOK, `${tr('actions', 'Műveletek')}: ${terv.text}`, () => muveletek.menu(terv)));

    // telefonon balra húzva jön elő; billentyűzettel és egérrel a ⋮ menüben van ugyanez
    const torles = ikonosGomb('terv-huzott-torles', KUKA, `${tr('delete_plan', 'Terv törlése')}: ${terv.text}`, () => muveletek.torles(terv));
    torles.tabIndex = -1;
    torles.append(elem('span', '', tr('delete', 'Törlés')));
    sor.append(kartya, torles);
    return sor;
}

function keszCsempe(terv, muveletek) {
    const csempe = elem('button', 'kesz-csempe');
    csempe.type = 'button';
    const jel = elem('span', 'kesz-jel');
    jel.innerHTML = PIPA;
    csempe.append(jel, elem('span', 'kesz-nev', terv.text));
    csempe.setAttribute('aria-haspopup', 'dialog');
    csempe.addEventListener('click', () => muveletek.menu(terv));
    const elemLi = elem('li');
    elemLi.append(csempe);
    return elemLi;
}

export function listaKirajzolasa(tervek, muveletek) {
    const varnak = tervek.filter(t => !t.completed);
    const kesz = tervek.filter(t => t.completed);
    rajzolHaladast(kesz.length, tervek.length);
    document.getElementById('varnak').hidden = !varnak.length;
    document.getElementById('varnak-lista').replaceChildren(...varnak.map((t, i) => tervSor(t, i + 1, muveletek)));
    document.getElementById('kesz-tervek').hidden = !kesz.length;
    document.getElementById('kesz-lista').replaceChildren(...kesz.map(t => keszCsempe(t, muveletek)));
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
