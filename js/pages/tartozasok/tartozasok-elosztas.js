// Tartozások: a közös költség elosztása az "Új tartozás" ablakban (egyenlő vagy egyedi összegek,
// élő előnézet, a mentendő sorok összeállítása). A tartozasok.js importálja.
// A tagok nevét és a kiválasztott hitelezőt a tartozasok.js adja át (beallit), mert ott van az állapot.

let tagNeve = () => '';
let hitelezo = () => '';

export function beallit({ nev, kinek }) {
    tagNeve = nev;
    hitelezo = kinek;
}


// Ezres tagolás szóközzel ("2 500 Ft"). A hu-HU locale 4 jegyű számoknál nem tagol, ezért kézzel.
export function formatFt(szam) {
    const egesz = String(Math.round(szam));
    return `${egesz.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} Ft`;
}

// Kétállású választó: "egyenlo" (alapértelmezett) vagy "egyedi"
export function egyenloElosztasE() {
    const valasztott = document.querySelector('input[name="elosztasMod"]:checked');
    return !valasztott || valasztott.value === 'egyenlo';
}

export function kijeloltResztvevok() {
    return Array.from(document.querySelectorAll('#dropdownContent input[type="checkbox"]:checked')).map(cb => cb.value);
}

export function osszegErtek() {
    const ertek = parseFloat(document.getElementById('mennyiertInput')?.value);
    return Number.isFinite(ertek) && ertek > 0 ? Math.round(ertek) : null;
}

// Egyenlő elosztás. A maradék forint a hitelezőnél marad, ha ő is résztvevő,
// különben az első résztvevő kapja. A hitelező saját része nem tartozás, nincs hozzá sor.
function egyenloAdatok(osszeg, resztvevok, hitelezo) {
    const n = resztvevok.length;
    const resz = Math.floor(osszeg / n);
    const maradek = osszeg - resz * n;
    const maradekGazda = resztvevok.includes(hitelezo) ? hitelezo : resztvevok[0];
    return { n, resz, maradek, maradekGazda };
}

function egyenloSorok(osszeg, resztvevok, hitelezo) {
    const { resz, maradek, maradekGazda } = egyenloAdatok(osszeg, resztvevok, hitelezo);
    return resztvevok
        .filter(id => id !== hitelezo)
        .map(id => ({ adosId: id, osszeg: resz + (id === maradekGazda ? maradek : 0) }));
}

// Egyedi összegek résztvevőnként (a mezők a #egyediOsszegek konténerben vannak)
export function egyediOsszegekOlvas() {
    const map = {};
    document.querySelectorAll('#egyediOsszegek input').forEach(i => {
        map[i.dataset.id] = Math.round(parseFloat(i.value) || 0);
    });
    return map;
}

function egyediMezok(osszeg, resztvevok) {
    const konténer = document.getElementById('egyediOsszegek');
    if (!konténer) return;
    const elozo = egyediOsszegekOlvas();
    const alap = Math.floor(osszeg / resztvevok.length);

    konténer.replaceChildren(...resztvevok.map(id => {
        // C-sor: balra a név, jobbra az összeg (css/elemek/ablak.css)
        const sor = document.createElement('label');
        sor.className = 'ablak-sor';
        const nev = document.createElement('span');
        nev.className = 'ablak-sor-szoveg';
        nev.textContent = tagNeve(id);
        const input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.inputMode = 'numeric';
        input.className = 'ablak-mezo jobbra egyedi-input';
        input.dataset.id = id;
        input.setAttribute('aria-label', tr('amount_of', '{name} összege', { name: tagNeve(id) }));
        input.value = elozo[id] !== undefined ? elozo[id] : alap;
        sor.append(nev, input);
        return sor;
    }));
}

// Összeg-ellenőrző sor: szöveggel és színnel is jelez (nem csak színnel)
export function frissitOsszesen() {
    const elonezet = document.getElementById('elosztasElonezet');
    const osszeg = osszegErtek();
    if (!elonezet || egyenloElosztasE() || !osszeg) return;
    const map = egyediOsszegekOlvas();
    const sum = kijeloltResztvevok().reduce((a, id) => a + (map[id] || 0), 0);
    const kulonbseg = osszeg - sum;
    elonezet.classList.remove('hiba', 'ok');
    if (kulonbseg === 0) {
        elonezet.textContent = ``;
        //elonezet.classList.add('ok');
    } else if (kulonbseg > 0) {
        elonezet.textContent = tr('amount_missing', 'Még {amount} hiányzik', { amount: formatFt(kulonbseg) });
        elonezet.classList.add('hiba');
    } else {
        elonezet.textContent = tr('amount_over', '{amount} többet osztottál be a kelleténél', { amount: formatFt(-kulonbseg) });
        elonezet.classList.add('hiba');
    }
}

