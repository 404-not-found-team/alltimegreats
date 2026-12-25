// Ranglista: az „Új ital” / szerkesztő ablak: kategória, kinézet (forma, minta, színek), hozzávalók, mentés.

import { italModositasa, receptMentese, ujItalMentese } from './ranglista-adat.js';
import { K, ujElem } from './ranglista-seged.js';
import { addItalKartyaToUI, frissitsItalKartyaDOM, megjelenitettMarka, megjelenitettNev } from './ranglista-kartyak.js';
import { effektivSzinek } from './ital-adatok.js';
import { zardItalErtekelesModal } from './ital-lap.js';
import { allapot, osszetevokItalonkent } from './ranglista-allapot.js';
import { alkalmazSzurot } from './ranglista-szuro.js';

// Az új ital űrlap kiszerelés-legördülője (sörnél; az első, a 0,5 l-es doboz az alap)
// A selectek helyén a közös lenyíló sor jelenik meg (goatsAblak.lenyilo, js/segedek/ablakok.js)
export function epitKiszerelesValaszto() {
    const select = document.getElementById('uj-ital-kiszereles');
    if (!select) return;
    select.replaceChildren(...K().KISZERELESEK.map(k => {
        const opt = document.createElement('option');
        opt.value = k.kod;
        opt.textContent = k.nev;
        return opt;
    }));
    goatsAblak.lenyilo(select);
    goatsAblak.lenyiloFrissit(select);
}

// ---------- Kinézet az űrlapon (italok.kep_forma, kep_minta, kep_szin_1/2/3) ----------
// A forma rajzokból, a minta pipás sorokból választható (a kiválasztott érték egy-egy rejtett mezőben van:
// #uj-ital-forma, #uj-ital-minta), a színek a böngésző saját színválasztójával. Mentett színek nincsenek.

const ALAP_SZINEK = { 1: '#e30613', 2: '#111111', 3: '#ffffff' };
const SZURKE_FORMA = { kep_szin_1: '#9a96a8', kep_szin_2: '#c9c6d3' };

// Csak a kiválasztott fajtához illő formák (ital-kep.js: KATEGORIA_FORMAK). Egy régebben mentett ital
// nem illő formája szerkesztéskor a sor végén megmarad, hogy ne vesszen el észrevétlenül.
export function epitFormaValaszto() {
    const kontener = document.getElementById('forma-valaszto');
    if (!kontener) return;
    const aktiv = document.getElementById('uj-ital-forma')?.value || '';
    const fajta = valasztottFoKategoria()?.kod;
    const formak = window.italKep.formakKategoriahoz(fajta);
    const regi = aktiv && !formak.some(([kod]) => kod === aktiv)
        ? window.italKep.FORMAK.filter(([kod]) => kod === aktiv)
        : [];
    const szinek = aktualisSzinek();
    const gomb = (kod, nev, tartalom) => {
        const g = ujElem('button', 'forma-csempe');
        g.type = 'button';
        g.setAttribute('role', 'radio');
        g.setAttribute('aria-checked', String(kod === aktiv));
        g.setAttribute('aria-label', nev);
        g.title = nev;
        g.classList.toggle('aktiv', kod === aktiv);
        g.append(tartalom);
        g.addEventListener('click', () => formaValaszt(kod));
        return g;
    };
    kontener.replaceChildren(
        gomb('', tr('form_none', 'Nincs (márkakép / ikon)'), ujElem('span', 'forma-nincs', tr('none', 'Nincs'))),
        ...[...formak, ...regi].map(([kod, nev]) => {
            const kep = window.italKep.elemLetrehoz({ nev, kep_forma: kod, ...(kod === aktiv ? szinek : SZURKE_FORMA) });
            kep.removeAttribute('role');
            kep.setAttribute('aria-hidden', 'true');
            return gomb(kod, nev, kep);
        }));
}

function formaValaszt(kod) {
    document.getElementById('uj-ital-forma').value = kod;
    formaValtozott();
}

// A minta-sorok csak a kiválasztott formához rajzolt mintákat mutatják (pipás sorok, mint a többi
// választó); ha a korábbi minta az új formához nincs meg, "Nincs" lesz
const PIPA_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"></path></svg>';

