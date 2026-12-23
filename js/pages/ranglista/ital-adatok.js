// Ranglista: az italok adatai kártyánként, és a közös megjelenítő darabok (nagy kép, alkoholfok, adatdobozok,
// összetétel-csík), amiket az ital lapja (ital-lap.js) és a gyors értékelés (ranglista-gyors.js) is használ.

import { K, ujElem } from './ranglista-seged.js';
import { osszetevokItalonkent } from './ranglista-allapot.js';

// Minden kártya italának legfrissebb adatai (kártya id -> ital), hogy szerkesztés után a
// kinagyított nézet már az új adatokat mutassa
const kartyaItalok = new Map();
export const italBeallit = (elemId, ital) => kartyaItalok.set(elemId, ital);
export const italAdat = (elemId) => kartyaItalok.get(elemId);

// Az ital főkategóriája; ismeretlen kategóriánál az "Egyéb" (vagy végső esetben az első)
export function foKategoria(ital) {
    return K().kategoria(ital.kategoria_id) || K().fo.find(f => f.kod === 'egyeb') || K().fo[0];
}
export const italFajtaNev = (ital) => K().nevForditva(foKategoria(ital));

// Egy ital megjelenítendő színei (az italon tárolt három szín)
export function effektivSzinek(ital) {
    return { kep_szin_1: ital.kep_szin_1, kep_szin_2: ital.kep_szin_2, kep_szin_3: ital.kep_szin_3 };
}

// Az ital-kep.js a kategória kódját és ikonját várja; a színek a paletta jelenlegi állása szerint
export function kepAdatok(ital) {
    const fo = foKategoria(ital);
    return { ...ital, ...effektivSzinek(ital), kategoria: fo.kod, ikon: fo.ikon };
}

// A kinagyított kép: a kis formák (pl. likőrös üveg) is kitöltik a helyüket (ital-kep.js, formánként egyszer mér)
export function nagyKep(ital) {
    const kep = window.italKep.elemLetrehoz(kepAdatok(ital));
    kep.classList.add('nagy-kep');
    window.italKep.kitoltes(ital.kep_forma);
    return kep;
}

