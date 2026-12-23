// Kerek színpöttyök választáshoz: 10 kész szín és egy "Egyéni" szivárványos kör (az egy színmező,
// rá bökve a saját színválasztó nyílik, js/segedek/szinvalaszto.js). Közös: az "Üdv a csoportban"
// oldal, a Profil (A színed) és a Tabella új játék ablaka használja. Kinézet: css/elemek/ablakok.css
// (.szin-pottyok). A színek CSS-osztályként kerülnek a pöttyökre (CSP: nincs style attribútum).

export const SZINEK = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#78716c'];
const HEX = /^#[0-9a-f]{6}$/i;

let lap = null;
const ismert = new Set();
export function szinOsztaly(szin) {
    if (!HEX.test(szin || '')) return 'szp-ures';
    const nev = `szp-${szin.slice(1).toLowerCase()}`;
    if (!ismert.has(nev)) {
        if (!lap) {
            lap = new CSSStyleSheet();
            document.adoptedStyleSheets = [...document.adoptedStyleSheets, lap];
        }
        lap.insertRule(`.${nev} { --szp: ${szin}; }`, lap.cssRules.length);
        ismert.add(nev);
    }
    return nev;
}

// Egy elem színosztályának cseréje (a "szp-" előtagúakat cseréli)
export function szinezes(elem, szin) {
    [...elem.classList].filter(o => o.startsWith('szp-')).forEach(o => elem.classList.remove(o));
    elem.classList.add(szinOsztaly(szin));
}

/**
 * A pöttyöket a dobozba rajzolja. A doboz kapja a role="radiogroup"-ot; a felirata a cimkeId elem.
 * @returns {{ ertek: () => string, beallit: (szin: string) => void }}
 */
export function szinPottyok(doboz, { ertek = SZINEK[0], cimkeId, valtozas } = {}) {
    let valasztott = String(ertek).toLowerCase();
    doboz.classList.add('szin-pottyok');
    doboz.setAttribute('role', 'radiogroup');
    if (cimkeId) doboz.setAttribute('aria-labelledby', cimkeId);

    const egyeni = document.createElement('input');
    egyeni.type = 'color';
    egyeni.className = 'szin-potty-egyeni';
    egyeni.setAttribute('aria-label', window.tr ? window.tr('custom_color', 'Egyéni szín') : 'Egyéni szín');

    const jelol = () => {
        doboz.querySelectorAll('.szin-potty').forEach(p => p.setAttribute('aria-checked', String(p.dataset.szin === valasztott)));
        const sajat = !SZINEK.includes(valasztott);
        egyeni.classList.toggle('kivalasztva', sajat);
        if (sajat && HEX.test(valasztott)) egyeni.value = valasztott;
    };
    const beallit = (szin, ertesit = true) => {
        if (!HEX.test(szin || '')) return;
        valasztott = szin.toLowerCase();
        jelol();
        if (ertesit) valtozas?.(valasztott);
    };

    doboz.replaceChildren(...SZINEK.map(szin => {
        const p = document.createElement('button');
        p.type = 'button';
        p.className = `szin-potty ${szinOsztaly(szin)}`;
        p.dataset.szin = szin;
        p.setAttribute('role', 'radio');
        p.setAttribute('aria-label', szin.toUpperCase());
        p.addEventListener('click', () => beallit(szin));
        return p;
    }), egyeni);
    egyeni.addEventListener('change', () => beallit(egyeni.value));
    jelol();

    return { ertek: () => valasztott, beallit: (szin) => beallit(szin, false) };
}
