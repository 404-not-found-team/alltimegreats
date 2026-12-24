// Ranglista: a szintek kártyái (S–D), a forrásdobozok és az italkártyák felépítése, és a szint összes itala panelben.

import { K, alKulcs, billentyuvelKattinthato, ujElem } from './ranglista-seged.js';
import { allapot } from './ranglista-allapot.js';
import { foKategoria, italBeallit, kepAdatok } from './ital-adatok.js';
import { nyisdItalLapot } from './ital-lap.js';
import { lapHuzas } from '../../segedek/lap-huzas.js';

// A kártyán megjelenő név márka nélkül (pl. "Finlandia Mango" -> "Mango"); a márka külön, fölötte
// kis sorban látszik (megjelenitettMarka), így a "Kozel Premium" sem csak "Premium"-ként jelenik meg.
export function megjelenitettNev(nev) {
    return window.italKep.nevMarkaNelkul(nev);
}

// A kártyán a név fölötti kis, halvány sor: a márka (pl. "Finlandia"). Üres, ha az ital nem márkás, vagy
// ha a neve csak a márkából áll (pl. "Jägermeister"); ilyenkor a név két sorba is törhet (lásd feliratBeallit).
export function megjelenitettMarka(nev) {
    const teljes = String(nev || '');
    const rovid = window.italKep.nevMarkaNelkul(teljes);
    if (rovid === teljes) return '';
    return teljes.slice(0, teljes.length - rovid.length).replace(/[\s\-–:,.]+$/, '').trim();
}

// A kártya felirata: márkás italnál két külön sor (márka + név, mindkettő egysoros, a végén "…"),
// márka nélkül a név kapja mindkét sor helyét, és két sorba törhet (pl. "Krokodilos fogkrém").
// A felirat magassága mindkét esetben ugyanannyi, így a kártyák egy vonalban maradnak.
function feliratBeallit(felirat, nev) {
    const marka = megjelenitettMarka(nev);
    const nevElem = ujElem('span', marka ? 'ital-nev' : 'ital-nev ket-sor', megjelenitettNev(nev));
    if (marka) felirat.replaceChildren(ujElem('span', 'ital-marka', marka), nevElem);
    else felirat.replaceChildren(nevElem);
    felirat.title = nev || '';
}

// Egy tároló kártyáit ábécésorrendbe teszi a nevük alapján
export function rendezKartyakatContainerben(container) {
    if (!container) return;
    const kartyak = Array.from(container.querySelectorAll(':scope > .ital-kartya'));

    kartyak.sort((a, b) => {
        const nevA = (a.dataset.nev || '').trim();
        const nevB = (b.dataset.nev || '').trim();
        // A Tátrateák egymás közt alkoholfok szerint növekvő sorrendben (22, 32, 52, …); a nevük
        // úgyis egy tömbbe esik ábécében, így csak ezen a blokkon belül változik a sorrend. Ha
        // valamelyiknek nincs megadva alkoholfoka, az a blokk végére kerül, majd név szerint.
        if ((a.dataset.marka || '').toLowerCase() === 'tatratea'
            && (b.dataset.marka || '').toLowerCase() === 'tatratea') {
            const fokA = parseFloat(a.dataset.alkohol);
            const fokB = parseFloat(b.dataset.alkohol);
            const szamA = Number.isNaN(fokA) ? Infinity : fokA;
            const szamB = Number.isNaN(fokB) ? Infinity : fokB;
            if (szamA !== szamB) return szamA - szamB;
        }
        return nevA.localeCompare(nevB, 'hu', { sensitivity: 'base' });
    });

    kartyak.forEach(kartya => container.appendChild(kartya));
}

// A tier-sor (S..D) kártyatárolója
export function tierKontener(kod) {
    return document.querySelector(`.ranglista-dropzone[data-tier="${kod}"]`);
}

// A kártya helye a forrásdobozban: az alkategória-csoportja, vagy a főkategória listája
export function forrasKontener(kartya) {
    const fo = kartya.dataset.kategoria;
    const al = kartya.dataset.alkategoria || '';
    return document.querySelector(`.ital-alcsoport-lista[data-alkulcs="${alKulcs(fo, al)}"]`)
        || document.querySelector(`.ital-lista[data-kategoria="${fo}"]`)
        || document.querySelector('.ital-lista[data-kategoria="egyeb"]');
}

// ---------- Felépítés ----------

// A szintek jelentése a betű mellett
const SZINT_NEVEK = {
    S: tr('tier_name_s', 'Legjobb'),
    A: tr('tier_name_a', 'Nagyon jó'),
    B: tr('tier_name_b', 'Jó'),
    C: tr('tier_name_c', 'Közepes'),
    D: tr('tier_name_d', 'Gyenge'),
};

