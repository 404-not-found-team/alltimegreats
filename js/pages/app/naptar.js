// Főoldal: a csoport közös eseményei (Supabase "esemenyek" tábla). A "Közelgő események" kártya tetején
// egy háromhetes sáv (ez a hét és a következő kettő, hétfőtől), pöttyel azokon a napokon, ahol van esemény; alatta
// a mai naptól a sáv végéig tartó események időrendben. Egy napra bökve csak annak a napnak az eseményei
// látszanak (újra bökve vissza az összesre); üres, nem múltbeli napra bökve új esemény nyílik azzal a
// dátummal. A "+ Új" gombbal lehet újat felvenni, egy eseményre koppintva szerkeszteni vagy törölni.
// Egy esemény alapból egész napos (csak datum). Lehet időpontja (kezdo_ido, opcionálisan veg_ido),
// és lehet több napos (veg_datum = az utolsó nap); a több napos esemény minden érintett napnál látszik.
let esemenyekListaja = [];
let aktivEsemeny = null;
let kivalasztottNap = null; // 'ÉÉÉÉ-HH-NN' vagy null (= a három hét összes eseménye)
const SAV_NAPOK = 21;

document.addEventListener('DOMContentLoaded', () => {
    initNaptar();
});

// aktualisGroupCode(): lásd js/segedek/csoport-kod.js (közös, minden klasszikus oldalscript használja)

async function initNaptar() {
    setupGombok();
    if (window.goatsAuth) await window.goatsAuth.ready;
    await betoltEsemenyek();
}

function setupGombok() {
    // Az esemény-ablakok × gombja (a háttérre kattintás és az Esc a közös goatsAblak.nyit-ból jön)
    document.getElementById('close-esemeny-modal')?.addEventListener('click', () => goatsAblak.zar('esemeny-modal'));
    document.getElementById('ment-esemeny-btn')?.addEventListener('click', mentUjEsemeny);
    document.getElementById('close-esemeny-reszletek-modal')?.addEventListener('click', () => goatsAblak.zar('esemeny-reszletek-modal'));

    // "Közelgő események" kártya: új esemény a mai dátummal
    document.getElementById('kozelgo-uj-gomb')?.addEventListener('click', () => ujEsemenyModal(datumKulcs(new Date())));

    // "Egész nap" / "Több napos" kapcsolók: a hozzájuk tartozó sorok ki-be
    for (const elotag of ['esemeny', 'szerkeszt-esemeny']) {
        for (const nev of ['egesz', 'tobb']) {
            mezo(elotag, nev)?.addEventListener('change', () => idoSorokFrissitese(elotag));
        }
    }

    document.getElementById('modosit-esemeny-btn')?.addEventListener('click', modositEsemeny);
    document.getElementById('torol-esemeny-btn')?.addEventListener('click', async () => {
        if (aktivEsemeny && await goatsAblak.megerosites(tr('confirm_delete_event', 'Biztosan törlöd ezt az eseményt: "{title}"?', { title: aktivEsemeny.cim }), { gomb: tr('delete', 'Törlés'), veszely: true })) {
            torolEsemeny(aktivEsemeny.id);
            goatsAblak.zar('esemeny-reszletek-modal');
        }
    });
}

// Előbb az utoljára látott események (azonnal), majd a friss lista a háttérben (js/segedek/adat-gyorsitotar.js)
async function betoltEsemenyek() {
    const groupCode = aktualisGroupCode();
    if (!groupCode) return;

    const lekero = async () => {
        const client = typeof _supabase !== 'undefined' ? _supabase : supabase;
        const { data, error } = await client
            .from('esemenyek')
            .select('*')
            .eq('group_code', groupCode);
        if (window.goatsHiba.hibaVan(error, 'az események betöltésekor')) {
            return undefined;
        }
        return data || [];
    };
    const megjelenito = (adat) => {
        esemenyekListaja = adat;
        kirajzolKozelgoket();
    };

    if (window.goatsAdatTar) await window.goatsAdatTar.betolt('esemenyek', lekero, megjelenito);
    else {
        const adat = await lekero();
        if (adat !== undefined) megjelenito(adat);
    }
}

// Helyi módosítás után a tárolt példány is frissül (a következő betöltés is a mostani állapotot mutatja)
function esemenyekTarolasa() {
    window.goatsAdatTar?.ir('esemenyek', esemenyekListaja);
}

function ujEsemenyModal(datum) {
    const datumInput = document.getElementById('esemeny-datum-input');
    if (datumInput) datumInput.value = datum;
    idoBeallitasa('esemeny', {});
    goatsAblak.nyit('esemeny-modal', { fokusz: '#esemeny-cim-input' });
}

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

