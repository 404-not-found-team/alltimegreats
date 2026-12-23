# ATG – részletes műszaki leírás

A README rövid; ez a fájl a részleteket tartalmazza (képek, admin kapcsolók, italkatalógus, PWA, mappaszerkezet, jogi oldalak).
Az áttekintés: [attekintes.md](attekintes.md), a gyakori feladatok: [utmutato.md](utmutato.md).

## 🖼️ Képek
A galéria képei a privát `kepek` Supabase Storage bucketben vannak, csoportonként a csoport azonosítójával elnevezett mappában (`<group_id>/<uuid>.webp`).

**Méret és formátum**
- A képek mindenhol négyzetben jelennek meg, ezért feltöltéskor a feltöltő kiválasztja a négyzetes kivágást (`js/pages/kepek/kepek-kivago.js`): a képet húzni lehet (egérrel, ujjal, nyilakkal), nagyítani csúszkával, görgővel vagy két ujjal. Gombok: Kihagyás (Esc), Középre, Kész; több képnél „A többit középre”. A kivágó `<canvas>`-ra rajzol, inline stílus nélkül.
- Feltöltés előtt a böngésző kicsinyíti és tömöríti a képet (`js/segedek/kep-tomorites.js`, az első feltöltéskor töltődik be): a rövidebb oldal legfeljebb 360 px (a galéria 180 px-es kijelzett méretének 2×-ese), a hosszabb legfeljebb 720 px. A négyzetre vágott kép így 360×360 px, jellemzően 40–50 KB. A FELADAT12 előtti (nem négyzetes) képek maradnak, azok középre vágva jelennek meg.
- Kimenet: WebP 0,65-ös minőséggel (ha a böngésző nem tud WebP-t kódolni, JPEG 0,6). Ha 100 KB fölött van, a minőség 0,05-ös lépésekben 0,4-ig csökken, utána a méret 10%-onként (legalább 480 px-ig). 150 KB fölött a feltöltés elmarad.
- A bemenet legfeljebb 15 MB, csak kép; animált GIF nem tölthető fel. A HEIC-et a böngésző (vagy tartalékként a heic2any) alakítja át.
- A vászonra rajzolás miatt a kimenetben nincs EXIF/GPS metaadat; a tájolást (EXIF-forgatás) a betöltés érvényesíti.
- A fájl soha nem módosul: mindig új (uuid) útvonalra kerül, `upsert` nélkül, `cacheControl: 31536000`-zel.
- Szerveroldalon a bucket is korlátoz: `file_size_limit = 153600` (150 KB), `allowed_mime_types = {image/webp,image/jpeg}`. A korábban feltöltött, nagyobb képek megmaradnak.

**Csoportonkénti korlát**
- Egy csoport mappájában legfeljebb 300 kép lehet. A számot a `public.app_beallitasok` tábla adja, újratelepítés nélkül módosítható (Supabase SQL editor):
  ```sql
  update public.app_beallitasok set ertek = 500 where kulcs = 'kep_korlat_csoportonkent';
  ```
- A korlátot a `storage.objects` táblán egy RESTRICTIVE INSERT policy (`kepek_csoport_korlat`) ellenőrzi a `kep_mappa_korlat_alatt()` függvénnyel; a kliens a `kep_korlat_csoportonkent()` RPC-vel kérdezi le, és elérésekor ezt írja ki: „A csoport elérte a képkorlátot, törölj régebbi képeket.”

**Oldalak**
- `kepek/` + `js/pages/kepek/kepek.js`: a teljes rács, feltöltés, törlés, jelentés; a csempék képe csak akkor töltődik be, amikor a görgetésben láthatóvá válik (IntersectionObserver, kötegelt aláírással).
- `app/` + `js/pages/app/galeria.js`: a legfrissebb képek; telefonon magától úszó sor, gépen rács. Az „Összes ›” link akkor látszik, ha a csoportnál a `kepek` oldal engedélyezett.
- A Képek oldal ki-be kapcsolása a `groups.enabled_pages` tömbben (`kepek` kulcs); új csoportnál alapból be van kapcsolva.