// Szintenként egy kártya a szint színével: fent a betű, a jelentése és a darabszám, alatta az italok egy
// oldalra görgethető polcon. A darabszámra bökve a szint összes itala egy panelben, rácsban látszik.
export function epitTierek() {
    const kontener = document.getElementById('kategoriak-kontener');
    if (!kontener) return;
    kontener.replaceChildren(...Object.entries(SZINT_NEVEK).map(([kod, nev]) => {
        const sor = ujElem('section', 'rl-sav');
        sor.dataset.tier = kod;
        sor.setAttribute('aria-label', tr('tier_n', '{tier} szint', { tier: kod }));
        const vizjel = ujElem('span', 'rl-sav-vizjel', kod);
        vizjel.setAttribute('aria-hidden', 'true');

        const fej = ujElem('div', 'rl-sav-fej');
        const db = ujElem('button', 'rl-sav-db');
        db.type = 'button';
        db.setAttribute('aria-haspopup', 'dialog');
        db.addEventListener('click', () => nyisdSzintAblakot(kod));
        fej.append(ujElem('b', 'rl-sav-betu', kod), ujElem('h2', 'csak-olvaso', nev), db);

        const kartyaHely = ujElem('div', 'ranglista-dropzone');
        kartyaHely.dataset.tier = kod;
        sor.append(vizjel, fej, kartyaHely, ujElem('p', 'rl-sav-ures', tr('tier_empty', 'Még nincs itt ital')));
        return sor;
    }));
    lapHuzas(document.getElementById('szint-ablak'), zardSzintAblakot);
}

// A szintek fejléce: hány (szűrő szerint látható) ital van benne.
// A ranglista-szuro.js hívja minden szűrés / áthelyezés után.
export function frissitsSavokat() {
    document.querySelectorAll('.rl-sav').forEach(sor => {
        const n = sor.querySelectorAll('.ital-kartya:not([hidden])').length;
        const db = sor.querySelector('.rl-sav-db');
        db.textContent = tr('drinks_count', '{n} ital', { n });
        db.disabled = n === 0;
        sor.classList.toggle('ures', n === 0);
    });
}

// ---------- A szint összes itala ----------

function nyisdSzintAblakot(kod) {
    const kartyak = [...tierKontener(kod).querySelectorAll('.ital-kartya:not([hidden])')];
    const ablak = document.getElementById('szint-ablak');
    ablak.dataset.tier = kod;
    document.getElementById('szint-ablak-betu').textContent = kod;
    document.getElementById('szint-ablak-nev').textContent = SZINT_NEVEK[kod];
    document.getElementById('szint-ablak-db').textContent = tr('drinks_count', '{n} ital', { n: kartyak.length });
    // másolatok: az eredeti kártyák a polcon maradnak
    document.getElementById('szint-ablak-lista').replaceChildren(...kartyak.map(kartya => {
        const masolat = kartya.cloneNode(true);
        masolat.removeAttribute('id');
        billentyuvelKattinthato(masolat, () => {
            zardSzintAblakot();
            nyisdItalLapot(kartya);
        });
        return masolat;
    }));
    goatsAblak.nyit('szint-ablak', { bezaras: zardSzintAblakot });
}

export function zardSzintAblakot() {
    goatsAblak.zar('szint-ablak');
    document.getElementById('szint-ablak-lista').replaceChildren(); // a szűrő számlálói ne lássák a másolatokat
}

// Egy alkategória-csoport a forrásdobozban: csík a nevével, alatta a kártyák helye
function alcsoport(cim, kulcs) {
    const csoport = ujElem('div', 'ital-alcsoport');
    const lista = ujElem('div', 'ital-alcsoport-lista');
    lista.dataset.alkulcs = kulcs;
    csoport.append(ujElem('h4', 'ital-alcsoport-cim', cim), lista);
    return csoport;
}

// Főkategóriánként egy lenyitható doboz; ha vannak alkategóriái, azokon belül alcsoportok
// (alkategóriánként egy; az alkategória nélküli italok a lista alján egy "Egyéb" csoportba kerülnek)
export function epitForrasDobozok() {
    const kontener = document.getElementById('forras-dobozok-kontener');
    if (!kontener) return;
    kontener.replaceChildren(...K().fo.map(fo => {
        const doboz = ujElem('div', 'forras-doboz csukva');
        doboz.dataset.kategoria = fo.kod;
        // fejléc: név · "43 hátra" · nyíl, alatta egy sáv, ami tele indul és fogy, ahogy rangsoroltok (frissitsSzamlalokat)
        const fejlec = ujElem('div', 'forras-fejlec');
        fejlec.setAttribute('aria-expanded', 'false');
        billentyuvelKattinthato(fejlec, () => {
            const csukva = doboz.classList.toggle('csukva');
            fejlec.setAttribute('aria-expanded', String(!csukva));
        });
        const cim = ujElem('h3', '', K().nevForditva(fo));
        const szamlalo = ujElem('span', 'ital-szamlalo', '');
        const nyil = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        nyil.setAttribute('class', 'forras-nyil');
        nyil.setAttribute('viewBox', '0 0 24 24');
        nyil.setAttribute('aria-hidden', 'true');
        const ut = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        ut.setAttribute('d', 'M9 6l6 6-6 6');
        nyil.appendChild(ut);
        const haladas = ujElem('progress', 'sav-jelzo forras-haladas');
        haladas.max = 1;
        haladas.value = 1;
        haladas.setAttribute('aria-hidden', 'true');
        fejlec.append(cim, szamlalo, nyil, haladas);

        const lista = ujElem('div', 'ital-lista');
        lista.dataset.kategoria = fo.kod;
        const alok = K().alkategoriai(fo.id);
        if (alok.length > 0) {
            lista.classList.add('van-alcsoport');
            alok.forEach(al => lista.appendChild(alcsoport(K().nevForditva(al), al.kod)));
            // Az alkategória nélküli italok a lista alján egy "Egyéb" csoportba kerülnek; üresen
            // (vagy ha a szűrő mindet elrejti) a csíkja sem látszik
            lista.appendChild(alcsoport(tr('other', 'Egyéb'), alKulcs(fo.kod, '')));
        }
        doboz.append(fejlec, lista);
        return doboz;
    }));
}

