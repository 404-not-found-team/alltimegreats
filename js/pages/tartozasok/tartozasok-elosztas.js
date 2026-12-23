// Tartozások: egy közös költség elosztása a résztvevők között (számolás és ellenőrzés, a felülethez nem nyúl).
// Az Új tartozás ablak (tartozasok-uj.js) használja; a formatFt közös, a Kezdőlap is ezt hívja.

// Ezres tagolás nem törhető szóközzel ("2 500"), hogy egy összeg ne szakadjon két sorba.
// A hu-HU locale 4 jegyű számoknál nem tagol, ezért kézzel.
export function formatSzam(szam) {
    return String(Math.round(szam)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

export function formatFt(szam) {
    return `${formatSzam(szam)}\u00a0Ft`;
}

// Egy tartozás-sor (egy főre jutó rész) felső határa Ft-ban – az adatbázis is ezt kényszeríti ki
// (a túl nagy összeg a tartozás-összesítést is elrontaná az egész csoportnak)
const MAX_TARTOZAS_FORE = 100000000;

// Ki mennyit fizet: az átírt összegek rögzítettek, a maradék egyenlően oszlik el a többi résztvevő
// között. A maradék forint a fizetőé, ha neki is jut, különben az első olyané, akié nincs átírva.
// osszeg: egész Ft; resztvevok: [azonosító]; atirt: Map(azonosító -> Ft); fizeto: azonosító
// -> { osszegek: Map(azonosító -> Ft), szabadok: hányan osztoznak a maradékon, maradt: Ft (mínusz: túllépték) }
export function eloszt({ osszeg, resztvevok, atirt, fizeto }) {
    const szabad = resztvevok.filter(id => !atirt.has(id));
    const maradt = osszeg - resztvevok.reduce((s, id) => s + (atirt.get(id) || 0), 0);
    const resz = szabad.length ? Math.floor(Math.max(maradt, 0) / szabad.length) : 0;
    const tobblet = Math.max(maradt, 0) - resz * szabad.length;
    const tobbletGazda = szabad.includes(fizeto) ? fizeto : szabad[0];
    const osszegek = new Map(resztvevok.map(id =>
        [id, atirt.has(id) ? atirt.get(id) : resz + (id === tobbletGazda ? tobblet : 0)]));
    return { osszegek, szabadok: szabad.length, maradt };
}

// Mi hiányzik még a mentéshez: egy mondat, vagy null, ha minden rendben van
export function miHianyzik({ osszeg, miert, resztvevok, atirt, fizeto }) {
    if (!osszeg) return tr('debt_need_amount', 'Írd be az összeget.');
    if (!resztvevok.length) return tr('debt_need_people', 'Jelöld ki, kik között oszlik el.');
    if (!resztvevok.some(id => id !== fizeto)) return tr('debt_need_other', 'A fizetőn kívül is jelölj ki valakit.');
    if (!miert) return tr('debt_need_what', 'Írd be, mire ment a pénz.');
    const { osszegek, szabadok, maradt } = eloszt({ osszeg, resztvevok, atirt, fizeto });
    if (maradt < 0) return tr('debt_over', '{amount}-tal több, mint a végösszeg.', { amount: formatFt(-maradt) });
    if (!szabadok && maradt > 0) return tr('debt_under', '{amount}-tal kevesebb, mint a végösszeg.', { amount: formatFt(maradt) });
    // fejenként legalább 1 Ft kell, különben 0 Ft-os sorok keletkeznének
    if (maradt < szabadok) {
        return atirt.size
            ? tr('debt_rest_too_small', 'A többieknek nem marad elég. Írj át kevesebbet, vagy vedd ki a pipájukat.')
            : tr('debt_too_small', 'Az összeg túl kicsi ennyi főre.');
    }
    const adosok = [...osszegek].filter(([id, o]) => id !== fizeto && o > 0);
    if (!adosok.length) return tr('debt_need_other_amount', 'A fizetőn kívül másnak is jusson az összegből.');
    if (adosok.some(([, o]) => o > MAX_TARTOZAS_FORE)) {
        return tr('err_debt_too_big', 'Túl nagy összeg: egy főre legfeljebb {max} jöhet ki.', { max: formatFt(MAX_TARTOZAS_FORE) });
    }
    return null;
}

// A mentendő tartozás-sorok: a fizető saját része nem tartozás, a 0 Ft-os részhez sem kell sor
export function tartozasSorok(adatok) {
    return [...eloszt(adatok).osszegek]
        .filter(([id, osszeg]) => id !== adatok.fizeto && osszeg > 0)
        .map(([adosId, osszeg]) => ({ adosId, osszeg }));
}

// Az adatbázis hibáit érthető üzenetre fordítjuk (a szabályt maga az adatbázis tartja)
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
