// Az alkalmazás oldalai egy helyen (FELADAT15): a nav-bar és az admin oldal is ezt használja.
// - kulcs: az oldal azonosítója (a globális kapcsolók és a nav-bar használja)
// - kapcsolo: a globális kapcsoló kulcsa a public.app_kapcsolok táblában (null = nem kapcsolható)
// - fo: a sávban mindig látszik (a többi telefonon a "Több" kártyán, gépen a sávban)
// - leiras: egy rövid sor a név alatt a "Több" kártyán
// - publikus: csoport nélkül (kijelentkezve) is látszik
// - menu: az azonos menu-kulcsú oldalak a nav-barban egyetlen menüpontként jelennek meg (MENUK),
//   az oldalak fejlécében pedig fülként lehet váltani közöttük (#oldal-fulek, lásd nav-bar.js)
// - fajl: az app gyökeréhez viszonyított útvonal (a nav-bar a js/segedek/utvonal.js ut()-jával teszi teljes címmé)
export const OLDALAK = [
    { kulcs: 'index', nev: tr('page_home', 'Kezdőlap'), emoji: '🏠', fajl: 'app/', kapcsolo: null, fo: true, publikus: true },
    { kulcs: 'tartozasok', nev: tr('page_debts', 'Tartozások'), emoji: '💸', fajl: 'tartozasok/', kapcsolo: 'oldal_tartozasok', fo: true },
    { kulcs: 'ranglista', nev: tr('page_tierlist', 'Ranglista'), emoji: '🍹', fajl: 'ranglista/', kapcsolo: 'oldal_ranglista', fo: true, publikus: true },
    { kulcs: 'hanynapja', nev: tr('page_hanynapja', 'Hány napja'), leiras: tr('more_hn_desc', 'Mióta nem volt buli'), emoji: '⏳', fajl: 'hanynapja/', kapcsolo: null },
    { kulcs: 'tervek', nev: tr('page_plans', 'Tervek'), leiras: tr('more_plans_desc', 'Közös programok'), emoji: '📋', fajl: 'tervek/', kapcsolo: 'oldal_tervek' },
    { kulcs: 'kepek', nev: tr('page_pictures', 'Képek'), leiras: tr('more_pictures_desc', 'A csoport képei'), emoji: '🖼️', fajl: 'kepek/', kapcsolo: 'oldal_kepek' },
    { kulcs: 'goatsgame', nev: tr('page_goatsgame', 'Tabella'), emoji: '🎮', fajl: 'goatsgame/', kapcsolo: 'oldal_goatsgame', menu: 'jatekok' },
    { kulcs: 'jatekszabalyok', nev: tr('page_rules', 'Szabályok'), emoji: '📜', fajl: 'jatekszabalyok/', kapcsolo: 'oldal_jatekszabalyok', menu: 'jatekok' },
    //{ kulcs: 'teszt', nev: tr('', 'teszt'), emoji: '🅰️', fajl: 'teszt.html', kapcsolo: 'oldal_teszt'},
];

// Összevont menüpontok: a tagjaik közül az első látható oldalra visznek
export const MENUK = {
    jatekok: { kulcs: 'jatekok', nev: tr('page_goatsgame', 'Tabella'), leiras: tr('more_games_desc', 'Játék a csoporttal'), emoji: '🎲' },
};

// Csak developernek, a csoporttól és a kapcsolóktól függetlenül
export const DEVELOPER_OLDAL = { kulcs: 'developer', nev: 'Developer', leiras: tr('more_dev_desc', 'Kapcsolók és jóváhagyások'), emoji: '⚙️', fajl: 'developer/' };

// Globálisan kapcsolható funkciók (a szerver a public.funkcio_engedelyezve()-vel kényszeríti ki)
export const FUNKCIOK = [
    { kulcs: 'funkcio_kepfeltoltes', nev: tr('feat_upload', 'Képfeltöltés'), leiras: tr('feat_upload_desc', 'Képek feltöltése a Képek oldalon.') },
    { kulcs: 'funkcio_italjavaslat', nev: tr('feat_drink_suggest', 'Italjavaslat'), leiras: tr('feat_drink_suggest_desc', 'Új ital javaslása a Ranglista oldalon.') },
    { kulcs: 'funkcio_uj_csoport', nev: tr('feat_new_group', 'Új csoport létrehozása'), leiras: tr('feat_new_group_desc', 'Új csoport létrehozása a beállításoknál.') },
    { kulcs: 'funkcio_tartozas_felvetel', nev: tr('feat_add_debt', 'Tartozás felvétele'), leiras: tr('feat_add_debt_desc', 'Új tartozás felvétele a Tartozások oldalon.') },
    { kulcs: 'funkcio_google_naptar', nev: tr('feat_gcal', 'Google Naptár szinkron'), leiras: tr('feat_gcal_desc', 'A csoport eseményei a tagok Google Naptárában (bekapcsolás a Beállításokban).') },
    { kulcs: 'funkcio_csoportcsatlakozas', nev: tr('feat_join_group', 'Csoportcsatlakozás'), leiras: tr('feat_join_group_desc', 'Csatlakozás meglévő csoporthoz csoportkóddal.') },
];

export const oldalKulcsbol = (kulcs) => OLDALAK.find(o => o.kulcs === kulcs) || null;
