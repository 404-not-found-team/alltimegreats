// Kezdőlap: a csoport közös naptára (Supabase, program.esemenyek tábla). Telefonon az aktuális hét látszik, a hónap
// nevére bökve az egész hónap nyílik ki (lapozható); gépen a hónap alapból nyitva van. Az események pöttyök
// a napokon a saját színükkel. Egy napra bökve alatta annak a napnak az eseményei (alapból a mai); egy
// eseményre bökve szerkeszthető vagy törölhető, a "Új esemény" a kiválasztott napra vesz fel újat.
// Egy esemény alapból egész napos (csak datum). Lehet időpontja (kezdo_ido, opcionálisan veg_ido),
// és lehet több napos (veg_datum = az utolsó nap); a több napos esemény minden érintett napnál látszik.
import { client } from '../../supabase-client.js';
import { ready, getState } from '../../hitelesites.js';
import { hibaVan } from '../../supabase_hibakezeles.js';
import { betolt, ir } from '../../segedek/adat-gyorsitotar.js';
import { kezdoLepesKesz } from '../../segedek/kezdo-lepesek.js';
import { szinOsztaly } from '../../segedek/szin-pottyok.js';

// az események választható színei (a natív appéval azonosak), az első az alap
const ESEMENY_SZINEK = ['#6366f1', '#ec4899', '#f59e0b', '#22c55e', '#ef4444', '#14b8a6'];
const POTTYOK = 3; // egy napon legfeljebb ennyi pötty látszik

// Az esemény mezői az app nevein (app neve:oszlop neve)
const ESEMENY_MEZOK = 'id, cim, datum:kezdo_datum, szin, veg_datum, kezdo_ido, veg_ido';

let esemenyekListaja = [];
let aktivEsemeny = null;
let kivalasztottNap = datumKulcs(new Date()); // 'ÉÉÉÉ-HH-NN'
let nyitva = window.matchMedia('(min-width: 960px)').matches; // az egész hónap látszik-e
let honap = honapElseje(new Date());                          // nyitva ez a hónap látszik

const get = (id) => document.getElementById(id);

async function indit() {
    if (!get('naptar-napok')) return;
    gombokBekotese();
    kirajzol();
    await ready;
    const { group } = getState();
    if (!group) return;
    // előbb az utoljára látott események (azonnal), majd a friss lista a háttérben
    await betolt('esemenyek', async () => {
        const { data, error } = await client.schema('program').from('esemenyek').select(ESEMENY_MEZOK).eq('csoport_id', group.id);
        return hibaVan(error, 'az események betöltésekor') ? undefined : data || [];
    }, (adat) => {
        esemenyekListaja = adat;
        kirajzol();
    });
}

function gombokBekotese() {
    // Az esemény-ablakok × gombja (a háttérre kattintás és az Esc a közös goatsAblak.nyit-ból jön)
    get('close-esemeny-modal')?.addEventListener('click', () => goatsAblak.zar('esemeny-modal'));
    get('ment-esemeny-btn')?.addEventListener('click', mentUjEsemeny);
    get('close-esemeny-reszletek-modal')?.addEventListener('click', () => goatsAblak.zar('esemeny-reszletek-modal'));

    get('naptar-uj-gomb')?.addEventListener('click', () => ujEsemenyModal(kivalasztottNap));
    get('naptar-honap')?.addEventListener('click', () => {
        nyitva = !nyitva;
        // becsukva mindig az aktuális hét látszik, ezért a kiválasztás is a mai napra áll vissza
        if (!nyitva) napraAll(datumKulcs(new Date()));
        kirajzol();
    });
    get('naptar-elozo')?.addEventListener('click', () => honapLepes(-1));
    get('naptar-kovetkezo')?.addEventListener('click', () => honapLepes(1));

    // "Egész nap" / "Több napos" kapcsolók: a hozzájuk tartozó sorok ki-be
    for (const elotag of ['esemeny', 'szerkeszt-esemeny']) {
        for (const nev of ['egesz', 'tobb']) {
            mezo(elotag, nev)?.addEventListener('change', () => idoSorokFrissitese(elotag));
        }
    }

    get('modosit-esemeny-btn')?.addEventListener('click', modositEsemeny);
    get('torol-esemeny-btn')?.addEventListener('click', async () => {
        if (aktivEsemeny && await goatsAblak.megerosites(tr('confirm_delete_event', 'Biztosan törlöd ezt az eseményt: "{title}"?', { title: aktivEsemeny.cim }), { gomb: tr('delete', 'Törlés'), veszely: true })) {
            torolEsemeny(aktivEsemeny.id);
            goatsAblak.zar('esemeny-reszletek-modal');
        }
    });
}