// Kisebb kiszerelés (0,33 l-es doboz): a képe valamivel kisebb az alap 0,5 l-esnél
const kisebbKiszereles = (ital) => ital.kiszereles === 'dobozos_330';

// A kártya adatai (data-*), amiből a szűrő, a rendezés és a forrásdoboz dolgozik. Új kártyánál és
// szerkesztés utáni frissítésnél is ez fut.
function kartyaAdatokBeallit(kartya, ital) {
    italBeallit(kartya.id, ital);
    const fo = foKategoria(ital);
    const al = K().alkategoria(ital);
    kartya.dataset.kategoria = fo.kod;
    kartya.dataset.alkategoria = al ? al.kod : '';
    kartya.dataset.zeroSzuro = fo.zero_szuro ? '1' : '0';
    kartya.dataset.zero = K().zero(ital) ? '1' : '0';
    // teljes név (márkával) a rendezéshez; a felirat márka nélküli
    kartya.dataset.nev = ital.nev || '';
    // a márka és az alkoholfok is a rendezéshez kell (a Tátrateák alkoholfok szerint)
    kartya.dataset.marka = megjelenitettMarka(ital.nev);
    kartya.dataset.alkohol = ital.alkohol_fok != null ? String(ital.alkohol_fok) : '';
    // a 0,33 l-es doboz valamivel kisebb képet kap (css: .kisebb-kiszereles)
    kartya.classList.toggle('kisebb-kiszereles', kisebbKiszereles(ital));
    kartya.setAttribute('aria-label', ital.nev || '');
}

// Új italkártya a forrásdobozba (rendez = false-szal a hívó rendez a végén egyszerre)
export function addItalKartyaToUI(ital, rendez = true) {
    if (!K().fo.length) return;
    const kartya = ujElem('div', 'ital-kartya');
    kartya.id = `ital-${ital.id}`;
    kartyaAdatokBeallit(kartya, ital);

    const felirat = ujElem('span', 'ital-felirat');
    feliratBeallit(felirat, ital.nev);
    kartya.append(window.italKep.elemLetrehoz(kepAdatok(ital)), felirat);

    // A saját, még jóváhagyatlan italon jelvény (mást a szerver nem is ad vissza jóváhagyatlanul)
    const sajatJavaslat = !ital.jovahagyva && !!ital.javasolta_id
        && ital.javasolta_id === window.goatsAuth?.getState()?.user?.id;
    if (sajatJavaslat) {
        kartya.classList.add('sajat-javaslat');
        kartya.appendChild(ujElem('span', 'jovahagyasra-var', tr('pending_approval', 'Jóváhagyásra vár')));
    }

    billentyuvelKattinthato(kartya, () => nyisdItalLapot(kartya));

    const cel = forrasKontener(kartya);
    if (!cel) return;
    cel.appendChild(kartya);
    if (rendez) rendezKartyakatContainerben(cel);
}

// A kártya adatainak frissítése a meglévő DOM-elemen, helyben - nem mozgatja ki a már rangsorolt
// italt a tier-dobozból, csak a még a forrás-dobozban lévőket teszi át az (esetleg módosult) kategóriájukba.
export function frissitsItalKartyaDOM(italId, ital) {
    const kartya = document.getElementById(`ital-${italId}`);
    if (!kartya) return;

    kartyaAdatokBeallit(kartya, ital);

    const regiKep = kartya.querySelector('img, .ital-ikon, .ital-szinezett');
    const ujKep = window.italKep.elemLetrehoz(kepAdatok(ital));
    if (regiKep) regiKep.replaceWith(ujKep); else kartya.insertBefore(ujKep, kartya.firstChild);

    const felirat = kartya.querySelector('.ital-felirat');
    if (felirat) feliratBeallit(felirat, ital.nev);

    // Ha még nincs rangsorolva (a forrás-dobozban van), a kategóriaváltozás miatt a megfelelő helyre kerül
    if (!kartya.closest('.ranglista-dropzone')) {
        const ujCel = forrasKontener(kartya);
        if (ujCel && ujCel !== kartya.parentElement) ujCel.appendChild(kartya);
        if (kartya.parentElement) rendezKartyakatContainerben(kartya.parentElement);
    }

    allapot.aktivItalAdat = ital;
}
