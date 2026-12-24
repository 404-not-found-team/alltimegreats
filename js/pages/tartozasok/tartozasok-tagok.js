// Tartozások: a csoport tagjai (név, szín, monogram) és a közös dátum- és elemkészítő segédek.
import { tagKepRa } from '../../segedek/profilkep.js';

export function elem(tag, osztaly, szoveg) {
    const e = document.createElement(tag);
    if (osztaly) e.className = osztaly;
    if (szoveg !== undefined) e.textContent = szoveg;
    return e;
}

export function sajatAzonosito() {
    return window.goatsAuth?.getState()?.user?.id || null;
}

// Tagok: [{ user_id, display_name }] – az azonosító a kulcs, a név csak megjelenítés.
export function aktualisTagok() {
    const allapot = window.goatsAuth?.getState();
    return (allapot?.members || []).map(m => ({ user_id: m.user_id, display_name: m.display_name }));
}

export function tagNev(userId, tartalekNev) {
    const tag = aktualisTagok().find(m => m.user_id === userId);
    return tag ? tag.display_name : (tartalekNev || tr('deleted_member', 'Törölt tag'));
}

// a saját nevem helyett "Te"
export function teVagyNev(userId) {
    return userId && userId === sajatAzonosito() ? tr('you_badge', 'Te') : tagNev(userId);
}

// tartalék színek annak, akinek nincs saját színe (a tag sorszáma szerint, így nem változik)
const PALETTE = [
    '#470047',
    '#FF7F50',
    '#5D3FD3',
    '#15BF16',
    '#9C27B0',
    '#FF9800',
    '#00BCD4',
    '#E91E63',
    '#4CAF50',
    '#FFEB3B',
    '#3F51B5',
    '#009688',
    '#FF5722',
    '#795548',
    '#607D8B'
];

function getMemberColor(index) {
    if (index < PALETTE.length) {
        return PALETTE[index];
    }
    const extraIndex = index - PALETTE.length;
    return `hsl(${(extraIndex * 137.5) % 360}, 70%, 50%)`;
}

// A tagok saját színe (Tabella / "Üdv a csoportban" ablak); ha nincs, a sorszám szerinti palettaszín
let tagSzinek = new Map();

export function szinekBeallit(szinek) {
    tagSzinek = new Map((szinek || []).map(s => [s.user_id, s.szin]));
}

// Kerek monogram a tag színével: a név első betűje, fölötte a profilkép, ha van
export function tagAvatar(userId) {
    const avatar = elem('span', 'tag-avatar', [...(tagNev(userId) || '?').trim()][0]?.toUpperCase() || '?');
    const index = aktualisTagok().findIndex(m => m.user_id === userId);
    const szin = tagSzinek.get(userId) || (index !== -1 ? getMemberColor(index) : null);
    if (szin) avatar.classList.add(szinOsztaly(szin));
    avatar.setAttribute('aria-hidden', 'true');
    tagKepRa(avatar, userId);
    return avatar;
}

// Rövid dátum: "dec. 1.", más évben évszámmal ("2025. dec. 1.")
export function rovidDatum(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const opciok = { month: 'short', day: 'numeric' };
    if (d.getFullYear() !== new Date().getFullYear()) opciok.year = 'numeric';
    return d.toLocaleDateString(goatsNyelv.locale(), opciok);
}
