// Kezdőlap (kijelentkezett nézet). FELADAT8 3. pont: minimális JS, csak a munkamenet-ellenőrzés,
// az átirányítás és a Google-gombos bejelentkezés. A teljes alkalmazás (galéria, naptár, nav stb.)
// az app.html-en tölt be, ide nem.
import { ready, getState, signInWithGoogle } from '../../hitelesites.js';
import { ut } from '../../segedek/utvonal.js';
import { meghivoLinkbol, taroltMeghivo, meghivoTorles, csoportnevKodbol } from '../../segedek/meghivo.js';

// Meghívó link: a kódot elmentjük (a gyors-atiranyitas.js is megteszi), és a címből kivesszük
meghivoLinkbol();

// Gyors, hálózat nélküli előzetes ellenőrzés: a supabase-js alapból a localStorage-ban tárolja a
// munkamenet-tokent ("sb-<projekt>-auth-token" néven). Ha ez megvan, szinte biztos, hogy a
// felhasználó be van jelentkezve, és nem kell megvárni a teljes `ready`-t (ami egy async
// getSession()-t is futtat) ahhoz, hogy átirányítsunk az app.html-re. Ha a token hiányzik (pl.
// kijelentkezve, vagy épp az OAuth-visszatérésnél, amikor a token még nincs eltéve), a lenti
// teljes `ready`-alapú ellenőrzés dönt.
function vanGyorsitotarazottMunkamenet() {
    try {
        return Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
    } catch {
        return false;
    }
}

const gyorsAtiranyitasFolyamatban = vanGyorsitotarazottMunkamenet();
if (gyorsAtiranyitasFolyamatban) {
    location.replace(ut('app/'));
}

document.addEventListener('DOMContentLoaded', async () => {
    kezelPWATelepitest();

    if (gyorsAtiranyitasFolyamatban) return; // a fenti gyors ág már elindította az átirányítást

    await ready;
    const { user } = getState();
    if (user) {
        location.replace(ut('app/'));
        return;
    }

    meghivoMegjelenites();

    // Google bejelentkezés gomb
    const btn = document.getElementById('google-login-btn');
    const statusz = document.getElementById('login-status');
    const setStatus = (msg, hiba = false) => {
        if (!statusz) return;
        statusz.textContent = msg || '';
        statusz.className = hiba ? 'status-hiba' : 'status-info';
    };

    btn?.addEventListener('click', async () => {
        btn.disabled = true;
        setStatus(tr('redirect_google', 'Átirányítás a Google bejelentkezéshez...'));
        try {
            await signInWithGoogle(); // az oldal elnavigál, ha sikeres
        } catch (err) {
            setStatus(err.message || tr('err_login_start', 'Nem sikerült elindítani a bejelentkezést.'), true);
            btn.disabled = false;
        }
    });
});

// Meghívó: a belépés kártya tetején "Meghívtak ide: <csoport neve>"; a nyitó cím és a képek ilyenkor elrejtve
// (.meghivo-mod). Ha a kód már nem érvényes, egy rövid jelzés, és a sima nyitó oldal marad.
async function meghivoMegjelenites() {
    const meghivo = taroltMeghivo();
    if (!meghivo) return;
    const kontener = document.getElementById('kijelentkezett-nezet');
    const resz = document.getElementById('meghivo-resz');
    const nevElem = document.getElementById('meghivo-nev');
    if (!kontener || !resz || !nevElem) return;

    let nev;
    try {
        nev = await csoportnevKodbol(meghivo.kod);
    } catch {
        nev = undefined; // hálózati hiba: név nélkül mutatjuk, a csatlakozás belépés után úgyis ellenőriz
    }
    if (nev === null) {
        meghivoTorles();
        document.getElementById('meghivo-ervenytelen').hidden = false;
        return;
    }
    nevElem.textContent = nev || tr('invite_a_group', 'egy csoportba');
    document.getElementById('meghivo-betu').textContent = (nev || '+').charAt(0).toUpperCase();
    resz.hidden = false;
    kontener.classList.add('meghivo-mod');
}

// PWA telepítés: lapfüles útmutató (Android / iPhone / Számítógép). A felismert eszköz füle nyílik meg,
// és ha a böngésző felkínálja (beforeinstallprompt), megjelenik az egy koppintásos telepítés gomb.
let deferredPrompt;

function felismertPlatform() {
    const ua = navigator.userAgent || '';
    // az iPadOS 13+ asztali Safarinak adja ki magát, de érintőképernyős
    if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'gep';
}

function kezelPWATelepitest() {
    const installBtn = document.getElementById('pwa-install-btn');
    const installCard = document.getElementById('pwa-install-card');
    if (!installCard) return;

    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
        installCard.hidden = true;
        return;
    }

    const platform = felismertPlatform();
    const fulek = [...installCard.querySelectorAll('[role="tab"]')];

    const valaszt = (kod) => {
        fulek.forEach((ful) => {
            const aktiv = ful.dataset.platform === kod;
            ful.setAttribute('aria-selected', String(aktiv));
            ful.tabIndex = aktiv ? 0 : -1;
            const panel = document.getElementById(ful.getAttribute('aria-controls'));
            if (panel) panel.hidden = !aktiv;
        });
    };

    fulek.forEach((ful, i) => {
        ful.addEventListener('click', () => valaszt(ful.dataset.platform));
        // nyilakkal is lehessen lépni a fülek között
        ful.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            const kov = fulek[(i + (e.key === 'ArrowRight' ? 1 : fulek.length - 1)) % fulek.length];
            kov.focus();
            valaszt(kov.dataset.platform);
        });
    });
    valaszt(platform);

    // a felismert eszköz címkéje a cím fölött (a helye a HTML-ben már le van foglalva, hogy ne ugorjon el a kártya)
    const cimke = document.getElementById('telepito-cimke');
    const cimkeSzoveg = document.getElementById('telepito-cimke-szoveg');
    if (cimke && cimkeSzoveg) {
        cimkeSzoveg.textContent = {
            ios: tr('inst_you_use_ios', 'iPhone-t használsz'),
            android: tr('inst_you_use_android', 'Androidot használsz'),
            gep: tr('inst_you_use_pc', 'Számítógépet használsz'),
        }[platform];
        if (platform === 'gep') document.getElementById('telepito-cimke-ikon')?.classList.replace('fa-mobile-screen', 'fa-desktop');
        cimke.classList.remove('ures');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        if (installBtn) installBtn.hidden = false;
    });

    installBtn?.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        deferredPrompt = null;
        installBtn.hidden = true;
        if (outcome === 'accepted') installCard.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
        installCard.hidden = true;
        deferredPrompt = null;
    });
}
