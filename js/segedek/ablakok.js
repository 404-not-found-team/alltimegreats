// Az app saját üzenetei és megerősítő ablakai a böngésző alert() / confirm() / prompt() helyett.
// A main.js tölti be minden bejelentkezett oldalon, és window.goatsAblak-ként is elérhető
// (a klasszikus scripteknek). Mind a négy függvény az app témájának színeit használja (css/elemek/ablakok.css).
//
//   toast(szoveg, tipus)                 rövid sáv alul, magától eltűnik; tipus: 'ok' | 'hiba' | 'info'
//                                        (ugyanaz nem halmozódik: megrázkódik, ×N jelet kap; több üzenet
//                                        pakliba csúszik, „+N további” gombbal nyitható)
//   megerosites(szoveg, { gomb, veszely }) kérdés Mégse + művelet gombbal  → Promise<boolean>
//   begepeloMegerosites({ szoveg, szo, gomb }) csak a szó/név beírása után engedi → Promise<boolean>
//   pontBekeres({ cim, jatekosok })      Goats Game: minden játékos pontja egy ablakban → Promise<tomb|null>
//
// A HTML-ben megírt ablakok (.ablak-hatter, lásd css/elemek/ablak.css) nyitása és zárása:
//   nyit(id, { bezaras, fokusz })        megmutatja; a háttérre kattintás és az Esc a bezaras-t hívja
//                                        (alapból zar(id)); fokusz: ide kerül a fókusz (alapból a ×)
//   zar(id)                              elrejti, és a fókusz visszakerül oda, ahonnan megnyitották
//   lenyilo(select)                      egy <label class="ablak-sor"> sorban lévő natív <select>-ből
//                                        lenyíló sort készít (.ablak-lenyilo); a select marad az érték helye
//   lenyiloFrissit(select)               ha a kód állítja a select értékét/lehetőségeit: a felirat frissítése

const t = (kulcs, alap, parameterek) => (window.tr ? window.tr(kulcs, alap, parameterek) : alap);

function elem(tag, osztaly, szoveg) {
    const e = document.createElement(tag);
    if (osztaly) e.className = osztaly;
    if (szoveg !== undefined) e.textContent = szoveg;
    return e;
}

// ---------- Toast ----------

const TOAST_IDO = { ok: 3000, info: 4000, hiba: 6000 };
const TOAST_JEL = { ok: '✓', info: 'i', hiba: '✕' };

// Egyszerre legfeljebb ennyi üzenetet tartunk meg; az újabb a legrégebbit tolja ki
const TOAST_MAX = 5;

// A sáv: egy pakli (az üzenetek; több üzenetnél a legfrissebb elöl, a többi mögötte összecsúszva)
// és alatta a „+N további” gomb, ami kinyitja / összecsukja a paklit
function toastSav() {
    let sav = document.querySelector('.toast-sav');
    if (!sav) {
        sav = elem('div', 'toast-sav');
        const pakli = elem('div', 'toast-pakli');
        const tobb = elem('button', 'toast-tobb');
        tobb.type = 'button';
        tobb.hidden = true;
        tobb.addEventListener('click', () => {
            sav.classList.toggle('kinyitva');
            toastSavFrissit(sav);
        });
        sav.append(pakli, tobb);
        document.body.appendChild(sav);
    }
    return sav;
}

const lathatoToastok = (sav) =>
    [...sav.querySelectorAll('.toast-pakli > .toast')].filter((d) => !d.classList.contains('eltunik'));

function toastSavFrissit(sav) {
    const tobb = sav.querySelector('.toast-tobb');
    const darab = lathatoToastok(sav).length;
    if (darab <= 1) sav.classList.remove('kinyitva');
    tobb.hidden = darab <= 1;
    tobb.textContent = sav.classList.contains('kinyitva')
        ? t('toast_collapse', 'Összecsukás')
        : t('toast_more', '+{n} további', { n: darab - 1 });
    tobb.setAttribute('aria-expanded', String(sav.classList.contains('kinyitva')));
}

