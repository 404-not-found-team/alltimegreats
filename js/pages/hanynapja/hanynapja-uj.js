// Hány napja – az "Új számláló" lap: a választható sablonok csipekként, a végén "Saját javaslat" (szövegmezővel),
// és hogy mikor csináltad utoljára. Dátum nélkül "még sosem". A mentést a hanynapja.js végzi (ujBekotese).
import { sablonNev, maiDatum, kulcs } from './hanynapja-seged.js';
import { elem } from '../tartozasok/tartozasok-tagok.js';
import { lapHuzas } from '../../segedek/lap-huzas.js';

const SAJAT = 'sajat'; // a "Saját javaslat" csip értéke

const mezo = (id) => document.getElementById(id);
const valasztott = () => document.querySelector('input[name="hn-sablon"]:checked')?.value || '';

export function ujAllapot(szoveg, hiba = false) {
    const el = mezo('hn-allapot');
    el.textContent = szoveg;
    el.classList.toggle('hiba', hiba);
}

function csip(ertek, felirat, osztaly = '') {
    const cimke = elem('label', `hn-csip ${osztaly}`);
    const radio = elem('input');
    radio.type = 'radio';
    radio.name = 'hn-sablon';
    radio.value = ertek;
    cimke.append(radio, elem('span', '', felirat));
    return cimke;
}

// A jóváhagyott sablonok (és a saját függő javaslataid), amikből még nincs számlálód
export function csipekFrissitese(sajat, sablonok) {
    const foglalt = new Set(sajat.map(h => h.sablon_id).filter(Boolean));
    const nevek = new Set(sajat.map(h => kulcs(h.mit)));
    const szabadok = sablonok.filter(x => !foglalt.has(x.id) && !nevek.has(kulcs(x.nev)))
        .sort((a, b) => sablonNev(a).localeCompare(sablonNev(b), window.goatsNyelv?.locale?.()));
    mezo('hn-csipek').replaceChildren(
        ...szabadok.map(x => csip(x.id, sablonNev(x))),
        csip(SAJAT, tr('hn_own_suggestion', '+ Saját javaslat'), 'hn-csip-sajat'));
}

// A gomb fölött kiírja, mi hiányzik még
function frissites() {
    const sajat = valasztott() === SAJAT;
    mezo('hn-mit-sor').hidden = !sajat;
    const kesz = sajat ? mezo('hn-mit').value.trim() !== '' : valasztott() !== '';
    mezo('hn-mentes').disabled = !kesz;
    ujAllapot(kesz ? '' : sajat
        ? tr('hn_missing_name', 'Írd be, mit számolnál')
        : tr('hn_missing_pick', 'Válaszd ki, mit számolsz'));

    const datum = mezo('hn-datum').value;
    mezo('hn-datum-sor').classList.toggle('van', datum !== '');
    mezo('hn-datum-torles').hidden = datum === '';
    mezo('hn-datum-ertek').textContent = datum
        ? new Date(`${datum}T00:00:00`).toLocaleDateString(goatsNyelv.locale(), { year: 'numeric', month: 'short', day: 'numeric' })
        : tr('hn_never_yet', 'Még sosem');
    mezo('hn-datum-tipp').textContent = datum
        ? tr('hn_counting_from', 'Innen számoljuk a napokat')
        : tr('hn_tap_for_date', 'Koppints, ha volt már, és add meg a napot');
}

export function ujZar() {
    goatsAblak.zar('hn-uj-ablak');
}

function ujNyit() {
    mezo('hn-uj').reset();
    mezo('hn-datum').max = maiDatum();
    frissites();
    goatsAblak.nyit('hn-uj-ablak', { bezaras: ujZar, fokusz: '#hn-uj-cim' });
}

// mentes({ sablonId, nev, datum }): sablonId a választott sablon, vagy üres, ha a nev egy új javaslat;
// datum üres, ha még sosem csinálta
export function ujBekotese(mentes) {
    mezo('hn-uj-nyito').addEventListener('click', ujNyit);
    mezo('hn-uj-megse').addEventListener('click', ujZar);
    lapHuzas(mezo('hn-uj-ablak'), ujZar);

    mezo('hn-csipek').addEventListener('change', () => {
        frissites();
        if (valasztott() === SAJAT) mezo('hn-mit').focus();
    });
    mezo('hn-mit').addEventListener('input', frissites);

    const datum = mezo('hn-datum');
    datum.addEventListener('input', frissites);
    // gépen a mező bármely pontjára kattintva nyíljon a naptár (alapból csak az ikonja nyitná)
    datum.addEventListener('click', () => {
        try { datum.showPicker(); } catch { /* régi böngésző: a saját módján nyílik */ }
    });
    mezo('hn-datum-torles').addEventListener('click', () => {
        datum.value = '';
        frissites();
        datum.focus();
    });

    mezo('hn-uj').addEventListener('submit', async (e) => {
        e.preventDefault();
        const gomb = mezo('hn-mentes');
        if (gomb.disabled) return;
        gomb.disabled = true;
        const sajat = valasztott() === SAJAT;
        await mentes({ sablonId: sajat ? '' : valasztott(), nev: mezo('hn-mit').value.trim(), datum: datum.value });
        gomb.disabled = false;
    });
}