// Élő előnézet: egyenlő elosztásnál "4 fő × 2 500 Ft", egyedinél összeg-ellenőrzés
export function frissitKozosKoltseg() {
    const konténer = document.getElementById('egyediOsszegek');
    const egyenlo = egyenloElosztasE();
    if (konténer) konténer.hidden = egyenlo;

    const elonezet = document.getElementById('elosztasElonezet');
    if (!elonezet) return;
    const resztvevok = kijeloltResztvevok();
    const osszeg = osszegErtek();
    elonezet.classList.remove('hiba', 'ok');

    if (!osszeg || resztvevok.length === 0) {
        elonezet.textContent = '';
        if (!egyenlo && konténer) konténer.replaceChildren();
        return;
    }

    if (egyenlo) {
        const { n, resz, maradek } = egyenloAdatok(osszeg, resztvevok, hitelezo());
        // Ha egy főre 0 Ft jutna, az adatbázis nem fogadja el (tartozasok_mennyiert_korlat): már itt jelezzük
        if (resz === 0) {
            elonezet.textContent = tulKicsiSzoveg(n);
            elonezet.classList.add('hiba');
            return;
        }
        let szoveg = tr('n_people_times', '{n} fő × {amount}', { n, amount: formatFt(resz) });
        if (maradek > 0) szoveg += ` `;
        elonezet.textContent = szoveg;
    } else {
        egyediMezok(osszeg, resztvevok);
        frissitOsszesen();
    }
}

// Egyenlő elosztásnál fejenként legalább 1 Ft kell, különben 0 Ft-os sorok keletkeznének
function tulKicsiSzoveg(n) {
    return tr('err_debt_too_small', 'Túl kicsi összeg: {n} főre legalább {min} kell.', { n, min: formatFt(n) });
}

// Sorok a felvitel előtt. Hibaüzenetet ad vissza, ha az elosztás nem helyes.
export function tartozasSorok(osszeg, resztvevok, hitelezo) {
    if (egyenloElosztasE()) {
        if (osszeg < resztvevok.length) return { hiba: tulKicsiSzoveg(resztvevok.length) };
        return { sorok: egyenloSorok(osszeg, resztvevok, hitelezo), mod: null };
    }
    const map = egyediOsszegekOlvas();
    const sum = resztvevok.reduce((a, id) => a + (map[id] || 0), 0);
    if (sum !== osszeg) {
        return { hiba: tr('err_custom_sum', 'Az egyedi összegek összege ({sum}) nem egyezik a teljes összeggel ({total}).', { sum: formatFt(sum), total: formatFt(osszeg) }) };
    }
    const sorok = resztvevok
        .filter(id => id !== hitelezo && (map[id] || 0) > 0)
        .map(id => ({ adosId: id, osszeg: map[id] }));
    return { sorok, mod: 'egyedi összegek' };
}

// Az RLS-hibákat érthető magyar üzenetre fordítjuk (a szabályt maga az adatbázis tartja)
export function tartozasHiba(error) {
    const uzenet = error?.message || '';
    if (/row-level security|policy/i.test(uzenet)) {
        return tr('err_debt_no_permission', 'Ehhez nincs jogosultságod: csak a csoport tagjai rögzíthetnek tartozást.');
    }
    // Összeg-megszorítás (tartozasok_mennyiert_korlat): ez nem taghiba, külön üzenet kell
    if (/check constraint|mennyiert_korlat/i.test(uzenet)) {
        return tr('err_debt_amount_invalid', 'Érvénytelen összeg: egy főre legalább 1 Ft-nak kell jutnia.');
    }
    if (/foreign key/i.test(uzenet)) {
        return tr('err_member_not_in_group', 'A kiválasztott tag nem tagja ennek a csoportnak.');
    }
    return tr('err_saving', 'Nem sikerült menteni. Próbáld újra.');
}
