// Developer oldal, Javaslatok fül: két alfül (Italok / Hány napja). Mindkettőben fent a jóváhagyásra várók,
// alatta a már jóváhagyottak:
// - Italok: javaslatok (Jóváhagy / Szerkeszt: a Ranglista űrlapja / Elutasít), alatta a katalógus kereséssel és
//   törléssel (developer_ital_torlese: a szavazatok, a recept és a ranglista-helyek is törlődnek).
// - Hány napja: sablonjavaslatok fordítással, alatta a jóváhagyott sablonok (ceruza: nevek javítása,
//   kuka: törlés a belőle készült számlálókkal együtt, developer_hn_sablon_torlese).
// Csak developernek (az adatbázisban: developer): az developer.js a jogosultság-ellenőrzés után tölti be, és
// minden RPC a szerveren is ellenőrzi a szerepkört. Az adatbázis-hívások az developer-adat.js-ben vannak.
import * as adat from './developer-adat.js';
import { italUrlap } from './developer-ital-urlap.js';
import { nyisdItalSzerkesztot } from '../ranglista/ranglista-urlap.js';

const $ = (id) => document.getElementById(id);
const K = () => window.italKategoriak;

// Saját, statikus ikonok (nem felhasználói adat)
const KUKA = '<span class="rajz-ikon rajz-kuka" aria-hidden="true"></span>';
const CERUZA = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"></path><path d="M14 6l4 4"></path></svg>';

function ujElem(tag, osztaly = '', szoveg = '') {
    const elem = document.createElement(tag);
    if (osztaly) elem.className = osztaly;
    if (szoveg) elem.textContent = szoveg;
    return elem;
}

function gomb(szoveg, osztaly = '') {
    const g = ujElem('button', `developer-gomb ${osztaly}`.trim(), szoveg);
    g.type = 'button';
    return g;
}

// Ikon-gomb (kuka, ceruza); ikonSvg csak saját, statikus ikon
function ikonGomb(ikonSvg, cimke, osztaly = '') {
    const g = ujElem('button', `developer-ikon-gomb ${osztaly}`.trim());
    g.type = 'button';
    g.innerHTML = ikonSvg;
    g.setAttribute('aria-label', cimke);
    g.title = cimke;
    return g;
}

function bemenet(ertek, cimke, maxHossz = 40) {
    const m = ujElem('input', 'developer-bemenet');
    m.type = 'text';
    m.maxLength = maxHossz;
    m.value = ertek || '';
    m.placeholder = cimke;
    m.setAttribute('aria-label', cimke);
    return m;
}

function allapotIr(elemId, szoveg, tipus) {
    const elem = $(elemId);
    if (!elem) return;
    elem.textContent = szoveg;
    elem.className = `developer-allapot ${tipus ? `allapot-${tipus}` : ''}`;
}
const allapot = (szoveg, tipus) => allapotIr('developerJavaslatokAllapot', szoveg, tipus);
const katalogusAllapot = (szoveg, tipus) => allapotIr('developerKatalogusAllapot', szoveg, tipus);
const sablonAllapot = (szoveg, tipus) => allapotIr('developerHnSablonokAllapot', szoveg, tipus);

function datumSzoveg(iso) {
    return iso ? new Date(iso).toLocaleDateString(goatsNyelv.locale()) : '';
}

function uresSor(szoveg) {
    return ujElem('li', 'developer-sor developer-ures', szoveg);
}

// A fül jelvénye a két fajta együttes száma; az alfüleken külön-külön
const darabok = { ital: 0, sablon: 0 };
function darab(db, fajta = 'ital') {
    darabok[fajta] = db;
    const osszes = darabok.ital + darabok.sablon;
    const jelveny = $('developerJavaslatokDb');
    jelveny.hidden = !osszes;
    jelveny.textContent = osszes ? String(osszes) : '';
    $('developerItalFuggoDb').textContent = darabok.ital ? String(darabok.ital) : '';
    $('developerHnFuggoDb').textContent = darabok.sablon ? String(darabok.sablon) : '';
}

// ---------- Alfülek ----------

function alfulekBekotese() {
    const gombok = document.querySelectorAll('.developer-alful-gomb');
    gombok.forEach(g => g.addEventListener('click', () => {
        gombok.forEach(m => {
            const aktiv = m === g;
            m.setAttribute('aria-selected', String(aktiv));
            $(m.dataset.alful).hidden = !aktiv;
        });
    }));
}