// Az ital fő színe osztályként (--szin): ebből lesz a lap és a kártya háttere
export const italSzinOsztaly = (ital) => (/^#[0-9a-f]{6}$/i.test(ital.kep_szin_1 || '') ? window.szinOsztaly(ital.kep_szin_1) : '');

export const receptje = (ital) => (foKategoria(ital)?.recept ? (osszetevokItalonkent.get(ital.id) || []) : []);

const szam = (n) => Number(n).toLocaleString(goatsNyelv.locale(), { maximumFractionDigits: 2 });

// ---------- Alkoholfok ----------

// Ha egy hozzávaló nincs a katalógusban, a nevében lévő szóból tippelünk (kisbetűvel, az első találat számít)
const TIPIKUS_FOK = [
    ['pálinka', 50], ['palinka', 50], ['abszint', 60], ['vodka', 40], ['rum', 40], ['gin', 40], ['whisky', 40],
    ['whiskey', 40], ['tequila', 38], ['cointreau', 40], ['jäger', 35], ['jager', 35], ['triple sec', 30],
    ['campari', 25], ['likőr', 20], ['likor', 20], ['baileys', 17], ['vermut', 15], ['martini', 15], ['aperol', 11],
    ['prosecco', 11], ['pezsgő', 11], ['bor', 12], ['sör', 5], ['cider', 5],
];

function hozzavaloFok(nev) {
    const n = String(nev || '').trim().toLowerCase();
    if (!n) return 0;
    // előbb a pontos név, utána a részleges egyezés
    const italok = [...kartyaItalok.values()].filter(i => i.alkohol_fok != null && i.nev);
    const talalat = italok.find(i => i.nev.toLowerCase() === n)
        || italok.find(i => n.includes(i.nev.toLowerCase()));
    if (talalat) return Number(talalat.alkohol_fok);
    return TIPIKUS_FOK.find(([szo]) => n.includes(szo))?.[1] ?? 0;
}

// Egy hozzávaló mennyisége közös mértékben (a "4 cl" és a "3 dl" egymáshoz mérhető legyen); mennyiség nélkül 0.
// Egy darab vagy öntet kb. 1 cl; ismeretlen egységnél (pl. rész) maga a szám.
const EGYSEG_ML = { ml: 1, cl: 10, dl: 100, l: 1000, db: 10, 'öntet': 10 };
const mertek = (o) => Math.max(0, Number(o.mennyiseg) || 0) * (EGYSEG_ML[String(o.egyseg || '').trim().toLowerCase()] || 1);

// Koktél becsült alkoholfoka: a hozzávalók fokának mennyiséggel súlyozott átlaga; null, ha nincs mit számolni
function becsultFok(recept) {
    const ossz = recept.reduce((s, o) => s + mertek(o), 0);
    const alkohol = recept.reduce((s, o) => s + mertek(o) * hozzavaloFok(o.nev), 0);
    return alkohol > 0 ? alkohol / ossz : null;
}

// "37,5%", koktélnál becslés: "~14%"; null, ha nem tudjuk
export function fokSzoveg(ital) {
    if (Number(ital.alkohol_fok) > 0) return `${szam(ital.alkohol_fok)}%`;
    const recept = receptje(ital);
    if (recept.length) {
        const fok = becsultFok(recept);
        return fok === null ? null : `~${Math.round(fok)}%`;
    }
    return ital.alkohol_fok != null || !foKategoria(ital)?.alkoholos ? '0%' : null;
}

// ---------- Megjelenítő darabok ----------

// Alkohol, (koktélnál) hozzávalók száma, típus: egymás melletti kis dobozok
export function adatDobozok(ital) {
    const doboz = (cim, ertek) => {
        const d = ujElem('span', 'adat-doboz');
        d.append(ujElem('small', '', cim), ujElem('b', '', ertek));
        return d;
    };
    const sor = ujElem('div', 'adat-dobozok');
    sor.append(doboz(tr('alcohol', 'Alkohol'), fokSzoveg(ital) || '–'));
    const hozzavalok = receptje(ital).length;
    if (hozzavalok) sor.append(doboz(tr('ingredient_count', 'Hozzávaló'), String(hozzavalok)));
    sor.append(doboz(tr('drink_kind', 'Típus'), italFajtaNev(ital)));
    return sor;
}

// Vízszintes csík arányos, színes részekkel: [{ arany, osztaly }]
export function aranyCsik(reszek, osztaly) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const ossz = reszek.reduce((s, r) => s + r.arany, 0);
    svg.setAttribute('class', osztaly);
    svg.setAttribute('viewBox', `0 0 ${ossz} 1`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    let x = 0;
    reszek.forEach(r => {
        const resz = document.createElementNS(NS, 'rect');
        resz.setAttribute('class', r.osztaly);
        resz.setAttribute('x', x);
        resz.setAttribute('width', r.arany);
        resz.setAttribute('height', 1);
        svg.appendChild(resz);
        x += r.arany;
    });
    return svg;
}

const RESZ_SZINEK = 6; // .resz-1 … .resz-6 (css/pages/ranglista-ablakok.css)

// Koktél összetétele: csík a mennyiségek arányában (mennyiség nélkül egy egység), alatta a hozzávalók
export function osszetetel(ital, legfeljebb = Infinity) {
    const recept = receptje(ital);
    const lathato = recept.slice(0, legfeljebb);
    const osztaly = (i) => `resz-${(i % RESZ_SZINEK) + 1}`;
    const doboz = ujElem('div', 'osszetetel');
    doboz.append(
        ujElem('h3', 'ital-lap-szakasz', tr('composition', 'Összetétel')),
        aranyCsik(lathato.map((o, i) => ({ arany: mertek(o) || 1, osztaly: osztaly(i) })), 'osszetetel-csik'),
    );
    lathato.forEach((o, i) => {
        const egyseg = o.egyseg || (ital.recept_mod === 'arany' ? tr('part_unit', 'rész') : '');
        const sor = ujElem('p', 'osszetetel-sor');
        sor.append(ujElem('i', osztaly(i)), ujElem('span', '', o.nev),
            ujElem('span', 'osszetetel-mennyi', `${o.mennyiseg != null ? szam(o.mennyiseg) : ''} ${egyseg}`.trim()));
        doboz.append(sor);
    });
    if (recept.length > lathato.length) doboz.append(ujElem('p', 'osszetetel-sor', `+${recept.length - lathato.length}`));
    return doboz;
}
