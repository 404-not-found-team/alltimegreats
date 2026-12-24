# `js/` – a logika

Build nincs, minden fájl úgy fut, ahogy itt van. Kétféle script van:

- **ES modul** (`<script type="module">`, `import`/`export`): a gyökérben lévő közös fájlok és az újabb oldalak.
- **Klasszikus script** (`window.valami` globálisokkal): a régebbi oldalscriptek és a `<head>`-ben szinkron futó segédek.
  Ezek a gyökér útvonalát a `document.currentScript.src`-ből számolják.

Hivatkozás oldalra/fájlra JS-ből: `ut('ranglista/')` a `segedek/utvonal.js`-ből (mindig a gyökérhez képest).

## A gyökérben – közös fájlok minden bejelentkezett oldalon

| Fájl | Mire való |
|---|---|
| `main.js` | Gyűjtőmodul: betölti az auth-ot, menüt, beállításokat, témát, kapcsolókat |
| `hitelesites.js` | Munkamenet, profil, csoport, tagok, kapcsolók állapota (`window.goatsAuth`), pillanatképpel |
| `supabase-client.js` | Az egyetlen közös Supabase kliens (`window._supabase`) |
| `supabase_hibakezeles.js` | Közös Supabase-hibakezelő (`window.goatsHiba.hibaVan`) |
| `admin-muveletek.js` | Csoport- és profilműveletek (RPC-hívások) |
| `nav-bar.js` | A lebegő menüsáv (telefonon alul, gépen felül), a „Több” kártya és a + gomb |
| `beallitasok-modal.js` | Minden oldalon: belépés / csoport ablak, feltételek újraelfogadása, nyelv, saját szín |

## `pages/<oldal>/` – oldalanként egy mappa

Minden oldalnak saját mappája van (`app`, `tartozasok`, `ranglista`, `hanynapja`, `tervek`, `kepek`,
`goatsgame`, `admin`, `bejelentkezes`, `ujdonsagok`). A nagyobbaknál a fájlok szerepe:

| Fájl | Szerepe |
|---|---|
| `<oldal>.js` | Vezérlő: mi történik egy gombnyomásra, összeköti a többit |
| `<oldal>-adat.js` | Adatréteg: **minden** Supabase-hívás itt, a felülethez nem nyúl |
| `<oldal>-megjelenites.js` | Megjelenítés: DOM építése és kirajzolása, az adatbázist nem ismeri |
| `<oldal>-seged.js` | Tiszta segédfüggvények (se DOM, se adatbázis) |

Néhány külön fájl:

| Fájl | Mire való |
|---|---|
| `app/naptar.js` | Kezdőlapi naptár: hét / hónap nézet, a kiválasztott nap eseményei, új esemény és szerkesztés |
| `app/galeria.js` | Kezdőlap: friss képek |
| `app/fooldal-kartyak.js` | Kezdőlap: az egyenleg sora |
| `app/app-orzo.js` | Munkamenet nélkül visszaküld a kezdőlapra |
| `ranglista/ranglista.js` | Vezérlő: betöltés, tier-ek kirajzolása, drag & drop mentés, eseménykezelők, `window`-ra tett függvények |
| `ranglista/ranglista-allapot.js` | Közös, változó állapot egy `allapot` objektumban (modulok között így osztható meg) |
| `ranglista/ranglista-seged.js` | Apró segédek: `K()`, `alKulcs`, `ujElem`, `billentyuvelKattinthato` |
| `ranglista/ranglista-kartyak.js` | Szintek kártyái, forrásdobozok, italkártyák, a szint összes itala panelben |
| `ranglista/ital-lap.js` | Az ital lapja: a csoport eredménye, összetétel, ki mire szavazott, saját szavazat |
| `ranglista/ital-adatok.js` | Az italok adatai és a közös darabok: nagy kép, alkoholfok (koktélnál becslés), adatdobozok, összetétel-csík |
| (pontozás) | A szavazatok: `ranglista-adat.js` (szavazatMentese / szavazatTorlese), az ital lapján `ital-lap.js` |
| `ranglista/ranglista-szuro.js` | Saját szűrő (böngészőben tárolva): ablak, alkalmazás, számlálók |
| `ranglista/ranglista-urlap.js` | Új ital / szerkesztés ablak: kategória, kinézet, hozzávalók, mentés |
| `ranglista/ranglista-adat.js` | Adatréteg: minden Supabase-hívás |
| `ranglista/ital-kep.js` | Italkép egy helyen: színezett forma (rétegek), márkakép, kategória-ikon. Itt van a `FORMAK`, `MINTAK` lista és a `KEP_VERZIO` (lásd `img/README.md`) |
| `tartozasok/tartozasok-egyenlites.js` | Egy pár tételei, kölcsönös egyenlítés |
| `tartozasok/tartozasok-lista.js` | A nyitott tételek kártyái (húzás, Mind / Saját), egy tétel részletei, előzmények |
| `tartozasok/tartozasok-kezdes.js` | „Kezdjük el” útmutató, amíg a csoportban nem volt tétel |
| `tartozasok/tartozasok-uj.js` | Az Új tartozás ablak |
| `tartozasok/tartozasok-elosztas.js` | Közös költség elosztásának számolása és ellenőrzése, `formatFt` |
| `tartozasok/tartozasok-tagok.js` | A tagok neve, színe, monogramja |
| `hanynapja/hanynapja-uj.js` | Az Új számláló lap: sablonok csipekként, saját javaslat, utolsó alkalom |
| `hanynapja/hanynapja-fooldal.js` | Kezdőlap: a saját számlálók sora |
| `kepek/kepek-kivago.js` | Négyzetes kivágás feltöltés előtt |
| `goatsgame/goatsgame-lapok.js` | Tabella: a + gomb lapjai (új meccs, új játék, játékok kezelése) és a meccs menüje |
| `profil/profil.js` | Profil oldal: lenyíló sorok; részei: `profil-fiok`, `profil-csoport`, `profil-szin`, `profil-tema`, `profil-naptar` |
| `ujdonsagok/ujdonsagok-lista.js` | **Az újdonságok listája** (az Újdonságok oldal ezt mutatja) |