function epitMintaValaszto(ertek) {
    const mezo = document.getElementById('uj-ital-minta');
    const kontener = document.getElementById('minta-valaszto');
    if (!mezo || !kontener) return;
    const elozo = ertek !== undefined ? ertek : mezo.value;
    const forma = document.getElementById('uj-ital-forma')?.value || '';
    const elerheto = window.italKep.mintakFormahoz(forma);
    mezo.value = elerheto.some(([kod]) => kod === elozo) ? elozo : '';
    const sor = (kod, nev) => {
        const elem = ujElem('label', 'ablak-sor ablak-valaszto');
        const radio = ujElem('input');
        radio.type = 'radio';
        radio.name = 'uj-ital-minta-valaszto';
        radio.value = kod;
        radio.checked = kod === mezo.value;
        radio.addEventListener('change', () => {
            mezo.value = kod;
            mintaValtozott();
        });
        const pipa = ujElem('span', 'ablak-pipa');
        pipa.innerHTML = PIPA_SVG;
        elem.append(radio, ujElem('span', 'ablak-sor-szoveg', nev), pipa);
        return elem;
    };
    kontener.replaceChildren(sor('', tr('none', 'Nincs')), ...elerheto.map(([kod, nev]) => sor(kod, nev)));
    const csoport = document.getElementById('minta-group');
    if (csoport) csoport.hidden = elerheto.length === 0;
}

function formaValtozott() {
    epitMintaValaszto();
    mintaValtozott();
}

// Minta kiválasztásakor jelenik meg a minta saját színe (3. szín)
function mintaValtozott() {
    const vanMinta = !!document.getElementById('uj-ital-minta')?.value;
    const hely = document.getElementById('szin-3-hely');
    if (hely) hely.hidden = !vanMinta;
    kepElonezetFrissit();
}

// Névváltoztatáskor a felismert márka is követi a nevet, amíg a developer kézzel át nem írta a mezőt
let markaKezi = false;
export function nevValtozott() {
    const mezo = document.getElementById('uj-ital-marka');
    const felismert = window.italKep.markaNevbol(document.getElementById('uj-ital-nev').value);
    if (felismert && !markaKezi) mezo.value = felismert;
    kepElonezetFrissit();
}
export function markaValtozott() {
    markaKezi = true;
}

// A márka az adatbázisban kód (kisbetű, szám, kötőjel): "Jack Daniel's" -> "jack-daniels"
function markaKod(szoveg) {
    return szoveg.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || null;
}

// Az űrlapon most beállított színek (a 2. csak bekapcsolva, a 3. csak mintával)
function aktualisSzinek() {
    const ertek = (n) => document.getElementById(`uj-ital-szin-${n}`)?.value || null;
    const vanSzin2 = document.getElementById('uj-ital-van-szin-2')?.checked;
    const vanMinta = !!document.getElementById('uj-ital-minta')?.value;
    return { kep_szin_1: ertek(1), kep_szin_2: vanSzin2 ? ertek(2) : null, kep_szin_3: vanMinta ? ertek(3) : null };
}

// Az űrlap képmezőinek értéke mentéshez; forma nélkül minden mező üres.
function kepAdatokUrlapbol() {
    const forma = document.getElementById('uj-ital-forma')?.value || '';
    if (!forma) {
        return { kep_forma: null, kep_minta: null, kep_szin_1: null, kep_szin_2: null, kep_szin_3: null };
    }
    return {
        kep_forma: forma,
        kep_minta: document.getElementById('uj-ital-minta')?.value || null,
        ...aktualisSzinek(),
    };
}

// Az űrlap képmezőinek kitöltése (szerkesztéskor az ital adataival, új italnál alaphelyzetbe)
function kepMezokBeallit(ital = {}) {
    const szinek = effektivSzinek(ital);
    document.getElementById('uj-ital-forma').value = ital.kep_forma || '';
    epitMintaValaszto(ital.kep_minta || '');
    document.getElementById('uj-ital-van-szin-2').checked = !!szinek.kep_szin_2;
    [1, 2, 3].forEach(n => {
        document.getElementById(`uj-ital-szin-${n}`).value = szinek[`kep_szin_${n}`] || ALAP_SZINEK[n];
    });
    mintaValtozott();
    masodikSzinValtozott();
    // a kiválasztott forma rajza legyen látható a vízszintesen görgethető sorban
    requestAnimationFrame(() => {
        const sor = document.getElementById('forma-valaszto');
        const aktiv = sor?.querySelector('.forma-csempe.aktiv');
        if (sor && aktiv) sor.scrollLeft = Math.max(0, aktiv.offsetLeft - sor.offsetLeft - 8);
    });
}