// ---------- Italjavaslatok (list_pending_drinks / approve_drink / reject_drink) ----------

// A javaslat részletei egy sorban: kategória · márka · kiszerelés · alkoholfok · recept
function reszletSzoveg(javaslat, ital, recept) {
    const fo = ital ? K().kategoria(ital.kategoria_id) : null;
    const reszek = [fo?.nev || javaslat.kategoria];
    reszek.push(javaslat.marka ? tr('brand_x', 'márka: {brand}', { brand: javaslat.marka }) : tr('no_brand', 'márka nélkül'));
    if (ital?.kiszereles) reszek.push(K().kiszerelesNev(ital.kiszereles));
    if (fo?.alkoholos && ital?.alkohol_fok !== null && ital?.alkohol_fok !== undefined) reszek.push(`${ital.alkohol_fok}%`);
    if (recept?.length) {
        const egyseg = (h) => h.egyseg || (ital?.recept_mod === 'arany' ? tr('part_unit', 'rész') : '');
        reszek.push(tr('recipe_x', 'recept: {list}', { list: recept.map(h => `${h.nev} ${h.mennyiseg ?? ''} ${egyseg(h)}`.replace(/\s+/g, ' ').trim()).join(', ') }));
    }
    return reszek.filter(Boolean).join(' · ');
}

function javaslatSor(javaslat, ital, recept) {
    const li = ujElem('li', 'developer-sor developer-javaslat');
    const szoveg = ujElem('div', 'developer-sor-szoveg');
    const datum = datumSzoveg(javaslat.created_at);
    szoveg.append(
        ujElem('span', 'developer-sor-nev', javaslat.nev || tr('unnamed', '(névtelen)')),
        ujElem('span', 'developer-sor-leiras', reszletSzoveg(javaslat, ital, recept)),
        ujElem('span', 'developer-sor-leiras', tr('suggested_by', 'javasolta: {name}', { name: javaslat.javasolta_nev || tr('unknown', 'ismeretlen') }) + (datum ? ` · ${datum}` : ''))
    );

    const gombok = ujElem('div', 'developer-sor-gombok');
    const jovahagy = gomb(tr('approve', 'Jóváhagy'));
    jovahagy.addEventListener('click', () => dontes('approve_drink', javaslat, tr('drink_approved', '{name}: jóváhagyva, bekerült a katalógusba.', { name: javaslat.nev }), gombok));
    const szerkeszt = gomb(tr('edit', 'Szerkesztés'), 'masodlagos');
    szerkeszt.disabled = !ital; // a részletek nélkül üres űrlap írná felül az italt
    szerkeszt.addEventListener('click', () => javaslatSzerkesztese(ital, recept, gombok));
    const elutasit = gomb(tr('reject', 'Elutasít'), 'veszelyes');
    elutasit.addEventListener('click', async () => {
        if (!await goatsAblak.megerosites(tr('confirm_reject_drink', 'Biztosan elutasítod és törlöd ezt az italt: „{name}”? Ez nem vonható vissza.', { name: javaslat.nev }), { gomb: tr('reject', 'Elutasít'), veszely: true })) return;
        dontes('reject_drink', javaslat, tr('drink_rejected', '{name}: elutasítva, törölve.', { name: javaslat.nev }), gombok);
    });
    gombok.append(jovahagy, szerkeszt, elutasit);

    li.append(szoveg, gombok);
    return li;
}

// Jóváhagyás előtti javítás a Ranglista ital-űrlapján (minden adat); a kész ital mentés után egyből jóvá is hagyható
async function javaslatSzerkesztese(ital, recept, gombok) {
    try {
        await italUrlap();
    } catch (err) {
        console.error('Az ital-űrlap betöltése nem sikerült:', err);
        return allapot(tr('err_operation', 'Hiba a művelet során.'), 'hiba');
    }
    nyisdItalSzerkesztot(ital, recept || [], async (mentett, jovahagyas) => {
        if (jovahagyas) return dontes('approve_drink', mentett, tr('drink_approved', '{name}: jóváhagyva, bekerült a katalógusba.', { name: mentett.nev }), gombok);
        allapot(tr('saved_x', '{name}: mentve.', { name: mentett.nev }), 'ok');
        await javaslatBetoltes();
    });
}

