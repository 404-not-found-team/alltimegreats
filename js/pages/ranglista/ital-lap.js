// Ranglista: az ital lapja (egy italra koppintva). Telefonon alulról csúszik fel, gépen középső ablak; a háttere
// az ital színe. Fent a kép és a csoport eredménye, alatta az összetétel (koktélnál) és ki mire szavazott, alul a
// saját szavazat. Szavazás után nyitva marad és frissül. Hogy ne befolyásoljon, a többiek szavazata csak a
// sajátod után látszik.

import { allapot } from './ranglista-allapot.js';
import { ujElem } from './ranglista-seged.js';
import { aranyCsik, fokSzoveg, italAdat, italFajtaNev, italSzinOsztaly, nagyKep, osszetetel, receptje } from './ital-adatok.js';
import { sajatAzonosito, tagAvatar, tagNev } from '../tartozasok/tartozasok-tagok.js';
import { lapHuzas } from '../../segedek/lap-huzas.js';

const TIER_SORREND = ['S', 'A', 'B', 'C', 'D'];
const LEGFELJEBB_KOR = 8; // ennyi monogram fér egy sorba, a többi "+3"
const EREDMENY_IDO = 2500; // ennyi ideig látszik a "Te: A · Csoport: B" a gombok fölött

const $ = (id) => document.getElementById(id);
const vanCsoport = () => !!window.goatsAuth?.getState()?.group?.id;
let eredmenyIdozito = null;

export function italLapBekotese() {
    lapHuzas($('italErtekelesModal'), zardItalErtekelesModal);
}

export function nyisdItalLapot(kartya) {
    const ital = italAdat(kartya.id);
    allapot.aktivElemId = kartya.id;
    allapot.aktivItalAdat = ital;

    $('ital-lap').className = `ablak ital-lap ital-szinu ${italSzinOsztaly(ital)}`;
    $('modal-nev').textContent = ital.nev;
    const fok = fokSzoveg(ital);
    $('modal-alcim').textContent = [
        italFajtaNev(ital),
        fok && fok !== '0%' ? tr('alcohol_pct', '{pct} alkohol', { pct: fok }) : '',
        kartya.dataset.zeroSzuro === '1' && kartya.dataset.zero === '1' ? tr('sugar_free', 'Cukormentes') : '',
    ].filter(Boolean).join(' · ');
    $('modal-kep-hely').replaceChildren(nagyKep(ital));
    $('modal-osszetetel').replaceChildren(...(receptje(ital).length ? [osszetetel(ital)] : []));
    $('modal-szerkesztes-gomb').hidden = !window.goatsAuth?.isDeveloper?.();
    eredmenyTorlese();
    frissitsItalLapot();

    goatsAblak.nyit('italErtekelesModal', { bezaras: zardItalErtekelesModal });
}

// Bezáráskor a fókusz visszakerül arra az italra, amelyiket megnyitották (goatsAblak.zar)
export function zardItalErtekelesModal() {
    goatsAblak.zar('italErtekelesModal');
    allapot.aktivElemId = null;
    allapot.aktivItalAdat = null;
}

// A csoport eredménye, a szavazatok és a saját szavazat a mostani állás szerint (nyitáskor és szavazás után)
export function frissitsItalLapot() {
    const ital = allapot.aktivItalAdat;
    if (!ital) return;
    const szavazatok = allapot.szavazatok.filter(sz => sz.ital_id === ital.id);
    // csoport nélkül (kijelentkezve) nincs szavazat, ott a kártya helye számít
    const sajat = vanCsoport()
        ? szavazatok.find(sz => sz.user_id === sajatAzonosito())?.tier
        : document.getElementById(allapot.aktivElemId)?.closest('.ranglista-dropzone')?.dataset.tier;

    $('modal-csoport').hidden = !vanCsoport();
    $('modal-szavazatok').hidden = !vanCsoport();
    if (vanCsoport()) {
        csoportEredmeny(szavazatok);
        kiMireSzavazott(szavazatok, !!sajat);
    }

    document.querySelectorAll('#italErtekelesModal .tier-gomb').forEach(g => {
        const ez = g.dataset.tier === sajat;
        g.classList.toggle('aktiv', ez);
        g.setAttribute('aria-pressed', String(ez));
    });
    $('forras').hidden = !sajat; // amire nem szavaztál, azt nincs honnan visszavonni
}

function csoportEredmeny(szavazatok) {
    const szint = allapot.csoportHelyek.get(allapot.aktivElemId);
    const betu = $('modal-csoport-szint');
    betu.textContent = szint || '–';
    if (szint) betu.dataset.tier = szint; else delete betu.dataset.tier;
    $('modal-szavazat-db').textContent = szavazatok.length ? tr('n_votes', '{n} szavazat', { n: szavazatok.length }) : '';
    const reszek = TIER_SORREND
        .map(t => ({ arany: szavazatok.filter(sz => sz.tier === t).length, osztaly: `tier-${t}` }))
        .filter(r => r.arany > 0);
    $('modal-eloszlas').replaceChildren(...(reszek.length ? [aranyCsik(reszek, 'szavazat-csik')] : []));
}

function kiMireSzavazott(szavazatok, szavaztam) {
    const lista = $('modal-szavazatok-lista');
    if (!szavaztam) {
        lista.replaceChildren(ujElem('p', 'ital-lap-halvany', tr('vote_to_see', 'Szavazz, és meglátod, ki mire szavazott.')));
        return;
    }
    lista.replaceChildren(...TIER_SORREND.map(tier => {
        const kik = szavazatok.filter(sz => sz.tier === tier).map(sz => sz.user_id);
        if (!kik.length) return null;
        const sor = ujElem('div', 'szavazok');
        const betu = ujElem('b', 'szavazok-betu', tier);
        betu.dataset.tier = tier;
        const korok = ujElem('span', 'szavazok-korok');
        kik.slice(0, LEGFELJEBB_KOR).forEach(id => {
            const kor = tagAvatar(id);
            // a körből egérrel és felolvasóval is kiderül, ki az
            kor.title = tagNev(id, tr('former_member', 'Korábbi tag'));
            kor.setAttribute('role', 'img');
            kor.setAttribute('aria-label', kor.title);
            kor.removeAttribute('aria-hidden');
            korok.append(kor);
        });
        if (kik.length > LEGFELJEBB_KOR) korok.append(ujElem('small', '', `+${kik.length - LEGFELJEBB_KOR}`));
        sor.append(betu, korok);
        if (kik.includes(sajatAzonosito())) sor.append(ujElem('small', 'ital-lap-halvany', tr('you_too', 'te is')));
        return sor;
    }).filter(Boolean));
}

// Szavazás után pár másodpercig a gombok fölötti felirat helyén: "Te: A · Csoport: B"
export function mutasdEredmenyt(szoveg) {
    const cim = $('adatlap-hova');
    cim.textContent = szoveg;
    cim.classList.add('eredmeny');
    clearTimeout(eredmenyIdozito);
    eredmenyIdozito = setTimeout(eredmenyTorlese, EREDMENY_IDO);
}

function eredmenyTorlese() {
    clearTimeout(eredmenyIdozito);
    const cim = $('adatlap-hova');
    cim.textContent = tr('your_vote', 'A te szavazatod');
    cim.classList.remove('eredmeny');
}

export function lapGombokTiltasa(tiltva) {
    document.querySelectorAll('#italErtekelesModal .tier-gomb, #forras').forEach(g => { g.disabled = tiltva; });
}