// Élő előnézet: a kép a ranglista-kártyán látható névvel (márka + név), a színek kódja, a forma-rajzok
export function kepElonezetFrissit() {
    const adatok = kepAdatokUrlapbol();
    const resz = document.getElementById('kep-szinezes-resz');
    if (resz) resz.hidden = !adatok.kep_forma;

    const nev = document.getElementById('uj-ital-nev')?.value || '';
    const fo = valasztottFoKategoria();
    const elonezet = document.getElementById('kep-elonezet');
    if (elonezet) {
        elonezet.replaceChildren(window.italKep.elemLetrehoz(adatok.kep_forma
            ? { nev, ...adatok }
            : { nev, kategoria: fo?.kod, ikon: fo?.ikon }));
    }
    const marka = document.getElementById('elonezet-marka');
    const nevElem = document.getElementById('elonezet-nev');
    if (marka) marka.textContent = megjelenitettMarka(nev);
    if (nevElem) nevElem.textContent = megjelenitettNev(nev) || tr('drink_name', 'Ital neve');

    [1, 2, 3].forEach(n => {
        const kod = document.getElementById(`szin-${n}-kod`);
        if (kod) kod.textContent = (document.getElementById(`uj-ital-szin-${n}`)?.value || '').toUpperCase();
    });
    epitFormaValaszto();
}

// A második szín kapcsolója: kikapcsolva a 2. szín halvány és nem választható
export function masodikSzinValtozott() {
    const van = document.getElementById('uj-ital-van-szin-2')?.checked;
    document.getElementById('szin-2-sor')?.classList.toggle('ki', !van);
    const picker = document.getElementById('uj-ital-szin-2');
    if (picker) picker.disabled = !van;
    kepElonezetFrissit();
}

// Az új ital űrlap kategória-legördülője (a főkategóriák a táblából)
export function epitKategoriaValaszto() {
    const select = document.getElementById('uj-ital-kategoria');
    if (!select) return;
    select.replaceChildren(...K().fo.map(fo => {
        const opt = document.createElement('option');
        opt.value = String(fo.id);
        opt.textContent = K().nevForditva(fo);
        return opt;
    }));
    goatsAblak.lenyilo(select);
    goatsAblak.lenyiloFrissit(select);
}

export function nyisdUjItalModal() {
    if (window.goatsKapcsolok && !window.goatsKapcsolok.funkcioEngedelyezett('funkcio_italjavaslat')) {
        goatsAblak.toast(window.goatsKapcsolok.TILTVA_SZOVEG, 'info');
        return;
    }
    kategoriaValtozasCheck();
    kepMezokBeallit();
    // a közös ablak (js/segedek/ablakok.js): háttérre kattintás és Esc is bezár, a fókusz a névre kerül
    goatsAblak.nyit('uj-ital-modal', { bezaras: zardUjItalModal, fokusz: '#uj-ital-nev' });
}

// Bezáráskor az űrlap kiürül, és visszaáll az "új ital" állapotba (cím, gomb felirata)
export function zardUjItalModal() {
    goatsAblak.zar('uj-ital-modal');
    document.getElementById('uj-ital-nev').value = '';
    document.getElementById('uj-ital-szazalek').value = '';
    document.getElementById('uj-ital-kiszereles').selectedIndex = 0;
    document.getElementById('uj-ital-van-szin-2').checked = false;
    document.getElementById('szin-3-hely').hidden = true;
    document.getElementById('hozzavalok-lista').replaceChildren();
    allapot.szerkesztettItalId = null;
    mentesUtan = null;
    document.getElementById('marka-group').hidden = true;
    document.getElementById('uj-ital-jovahagyas-resz').hidden = true;
    document.getElementById('uj-ital-modal-cim').textContent = tr('new_drink', 'Új ital');
    document.getElementById('uj-ital-mentes-gomb').textContent = tr('add', 'Hozzáadás');
}

// A kiválasztott főkategória az új ital űrlapon
function valasztottFoKategoria() {
    return K().kategoria(Number(document.getElementById('uj-ital-kategoria')?.value)) || null;
}

// A felhasználó másik fajtát választott: ha a kiválasztott forma ehhez nem illik, "Nincs" lesz
// (a minta és a színek is vele együtt frissülnek), aztán a fajtától függő részek
export function kategoriaValtozott() {
    const formaMezo = document.getElementById('uj-ital-forma');
    if (formaMezo && !window.italKep.formaEngedett(valasztottFoKategoria()?.kod, formaMezo.value)) {
        formaMezo.value = '';
        formaValtozott();
    }
    kategoriaValtozasCheck();
}