async function dontes(rpc, javaslat, siker, gombok) {
    gombok.querySelectorAll('button').forEach(g => { g.disabled = true; });
    const { error } = await adat.italJavaslatDontes(rpc, javaslat.id);
    if (error) {
        allapot(error.message || tr('err_operation', 'Hiba a művelet során.'), 'hiba');
        gombok.querySelectorAll('button').forEach(g => { g.disabled = false; });
        return;
    }
    allapot(siker, 'ok');
    await javaslatBetoltes();
    if (rpc === 'approve_drink') katalogusBetoltes(); // bekerült a katalógusba
}

async function javaslatBetoltes() {
    const { data: javaslatok, error } = await adat.italJavaslatokLekerese();
    if (error) {
        allapot(error.message || tr('err_suggestions_load', 'A javaslatok betöltése nem sikerült.'), 'hiba');
        return;
    }
    const lista = javaslatok || [];
    darab(lista.length);
    if (lista.length === 0) {
        $('developerJavaslatok').replaceChildren(uresSor(tr('no_pending_drinks', 'Nincs jóváhagyásra váró ital.')));
        return;
    }

    // Részletek (a developer a jóvá nem hagyottakat is látja)
    const reszletek = await adat.italJavaslatReszletei(lista.map(j => j.id));
    const italok = new Map(reszletek.italok.map(i => [i.id, i]));
    const receptek = new Map();
    reszletek.receptek.forEach(o => {
        if (!receptek.has(o.ital_id)) receptek.set(o.ital_id, []);
        receptek.get(o.ital_id).push(o);
    });
    $('developerJavaslatok').replaceChildren(...lista.map(j => javaslatSor(j, italok.get(j.id), receptek.get(j.id))));
}

// ---------- Katalógus (jóváhagyott italok, törléssel) ----------

let katalogus = [];
let hasznalat = new Map();

function hasznalatSzoveg(h) {
    if (!h?.szavazatok) return tr('no_votes', 'nincs szavazat');
    return tr('votes_groups', '{votes} szavazat · {groups} csoport', { votes: h.szavazatok, groups: h.csoportok });
}

function katalogusSor(ital) {
    const li = ujElem('li', 'developer-sor');
    const szoveg = ujElem('div', 'developer-sor-szoveg');
    const fo = K().kategoria(ital.kategoria_id);
    const h = hasznalat.get(ital.id);
    szoveg.append(
        ujElem('span', 'developer-sor-nev', ital.nev),
        ujElem('span', 'developer-sor-leiras', [fo?.nev, ital.marka, hasznalatSzoveg(h)].filter(Boolean).join(' · '))
    );
    const torles = ikonGomb(KUKA, tr('delete_item_aria', 'Törlés: {what}', { what: ital.nev }), 'veszelyes');
    torles.addEventListener('click', async () => {
        const kovetkezmeny = h?.szavazatok
            ? tr('confirm_delete_drink_used', 'Törlöd: „{name}”? {votes} szavazat és {groups} csoport ranglistáján lévő helye is törlődik. Ez nem vonható vissza.', { name: ital.nev, votes: h.szavazatok, groups: h.csoportok })
            : tr('confirm_delete_drink', 'Törlöd: „{name}”? Ez nem vonható vissza.', { name: ital.nev });
        if (!await goatsAblak.megerosites(kovetkezmeny, { gomb: tr('delete', 'Törlés'), veszely: true })) return;
        torles.disabled = true;
        const { error } = await adat.italTorlese(ital.id);
        if (error) {
            torles.disabled = false;
            return katalogusAllapot(error.message || tr('err_operation', 'Hiba a művelet során.'), 'hiba');
        }
        katalogusAllapot(tr('deleted_x', '{name}: törölve.', { name: ital.nev }), 'ok');
        katalogus = katalogus.filter(i => i.id !== ital.id);
        katalogusKirajzolasa();
    });
    li.append(szoveg, torles);
    return li;
}

function katalogusKirajzolasa() {
    const kereses = ($('developerKatalogusKereso')?.value || '').trim().toLocaleLowerCase('hu');
    const talalatok = kereses
        ? katalogus.filter(i => `${i.nev} ${i.marka || ''}`.toLocaleLowerCase('hu').includes(kereses))
        : katalogus;
    $('developerKatalogus').replaceChildren(...(talalatok.length
        ? talalatok.map(katalogusSor)
        : [uresSor(kereses ? tr('no_results', 'Nincs találat.') : tr('catalog_empty', 'Még nincs jóváhagyott ital.'))]));
}

