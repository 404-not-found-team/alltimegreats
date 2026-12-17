// Nyilvános Újdonságok oldal (ujdonsagok.html): idővonal, kiadásonként a változások területenként
// (Ranglista, Tartozások, Főoldal…) csoportosítva, a menü saját (filled) ikonjaival. A legfrissebb kiadás
// nyitva van, a régebbiek összecsukva (<details>). Az adat ugyanaz, mint a tesztelőoldalé
// (js/pages/tesztelok/tesztelok-ujdonsagok.js); ha egy bejegyzésből hiányzik a választott nyelv,
// az angol, végül a magyar jelenik meg.
// A terület a bejegyzés elejéből jön ("Ranglista: …"): ha az előtag maga a terület neve, levágjuk
// (", Egyenleg"-szerű pontosítás marad), egyébként a teljes szöveg megmarad, csak a csoportja más.
import { UJDONSAGOK } from './tesztelok-ujdonsagok.js';

// sorrend = a csoportok sorrendje egy kiadáson belül; minta: az előtagban keresett szavak (3 nyelven)
const TERULETEK = [
    { kulcs: 'ranglista', minta: /ranglist|tier list|ital|drink|getränk/ },
    { kulcs: 'tartozasok', minta: /tartozás|debts|schulden|költség|costs|kosten/ },
    { kulcs: 'fooldal', minta: /főoldal|home|startseite|naptár|calendar|kalender/ },
    { kulcs: 'jatekok', minta: /tabella|scoreboard|standings|tabelle|goats game|játékszabály|game rules|spielregeln/ },
    { kulcs: 'hanynapja', minta: /hány napja|days since|tage seit|sosem csináltam|never done|noch nie/ },
    { kulcs: 'kepek', minta: /képek|pictures|bilder/ },
];
const EGYEB = 'egyeb';
const TERULET_NEV = {
    ranglista: ['news_area_drinks', 'Ranglista'],
    tartozasok: ['news_area_debts', 'Tartozások'],
    fooldal: ['news_area_home', 'Főoldal'],
    jatekok: ['news_area_games', 'Tabella'],
    hanynapja: ['news_area_days', 'Hány napja'],
    kepek: ['news_area_pictures', 'Képek'],
    egyeb: ['news_area_other', 'Egyéb'],
};
// az előtag pontosan a terület neve: ilyenkor levágható
const TISZTA_NEV = new Set(['ranglista', 'tier list', 'rangliste', 'tartozások', 'debts', 'schulden', 'főoldal', 'home',
    'startseite', 'tabella', 'scoreboard', 'standings', 'tabelle', 'goats game', 'hány napja', 'days since', 'tage seit',
    'képek', 'pictures', 'bilder']);

function datumSzoveg(iso) {
    const [ev, ho, nap] = iso.split('-').map(Number);
    const locale = window.goatsNyelv?.locale?.() || 'hu-HU';
    return new Date(ev, ho - 1, nap).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
}

// "Főoldal, Egyenleg: a nagy összeg…" -> { terulet: 'fooldal', szoveg: 'Egyenleg: a nagy összeg…' }
function felbont(teljes) {
    const m = /^([^:]{2,40}):\s+(.+)$/s.exec(teljes);
    if (!m) return { terulet: EGYEB, szoveg: teljes };
    const elotag = m[1].trim();
    const kisbetus = elotag.toLowerCase();
    const terulet = TERULETEK.find(t => t.minta.test(kisbetus))?.kulcs || EGYEB;
    if (terulet === EGYEB) return { terulet, szoveg: teljes };

    const [fo, ...pontositas] = elotag.split(',').map(s => s.trim());
    if (!TISZTA_NEV.has(fo.toLowerCase())) return { terulet, szoveg: teljes };
    const maradek = m[2].charAt(0).toUpperCase() + m[2].slice(1);
    return { terulet, szoveg: pontositas.length ? `${pontositas.join(', ')}: ${m[2]}` : maradek };
}