export function toast(szoveg, tipus = 'info') {
    if (!szoveg) return;
    if (!TOAST_IDO[tipus]) tipus = 'info';
    szoveg = String(szoveg);
    const sav = toastSav();
    const pakli = sav.querySelector('.toast-pakli');

    // ugyanaz az üzenet még látszik (pl. a gombot többször nyomták): nem jön újra, hanem
    // előre kerül, megrázkódik, ×N jelet kap, és újraindul az ideje
    const meglevo = lathatoToastok(sav).find((d) => d.dataset.tipus === tipus && d.dataset.szoveg === szoveg);
    if (meglevo) {
        pakli.appendChild(meglevo);
        meglevo._ismetel();
        return;
    }

    const doboz = elem('div', `toast toast-${tipus}`);
    doboz.dataset.tipus = tipus;
    doboz.dataset.szoveg = szoveg;
    // a hibát a képernyőolvasó azonnal felolvassa, a többit amikor sorra kerül
    doboz.setAttribute('role', tipus === 'hiba' ? 'alert' : 'status');
    const jel = elem('span', 'toast-jel', TOAST_JEL[tipus]);
    jel.setAttribute('aria-hidden', 'true');
    const uzenet = elem('span', 'toast-szoveg', szoveg);
    const szamlalo = elem('span', 'toast-szamlalo');
    szamlalo.hidden = true;
    const bezar = elem('button', 'toast-bezar', '×');
    bezar.type = 'button';
    bezar.setAttribute('aria-label', t('close', 'Bezárás'));
    doboz.append(jel, uzenet, szamlalo, bezar);

    let idozito;
    let darab = 1;
    const eltuntet = () => {
        clearTimeout(idozito);
        doboz.classList.add('eltunik');
        toastSavFrissit(sav);
        setTimeout(() => doboz.remove(), 200);
    };
    doboz._ismetel = () => {
        darab += 1;
        szamlalo.textContent = `×${darab}`;
        szamlalo.hidden = false;
        // a rázkódás újraindítása: az osztály levétele után egy reflow kell
        doboz.classList.remove('rezeg');
        void doboz.offsetWidth;
        doboz.classList.add('rezeg');
        clearTimeout(idozito);
        idozito = setTimeout(eltuntet, TOAST_IDO[tipus]);
    };
    bezar.addEventListener('click', eltuntet);
    pakli.appendChild(doboz);
    idozito = setTimeout(eltuntet, TOAST_IDO[tipus]);

    // a legrégebbiek eltüntetése, ha túl sok van
    const lathato = lathatoToastok(sav);
    lathato.slice(0, Math.max(0, lathato.length - TOAST_MAX)).forEach((d) => d.querySelector('.toast-bezar').click());
    toastSavFrissit(sav);
}

// ---------- Közös ablak ----------

// Egy ablak megnyitása: fókusz az első gombra (veszélyes műveletnél a Mégse-re), Tab nem megy ki belőle,
// Esc vagy a háttérre kattintás = Mégse. A visszatérési érték a lezaro() függvénynek átadott érték.
function ablak({ ikon, veszely, cim, szoveg, tartalom, gombok, alapFokusz, kerdes = false }) {
    return new Promise((megold) => {
        const elozoFokusz = document.activeElement;
        const hatter = elem('div', 'sm-overlay app-ablak-hatter');
        // kerdes: igen/nem kérdés → kis középső ablak, a gombok soronként (lásd ablakok.css, .app-ablak-kerdes)
        const kartya = elem('div', `app-ablak${kerdes ? ' app-ablak-kerdes' : ''}`);
        kartya.setAttribute('role', 'alertdialog');
        kartya.setAttribute('aria-modal', 'true');
        const cimId = `app-ablak-cim-${Date.now()}`;
        kartya.setAttribute('aria-labelledby', cimId);

        const ikonElem = elem('div', `app-ablak-ikon${veszely ? ' veszely' : ''}`, ikon);
        ikonElem.setAttribute('aria-hidden', 'true');
        const cimElem = elem('h3', 'app-ablak-cim', cim);
        cimElem.id = cimId;
        kartya.append(ikonElem, cimElem);
        if (szoveg) kartya.appendChild(elem('p', 'app-ablak-szoveg', szoveg));
        if (tartalom) kartya.appendChild(tartalom);

        const gombsor = elem('div', 'app-ablak-gombok');
        let lezarva = false;
        const lezaro = (ertek) => {
            if (lezarva) return;
            lezarva = true;
            document.removeEventListener('keydown', billentyu, true);
            hatter.remove();
            if (elozoFokusz && typeof elozoFokusz.focus === 'function') elozoFokusz.focus();
            megold(ertek);
        };
        const gombElemek = gombok(lezaro).map(({ szoveg: gSzoveg, osztaly, kattintas }) => {
            const g = elem('button', `sm-btn ${osztaly}`, gSzoveg);
            g.type = 'button';
            g.addEventListener('click', kattintas);
            gombsor.appendChild(g);
            return g;
        });
        kartya.appendChild(gombsor);
        hatter.appendChild(kartya);

        hatter.addEventListener('click', (e) => { if (e.target === hatter) lezaro(gombok.megse); });

        function billentyu(e) {
            if (e.key === 'Escape') {
                e.preventDefault();
                lezaro(gombok.megse);
            } else if (e.key === 'Tab') {
                const fokuszalhato = [...kartya.querySelectorAll('button:not([disabled]), input')];
                if (!fokuszalhato.length) return;
                const elso = fokuszalhato[0];
                const utolso = fokuszalhato[fokuszalhato.length - 1];
                if (e.shiftKey && document.activeElement === elso) { e.preventDefault(); utolso.focus(); }
                else if (!e.shiftKey && document.activeElement === utolso) { e.preventDefault(); elso.focus(); }
            }
        }
        document.addEventListener('keydown', billentyu, true);
        document.body.appendChild(hatter);
        (alapFokusz?.(kartya) || gombElemek[0])?.focus();
    });
}