// Helyi módosítás után a tárolt példány is frissül (a következő betöltés is a mostani állapotot mutatja)
function esemenyekTarolasa() {
    ir('esemenyek', esemenyekListaja);
}

function ujEsemenyModal(datum) {
    get('esemeny-datum-input').value = datum;
    idoBeallitasa('esemeny', {});
    szinekKirajzolasa('esemeny', ESEMENY_SZINEK[0]);
    goatsAblak.nyit('esemeny-modal', { fokusz: '#esemeny-cim-input' });
}

// ---------- Szín a két ablakban: rádiógombok színes körként ----------
// Ha az eseménynek más színe van (régi adat), az is a választék végére kerül, hogy mentéskor megmaradjon.
function szinekKirajzolasa(elotag, szin) {
    const mostani = String(szin || ESEMENY_SZINEK[0]).toLowerCase();
    const szinek = ESEMENY_SZINEK.includes(mostani) ? ESEMENY_SZINEK : [...ESEMENY_SZINEK, mostani];
    mezo(elotag, 'szin').replaceChildren(...szinek.map((sz, i) => {
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `${elotag}-szin`;
        radio.value = sz;
        radio.checked = sz === mostani;
        radio.className = `esemeny-szin ${szinOsztaly(sz)}`;
        radio.setAttribute('aria-label', tr('color_n', '{n}. szín', { n: i + 1 }));
        return radio;
    }));
}

const valasztottSzin = (elotag) => mezo(elotag, 'szin').querySelector(':checked')?.value || ESEMENY_SZINEK[0];

// ---------- Időtartam (egész nap / időpont / több nap) a két ablakban ----------
// elotag: 'esemeny' (új) vagy 'szerkeszt-esemeny' (szerkesztés); a mezők id-je "<elotag>-<nev>"
function mezo(elotag, nev) {
    return document.getElementById(`${elotag}-${nev}`);
}

function idoSorokFrissitese(elotag) {
    const egesz = mezo(elotag, 'egesz')?.checked ?? true;
    const tobb = mezo(elotag, 'tobb')?.checked ?? false;
    const idoSor = mezo(elotag, 'ido-sor');
    const vegSor = mezo(elotag, 'veg-sor');
    if (idoSor) idoSor.hidden = egesz;
    if (vegSor) vegSor.hidden = !tobb;
    const cimke = mezo(elotag, 'datum-cimke');
    if (cimke) cimke.textContent = tobb ? tr('first_day', 'Első nap') : tr('when_short', 'Mikor?');
}

// Az ablak kapcsolói és mezői egy esemény (vagy üres = új, egész napos) alapján
function idoBeallitasa(elotag, es) {
    const tobbNapos = !!es.veg_datum && es.veg_datum !== es.datum;
    mezo(elotag, 'egesz').checked = !es.kezdo_ido;
    mezo(elotag, 'tobb').checked = tobbNapos;
    mezo(elotag, 'veg-datum').value = tobbNapos ? es.veg_datum : '';
    mezo(elotag, 'kezdo-ido').value = es.kezdo_ido ? es.kezdo_ido.slice(0, 5) : '';
    mezo(elotag, 'veg-ido').value = es.veg_ido ? es.veg_ido.slice(0, 5) : '';
    idoSorokFrissitese(elotag);
}

