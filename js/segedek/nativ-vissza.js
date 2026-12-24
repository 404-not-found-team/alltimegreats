// Az Újdonságok és a jogi oldalak a natív Android appból nyitva (?app=nativ, lásd ott util/WebOldal.kt):
// a „vissza” gomb nem a webes appba, hanem az atg://vissza címmel a natív appba visz.
// A lap (böngészőfül) a láblécből megnyitott többi oldalon is megjegyzi, hogy a natív appból jött.
// Sima (nem modul) szkript a <head>-ben, a nyelv.js után.
(() => {
    const KULCS = 'goats_nativ';
    let nativbol = new URLSearchParams(location.search).get('app') === 'nativ';
    try {
        if (nativbol) sessionStorage.setItem(KULCS, '1');
        else nativbol = sessionStorage.getItem(KULCS) === '1';
    } catch { /* privát mód: ilyenkor csak a címből tudjuk */ }
    if (!nativbol) return;

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.vissza-gomb').forEach((gomb) => {
            gomb.href = 'atg://vissza';
            const felirat = gomb.querySelector('[data-i18n]');
            if (!felirat) return;
            felirat.setAttribute('data-i18n', 'back_to_app');
            felirat.textContent = window.tr('back_to_app', 'Vissza az alkalmazáshoz');
        });
    });
})();
