// Developer oldal: a Ranglista „Új ital” ablaka a javaslatok szerkesztéséhez. Az ablak HTML-je a ranglista/index.html-ből
// töltődik be az első megnyitáskor, így egy helyen él; a működését a ranglista-urlap.js adja.
import * as urlap from '../ranglista/ranglista-urlap.js';

let betoltes = null;

async function beszuras() {
    const valasz = await fetch(new URL('../../../ranglista/', import.meta.url));
    if (!valasz.ok) throw new Error(`ranglista/: ${valasz.status}`);
    const lap = new DOMParser().parseFromString(await valasz.text(), 'text/html');
    const ablak = document.importNode(lap.getElementById('uj-ital-modal'), true);
    document.body.append(ablak);
    goatsNyelv.alkalmaz(ablak);

    // a data-katt / data-valtozas / data-bevitel a window-on keresi a függvényeket (html-esemenyek.js)
    const { zardUjItalModal, mentUjItal, kategoriaValtozott, kepElonezetFrissit, masodikSzinValtozott, valtsModot, ujHozzavaloSor, markaValtozott } = urlap;
    Object.assign(window, { zardUjItalModal, mentUjItal, kategoriaValtozott, kepElonezetFrissit, masodikSzinValtozott, valtsModot, ujHozzavaloSor, markaValtozott });
    window.htmlEsemenyek(ablak);
    document.getElementById('uj-ital-nev').addEventListener('input', urlap.nevValtozott);

    urlap.epitKategoriaValaszto();
    urlap.epitKiszerelesValaszto();
    urlap.epitFormaValaszto();
}

// Egyszer tölt be; hiba után a következő hívás újra próbálja
export function italUrlap() {
    betoltes ??= beszuras().catch(err => { betoltes = null; throw err; });
    return betoltes;
}