## `segedek/` – általános segédek

| Fájl | Mire való |
|---|---|
| `nyelv.js` | Fordítások (`tr()`, `data-i18n`), szinkron a `<head>` elején |
| `tema.js` | Téma: Világos, Sötét (alap) vagy Rendszer; a rendszersáv színe |
| `szoveg-fulek.js` | Választó szöveges fülekből (Profil: téma, nyelv) |
| `utvonal.js` | `ut()`: útvonal a gyökérhez képest |
| `ures-kartya.js` | Üres oldal: cím, leírás, ötletek, fő gomb (Ranglista, Hány napja, Képek, Tabella) |
| `ablakok.js` | Az app saját üzenetei és ablakai a böngésző `alert()`/`confirm()`/`prompt()` helyett: `toast()`, `megerosites()`, `begepeloMegerosites()`. A `main.js` tölti be, klasszikus scriptből `window.goatsAblak`. **Ne használj `alert()`/`confirm()`-ot**, ezeket hívd. |
| `html-esemenyek.js` | `data-katt` / `data-valtozas` / `data-bevitel` kezelése (inline `onclick` helyett) |
| `szin-osztaly.js` | Dinamikus szín CSS-osztályként (`--szin`), inline stílus nélkül |
| `oldalak.js` | Az app oldalainak listája (menü, admin kapcsolók) |
| `oldal-orzo.js`, `funkcio-kapcsolo.js` | Globálisan kikapcsolt oldal/funkció kivédése, gombok letiltása |
| `ital-kategoriak.js` | Italkategóriák és alkategóriák |
| `adat-gyorsitotar.js` | Utoljára látott adatok helyben, hogy az oldal azonnal kirajzolódjon |
| `kep-gyorsitotar.js` | Galériaképek helyi gyorsítótára (Cache Storage) |
| `kep-tomorites.js` | Képek kicsinyítése, tömörítése feltöltés előtt |
| `profilkep.js` | Google-profilkép a tagok és a saját körön; ha nincs vagy nem tölt be, a kezdőbetű látszik |
| `csoport-kepek.js`, `csoport-kod.js` | Csoport képei / csoportkód a klasszikus scripteknek |
| `modal-fokusz.js` | Megnyíló ablak kapja a fókuszt |
| `keslelteto.js` | Debounce |
| `sw-regisztracio.js` | Service worker regisztrálása |
| `esc.js` | `esc()`: HTML-escape felhasználói szöveghez, ha sablon-stringbe (innerHTML) kerül. Ahol lehet, inkább `textContent`. |
| `gyors-atiranyitas.js` | Kezdőlap: bejelentkezve azonnal az appba |
| `regi-cim.js` | 404-oldal: régi címek továbbküldése |
| `teljesitmeny.js` | Betöltési mérés `?perf=1`-gyel |

## `settings/` – beállítások, amik több oldalon is kellenek

`belepes-modal.js`, `uj-tag-profil.js`, `tos-ujraelfogadas.js`, `sajat-avatar.js`, `nyelv-valaszto.js`,
`ertesitesek.js`, `ertesites-felajanlas.js`, és a HTML-sablonjuk: `beallitasok-sablonok.js`.
A Profil oldal saját részei a `pages/profil/` mappában vannak.

## `kulso/` – külső könyvtárak

`supabase-js`, `heic2any` (HEIC-képek átalakítása), licencfájlokkal. Ezekbe nem írunk bele; frissítés:
`dokumentacio/utmutato.md`, „Külső könyvtár frissítése”.