// ---------- Megerősítés ----------

// A rövid kérdés a cím; a hosszabb szöveg alá kerül egy általános „Biztos vagy benne?” cím alá.
// cim: saját cím (ekkor a szoveg mindig alatta van, pl. az Egyenlítés két sora)
export function megerosites(szoveg, { gomb, veszely = false, cim } = {}) {
    const rovid = !cim && String(szoveg).length <= 80;
    const gombok = (lezaro) => [
        { szoveg: t('cancel', 'Mégse'), osztaly: 'app-gomb-masodlagos', kattintas: () => lezaro(false) },
        { szoveg: gomb || t('ok', 'OK'), osztaly: veszely ? 'app-gomb-veszely' : 'app-gomb-fo', kattintas: () => lezaro(true) },
    ];
    gombok.megse = false;
    return ablak({
        ikon: veszely ? '!' : '?',
        veszely,
        cim: cim || (rovid ? szoveg : t('dlg_sure', 'Biztos vagy benne?')),
        szoveg: rovid ? '' : szoveg,
        gombok,
        kerdes: true,
        // veszélyes műveletnél a Mégse kapja a fókuszt, hogy egy véletlen Enter ne töröljön
        alapFokusz: (kartya) => kartya.querySelector(veszely ? '.app-gomb-masodlagos' : '.app-gomb-fo'),
    });
}

// ---------- Begépelős megerősítés (fiók és csoport törlése) ----------

export function begepeloMegerosites({ cim, szoveg, szo, gomb }) {
    const mezo = elem('input', 'app-ablak-mezo');
    mezo.type = 'text';
    mezo.autocomplete = 'off';
    mezo.setAttribute('aria-label', szo);
    mezo.placeholder = szo;
    const egyezik = () => mezo.value.trim().toLocaleUpperCase() === String(szo).trim().toLocaleUpperCase();

    const gombok = (lezaro) => [
        { szoveg: t('cancel', 'Mégse'), osztaly: 'app-gomb-masodlagos', kattintas: () => lezaro(false) },
        { szoveg: gomb, osztaly: 'app-gomb-veszely', kattintas: () => { if (egyezik()) lezaro(true); } },
    ];
    gombok.megse = false;
    const promise = ablak({
        ikon: '!',
        veszely: true,
        cim,
        szoveg,
        tartalom: mezo,
        gombok,
        alapFokusz: () => mezo,
        kerdes: true,
    });
    // a törlés gomb csak a pontos szó beírása után nyomható
    const torlesGomb = mezo.closest('.app-ablak')?.querySelector('.app-gomb-veszely');
    if (torlesGomb) {
        torlesGomb.disabled = true;
        mezo.addEventListener('input', () => { torlesGomb.disabled = !egyezik(); });
        mezo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && egyezik()) torlesGomb.click(); });
    }
    return promise;
}

// ---------- Goats Game: pontok egy ablakban ----------

const PONT_HATAR = 1000000;