async function katalogusBetoltes() {
    const eredmeny = await adat.katalogusLekerese();
    if (eredmeny.italok.error) {
        katalogusAllapot(eredmeny.italok.error.message || tr('err_operation', 'Hiba a művelet során.'), 'hiba');
        return;
    }
    katalogus = eredmeny.italok.data || [];
    hasznalat = eredmeny.hasznalat;
    katalogusKirajzolasa();
}

// ---------- Hány napja sablonok (list_pending_hn_templates / approve_hn_template / reject_hn_template) ----------

let sablonHasznalat = new Map();

// Három név (magyar, angol, német) egymás mellett, telefonon egymás alatt
function nevMezok(s) {
    const mezok = {
        hu: bemenet(s.nev, tr('hn_name_hu', 'Magyar név')),
        en: bemenet(s.nev_en, tr('hn_name_en', 'Angol név')),
        de: bemenet(s.nev_de, tr('hn_name_de', 'Német név')),
    };
    const doboz = ujElem('div', 'developer-mezok harom');
    doboz.append(mezok.hu, mezok.en, mezok.de);
    return { ...mezok, doboz };
}

// Függő javaslat: a nevek javíthatók, aztán jóváhagyás vagy elutasítás
function sablonSor(s) {
    const li = ujElem('li', 'developer-sor developer-javaslat');
    const szoveg = ujElem('div', 'developer-sor-szoveg');
    const datum = datumSzoveg(s.letrehozva);
    szoveg.append(
        ujElem('span', 'developer-sor-nev', s.nev),
        ujElem('span', 'developer-sor-leiras', tr('suggested_by', 'javasolta: {name}', { name: s.javasolta_nev || tr('unknown', 'ismeretlen') }) + (datum ? ` · ${datum}` : ''))
    );
    const { hu, en, de, doboz } = nevMezok(s);

    const gombok = ujElem('div', 'developer-sor-gombok');
    const jovahagy = gomb(tr('approve', 'Jóváhagy'));
    jovahagy.addEventListener('click', async () => {
        const ujNev = hu.value.trim();
        if (!ujNev) return sablonAllapot(tr('hn_err_name', 'Írd be, mit számoljon (legfeljebb 40 karakter).'), 'hiba');
        // ha a magyar nevet is javítottad, előbb az mentődik
        if (ujNev !== s.nev) {
            const { error } = await adat.sablonAtnevezese(s.id, ujNev);
            if (error) return sablonAllapot(tr('err_save_msg', 'A mentés nem sikerült: {msg}', { msg: error.message }), 'hiba');
        }
        sablonDontes('approve_hn_template', { template_id: s.id, nev_en: en.value, nev_de: de.value },
            tr('hn_template_approved', '{name}: jóváhagyva, mindenki választhatja.', { name: ujNev }), gombok);
    });
    const elutasit = gomb(tr('reject', 'Elutasít'), 'veszelyes');
    elutasit.addEventListener('click', async () => {
        if (!await goatsAblak.megerosites(tr('hn_confirm_reject_template', 'Biztosan elutasítod ezt a sablont: „{name}”? A javasló számlálója megmarad.', { name: s.nev }), { gomb: tr('reject', 'Elutasít'), veszely: true })) return;
        sablonDontes('reject_hn_template', { template_id: s.id }, tr('hn_template_rejected', '{name}: elutasítva.', { name: s.nev }), gombok);
    });
    gombok.append(jovahagy, elutasit);

    li.append(szoveg, doboz, gombok);
    return li;
}

// Jóváhagyott sablon: név, alatta a fordítások és hány számláló használja; ceruza és kuka
function jovahagyottSor(s) {
    const li = ujElem('li', 'developer-sor');
    const szoveg = ujElem('div', 'developer-sor-szoveg');
    const db = sablonHasznalat.get(s.id) || 0;
    szoveg.append(
        ujElem('span', 'developer-sor-nev', s.nev),
        ujElem('span', 'developer-sor-leiras', [s.nev_en, s.nev_de, tr('n_counters', '{n} számláló', { n: db })].filter(Boolean).join(' · '))
    );

    const gombok = ujElem('div', 'developer-ikon-gombok');
    const szerkeszt = ikonGomb(CERUZA, tr('edit_x', 'Szerkesztés: {name}', { name: s.nev }));
    szerkeszt.addEventListener('click', () => li.replaceWith(sablonSzerkesztoSor(s, li)));
    const torles = ikonGomb(KUKA, tr('delete_item_aria', 'Törlés: {what}', { what: s.nev }), 'veszelyes');
    torles.addEventListener('click', async () => {
        const kerdes = db
            ? tr('hn_confirm_delete_used', 'Törlöd a(z) „{name}” sablont? A belőle készült {n} számláló is törlődik. Ez nem vonható vissza.', { name: s.nev, n: db })
            : tr('hn_confirm_delete', 'Törlöd a(z) „{name}” sablont? Ez nem vonható vissza.', { name: s.nev });
        if (!await goatsAblak.megerosites(kerdes, { gomb: tr('delete', 'Törlés'), veszely: true })) return;
        torles.disabled = true;
        const { error } = await adat.sablonTorlese(s.id);
        if (error) {
            torles.disabled = false;
            return sablonAllapot(error.message || tr('err_operation', 'Hiba a művelet során.'), 'hiba');
        }
        sablonAllapot(tr('deleted_x', '{name}: törölve.', { name: s.nev }), 'ok');
        await sablonBetoltes();
    });
    gombok.append(szerkeszt, torles);
    li.append(szoveg, gombok);
    return li;
}

