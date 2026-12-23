# All-Time Greats (ATG)

Egy 18–24 éves baráti társaság vagyunk, és ugyanazok a dolgok mentek el a csoportchatben újra meg újra: ki kinek tartozik a múltkori vacsoráért, melyik ital a jobb, mikor megyünk legközelebb, és hova tűntek a képek. Ezekre csináltunk megoldást, egy helyre, a saját csoportunknak. Most más társaságok is kipróbálhatják.

- **Élő oldal:** https://alltimegreats.me/
- **Android (Play Áruház, zárt teszt):** `hu.goatsapp.app`, natív app, saját repóban

<p>
  <img src="img/bemutato/tartozasok.webp" alt="Tartozások" width="220">
  <img src="img/bemutato/ranglista.webp" alt="Ital ranglista" width="220">
  <img src="img/bemutato/tervek.webp" alt="Tervek" width="220">
</p>

## Mire jó

- **Tartozások.** Felírod, ki fizetett és kik között oszlik meg, az app kiszámolja, ki kinek mennyivel tartozik. A kölcsönös tartozásokat egy lépésben ki lehet egyenlíteni, és a korábbi egyenlítések visszanézhetők.
- **Ital ranglista.** Az italokat S–D szintekre soroljuk. Látod a csoport közös sorrendjét és a sajátodat is. Új italt bárki javasolhat, az admin hagyja jóvá.
- **Tervek és közelgő események.** Hova megyünk, mikor, ki jön. A főoldalon ott a következő pár esemény, push-értesítéssel.
- **Hány napja.** Számlálók arra, hány napja nem csináltál valamit, rekorddal és csoportos toplistával.
- **Képek, Goats Game, játékszabályok.** A közös képek egy helyen, és a saját ivós játékaink szabályai.

Mindez csoportonként: Google-fiókkal lépsz be, kóddal csatlakozol egy csoporthoz, vagy újat hozol létre. Van csoportadmin és developer szerepkör. Az app magyarul, angolul és németül is megy.

## Hogyan készült

Statikus PWA: HTML, CSS és vanilla JS, build lépés nélkül. A háttér Supabase (adatbázis, bejelentkezés, tárhely). Az androidos app külön, natív (Kotlin) kód, nem ebből a repóból épül.

### Dokumentáció
- [Áttekintés](dokumentacio/attekintes.md): mi miért van, hol mit találsz
- [Útmutató](dokumentacio/utmutato.md): gyakori feladatok (új téma, nyelv, oldal, kiadás…)
- [Részletek](dokumentacio/reszletek.md): képek, admin kapcsolók, italkatalógus és szűrés, PWA, mappaszerkezet, jogi oldalak

### Mappaszerkezet

Minden fő mappában van egy `README.md` a fájlok leírásával: [oldalak](dokumentacio/oldalak.md), [`css/`](css/README.md),
[`js/`](js/README.md), [`img/`](img/README.md).

- `index.html`: nyitó oldal és bejelentkezés (a gyökérben marad, erre mutat a manifest `start_url`-je)
- `app/`, `tartozasok/`, `ranglista/` …: az app oldalai, mindegyik a saját mappájában (`index.html`), így a cím rövid
  (`alltimegreats.me/tartozasok/`)
- `jogi/`: adatvédelmi és jogi oldalak (`jogi/` = Jogi információk, `jogi/privacy/`, `jogi/fiok-torles/` …)
- `css/`, `js/`, `img/`, `nyelvek/`: megjelenés, logika, képek, fordítások
- `eszkozok/`: fejlesztői segédscriptek (pl. italképek kicsinyítése), az app nem tölti be őket
- `404.html` + `js/segedek/regi-cim.js`: a régi címeket (`kepek.html`, `html/pages/kepek.html` …) az új helyükre küldi
- JS-ből oldalra vagy fájlra a `js/segedek/utvonal.js` `ut()` függvényével hivatkozunk

### Helyi indítás
Build nincs, de `file://`-ként nem működik (ES modulok, Supabase), helyi szerver kell:

```bash
python -m http.server 8099   # vagy: npx serve .
```

Utána: http://localhost:8099/index.html

### Ellenőrzések
Minden push után a GitHub lefuttatja ([`.github/workflows/ellenorzes.yml`](.github/workflows/ellenorzes.yml)):
ESLint a JS-re (köztük egy saját XSS-szabály: `innerHTML`-be csak `esc()`-elt vagy saját, statikus tartalom kerülhet, lásd `eszkozok/eslint/`), Stylelint a CSS-re (nincs `!important`, nincs beégetett szín a `valtozok.css`-en kívül), és az
[`eszkozok/ellenorzes.mjs`](eszkozok/ellenorzes.mjs) (a három nyelvi fájl kulcsai egyeznek, nincs inline stílus
vagy `onclick`, a `sw.js` listáiban minden fájl létezik, és a `CACHE_NEV` megemelkedett). Hibánál piros X a commit mellett.

Helyben (egyszer `npm install`, utána): `npm run ellenorzes`

### Kiadás
- A `sw.js` tetején a `CACHE_NEV`-et minden kiadásnál emelni kell, különben a telepített appok a régi fájlokat kapják.
  Ezt a `.githooks/pre-commit` magától megcsinálja, ha egyszer bekapcsolod a repó mappájában:
  `git config core.hooksPath .githooks`
- A `nyelvek/hu.json`, `en.json` és `de.json` kulcsai legyenek szinkronban (az ellenőrzés szól, ha nem).
- Új vagy átrajzolt italkép: `python eszkozok/kepek_kicsinyitese.py`, és a `KEP_VERZIO` emelése a `js/pages/ranglista/ital-kep.js`-ben (lásd [`img/README.md`](img/README.md)).
- Újdonság a felhasználóknak: `js/pages/ujdonsagok/ujdonsagok-lista.js` (a lista elejére).

### Android és domain
A natív app csomagneve `hu.goatsapp.app`. A `.well-known/assetlinks.json` miatt nyílnak meg benne a meghívó linkek, ezért
maradnia kell (a `.nojekyll` miatt szolgálja ki a GitHub Pages). A domain a Namecheapen van (GitHub Student Pack, 1 év), a `CNAME` fájl
köti a GitHub Pages-hez.

## Csapat

A 404 Not Found Team csinálja. A menüikonokat egy haverunk rajzolta kézzel.