export function kategoriaValtozasCheck() {
    const fo = valasztottFoKategoria();
    const resz = document.getElementById('koktel-összeallitas-resz');
    const alkoholGroup = document.getElementById('alkoholfok-group');
    const kiszerelesGroup = document.getElementById('kiszereles-group');

    if (alkoholGroup) alkoholGroup.hidden = !fo?.alkoholos;
    if (kiszerelesGroup) kiszerelesGroup.hidden = !fo?.kiszereles;
    // a kód is állíthatja az értékeket (új ital, szerkesztés): a lenyíló sorok felirata kövesse
    goatsAblak.lenyiloFrissit(document.getElementById('uj-ital-kategoria'));
    goatsAblak.lenyiloFrissit(document.getElementById('uj-ital-kiszereles'));
    kepElonezetFrissit(); // forma nélkül az előnézet a kategória ikonja

    if (resz) {
        const kevert = !!fo?.recept;
        resz.hidden = !kevert;
        if (kevert && document.getElementById('hozzavalok-lista').children.length === 0) {
            if (fo.kod === 'froccs') {
                ujHozzavaloSor('1', 'dl', 'Bor');
                ujHozzavaloSor('1', 'dl', 'Szóda');
            } else {
                ujHozzavaloSor();
            }
        }
    }
}

// A recept módja: 'arany' (pl. 1 rész : 2 rész) vagy 'pontos' (mennyiség + egység)
function modGombokBeallit(mod) {
    allapot.aktualisMod = mod;
    document.getElementById('mode-arany-btn')?.classList.toggle('active', mod === 'arany');
    document.getElementById('mode-pontos-btn')?.classList.toggle('active', mod === 'pontos');
}

// Módváltás a gombokkal: a meglévő sorok az új módhoz illő mezőket kapják, a beírt érték megmarad
export function valtsModot(mod) {
    if (allapot.aktualisMod === mod) return;
    modGombokBeallit(mod);
    frissitsMindenSorSemat();
}

// Új hozzávaló-sor a recept aljára (a "+" gomb, illetve szerkesztéskor a mentett hozzávalók)
export function ujHozzavaloSor(mennyiseg = '', egyseg = 'dl', nev = '') {
    const kontener = document.getElementById('hozzavalok-lista');
    if (!kontener) return;
    const sor = ujElem('div', 'hozzavalo-sor');
    sor.append(...keszitSorElemek(mennyiseg, egyseg, nev));
    kontener.appendChild(sor);
    frissitsTorlesGombokat();
}

// Hozzávaló-sor elemei DOM-építéssel: a felhasználó által írt szöveg value-ként kerül be,
// nem HTML-ként (XSS-védelem). A széles mező (név) kétszer annyi helyet kap.
function keszitInput(osztaly, szeles, placeholder, ertek, tipus = 'text') {
    const input = document.createElement('input');
    input.type = tipus;
    input.className = `sm-input ${osztaly} ${szeles ? 'nyujt-2' : 'nyujt'}`;
    input.placeholder = placeholder;
    input.value = ertek;
    return input;
}

function keszitTorlesGomb() {
    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.className = 'hozzavalo-torles-btn';
    gomb.setAttribute('aria-label', tr('delete', 'Törlés'));
    const ikon = document.createElement('span');
    ikon.className = 'rajz-ikon rajz-kuka';
    ikon.setAttribute('aria-hidden', 'true');
    gomb.appendChild(ikon);
    gomb.addEventListener('click', () => torolSor(gomb));
    return gomb;
}

const EGYSEGEK = ['dl', 'ml', 'cl', 'db', 'öntet'];

// Egy hozzávaló-sor mezői (mennyiség, egység, név) a recept módja szerint
function keszitSorElemek(mennyiseg, egyseg, nev) {
    if (allapot.aktualisMod === 'arany') {
        return [
            keszitInput('hozzavalo-mennyiseg', false, tr('amount', 'Mennyiség'), mennyiseg),
            keszitInput('hozzavalo-nev', true, tr('ingredient_name', 'Hozzávaló neve'), nev),
            keszitTorlesGomb(),
        ];
    }

    const select = ujElem('select', 'sm-input hozzavalo-egyseg nyujt');
    EGYSEGEK.forEach(e => {
        const option = ujElem('option', '', e);
        option.value = e;
        option.selected = e === egyseg;
        select.appendChild(option);
    });

    return [
        keszitInput('hozzavalo-nev', true, tr('ingredient_name', 'Hozzávaló neve'), nev),
        keszitInput('hozzavalo-mennyiseg', false, tr('amount', 'Mennyiség'), mennyiseg, 'number'),
        select,
        keszitTorlesGomb(),
    ];
}