export function pontBekeres({ cim, jatekosok }) {
    const lista = elem('div', 'app-pont-lista');
    const mezok = jatekosok.map((j) => {
        const sor = elem('div', 'app-pont-sor');
        const nev = elem('span', 'app-pont-nev', j.nev);
        const minusz = elem('button', 'app-pont-gomb', '−');
        const plusz = elem('button', 'app-pont-gomb', '+');
        minusz.type = plusz.type = 'button';
        minusz.setAttribute('aria-label', t('points_minus', '{name}: eggyel kevesebb', { name: j.nev }));
        plusz.setAttribute('aria-label', t('points_plus', '{name}: eggyel több', { name: j.nev }));
        const mezo = elem('input', 'app-pont-mezo');
        mezo.type = 'number';
        mezo.inputMode = 'numeric';
        mezo.step = '1';
        mezo.value = '0';
        mezo.setAttribute('aria-label', t('points_of', '{name} pontja', { name: j.nev }));
        const lep = (d) => { mezo.value = String((Math.round(Number(mezo.value)) || 0) + d); };
        minusz.addEventListener('click', () => lep(-1));
        plusz.addEventListener('click', () => lep(1));
        sor.append(nev, minusz, mezo, plusz);
        lista.appendChild(sor);
        return { user_id: j.user_id, mezo };
    });

    const gombok = (lezaro) => [
        { szoveg: t('cancel', 'Mégse'), osztaly: 'app-gomb-masodlagos', kattintas: () => lezaro(null) },
        {
            szoveg: t('save', 'Mentés'),
            osztaly: 'app-gomb-fo',
            kattintas: () => lezaro(mezok.map(({ user_id, mezo }) => {
                let pont = Math.round(Number(mezo.value));
                if (!Number.isFinite(pont)) pont = 0;
                return { user_id, pont: Math.max(-PONT_HATAR, Math.min(PONT_HATAR, pont)) };
            })),
        },
    ];
    gombok.megse = null;
    return ablak({
        ikon: '★',
        cim,
        szoveg: t('points_hint', 'Add meg a pontokat'),
        tartalom: lista,
        gombok,
        alapFokusz: () => mezok[0]?.mezo,
    });
}

// ---------- HTML-ben megírt ablakok nyitása és zárása ----------
// Az oldalak saját nyisd.../zard... függvénye ezt hívja, így a háttérre kattintás, az Esc és a
// fókusz visszaadása mindenhol egyformán működik. Egymásra nyitott ablakoknál az Esc a legfelsőt zárja.

const nyitottAblakok = []; // { elem, nyito, bezaras } - a legutóbb nyitott a végén

export function nyit(id, { bezaras, fokusz } = {}) {
    const hatter = document.getElementById(id);
    if (!hatter) return;
    zarasListabol(hatter);
    nyitottAblakok.push({ elem: hatter, nyito: document.activeElement, bezaras: bezaras || (() => zar(id)) });

    // a háttérre (az ablakon kívülre) kattintás bezár; elemenként egyszer kötjük be
    if (!hatter.dataset.zarasBekotve) {
        hatter.dataset.zarasBekotve = '1';
        hatter.addEventListener('click', (e) => {
            if (e.target !== hatter) return;
            nyitottAblakok.find(a => a.elem === hatter)?.bezaras();
        });
    }

    hatter.hidden = false;
    const fokuszElem = (fokusz && hatter.querySelector(fokusz)) || hatter.querySelector('.ablak-bezar');
    fokuszElem?.focus();
}

export function zar(id) {
    const hatter = document.getElementById(id);
    if (!hatter) return;
    hatter.hidden = true;
    const nyitott = zarasListabol(hatter);
    if (nyitott?.nyito?.isConnected) nyitott.nyito.focus();
}

function zarasListabol(hatter) {
    const index = nyitottAblakok.findIndex(a => a.elem === hatter);
    return index === -1 ? null : nyitottAblakok.splice(index, 1)[0];
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    // ami közben máshogy (nem a zar-ral) lett elrejtve, az kikerül a listából
    for (let i = nyitottAblakok.length - 1; i >= 0; i--) {
        if (nyitottAblakok[i].elem.hidden) nyitottAblakok.splice(i, 1);
    }
    const legfelso = nyitottAblakok[nyitottAblakok.length - 1];
    if (!legfelso) return;
    e.preventDefault();
    legfelso.bezaras();
});

// ---------- Lenyíló sor natív <select>-ből ----------
// A böngésző saját lenyíló listája (főleg gépen) nem illik az ablakokhoz, ezért a select rejtve marad
// (a kód továbbra is a .value-ját olvassa, és választáskor "change" eseményt kap), a helyén pedig a
// közös lenyíló sor (css/elemek/ablak.css, .ablak-lenyilo) jelenik meg: koppintásra a sor alatt nyílik
// a lista, pipás sorokkal.

const NYIL_LE = '<svg class="ablak-lenyilo-nyil" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>';
const PIPA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"></path></svg>';
const lenyilok = new WeakMap(); // select -> { gomb, szoveg, lista }