**Jelentés és a jelentett képek másolata**
- A Képek oldal a `kep-jelentes` Edge Functiont hívja (`supabase/functions/kep-jelentes/index.ts`). Ez a felhasználó nevében (az ő JWT-jével) szúrja be a sort a `public.jelentesek` táblába, így a táblaszabályok érvényesek: csak csoporttag jelenthet, óránként legfeljebb 20-at.
- Utána a service role-lal lemásolja a képet a privát `jelentett` bucketbe `<jelentés-azonosító>.<kiterjesztés>` néven, és a helyét beírja a jelentés `masolat_utvonal` oszlopába. A `jelentett` bucketre nincs storage-policy: a csoporttagok nem látják és nem törölhetik, a másolat akkor is megmarad, ha az eredeti képet vagy a csoportot törlik.
- A másolatot az üzemeltetők törlik kézzel (Supabase → Storage → `jelentett`), a jelentés lezárása után (`statusz = 'lezarva'`).
- A kliens a `jelentesek` táblába csak a `group_id`, `cel_tipus`, `cel_azonosito`, `ok`, `leiras` oszlopot írhatja (oszlopszintű jog); a `statusz` és a `masolat_utvonal` csak szerveroldalon változik.
- Telepítés: `supabase functions deploy kep-jelentes` (JWT-ellenőrzéssel). A `SUPABASE_URL`, `SUPABASE_ANON_KEY` és `SUPABASE_SERVICE_ROLE_KEY` környezeti változót a Supabase automatikusan adja.

**Helyi gyorsítótár** (`js/segedek/kep-gyorsitotar.js`)
- A privát bucket miatt aláírt URL kell, ami minden aláíráskor új, így a böngésző HTTP-cache-e nem segít. Ezért a letöltött képet a Cache Storage `goats-kepek-v1` tárolója őrzi az útvonal alapján, és a következő megnyitáskor onnan, blob URL-ként jelenik meg: egy képet eszközönként csak egyszer töltünk le.
- Csak a látható képeket töltjük be (a főoldalon a középsőt és a két szomszédját, a Képek oldalon a láthatóvá vált csempéket); a hiányzókra egy kötegelt `createSignedUrls` hívás megy (2 perces lejárattal).
- Legfeljebb 150 kép / 20 MB, a legrégebben használt törlődik (index: `localStorage` `goats_kep_cache_index`). Kijelentkezéskor az egész törlődik.
- A service worker a Storage-kéréseket nem cache-eli, és a `goats-kepek-*` tárolót verzióváltáskor sem törli.

**Italképek** (a ranglista színezett italai): `img/formak/`, `img/mintak/` (eredeti, 512×512) és a belőlük generált
`img/formak-kicsi/`, `img/mintak-kicsi/` (256×256, a listákhoz). Működés, kicsinyítés, verziózás: [`img/README.md`](../img/README.md).

---

## ⚙️ Developer oldal és globális kapcsolók
Az `developer/` oldal (`js/pages/developer/admin.js`, `css/pages/developer.css`) csak a developereké (`profiles.system_role = 'developer'`). Session nélkül az `index.html`-re, nem developernek az `app/` oldalra irányít (`location.replace`), az adatai addig nem töltődnek be; a profil változásakor (`onChange`) újra ellenőriz. A menüben az „Admin ⚙️” csak developernek látszik, a csoporttól és a kapcsolóktól függetlenül (mobilon a „Több ☰” fiókban).

**Globális kapcsolók** – az egész alkalmazásra érvényesek (nem csoportonként), a `public.app_kapcsolok` táblában (`kulcs`, `ertek boolean`, `modositotta`, `modositva`). Olvasni minden bejelentkezett felhasználó tudja, írni csak a developer az `admin_beallitas_mentese(kulcs_in, ertek_in)` RPC-vel. (A `public.app_beallitasok` a FELADAT12 számértékű beállításait tárolja, pl. a képkorlátot; az külön tábla.)

| Kulcs | Mit kapcsol |
|---|---|
| `oldal_tartozasok`, `oldal_ranglista`, `oldal_kepek`, `oldal_tervek`, `oldal_goatsgame` | Az oldal a menüben és közvetlen megnyitáskor (a Kezdőlap nem kapcsolható) |
| `funkcio_kepfeltoltes` | Képfeltöltés (Képek oldal) |
| `funkcio_italjavaslat` | Új ital javaslása (Ranglista) |
| `funkcio_uj_csoport` | Új csoport létrehozása |
| `funkcio_tartozas_felvetel` | Új tartozás felvétele |
| `funkcio_csoportcsatlakozas` | Csatlakozás csoportkóddal |
| `ranglista_uj_kinezet` | Beállítás (alapból ki): bekapcsolva a Ranglista új kinézete (tier-betű a sor bal szélén, telefonon soronként 4 kisebb ital, kis márkanév). Mindenkinek egységes, **a developereknak is**: a `ranglista.js` közvetlenül az értéket olvassa, és a `body`-ra teszi az `rl-uj-kinezet` osztályt |