// A mentendő időtartam-mezők; hibánál { hiba: szöveg }
function idoOlvasasa(elotag, datum) {
    const tobb = mezo(elotag, 'tobb').checked;
    const egesz = mezo(elotag, 'egesz').checked;
    const vegDatum = tobb ? mezo(elotag, 'veg-datum').value : '';
    const kezdo = egesz ? '' : mezo(elotag, 'kezdo-ido').value;
    const vege = egesz ? '' : mezo(elotag, 'veg-ido').value;

    if (tobb && (!vegDatum || vegDatum <= datum)) {
        return { hiba: tr('err_last_day', 'Az utolsó nap legyen későbbi az elsőnél.') };
    }
    if (!egesz && !kezdo) return { hiba: tr('err_start_time', 'Adj meg kezdési időt.') };
    if (!tobb && kezdo && vege && vege <= kezdo) {
        return { hiba: tr('err_end_time', 'A vége legyen későbbi a kezdésnél.') };
    }
    return { veg_datum: vegDatum || null, kezdo_ido: kezdo || null, veg_ido: vege || null };
}

// Az esemény utolsó napja (egynaposnál maga a datum)
const utolsoNap = (es) => es.veg_datum || es.datum;

// Érinti-e az esemény ezt a napot
const napotErint = (es, kulcs) => es.datum <= kulcs && utolsoNap(es) >= kulcs;

const ora = (ido) => (ido ? ido.slice(0, 5) : '');

// "18:00–22:00", "18:00", "dec. 12. – dec. 14.", "dec. 12. 18:00 – dec. 14. 10:00"
function idotartamSzoveg(es) {
    const rovid = (d) => datumbol(d).toLocaleDateString(goatsNyelv.locale(), { month: 'short', day: 'numeric' });
    if (es.veg_datum && es.veg_datum !== es.datum) {
        const tol = [rovid(es.datum), ora(es.kezdo_ido)].filter(Boolean).join(' ');
        const ig = [rovid(es.veg_datum), ora(es.veg_ido)].filter(Boolean).join(' ');
        return `${tol} – ${ig}`;
    }
    if (es.kezdo_ido) return es.veg_ido ? `${ora(es.kezdo_ido)}–${ora(es.veg_ido)}` : ora(es.kezdo_ido);
    return '';
}

// "ÉÉÉÉ-HH-NN" -> helyi Date (éjfél)
function datumbol(dString) {
    const [ev, honap, nap] = dString.split('-').map(Number);
    return new Date(ev, honap - 1, nap);
}

// ÉÉÉÉ-HH-NN a helyi dátumból (az esemenyek.datum is ilyen formájú)
function datumKulcs(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function honapElseje(d) {
    return new Date(d.getFullYear(), d.getMonth(), 1);
}

// ---------- Naptár ----------

function napraAll(kulcs) {
    kivalasztottNap = kulcs;
    honap = honapElseje(datumbol(kulcs));
}

function honapLepes(irany) {
    honap = new Date(honap.getFullYear(), honap.getMonth() + irany, 1);
    // a másik hónapban az első napja lesz kiválasztva, a mostaniban a mai
    const ma = new Date();
    kivalasztottNap = datumKulcs(honap.getTime() === honapElseje(ma).getTime() ? ma : honap);
    kirajzol();
}

// a nap hetének hétfője
function hetfo(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
}

const napEsemenyei = (kulcs) => esemenyekListaja.filter(e => napotErint(e, kulcs))
    .sort((a, b) => ora(a.kezdo_ido).localeCompare(ora(b.kezdo_ido)) || a.cim.localeCompare(b.cim));

function kirajzol() {
    const locale = goatsNyelv.locale();
    const ma = new Date();
    // becsukva a kiválasztott nap hete (alapból az aktuális), nyitva a hónap teljes hetei
    const elso = hetfo(nyitva ? honap : datumbol(kivalasztottNap));
    const napokSzama = nyitva
        ? Math.ceil((((honap.getDay() + 6) % 7) + new Date(honap.getFullYear(), honap.getMonth() + 1, 0).getDate()) / 7) * 7
        : 7;
    const napok = Array.from({ length: napokSzama }, (_, i) => new Date(elso.getFullYear(), elso.getMonth(), elso.getDate() + i));

    const fejHonap = nyitva ? honap : datumbol(kivalasztottNap);
    const honapNev = fejHonap.toLocaleDateString(locale, fejHonap.getFullYear() === ma.getFullYear()
        ? { month: 'long' } : { year: 'numeric', month: 'long' });
    get('naptar-honap-nev').textContent = honapNev.charAt(0).toUpperCase() + honapNev.slice(1);
    get('naptar-honap').setAttribute('aria-expanded', String(nyitva));
    get('naptar-lepes').hidden = !nyitva;

    const doboz = get('naptar-napok');
    doboz.classList.toggle('honap', nyitva);
    const hetnap = (d) => d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '');
    const fejlec = !nyitva ? [] : napok.slice(0, 7).map(d => {
        const n = document.createElement('span');
        n.className = 'naptar-hetnap';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = hetnap(d);
        return n;
    });
    doboz.replaceChildren(...fejlec, ...napok.map(d => (
        nyitva && d.getMonth() !== honap.getMonth() ? document.createElement('span') : napGomb(d, datumKulcs(ma), nyitva ? '' : hetnap(d))
    )));
    esemenyekKirajzolasa();
}

