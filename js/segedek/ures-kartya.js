// Üres oldal kártyája, mint a natív appban: cím és leírás egy lila kártyán, alatta egy bökéssel felvehető
// ötletek, egy fő gomb és ha kell, egy halkabb második. Kinézet: css/elemek/ures-kartya.css. Használja a
// Ranglista, a Hány napja, a Képek és a Tabella oldal. Minden szöveg textContent-tel kerül be.
//   uresKartya({ cim, leiras, otletCim, otletek: ['Darts'], onOtlet(index, gomb), gomb, katt, masodlagos, onMasodlagos })
function elem(tag, osztaly, szoveg) {
    const e = document.createElement(tag);
    e.className = osztaly;
    e.textContent = szoveg;
    return e;
}

function gombElem(osztaly, szoveg, katt) {
    const g = elem('button', osztaly, szoveg);
    g.type = 'button';
    g.addEventListener('click', () => katt(g));
    return g;
}

export function uresKartya({ cim, leiras, otletCim, otletek = [], onOtlet, gomb, katt, masodlagos, onMasodlagos }) {
    const doboz = elem('section', 'ures-kartya', '');
    const fej = elem('div', 'ures-kartya-fej', '');
    fej.append(elem('h2', 'ures-kartya-cim', cim), elem('p', 'ures-kartya-leiras', leiras));
    doboz.append(fej);
    if (otletek.length) {
        const lista = elem('div', 'ures-kartya-otletek', '');
        lista.append(...otletek.map((otlet, i) => gombElem('ures-kartya-otlet', otlet, (g) => onOtlet(i, g))));
        if (otletCim) doboz.append(elem('h3', 'ures-kartya-otlet-cim', otletCim));
        doboz.append(lista);
    }
    if (gomb) doboz.append(gombElem('ablak-lab-gomb', gomb, katt));
    if (masodlagos) doboz.append(gombElem('ures-kartya-masodlagos', masodlagos, onMasodlagos));
    return doboz;
}