**A developerekre az oldal- és funkció-kapcsolók nem vonatkoznak**: minden oldalt látnak és minden funkciót használhatnak. (Kivétel a `ranglista_uj_kinezet` megjelenési beállítás, ami rájuk is érvényes.)

**Működés**
- Az oldalak listája egy helyen van: `js/segedek/oldalak.js` (a nav-bar és az admin oldal is ezt használja).
- A `hitelesites.js` a bejelentkezéskor betölti a kapcsolókat (`state.beallitasok`, a munkamenet-pillanatképben legfeljebb 60 másodpercig), és kiadja az `oldalEngedelyezett(kulcs)` és `funkcioEngedelyezett(kulcs)` segédet; mindkettő igaz developernek.
- Menü: egy oldal látszik, ha (developer) VAGY (a csoport `enabled_pages`-ében benne van ÉS a globális kapcsolója be van kapcsolva).
- Közvetlen megnyitás: a kapcsolható oldalak `<body data-oldal="...">` attribútuma alapján a `js/segedek/oldal-orzo.js` az `app/` oldalra irányít („Ez az oldal jelenleg nem elérhető.”). Kijelentkezve a kapcsolók nem olvashatók, ezért a publikus Ranglistát ilyenkor nem korlátozza.
- Funkciók: a `js/segedek/funkcio-kapcsolo.js` letiltja a gombot, és mellé írja: „Ez a funkció jelenleg ki van kapcsolva.”
- **Szerveroldali kikényszerítés** (a felület elrejtése csak kozmetika): `public.funkcio_engedelyezve(kulcs)` (developernek mindig igaz). A képfeltöltést, az italjavaslatot és a tartozás felvételét RESTRICTIVE INSERT policyk ellenőrzik (`storage.objects` a `kepek` bucketre, `kepek`, `ital_katalogus`, `tartozasok`), a csoportlétrehozást és a csatlakozást a `create_new_group` és a `join_group_with_code` RPC.

---

## 🍹 Italkatalógus és szűrés
**Táblák**

| Tábla | Tartalom |
|---|---|
| `public.ital_kategoriak` | Fő- és alkategóriák: `kod`, `nev`, `szulo_id` (alkategóriánál a főkategória), `sorrend`, szabály (`szabaly_marka` = márka egyezik, vagy `szabaly_nev` = a név eleje). A főkategória tulajdonságai a felületet vezérlik: `ikon`, `recept` (koktél, fröccs), `kiszereles` (sör), `alkoholos`, `zero_szuro` (energiaital). |
| `public.italok` | A katalógus: `id`, `marka`, `nev`, `kategoria_id`, `alkategoria_id` + `alkategoria_kezi` (kézi felülírás; kézi és üres = egyik sem), `zero` (üres = automatikus a névből: zero, sugar free, cukormentes; a Ranglistán „Cukormentes” jelvény), `alkohol_fok`, `kiszereles` (sörnél: `dobozos` = 0,5 l, `dobozos_330` = 0,33 l, `uveges`), `recept_mod` (`arany`/`pontos`), `jovahagyva`, `javasolta_id`, `created_at`. Az azonosítók a régi `ital_katalogus` azonosítói. A csoport eredménye a `public.ital_csoport_szintek` táblában van (`group_id`, `ital_id`, `szint`; csak az adatbázis írja a szavazatokból, a tagok csak olvassák). |
| `public.ital_osszetevok` | Koktél/fröccs recept: egy sor egy hozzávaló (`ital_id`, `sorrend`, `nev`, `mennyiseg`, `egyseg`). |

Az alkategória-szabály és a zero felismerése egy helyen van: `js/segedek/ital-kategoriak.js` (a Ranglista és az admin oldal is ezt használja). Jogosultság: olvasni mindenki tudja (a jóvá nem hagyott italt csak a javasló, a csoporttársai és a developer), új italt bejelentkezett felhasználó javasolhat (a `funkcio_italjavaslat` kapcsoló mellett), kategóriát és besorolást csak a developer módosíthat (RLS).

**Developer oldal → Italjavaslatok**: a jóváhagyásra váró italok (kategória, márka, kiszerelés, alkoholfok, recept, javasló), jóváhagyás vagy elutasítás (`list_pending_drinks`, `approve_drink`, `reject_drink` RPC; korábban a beállítások ablakában volt).