function csoportosit(tetelek) {
    const csoportok = new Map();
    tetelek.forEach((t) => {
        const { terulet, szoveg } = felbont(t);
        if (!csoportok.has(terulet)) csoportok.set(terulet, []);
        csoportok.get(terulet).push(szoveg);
    });
    const sorrend = [...TERULETEK.map(t => t.kulcs), EGYEB];
    return [...csoportok].sort((a, b) => sorrend.indexOf(a[0]) - sorrend.indexOf(b[0]));
}

function ikon(terulet, kicsi = false) {
    const doboz = document.createElement('span');
    doboz.className = `ujdonsag-ikon terulet-${terulet}` + (kicsi ? ' kicsi' : '');
    doboz.setAttribute('aria-hidden', 'true');
    doboz.append(document.createElement('span'));
    return doboz;
}

function teruletNev(terulet) {
    const [kulcs, alap] = TERULET_NEV[terulet];
    return tr(kulcs, alap);
}

function teruletKartya(terulet, szovegek) {
    const kartya = document.createElement('div');
    kartya.className = `ujdonsag-terulet terulet-${terulet}`;
    const fej = document.createElement('h5');
    fej.append(ikon(terulet), teruletNev(terulet));
    const ul = document.createElement('ul');
    szovegek.forEach((szoveg) => {
        const li = document.createElement('li');
        li.textContent = szoveg;
        ul.append(li);
    });
    kartya.append(fej, ul);
    return kartya;
}

function kirajzol() {
    const doboz = document.getElementById('ujdonsag-lista');
    if (!doboz) return;

    // Az "Utolsó frissítés" a legfrissebb bejegyzés (a lista első eleme) dátuma, nem kézzel beírva
    const frissitve = document.getElementById('ujdonsag-frissitve');
    if (frissitve && UJDONSAGOK.length) {
        frissitve.dateTime = UJDONSAGOK[0].datum;
        frissitve.textContent = datumSzoveg(UJDONSAGOK[0].datum);
    }
    const ny = window.goatsNyelv?.aktualis?.() || 'hu';
    const elemek = UJDONSAGOK.map((bejegyzes, i) => {
        const tetelek = bejegyzes[ny] || bejegyzes.en || bejegyzes.hu;
        const csoportok = csoportosit(tetelek);

        const kiadas = document.createElement('details');
        kiadas.className = 'ujdonsag-kiadas' + (i === 0 ? ' friss' : '');
        kiadas.open = i === 0;

        const osszegzes = document.createElement('summary');
        const cim = document.createElement('span');
        cim.className = 'ujdonsag-kiadas-cim';
        const datum = document.createElement('time');
        datum.dateTime = bejegyzes.datum;
        datum.textContent = datumSzoveg(bejegyzes.datum);
        cim.append(datum);
        if (i === 0) {
            const jel = document.createElement('span');
            jel.className = 'ujdonsag-uj-jel';
            jel.textContent = tr('tst_new_badge', 'Új');
            cim.append(jel);
        }
        // nyíl, mint a Ranglista sávjainál: jobbra = csukva, lefelé (CSS forgatja) = nyitva
        const nyil = document.createElement('span');
        nyil.className = 'ujdonsag-nyil';
        nyil.setAttribute('aria-hidden', 'true');
        nyil.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"></path></svg>'; // statikus
        cim.append(nyil);

        // összecsukva: hány változás és melyik területeken
        const attekintes = document.createElement('span');
        attekintes.className = 'ujdonsag-attekintes';
        const db = document.createElement('span');
        db.textContent = tr('news_change_count', '{n} változás', { n: tetelek.length });
        attekintes.append(db, ...csoportok.map(([terulet]) => ikon(terulet, true)));
        osszegzes.append(cim, attekintes);

        const tartalom = document.createElement('div');
        tartalom.className = 'ujdonsag-teruletek';
        tartalom.append(...csoportok.map(([terulet, szovegek]) => teruletKartya(terulet, szovegek)));

        kiadas.append(osszegzes, tartalom);
        return kiadas;
    });
    doboz.replaceChildren(...elemek);
}

kirajzol();
window.goatsNyelv?.onValtozas?.(kirajzol);