function lenyiloBezar(select) {
    const l = lenyilok.get(select);
    if (!l) return;
    l.lista.hidden = true;
    l.gomb.setAttribute('aria-expanded', 'false');
}

function lenyiloListaEpit(select) {
    const { lista } = lenyilok.get(select);
    // a letiltott lehetőség (pl. "Válassz...") csak felirat, a listában nem választható
    lista.replaceChildren(...Array.from(select.options).filter(opt => !opt.disabled).map(opt => {
        const sor = document.createElement('label');
        sor.className = 'ablak-sor ablak-valaszto';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `${select.id}-lenyilo`;
        radio.value = opt.value;
        radio.checked = opt.value === select.value;
        radio.addEventListener('change', () => {
            select.value = opt.value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            // ha a change-kezelő máshová vitte a fókuszt (pl. egy új mezőbe), ott marad
            const fokuszListaban = lista.contains(document.activeElement);
            lenyiloFrissit(select);
            lenyiloBezar(select);
            if (fokuszListaban) lenyilok.get(select).gomb.focus();
        });
        const szoveg = document.createElement('span');
        szoveg.className = 'ablak-sor-szoveg';
        szoveg.textContent = opt.textContent;
        const pipa = document.createElement('span');
        pipa.className = 'ablak-pipa';
        pipa.innerHTML = PIPA;
        sor.append(radio, szoveg, pipa);
        return sor;
    }));
}

export function lenyiloFrissit(select) {
    const l = lenyilok.get(select);
    if (!l) return;
    l.szoveg.textContent = select.selectedOptions[0]?.textContent || '';
    l.szoveg.classList.toggle('ures', !select.value); // még nincs választva: halvány felirat
    if (!l.lista.hidden) lenyiloListaEpit(select);
}

export function lenyilo(select) {
    const sor = select?.closest('.ablak-sor');
    if (!sor || lenyilok.has(select)) return;
    const listaId = `${select.id}-lista`;

    // a sor helyére: <div class="ablak-lenyilo"> gomb (címke, érték, nyíl) + lista + a rejtett select.
    // A sor azonosítója és rejtettsége (pl. a Kiszerelés sor id-je) a dobozra kerül át.
    const doboz = document.createElement('div');
    doboz.className = 'ablak-lenyilo';
    if (sor.id) { doboz.id = sor.id; sor.removeAttribute('id'); }
    doboz.hidden = sor.hidden;

    const gomb = document.createElement('button');
    gomb.type = 'button';
    gomb.className = 'ablak-sor ablak-lenyilo-gomb';
    gomb.setAttribute('aria-expanded', 'false');
    gomb.setAttribute('aria-controls', listaId);
    const cimke = sor.querySelector('.ablak-cimke');
    const szoveg = document.createElement('span');
    szoveg.className = 'ablak-sor-szoveg';
    gomb.append(cimke, szoveg);
    gomb.insertAdjacentHTML('beforeend', NYIL_LE);

    const lista = document.createElement('div');
    lista.id = listaId;
    lista.className = 'ablak-lenyilo-lista';
    lista.setAttribute('role', 'radiogroup');
    lista.setAttribute('aria-label', cimke?.textContent || '');
    lista.hidden = true;

    select.hidden = true;
    select.tabIndex = -1;
    sor.replaceWith(doboz);
    doboz.append(gomb, lista, select);
    lenyilok.set(select, { gomb, szoveg, lista });

    gomb.addEventListener('click', () => {
        const nyitni = lista.hidden;
        if (nyitni) lenyiloListaEpit(select);
        lista.hidden = !nyitni;
        gomb.setAttribute('aria-expanded', String(nyitni));
        if (nyitni) lista.querySelector('input:checked, input')?.focus();
    });
    lenyiloFrissit(select);
}

window.goatsAblak = { toast, megerosites, begepeloMegerosites, pontBekeres, nyit, zar, lenyilo, lenyiloFrissit };

// Ötlet-chipek (.otlet-chipek[data-cel] > .otlet-chip): bökésre a felirata a cél mezőbe kerül
// (pl. Új terv: "Sielés", Tabella új játék: "Darts")
document.addEventListener('click', (e) => {
    const chip = e.target.closest?.('.otlet-chip');
    const cel = chip && document.getElementById(chip.closest('.otlet-chipek')?.dataset.cel || '');
    if (!cel) return;
    cel.value = chip.textContent.trim();
    cel.dispatchEvent(new Event('input', { bubbles: true }));
    cel.focus();
});