// Módváltás után minden sor újraépül; a beírt mennyiség, egység és név megmarad
function frissitsMindenSorSemat() {
    document.querySelectorAll('#hozzavalok-lista .hozzavalo-sor').forEach(sor => {
        const mennyiseg = sor.querySelector('.hozzavalo-mennyiseg')?.value || '';
        const egyseg = sor.querySelector('.hozzavalo-egyseg')?.value || 'dl';
        const nev = sor.querySelector('.hozzavalo-nev')?.value || '';
        sor.replaceChildren(...keszitSorElemek(mennyiseg, egyseg, nev));
    });
    frissitsTorlesGombokat();
}

// Az utolsó sor nem törölhető (legalább egy hozzávaló-sor mindig marad)
function torolSor(gomb) {
    const kontener = document.getElementById('hozzavalok-lista');
    if (kontener.children.length < 2) return;
    gomb.parentElement.remove();
    frissitsTorlesGombokat();
}

function frissitsTorlesGombokat() {
    const sorok = document.querySelectorAll('#hozzavalok-lista .hozzavalo-sor');
    sorok.forEach(sor => {
        const gomb = sor.querySelector('.hozzavalo-torles-btn');
        if (gomb) gomb.disabled = sorok.length < 2;
    });
}

// Az űrlapon beírt hozzávalók mentéshez (üres nevű sor kimarad; a mennyiség szám vagy null)
function hozzavalokUrlapbol() {
    const hozzavalok = [];
    document.querySelectorAll('#hozzavalok-lista .hozzavalo-sor').forEach((sor, i) => {
        const mennyiseg = (sor.querySelector('.hozzavalo-mennyiseg')?.value || '').trim().replace(',', '.');
        const egyseg = sor.querySelector('.hozzavalo-egyseg')?.value || (allapot.aktualisMod === 'arany' ? 'rész' : 'dl');
        const nev = (sor.querySelector('.hozzavalo-nev')?.value || '').trim();
        if (!nev) return;
        hozzavalok.push({
            sorrend: i + 1,
            nev: nev.slice(0, 60),
            mennyiseg: /^\d+(\.\d+)?$/.test(mennyiseg) ? Number(mennyiseg) : null,
            egyseg,
        });
    });
    return hozzavalok;
}

// A recept mentése és a helyi gyorsítótár (osszetevokItalonkent) frissítése.
// Szerkesztéskor a régi hozzávalók előbb törlődnek.
async function receptMentes(italId, hozzavalok, szerkesztes) {
    if (!szerkesztes && hozzavalok.length === 0) return true;
    const rendben = await receptMentese(italId, hozzavalok, szerkesztes);
    if (!rendben) {
        goatsAblak.toast(tr('err_ingredients_save', 'Az ital elmentve, de a hozzávalók mentése nem sikerült.'), 'hiba');
        return false;
    }
    if (hozzavalok.length > 0) osszetevokItalonkent.set(italId, hozzavalok);
    else osszetevokItalonkent.delete(italId);
    return true;
}

// Mentés közben ne lehessen kétszer megnyomni
function mentesGombokTiltasa(tilt) {
    ['uj-ital-mentes-gomb', 'uj-ital-jovahagyas-gomb'].forEach(id => { document.getElementById(id).disabled = tilt; });
}