function napGomb(d, ma, hetnap) {
    const kulcs = datumKulcs(d);
    const esemenyek = napEsemenyei(kulcs);
    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.className = 'naptar-nap';
    gomb.classList.toggle('ma', kulcs === ma);
    gomb.classList.toggle('mult', kulcs < ma);
    // nyitott hónapnál az aktuális hét halványan kiemelve
    gomb.classList.toggle('ez-a-het', !hetnap && datumKulcs(hetfo(d)) === datumKulcs(hetfo(new Date())));
    gomb.setAttribute('aria-pressed', String(kulcs === kivalasztottNap));
    const datumSzoveg = d.toLocaleDateString(goatsNyelv.locale(), { month: 'long', day: 'numeric', weekday: 'long' });
    gomb.setAttribute('aria-label', esemenyek.length
        ? tr('day_events', '{date}: {n} esemény', { date: datumSzoveg, n: esemenyek.length }) : datumSzoveg);
    if (kulcs === ma) gomb.setAttribute('aria-current', 'date');

    if (hetnap) {
        const nev = document.createElement('span');
        nev.className = 'naptar-hetnap';
        nev.textContent = hetnap;
        gomb.append(nev);
    }
    const szam = document.createElement('b');
    szam.textContent = d.getDate();
    const pottyok = document.createElement('span');
    pottyok.className = 'naptar-pottyok';
    pottyok.append(...esemenyek.slice(0, POTTYOK).map(e => {
        const p = document.createElement('i');
        p.className = szinOsztaly(e.szin || ESEMENY_SZINEK[0]);
        return p;
    }));
    gomb.append(szam, pottyok);
    gomb.addEventListener('click', () => {
        kivalasztottNap = kulcs;
        kirajzol();
        // az újrarajzolás után a fókusz a kiválasztott napon maradjon
        get('naptar-napok').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    return gomb;
}

// A kiválasztott nap eseményei a naptár alatt, a saját színükkel
function esemenyekKirajzolasa() {
    const esemenyek = napEsemenyei(kivalasztottNap);
    if (!esemenyek.length) {
        const ures = document.createElement('p');
        ures.className = 'naptar-ures';
        ures.textContent = tr('no_events_that_day', 'Nincs esemény ezen a napon.');
        get('naptar-esemenyek').replaceChildren(ures);
        return;
    }
    get('naptar-esemenyek').replaceChildren(...esemenyek.map(es => {
        const elem = document.createElement('button');
        elem.type = 'button';
        elem.className = `naptar-esemeny ${szinOsztaly(es.szin || ESEMENY_SZINEK[0])}`;
        const mikor = document.createElement('span');
        mikor.textContent = idotartamSzoveg(es) || tr('all_day', 'Egész nap');
        const cim = document.createElement('b');
        cim.textContent = es.cim;
        elem.append(cim, mikor);
        elem.addEventListener('click', () => nyisdEsemenySzerkesztest(es));
        return elem;
    }));
}

// Szerkesztő modal megnyitása
function nyisdEsemenySzerkesztest(esemeny) {
    aktivEsemeny = esemeny;
    const cimInput = document.getElementById('szerkeszt-esemeny-cim');
    const datumInput = document.getElementById('szerkeszt-esemeny-datum');
    if (!cimInput || !datumInput) return;
    cimInput.value = esemeny.cim;
    datumInput.value = esemeny.datum;
    idoBeallitasa('szerkeszt-esemeny', esemeny);
    szinekKirajzolasa('szerkeszt-esemeny', esemeny.szin);
    goatsAblak.nyit('esemeny-reszletek-modal');
}

async function modositEsemeny() {
    if (!aktivEsemeny) return;

    const cimInput = document.getElementById('szerkeszt-esemeny-cim');
    const datumInput = document.getElementById('szerkeszt-esemeny-datum');

    const ujCim = cimInput ? cimInput.value.trim() : '';
    const ujDatum = datumInput ? datumInput.value : '';

    if (!ujCim || !ujDatum) {
        return goatsAblak.toast(tr('err_title_date', 'Adj meg címet és dátumot.'), 'hiba');
    }
    const ido = idoOlvasasa('szerkeszt-esemeny', ujDatum);
    if (ido.hiba) return goatsAblak.toast(ido.hiba, 'hiba');

    try {
        const { error } = await client
            .schema('program').from('esemenyek')
            .update({ cim: ujCim, kezdo_datum: ujDatum, szin: valasztottSzin('szerkeszt-esemeny'), ...ido })
            .eq('id', aktivEsemeny.id);

        if (hibaVan(error, 'az esemény módosításakor')) {
            goatsAblak.toast(tr('err_modify', 'Hiba a módosításkor: {msg}', { msg: error.message }), 'hiba');
            return;
        }

        const index = esemenyekListaja.findIndex(e => e.id === aktivEsemeny.id);
        if (index !== -1) {
            Object.assign(esemenyekListaja[index], { cim: ujCim, datum: ujDatum, szin: valasztottSzin('szerkeszt-esemeny'), ...ido });
        }

        goatsAblak.zar('esemeny-reszletek-modal');
        esemenyekTarolasa();
        kirajzol();
    } catch (err) {
        console.error('Kivétel történt:', err);
        goatsAblak.toast(tr('err_modify_unexpected', 'Nem sikerült menteni a módosítást. Próbáld újra.'), 'hiba');
    }
}

async function mentUjEsemeny() {
    const groupId = getState().group?.id;
    const cimInput = document.getElementById('esemeny-cim-input');
    const datumInput = document.getElementById('esemeny-datum-input');

    if (!groupId) return goatsAblak.toast(tr('err_join_group_first', 'Előbb lépj be egy csoportba.'), 'hiba');
    if (!cimInput.value.trim() || !datumInput.value) {
        return goatsAblak.toast(tr('err_title_date', 'Adj meg címet és dátumot.'), 'hiba');
    }
    const ido = idoOlvasasa('esemeny', datumInput.value);
    if (ido.hiba) return goatsAblak.toast(ido.hiba, 'hiba');

    const ujEsemeny = {
        csoport_id: groupId,
        cim: cimInput.value.trim(),
        kezdo_datum: datumInput.value,
        szin: valasztottSzin('esemeny'),
        ...ido
    };

    const { data, error } = await client
        .schema('program').from('esemenyek')
        .insert([ujEsemeny])
        .select(ESEMENY_MEZOK);

    if (hibaVan(error, 'az esemény mentésekor', tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'))) return;

    if (data) esemenyekListaja.push(data[0]);
    napraAll(ujEsemeny.kezdo_datum); // a naptár az új esemény napját mutassa
    kezdoLepesKesz('program');

    cimInput.value = '';
    datumInput.value = '';
    goatsAblak.zar('esemeny-modal');

    esemenyekTarolasa();
    kirajzol();
}

async function torolEsemeny(id) {
    const { error } = await client
        .schema('program').from('esemenyek')
        .delete()
        .eq('id', id);

    if (hibaVan(error, 'az esemény törlésekor', tr('err_deleting', 'Nem sikerült törölni. Próbáld újra.'))) return;

    esemenyekListaja = esemenyekListaja.filter(e => e.id !== id);
    esemenyekTarolasa();
    kirajzol();
}

indit();
