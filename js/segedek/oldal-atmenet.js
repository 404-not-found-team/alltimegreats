// Oldalak közti átmenet (cross-document View Transitions; iPhone-on iOS 18.2+, Androidon Chrome 126+).
// Az átmenet iránya az oldalak „mélységéből” jön: belépő → fő oldalak (alsó menü) → aloldalak (Újdonságok,
// Tesztelők, jogi oldalak). Mélyebbre lépve az új oldal jobbról csúszik be, visszafelé jobbra csúszik ki,
// a fő oldalak között pedig csak gyors áttűnés van (mint egy natív app alsó füleinél).
// Sima (nem modul) szkript a <head>-ben, mert a pagereveal az első kirajzolás előtt fut le.
(() => {
    const KULCS = 'atmenet_elozo_ut';

    function melyseg(ut) {
        const reszek = ut.replace(/index\.html$/, '').split('/').filter(Boolean);
        if (!reszek.length) return 0;
        if (['ujdonsagok', 'tesztelok', 'jogi'].includes(reszek[0])) return 1 + reszek.length;
        return 1;
    }

    window.addEventListener('pageswap', () => {
        try { sessionStorage.setItem(KULCS, location.pathname); } catch { /* privát mód */ }
    });

    window.addEventListener('pagereveal', (e) => {
        if (!e.viewTransition) return;
        let elozo = null;
        try { elozo = sessionStorage.getItem(KULCS); } catch { /* privát mód */ }
        if (elozo === null) return;
        const kulonbseg = melyseg(location.pathname) - melyseg(elozo);
        e.viewTransition.types.add(kulonbseg > 0 ? 'elore' : kulonbseg < 0 ? 'vissza' : 'csere');
    });
})();