function sablonSzerkesztoSor(s, eredetiSor) {
    const li = ujElem('li', 'developer-sor developer-javaslat szerkesztes');
    const { hu, en, de, doboz } = nevMezok(s);
    const gombok = ujElem('div', 'developer-sor-gombok');
    const ment = gomb(tr('save', 'Mentés'));
    ment.addEventListener('click', async () => {
        const nev = hu.value.trim();
        if (!nev) return sablonAllapot(tr('hn_err_name', 'Írd be, mit számoljon (legfeljebb 40 karakter).'), 'hiba');
        ment.disabled = true;
        const { error } = await adat.sablonMentese(s.id, nev, en.value.trim() || null, de.value.trim() || null);
        ment.disabled = false;
        if (error) {
            return sablonAllapot(error.code === '23505'
                ? tr('hn_err_template_exists', 'Már van ilyen nevű sablon.')
                : tr('err_save_msg', 'A mentés nem sikerült: {msg}', { msg: error.message }), 'hiba');
        }
        sablonAllapot(tr('saved_x', '{name}: mentve.', { name: nev }), 'ok');
        await sablonBetoltes();
    });
    const megse = gomb(tr('cancel', 'Mégse'), 'masodlagos');
    megse.addEventListener('click', () => li.replaceWith(eredetiSor));
    gombok.append(ment, megse);
    li.append(doboz, gombok);
    setTimeout(() => hu.focus(), 0);
    return li;
}

async function sablonDontes(rpc, parameterek, siker, gombok) {
    gombok.querySelectorAll('button').forEach(g => { g.disabled = true; });
    const { error } = await adat.sablonDontes(rpc, parameterek);
    if (error) {
        sablonAllapot(error.message || tr('err_operation', 'Hiba a művelet során.'), 'hiba');
        gombok.querySelectorAll('button').forEach(g => { g.disabled = false; });
        return;
    }
    sablonAllapot(siker, 'ok');
    await sablonBetoltes();
}

async function sablonBetoltes() {
    const [{ fuggo, jovahagyott }, hasznalatMap] = await Promise.all([adat.sablonokLekerese(), adat.sablonHasznalat()]);
    sablonHasznalat = hasznalatMap;
    if (fuggo.error) {
        sablonAllapot(fuggo.error.message || tr('err_suggestions_load', 'A javaslatok betöltése nem sikerült.'), 'hiba');
        return;
    }
    // a függő sorhoz a fordítás-mezők üresen indulnak (a lista RPC nem adja vissza őket)
    const lista = fuggo.data || [];
    darab(lista.length, 'sablon');
    $('developerHnSablonok').replaceChildren(...(lista.length
        ? lista.map(sablonSor)
        : [uresSor(tr('hn_no_pending_templates', 'Nincs jóváhagyásra váró sablon.'))]));

    const sorok = jovahagyott.data || [];
    $('developerHnJovahagyott').replaceChildren(...(sorok.length
        ? sorok.map(jovahagyottSor)
        : [uresSor(tr('hn_no_templates', 'Még nincs jóváhagyott sablon.'))]));
}

export async function indit() {
    alfulekBekotese();
    $('developerKatalogusKereso')?.addEventListener('input', katalogusKirajzolasa);
    sablonBetoltes();
    try {
        if (!K().fo.length) await adat.kategoriakBetoltese();
    } catch (err) {
        console.error('Az italkategóriák betöltése nem sikerült:', err);
    }
    javaslatBetoltes();
    katalogusBetoltes();
}
