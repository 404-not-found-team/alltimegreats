// Ranglista: amíg a csoportnál egy ital sincs a szintekben, a szintek helyén az üres oldal kártyája van
// (js/segedek/ures-kartya.js) hat itallal, amit elsőként értékelhetsz; rábökve az ital lapja nyílik.
import { uresKartya } from '../../segedek/ures-kartya.js';
import { nyisdItalLapot } from './ital-lap.js';

const OTLET_DB = 6;

// A látható italok a forrásdobozokból, kategóriánként felváltva, hogy vegyes legyen a kínálat
function otletKartyak() {
    const dobozok = [...document.querySelectorAll('.forras-doboz')]
        .map(doboz => [...doboz.querySelectorAll('.ital-kartya:not([hidden])')]);
    const leghosszabb = Math.max(0, ...dobozok.map(d => d.length));
    const kartyak = [];
    for (let i = 0; i < leghosszabb && kartyak.length < OTLET_DB; i++) {
        kartyak.push(...dobozok.map(d => d[i]).filter(Boolean));
    }
    return kartyak.slice(0, OTLET_DB);
}

export function frissitsUresKartyat() {
    const ures = !!window.goatsAuth?.getState()?.group
        && !!document.querySelector('.ital-kartya')
        && !document.querySelector('#kategoriak-kontener .ital-kartya');
    const hely = document.getElementById('rl-ures');
    hely.hidden = !ures;
    document.getElementById('kategoriak-kontener').hidden = ures;
    if (!ures) return;

    const kartyak = otletKartyak();
    const javasolhat = window.goatsKapcsolok?.funkcioEngedelyezett('funkcio_italjavaslat') ?? true;
    hely.replaceChildren(uresKartya({
        cim: tr('tierlist_empty_title', 'Még üres a ranglista'),
        leiras: tr('tierlist_empty_text', 'Kezdjétek egy ismerős itallal: koppints rá, és értékeld.'),
        otletCim: tr('tierlist_rate_first', 'Értékeld elsőként'),
        otletek: kartyak.map(k => k.dataset.nev),
        onOtlet: (i) => nyisdItalLapot(kartyak[i]),
        masodlagos: javasolhat ? tr('tierlist_suggest', 'Hiányzik egy ital? Javasold') : '',
        onMasodlagos: () => window.nyisdUjItalModal(),
    }));
}