// Érinti-e az esemény ezt a napot / ezt az időszakot
const napotErint = (es, kulcs) => es.datum <= kulcs && utolsoNap(es) >= kulcs;
const szakasztErint = (es, tol, ig) => es.datum <= ig && utolsoNap(es) >= tol;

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

// "Ma" / "Holnap" / "4 nap múlva" / "2 napja"
function mikorSzoveg(dString) {
    const ma = new Date();
    ma.setHours(0, 0, 0, 0);
    const hanyNap = Math.round((datumbol(dString) - ma) / 86400000);
    if (hanyNap === 0) return tr('today', 'Ma');
    if (hanyNap === 1) return tr('tomorrow', 'Holnap');
    if (hanyNap > 1) return tr('in_days', '{n} nap múlva', { n: hanyNap });
    return tr('days_ago', '{n} napja', { n: -hanyNap });
}

// "ÉÉÉÉ-HH-NN" a helyi dátumból (az esemenyek.datum is ilyen formájú)
function datumKulcs(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// A sáv napjai: ennek a hétnek a hétfőjétől 21 nap
function savNapjai() {
    const hetfo = new Date();
    hetfo.setHours(0, 0, 0, 0);
    hetfo.setDate(hetfo.getDate() - ((hetfo.getDay() + 6) % 7));
    return Array.from({ length: SAV_NAPOK }, (_, i) => {
        const d = new Date(hetfo);
        d.setDate(hetfo.getDate() + i);
        return d;
    });
}

// A háromhetes sáv: fölötte a napok rövid neve, minden nap egy gomb (ma kiemelve, a múlt halványan,
// pötty ha van esemény, a kiválasztott nap keretezve)
function kirajzolSavot(napok, ma) {
    const sav = document.getElementById('kozelgo-naptar');
    if (!sav) return;
    const fejlec = napok.slice(0, 7).map(d => {
        const n = document.createElement('span');
        n.className = 'kn-hetnap';
        n.setAttribute('aria-hidden', 'true');
        n.textContent = d.toLocaleDateString(goatsNyelv.locale(), { weekday: 'short' }).replace('.', '');
        return n;
    });
    const gombok = napok.map(d => {
        const kulcs = datumKulcs(d);
        const db = esemenyekListaja.filter(e => napotErint(e, kulcs)).length;
        const gomb = document.createElement('button');
        gomb.type = 'button';
        gomb.className = 'kn-nap';
        gomb.textContent = d.getDate();
        gomb.classList.toggle('ma', kulcs === ma);
        gomb.classList.toggle('mult', kulcs < ma);
        gomb.classList.toggle('van', db > 0);
        gomb.setAttribute('aria-pressed', String(kulcs === kivalasztottNap));
        const datumSzoveg = d.toLocaleDateString(goatsNyelv.locale(), { month: 'long', day: 'numeric', weekday: 'long' });
        gomb.setAttribute('aria-label', db ? tr('day_events', '{date}: {n} esemény', { date: datumSzoveg, n: db }) : datumSzoveg);
        gomb.addEventListener('click', () => napraBokes(kulcs, db, ma));
        return gomb;
    });
    sav.replaceChildren(...fejlec, ...gombok);
}

function napraBokes(kulcs, db, ma) {
    if (!db) {
        if (kulcs >= ma) ujEsemenyModal(kulcs); // üres nap: új esemény erre a napra
        return;
    }
    kivalasztottNap = kivalasztottNap === kulcs ? null : kulcs;
    kirajzolKozelgoket();
}

// Az alatta lévő lista: a kiválasztott nap eseményei, különben a mai naptól a sáv végéig
function kirajzolKozelgoket() {
    const lista = document.getElementById('kozelgo-lista');
    if (!lista) return;
    const napok = savNapjai();
    const ma = datumKulcs(new Date());
    const vege = datumKulcs(napok[napok.length - 1]);
    if (kivalasztottNap && !esemenyekListaja.some(e => napotErint(e, kivalasztottNap))) kivalasztottNap = null;
    kirajzolSavot(napok, ma);

    const kozelgok = esemenyekListaja
        .filter(e => (kivalasztottNap ? napotErint(e, kivalasztottNap) : szakasztErint(e, ma, vege)))
        .sort((a, b) => a.datum.localeCompare(b.datum) || ora(a.kezdo_ido).localeCompare(ora(b.kezdo_ido))
            || a.cim.localeCompare(b.cim));
    lista.replaceChildren(...kozelgok.map(kozelgoElem));
    const ures = document.getElementById('kozelgo-ures');
    if (ures) ures.hidden = kozelgok.length > 0;
}

function kozelgoElem(es) {
    const datum = datumbol(es.datum);
    const nap = datum.getDate();

    const elem = document.createElement('button');
    elem.type = 'button';
    elem.className = 'kozelgo-elem';

    const jelveny = document.createElement('span');
    jelveny.className = 'kozelgo-datum';
    const napSzam = document.createElement('b');
    napSzam.textContent = nap;
    const honapNev = document.createElement('span');
    honapNev.textContent = datum.toLocaleDateString(goatsNyelv.locale(), { month: 'short' }).replace('.', '');
    jelveny.append(napSzam, honapNev);

    const szoveg = document.createElement('span');
    szoveg.className = 'kozelgo-szoveg';
    const cim = document.createElement('b');
    cim.textContent = es.cim;
    const mikor = document.createElement('span');
    // ha már elkezdődött (több napos), "Most zajlik"; mögötte az időpont vagy a napok
    const ma = datumKulcs(new Date());
    const mikorResz = es.datum < ma && utolsoNap(es) >= ma ? tr('ongoing', 'Most zajlik') : mikorSzoveg(es.datum);
    mikor.textContent = [mikorResz, idotartamSzoveg(es)].filter(Boolean).join(' · ');
    szoveg.append(cim, mikor);

    elem.append(jelveny, szoveg);
    elem.addEventListener('click', () => nyisdEsemenySzerkesztest(es));
    return elem;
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
        const client = typeof _supabase !== 'undefined' ? _supabase : supabase;

        const { error } = await client
            .from('esemenyek')
            .update({ cim: ujCim, datum: ujDatum, ...ido })
            .eq('id', aktivEsemeny.id);

        if (window.goatsHiba.hibaVan(error, 'az esemény módosításakor')) {
            goatsAblak.toast(tr('err_modify', 'Hiba a módosításkor: {msg}', { msg: error.message }), 'hiba');
            return;
        }

        const index = esemenyekListaja.findIndex(e => e.id === aktivEsemeny.id);
        if (index !== -1) {
            esemenyekListaja[index].cim = ujCim;
            esemenyekListaja[index].datum = ujDatum;
            Object.assign(esemenyekListaja[index], ido);
        }

        goatsAblak.zar('esemeny-reszletek-modal');
        esemenyekTarolasa();
        kirajzolKozelgoket();
    } catch (err) {
        console.error('Kivétel történt:', err);
        goatsAblak.toast(tr('err_modify_unexpected', 'Nem sikerült menteni a módosítást. Próbáld újra.'), 'hiba');
    }
}