**Developer oldal → Italkategóriák**: alkategória létrehozása, szerkesztése, törlése egy főkategórián belül (szabály: márka vagy névkezdet), és italonként az alkategória és a zero kézi felülírása.

**Szűrés (Ranglista)**
- Mindenki maga választja ki a „Mit mutasson?” ablakban, mely főkategóriák látszanak, és zero-szűrős kategóriánál mind / csak cukormentes / csak cukros. Alapból minden látszik. A beállítás csak a böngészőben él, csoportonként külön (`localStorage` `goats_ranglista_szuro_<csoportkód>`), kijelentkezéskor törlődik. Csoportszintű (mentett) szűrő nincs.

---

## 📲 PWA támogatás
Az alkalmazás telepíthető asztali és mobil böngészőkből is ("Telepítés" / "Hozzáadás a kezdőképernyőhöz").
- A `sw.js` előgyorsítótárazza az alkalmazás vázát (a bejelentkezési és a legfontosabb belépési fájlokat), hogy az első/ismételt betöltés gyors legyen, és navigációnál 2 másodperces hálózati időkorlát után a gyorsítótárra vált.
- A saját domain statikus fájljai "stale-while-revalidate" stratégiával töltődnek: azonnal a gyorsítótárból, a háttérben frissülve.
- A Supabase API- és Storage-kéréseket a service worker sosem gyorsítótárazza (ezek mindig frissek/felhasználó-specifikusak kell legyenek). A galériaképeket külön, a [Képek](#️-képek) szakaszban leírt helyi gyorsítótár tárolja.
- **Verziózás:** lásd a [Mappa- és fájlszerkezet](#-mappa--és-fájlszerkezet) szakasz alján.

---

## 📂 Mappa- és fájlszerkezet

A mappa- és fájlnevek (ahol lehetett) magyarok, ékezet és szóköz nélkül, kisbetűvel, kötőjellel elválasztva — a
GitHub Pages és az URL-ek kis-/nagybetű-érzékenysége miatt. A fájlonkénti leírás mappánként a `README.md`-ben van:
[oldalak](oldalak.md), [`css/`](../css/README.md), [`js/`](../js/README.md), [`img/`](../img/README.md).
Áttekintő táblázat: [attekintes.md, 4. pont](attekintes.md#4-mappák-és-fájlok).

**Service worker verziózása:** a `sw.js` tetején lévő `CACHE_NEV` (pl. `'goats-v97'`) minden olyan kiadásnál
emelendő, ami bármelyik előgyorsítótárazott (`ELOGYORSITOTT`) fájl útvonalát vagy tartalmát megváltoztatja — enélkül a
már telepített/PWA-ként futó appok a régi, lecserélt fájlokat kapnák a gyorsítótárból. Az `activate` esemény a korábbi
tárakat törli, kivéve a `goats-kepek-` kezdetűeket (galériaképek, italképek).

**Italképek tára:** az `img/formak*/` és `img/mintak*/` képek a `goats-kepek-italok-v1` tárba kerülnek, és onnan
hálózat nélkül jönnek (nincs háttérfrissítés). Új vagy átrajzolt képnél a `js/pages/ranglista/ital-kep.js`
`KEP_VERZIO` értékét kell emelni (a képek címe `?v=<KEP_VERZIO>`-ra végződik), részletek: [`img/README.md`](../img/README.md).

---

## ⚖️ Jogi oldalak

- **Hub:** `jogi/` — innen érhető el mindegyik jogi dokumentum, és ez a link van a Profil menüben ("Jogi információk").
- **Adatvédelmi tájékoztató:** `jogi/privacy/`.
- **Felhasználási feltételek:** `jogi/felhasznalasi-feltetelek/` — a verziószáma (`hitelesites.js` `TOS_VERSION`) egyezzen a lap tetején feltüntetett verzióval.
- **Fiók törlése:** `jogi/fiok-torles/`.
- A bejelentkezési képernyőn (checkbox nélkül) egy mondat linkel a feltételekre és az adatvédelmi tájékoztatóra; az elfogadás tényleges rögzítése az `accept_tos` RPC-vel történik, a `TOS_VERSION`-nel.
- **Verzióemelés menete:** ha a felhasználási feltételek szövege lényegesen változik, emeld a `TOS_VERSION` értékét (`js/hitelesites.js`), és a `jogi/felhasznalasi-feltetelek/` oldal tetején lévő verziószámot/dátumot is ennek megfelelően. Ez új elfogadást kényszerít ki a következő bejelentkezéskor.
- Mindhárom statikus oldal lábléce a másik kettőre és a hub-ra mutat.