// Az "Új ital" ablak Hozzáadás / Mentés gombja: új italnál javaslatot ment (jóváhagyásig csak a
// javasló és a csoportja látja), szerkesztéskor (developer) a meglévő italt módosítja.
// jovahagyas: a „Mentés és jóváhagyás” gomb adja át (developer oldal), a mentesUtan kapja meg
export async function mentUjItal(jovahagyas = false) {
    const nev = document.getElementById('uj-ital-nev').value.trim();
    const fo = valasztottFoKategoria();
    const szazalek = document.getElementById('uj-ital-szazalek').value.trim();

    if (!nev) {
        goatsAblak.toast(tr('err_drink_name', 'Add meg az ital nevét.'), 'hiba');
        return;
    }
    if (!fo) {
        goatsAblak.toast(tr('err_choose_category', 'Válassz kategóriát.'), 'hiba');
        return;
    }

    // Ami új italnál és szerkesztésnél is ugyanígy mentődik
    const italAdat = {
        nev,
        marka: document.getElementById('marka-group').hidden
            ? window.italKep.markaNevbol(nev)
            : markaKod(document.getElementById('uj-ital-marka').value),
        kategoria_id: fo.id,
        alkohol_fok: fo.alkoholos ? (szazalek ? parseFloat(szazalek) : null) : 0,
        kiszereles: fo.kiszereles ? (document.getElementById('uj-ital-kiszereles')?.value || null) : null,
        recept_mod: fo.recept ? allapot.aktualisMod : null,
        ...kepAdatokUrlapbol(),
    };
    const hozzavalok = fo.recept ? hozzavalokUrlapbol() : [];
    const szerkesztettId = allapot.szerkesztettItalId;
    const utana = mentesUtan;

    mentesGombokTiltasa(true);
    const { data, error } = szerkesztettId
        ? await italModositasa(szerkesztettId, italAdat)
        : await ujItalMentese({
            ...italAdat,
            jovahagyva: false,
            javasolta_id: window.goatsAuth?.getState()?.user?.id || null,
        });
    if (error) {
        mentesGombokTiltasa(false);
        goatsAblak.toast(tr('err_saving_msg', 'Hiba történt a mentéskor: {msg}', { msg: error.message }), 'hiba');
        return;
    }

    const receptRendben = await receptMentes(data.id, hozzavalok, !!szerkesztettId);
    mentesGombokTiltasa(false);

    if (utana) {
        zardUjItalModal();
        // hiányos recepttel nem hagyjuk jóvá
        await utana(data, jovahagyas && receptRendben);
        return;
    }
    if (szerkesztettId) frissitsItalKartyaDOM(data.id, data);
    else addItalKartyaToUI(data);
    alkalmazSzurot();
    zardUjItalModal();
}

// ---------- Szerkesztés (developer) ----------

// A ranglistán a kinagyított ital adatainak módosítása
export function nyisdSzerkesztesModal() {
    if (!allapot.aktivItalAdat || !window.goatsAuth?.isDeveloper?.()) return;
    const ital = allapot.aktivItalAdat;
    zardItalErtekelesModal();
    nyisdItalSzerkesztot(ital, osszetevokItalonkent.get(ital.id) || []);
}

// Az űrlap megnyitása egy meglévő ital adataival. javaslatMentve(ital, jovahagyas): a developer oldal adja meg
// a jóváhagyásra váró javaslatoknál; ilyenkor „Mentés és jóváhagyás” gomb is van, és mentés után ez fut le.
let mentesUtan = null;
export function nyisdItalSzerkesztot(ital, recept, javaslatMentve = null) {
    allapot.szerkesztettItalId = ital.id;
    mentesUtan = javaslatMentve;

    document.getElementById('uj-ital-modal-cim').textContent = javaslatMentve
        ? tr('edit_suggestion', 'Javaslat szerkesztése')
        : tr('edit_drink', 'Ital szerkesztése');
    document.getElementById('uj-ital-jovahagyas-resz').hidden = !javaslatMentve;
    document.getElementById('marka-group').hidden = false;
    document.getElementById('uj-ital-marka').value = ital.marka || '';
    markaKezi = false;
    document.getElementById('uj-ital-mentes-gomb').textContent = tr('save', 'Mentés');

    document.getElementById('uj-ital-nev').value = ital.nev || '';
    document.getElementById('uj-ital-kategoria').value = String(ital.kategoria_id);
    document.getElementById('uj-ital-szazalek').value = ital.alkohol_fok ?? '';
    document.getElementById('uj-ital-kiszereles').value = ital.kiszereles || 'dobozos';
    kepMezokBeallit(ital);

    modGombokBeallit(ital.recept_mod === 'pontos' ? 'pontos' : 'arany');

    document.getElementById('hozzavalok-lista').replaceChildren();
    recept.forEach(r => ujHozzavaloSor(r.mennyiseg ?? '', r.egyseg || 'dl', r.nev || ''));

    // Beállítja a láthatóságokat (alkoholfok/kiszerelés/recept-rész), és ha recept-es kategória,
    // de nincs mentett hozzávaló, indít egy üres sorral
    kategoriaValtozasCheck();

    goatsAblak.nyit('uj-ital-modal', { bezaras: zardUjItalModal, fokusz: '#uj-ital-nev' });
}