async function mentUjEsemeny() {
    const groupCode = aktualisGroupCode();
    const cimInput = document.getElementById('esemeny-cim-input');
    const datumInput = document.getElementById('esemeny-datum-input');

    if (!groupCode) return goatsAblak.toast(tr('err_join_group_first', 'Előbb lépj be egy csoportba.'), 'hiba');
    if (!cimInput.value.trim() || !datumInput.value) {
        return goatsAblak.toast(tr('err_title_date', 'Adj meg címet és dátumot.'), 'hiba');
    }
    const ido = idoOlvasasa('esemeny', datumInput.value);
    if (ido.hiba) return goatsAblak.toast(ido.hiba, 'hiba');

    const ujEsemeny = {
        group_code: groupCode,
        cim: cimInput.value.trim(),
        datum: datumInput.value,
        ...ido
    };

    const client = typeof _supabase !== 'undefined' ? _supabase : supabase;
    const { data, error } = await client
        .from('esemenyek')
        .insert([ujEsemeny])
        .select();

    if (window.goatsHiba.hibaVan(error, 'az esemény mentésekor', tr('err_saving', 'Nem sikerült menteni. Próbáld újra.'))) return;

    if (data) esemenyekListaja.push(data[0]);
    window.goatsKezdoLepesKesz?.('program');

    cimInput.value = '';
    datumInput.value = '';
    goatsAblak.zar('esemeny-modal');

    esemenyekTarolasa();
    kirajzolKozelgoket();
}

async function torolEsemeny(id) {
    const client = typeof _supabase !== 'undefined' ? _supabase : supabase;
    const { error } = await client
        .from('esemenyek')
        .delete()
        .eq('id', id);

    if (window.goatsHiba.hibaVan(error, 'az esemény törlésekor', tr('err_deleting', 'Nem sikerült törölni. Próbáld újra.'))) return;

    esemenyekListaja = esemenyekListaja.filter(e => e.id !== id);
    esemenyekTarolasa();
    kirajzolKozelgoket();
}
