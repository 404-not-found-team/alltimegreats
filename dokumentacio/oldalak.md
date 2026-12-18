# Az app oldalai (mappaszerkezet)

Minden oldal a saját mappájában van, `index.html` néven, így a címe rövid: `alltimegreats.me/tartozasok/`.
A kezdőlap (`index.html`) és a `404.html` a repó gyökerében van (a manifest `start_url`-je és a GitHub Pages ezt várja).

- Az app oldalai a gyökérhez képest egy szinttel lejjebb vannak (`tartozasok/index.html`), ezért a saját fájlokra
  `../` előtaggal hivatkoznak (pl. `../css/main.css`).
- A jogi aloldalak két szinttel lejjebb (`jogi/privacy/index.html`): `../../` előtag. A jogi főoldal (`jogi/index.html`): `../`.
- Oldalra mindig a mappájával hivatkozz, perjellel a végén (`../kepek/`, JS-ből `ut('kepek/')`).
- A régi címek (`kepek.html`, `oldalak/kepek.html`, `html/pages/kepek.html`, `html/jogi/privacy.html` …) a
  `404.html` + `js/segedek/regi-cim.js` párossal az új helyükre jutnak.

## Az app oldalai

| Oldal | Mi ez | Saját JS | Saját CSS |
|---|---|---|---|
| `app/` | Főoldal: képsáv, Hány napja, naptár (Hónap/Lista), közelgő események | `js/pages/app/` | a `main.css` hozza (`bejelentkezes.css`, `fooldal.css`) |
| `tartozasok/` | Tartozások: saját egyenleg, tagonkénti dobozok, egyenlítés | `js/pages/tartozasok/` | `css/pages/tartozasok.css` |
| `ranglista/` | Italok tier-listája (S–D), szűrők, javaslás | `js/pages/ranglista/` | `css/pages/ranglista.css` |
| `hanynapja/` | Hány napja számlálók és csoportos toplista | `js/pages/hanynapja/` | `css/pages/hanynapja.css` |
| `tervek/` | Közös tervek | `js/pages/tervek/` | `css/pages/tervek.css` |
| `kepek/` | A csoport összes képe, feltöltés, jelentés | `js/pages/kepek/` | `css/pages/kepek.css` |
| `goatsgame/` | Goats Game pontozótábla | `js/pages/goatsgame/` | `css/pages/goatsgame.css` |
| `jatekszabalyok/` | Játékszabályok és szerkesztőjük | `js/pages/jatekszabalyok/` | `css/pages/jatekszabalyok.css` |
| `developer/` | Csak developernek: kapcsolók, javaslatok, jelentések, kategóriák | `js/pages/developer/` | `css/pages/developer.css` |
| `tesztelok/` | Nyilvános: útmutató a Play Áruházas zárt teszthez + újdonságok | `js/pages/tesztelok/` | `css/pages/tesztelok.css` |
| `ujdonsagok/` | Nyilvános változásnapló | `js/pages/tesztelok/ujdonsagok.js` | `css/pages/jogi.css` |

## `jogi/` – jogi oldalak (bejelentkezés nélkül is elérhetők)

| Oldal | Mi ez |
|---|---|
| `jogi/` | Jogi információk – gyűjtőoldal |
| `jogi/privacy/` | Adatvédelmi nyilatkozat (a Play Áruház is ezt linkeli) |
| `jogi/felhasznalasi-feltetelek/` | Felhasználási feltételek (ÁSZF) |
| `jogi/impresszum/` | Impresszum |
| `jogi/fiok-torles/` | Fiók törlésének menete |

A gyökérben lévő `privacy.html` és `fiok-torles.html` csak továbbküldők a régi címekről (a Play Console még ezeket
használhatja). A régi `html/` és `admin/` mappa törölve, azokat a címeket a 404.html küldi tovább.

## Minden oldalra érvényes

- **CSP:** a `<head>` elején `Content-Security-Policy` meta: nincs inline `<script>`, nincs `style="…"` attribútum.
  Kattintás a HTML-ben: `data-katt` / `data-valtozas` / `data-bevitel` (lásd `js/segedek/html-esemenyek.js`).
- **Szövegek:** `data-i18n="kulcs"` (szöveg) és `data-i18n-attr="aria-label:kulcs"` (attribútum). A kulcsok a
  `nyelvek/hu.json`, `en.json`, `de.json` fájlokban vannak, mindháromba fel kell venni.
- **Betöltési sorrend a `<head>`-ben:** `nyelv.js` (szinkron) → CSS → `main.js` (modul) → az oldal saját scriptjei.
  Részletesen: `dokumentacio/attekintes.md`, 5. pont.
- **Új oldal:** lépésenként a `dokumentacio/utmutato.md` „Új oldal” része. Ne felejtsd el a `sw.js`
  `ELOGYORSITOTT` listáját és a `js/segedek/oldalak.js`-t.
