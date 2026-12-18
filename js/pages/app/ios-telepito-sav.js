// Főoldal, iPhone-on Safariból (nem a főképernyőről) megnyitva: kis sáv felül, ami a főképernyőre tételre
// emlékeztet. A „Hogyan?” egy alsó lapot nyit a lépésekkel; az × két hétre elrejti (helyben megjegyezve).
// Ha az app a főképernyőről fut (display-mode: standalone), a sáv nem jelenik meg.
import { nyit, zar } from '../../segedek/ablakok.js';

const KULCS = 'goats_ios_sav_elrejtve';
const KET_HET = 14 * 24 * 60 * 60 * 1000;

function iPhoneSafari() {
    const ua = navigator.userAgent || '';
    // az iPadOS 13+ asztali Safarinak adja ki magát, de érintőképernyős
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function telepitve() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function elrejtveMeg() {
    try {
        const mikor = Number(localStorage.getItem(KULCS));
        return mikor > 0 && Date.now() - mikor < KET_HET;
    } catch {
        return false;
    }
}

const sav = document.getElementById('ios-telepito-sav');
const ellenorzes = new URLSearchParams(location.search).has('ios-sav'); // teszteléshez gépen is megjeleníthető
if (sav && (ellenorzes || (iPhoneSafari() && !telepitve() && !elrejtveMeg()))) {
    sav.hidden = false;

    document.getElementById('ios-telepito-bezar')?.addEventListener('click', () => {
        sav.hidden = true;
        try { localStorage.setItem(KULCS, String(Date.now())); } catch { /* privát mód: csak erre a megnyitásra */ }
    });

    const lapZar = () => zar('ios-telepito-lap');
    document.getElementById('ios-telepito-hogyan')?.addEventListener('click', () => nyit('ios-telepito-lap', { bezaras: lapZar, fokusz: '#ios-lap-rendben' }));
    document.querySelector('#ios-telepito-lap .ios-lap-bezar')?.addEventListener('click', lapZar);
    document.getElementById('ios-lap-rendben')?.addEventListener('click', lapZar);
}
