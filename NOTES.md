# Projekt röviden
- Goats-app: baráti kör PWA (tartozások, ital-ranglista, tervek, játékok, képek, Hány napja). Statikus HTML + CSS + vanilla JS (ES modulok), Supabase (auth, adatbázis, RPC-k; projekt: goatsapp, bvositlxbeqztnhdembx), service worker, i18n hu/en/de. Repó: 404-not-found-team/Goats-app (main); helyi mappa: D:\02_Dev\Goats-app.
- Oldalak a saját mappájukban a gyökérben (app = Kezdőlap, tartozasok, ranglista, tervek, goatsgame, hanynapja, kepek, profil, developer, ujdonsagok), jogi oldalak: `jogi/`. Élő cím: https://alltimegreats.me/
- `js/pages/<oldal>/` – oldalankénti JS (pl. tartozasok.js, tartozasok-adat.js, tartozasok-egyenlites.js; ranglista-szuro.js, ranglista-kartyak.js, ranglista-urlap.js, ital-lap.js, ital-adatok.js, ital-kep.js)
- `js/segedek/` – közös segédek: ablakok.js (goatsAblak: toast, megerosites, begepeloMegerosites, nyit, zar, lenyilo, lenyiloFrissit), nyelv.js (tr), html-esemenyek.js (data-katt / data-valtozas / data-bevitel kötés), funkcio-kapcsolo.js, szin-osztaly.js
- `js/settings/`, `js/beallitasok-modal.js` – belépés / csoport ablak, feltételek, nyelv, értesítés, saját szín; a beállítások a Profil oldalon vannak (`js/pages/profil/`)
- `js/nav-bar.js` – lebegő menüsáv (telefonon alul, 960px fölött felül), „Több” kártya, + gomb a sáv mellett ([data-sav-plusz])
- `css/elemek/` – közös stílusok: ablak.css (új ablak-alap + görgetés-tiltás), ablakok.css, oldal-fejlec.css, navbar.css, tartozasok-egyenlitese.css (pár-panel); `css/base/valtozok.css` – témák
- `nyelvek/*.json` – fordítások; `sw.js` – gyorsítótár (CACHE_NEV, ALAP lista); `js/pages/ujdonsagok/ujdonsagok-lista.js` – Újdonságok
- Android: a Play-ben natív app van (külön repó); a TWA 2026-12-23-án kikerült innen. A `tesztelok/` 2026-12-24 óta újra él: nyilvános toborzó oldal a zárt teszthez (legalább 12 tesztelő, 14 nap); a menüben nincs benne, linkben küldjük. A `.well-known/assetlinks.json` a natív app meghívó linkjeihez kell. A natív app az Újdonságokat és a jogi oldalakat `?nyelv=<kód>&app=nativ` paraméterrel nyitja: a `nyelv.js` azon a nyelven mutatja (csak abban a fülben), a `nativ-vissza.js` a vissza gombot az `atg://vissza` címre állítja, ami a natív appot hozza előre.
- `nativ-verzio.json` – a natív app olvassa: a `legkisebb` a legkisebb még működő Android-verziókód. Akinek ennél régebbi van, annak frissítenie kell (teljes képernyős kérés). Csak akkor emeld, ha az új verzió a Play-ben már mindenkinek elérhető; 0 = nincs kötelező frissítés.

# Kész
- Ital-ranglista adatbázis: az `ital_ranglista` („ital-316” szöveges azonosító, meghívókód) helyett `ital_csoport_szintek` (igazi hivatkozás italra és csoportra, csak az adatbázis írja). Az `ital_ranglista` átmenetileg nézet a régi appoknak, később törölhető. SQL: projektmappa sql/ranglista-es-jogosultsagok.sql.
- Tartozások új nézet: saját egyenleg + csoport-címkék („+3 000 Ákostól”), pár-panel, Törlés megerősítéssel, Egyenlítés közös megerősítővel.
- Új tartozás ablak: lenyíló „Kinek?” (alapból a bejelentkezett tag) és „Ki tartozik?” (+ „Mindenki”).
- Közös ablak-alap (ablak.css, „C terv”), görgetés-tiltás minden nyitott ablakra, kis megerősítő ablak (.app-ablak-kerdes), kék érintési kiemelés kikapcsolva.
- Mobil fejléc egy sorban: cím balra, kerek ikon-gombok + profil jobbra; teljes/rövid gombpár (csak-teljes / csak-rovid) minden oldalon.
- Saját menüikonok (webp maszk, aktív oldalon a _filled változat).
- 2026-12-01 (Claude, GitHub main, 629feea-ig):
  - Csoportszűrés minden maradéka törölve; csak saját szűrő van, alapból minden látszik.
  - Ranglista JS egyszerűsítve, modalBezár()-hiba javítva; ital-kep.js-ből a halott kep_url lánc törölve.
  - modal.js törölve → goatsAblak.nyit(id, { bezaras, fokusz }) / zar(id) (háttérkattintás, Esc, fókusz vissza).
  - Új alapra költözött: Kezdőlap esemény-ablakai, Hány napja, Képek, Csoport adatok, Beállítások, értesítés-felajánlás, „Több” menü.
  - Újdonságok bejegyzés 2026-12-01.
- 2026-12-01 (Claude, helyi mappa – Zolcs commitolja; CACHE_NEV goats-v150):
  - Ranglista ital-adatlap: sima ital és koktél ugyanúgy néz ki; nagy kép (ital-kep.js kitoltes(): a forma átlátszó széleit lemérve nagyít, adoptedStyleSheets szabállyal, inline stílus nélkül); jelvények (alkohol %, kategória); recept; lenyitható ÉS becsukható napló („Ide tette / Kivette / Eltávolította”); alul rögzített „Hova kerüljön?” sáv (most: X, Kivesz).
  - „Új ital” ablak az új alapon: Ital fajta / kiszerelés lenyíló sorral (goatsAblak.lenyilo), % utótag, Kinézet szakasz (forma csempék, Színek csoport, Minta rádiósorok), Koktél szakasz.
  - Formák italfajtánként (KATEGORIA_FORMAK az ital-kep.js-ben; developer sem kivétel): energiaital/üdítő → dobozok; sör/cider → dobozok + üveg; vodka, whisky, rum, likőr/bitter → saját üvegek; bor, fröccs, koktél → saját; egyéb → mind. Fajtaváltáskor a nem engedett forma visszaáll; a régi, nem illő forma szerkesztésnél a lista végén megmarad.
  - ablak.css: natív select/number kinézet (nyíl, option színek, spinner nélkül), szegmens-vezérlő új stílus (semleges „pill”, nem accent), a látható első/utolsó sor kiemelése is lekerekített (:nth-child(… of :not([hidden]))).
  - Tervek: egy csoportosított kártya-lista (kerek pipa, „Felvette”, kuka), kész tételek alul áthúzva, üres állapot; új terv ablak („Mi a terv?”, Enter = hozzáad). Hiba javítva: nem létező zardUjJatekModal/lenyilokZarasa hívás.
  - Hány napja: „Mit?” lenyíló sor, új javaslat sor, dátum sor; gépen rácsos elrendezés; szegmens az új stílusban.
  - Kezdőlap galéria: a lapozás iránya javítva (jobb nyíl / balra húzás / automatikus = következő kép).
  - Tartozások pár-panel újratervezve: fejléc (Adós → Hitelező), nagy piros összeg + alcím, tételsorok „Kifizetve” gombbal (pipa helyett) és kukával, „Mind kifizetve” gomb alul, lenyitható „Egyenlítési előzmények”. Kifizetés és egyenlítés NEM vonható vissza (megerősítőben: „Ezt később nem lehet visszavonni.”); az előzmények megmaradnak, csak tájékoztató sorok; a visszavont régi bejegyzések rejtve.
  - Új fordítások (hu/en/de): többek közt colors, new_drink, drink, where_to, placed_here, no_plans, plan_what, hn_what_short, pay_all, confirm_pay_item, settle_history_short, cannot_undo.
- 2026-12-01 Supabase (jóváhagyással):
  - Új trigger: ures_egyenlites_torlese (AFTER DELETE a tartozas_egyenlites_tetelek-en) – ha egy egyenlítésnek egy tétele sem marad, az egyenlítés is törlődik. (A tetelek a tartozással együtt cascade-del törlődnek.) Ellenőrzés: jelenleg 0 ilyen árva egyenlítés volt.
  - Törölve: tartozas_egyenlites_visszavonasa(uuid) RPC – API-n keresztül sem vonható vissza egyenlítés.

# Folyamatban
- Semmi félbehagyott munka. A helyi mappás változásokat Zolcs commitolja.

# Következő lépések
1. Élesben kipróbálni (bejelentkezve, telefonon és gépen): ital-adatlap, Új ital ablak (formák fajtánként), Tervek, Hány napja, tartozás pár-panel (Kifizetve, Mind kifizetve, egyenlítés), galéria lapozás.
2. Adatbázis (csak jóváhagyással, pontos SQL-lel):
   - groups.filter_settings oszlop, save_filter_settings RPC, a csoportszuro_csak_admin kapcsoló sora – már semmi nem használja.
   - Opcionális: a régi, visszavont (visszavonva = true) egyenlítések törlése; az app már nem mutatja őket.
3. Még régi kinézetű ablak: Belépés / csoport-csatlakozás (auth-modal). A régi .goatsgame-modal-overlay és sm-overlay CSS-maradványok átnézés után törölhetők.
4. Lehetőségek: galéria nyilai <i> helyett <button> (billentyűzettel is elérhető); koktél hozzávaló-sorok új stílusa; Tervek gépen két oszlop; a Tartozások / Goats Game saját nyit/zár kódja goatsAblak.nyit/zar-ra.

# Tesztelői visszajelzések (2026-12-02) – teendők
- UI / dizájn:
  - Kontraszt: a sötét alapon lila–arany nehezen olvasható → magasabb kontrasztarány. KÉSZ (12-03 témák, 12-17: axe-core ellenőrzés mind a 7 témán; javítva: tesztelői oldal illusztráció-gombjai, .meta-szoveg és kész terv alcíme átlátszóság helyett --text-secondary, összeg-mező helykitöltője).
  - Üres állapotok: több képernyő túl üres (csak a felső sáv látszik) → ikonok, illusztrációk, apró animációk. KÉSZ 12-17: js/segedek/csoport-nelkul.js (Tartozások, Tervek, Hány napja, Képek, Tabella: kijelentkezve „Ehhez be kell lépned” + Belépés, csoport nélkül „Még nincs csoportod” + Csatlakozás; az oldal tartalma ilyenkor rejtve), .ures-allapot beúszás + ikon-libbenés (prefers-reduced-motion tiszteletben tartva).
  - Egységes dizájnrendszer, hogy ne hasson sablonosnak/félkésznek (javaslat: neobrutalista stílus vagy a nextlevelbuilder/ui-ux-pro-max-skill).
- Adatvédelem, jogi, kommunikáció:
  - Az adatvédelmi tájékoztatóba a „404 not found studio” mellé a tényleges adatkezelő(k) neve és elérhetősége (nyilvános kiadás előtt kötelező: bejelentkezés, feltöltött képek). KÉSZ 12-17: Arany Zoltán (magánszemély), hello@alltimegreats.me (Zolcs döntése: postacím nélkül).
  - Kapcsolati e-mail mindenhol: hello@alltimegreats.me (Zoho Mail, ingyenes csomag).
  - tesztelok.html „3 Visszajelzés”: „Kétféleképpen jelezhetsz:”, de csak egy opció (Play Áruház) van → második csatorna (e-mail/Discord) vagy szöveg átírása. KÉSZ 12-17: az e-mail csatorna visszakerült (Gmail-írás link, a cím a szövegben is).
- Célcsoport: 18–24 évesek (egyetemista/középiskolás baráti társaságok); a funkciókat és a kommunikációt erre szabni.
- Play Áruház zárt teszt: a 14 napos időszak alatt 1–2 kisebb frissítés (pl. kontraszt, szövegjavítások) a zárt sávra, hogy az élesítési kérdőívben visszajelzés-alapú fejlesztésekkel lehessen igazolni az aktivitást.

# Döntések és szabályok
- Supabase-műveletek előtt kérdezni, a pontos SQL-lel együtt; csak kifejezett jóváhagyás után.
- 30 percnél hosszabb szünet után kérdezni: helyi mappa (ő commitol) vagy GitHub main; GitHubra tétel előtt mindig kérdezni.
- Adatbázis-nevek (2026-12-24): a kód az új sémákat hívja (`client.schema('penz').from('tartozasok')`), a lekérdezések az oszlopokat az app megszokott mezőneveire fordítják (`miert:leiras`). A `public` régi nevei (nézetek) csak a régi verziók miatt élnek, új kódban nem használjuk. Valódi tábla maradt a `public`-ban: goatgame_szinek, ital_szavazatok, ital_ranglista_naplo, naptar_*, push_*. Az API-ban látható sémák listája SQL-ben van (`alter role authenticator set pgrst.db_schemas`), ezért a Supabase felületén állított lista nem hat.
- Tanár mód: magyarázat + tipp (fájl/sor), kódot csak kifejezett kérésre; kért változtatást kérdés nélkül a helyi mappába írni.
- Helyi fájlok CRLF, repó LF. A VS Code nyitva hagyott fájljai felülírhatják a változtatást.
- CSP: semmi inline stílus vagy szkript (style-src-attr 'none'); csak .css fájlok, !important nélkül; dinamikus szín: szinOsztaly(), dinamikus méret: adoptedStyleSheets; gombok: data-katt.
- Minden változásnál emelni a sw.js CACHE_NEV-et; új fájl az ALAP listába.
- Minden új szöveg hu/en/de-ben; névragozás: nakNek (js/segedek/ragozas.js).
- Ablakok („C terv”): telefonon teljes képernyő (× · cím · fő gomb), gépen középső kártya; igen/nem kérdés → kis középső ablak; választás lenyíló sorral (.ablak-lenyilo / goatsAblak.lenyilo), NEM chipekkel; „Több” menü lebegő kártya a sáv mellett, Játékmód marad.
- A Játékszabályok oldal 2026-12-23-án kikerült a webből (Zolcs kérése); a régi linkjei a kezdőlapra visznek (js/segedek/regi-cim.js).
- A web a natív Android appot követi (Zolcs, 2026-12-23): oldalanként, tervek és jóváhagyás után, külön PR-ben. Kész: közös keret (fény, lebegő sáv, Több kártya) és a Kezdőlap. A „Több” menü korábbi „nem nyúlunk” szabálya ezzel megszűnt.
- Tartozások (2026-12-23, a natív mintájára): telefonon nincs cím; a tétel balra húzva (gépen fölé állva) Kifizettem / Törlés, a kifizetés előtt a weben marad a megerősítés; a „Ki fizette” választó is marad (a natívban mindig a felvevő fizet). Névragozás: js/segedek/ragozas.js.
- Ranglista (2026-12-23, a natív mintájára): a többiek szavazata csak a sajátod után látszik; szavazás után az ital lapja nyitva marad. A webből maradt a szűrő, a Csoport | Saját váltó (developer kapcsoló) és a szavazat visszavonása. A „Rád vár” gomb a fejlécből kikerült, a sáv mutatja a „Nem ittam”-mal kihagyottakat is.
- Hány napja (2026-12-23, a natív mintájára): lenyitható sorok, a nyitott állapot eszközönként megjegyezve (`goats_hn_nyitva`). Új számlálónál dátum nélkül „még sosem” lesz. A „Másik nap” nem kérdez rá, a „Ma csináltam” igen.
- Tervek = „Bakancslista” (2026-12-23, a natív A terve): nagyban a haladás és a sávja, jelölőnégyzetes várakozók, kipipált megvalósultak (rábökve vissza vagy törlés), üresen hat ötlet. A webből maradtak az ötletek az Új terv lapon.
- Képek (2026-12-23, a natív mintájára): hónaponként mozaik, a méreteket a kepek-megjelenites.js osztja ki (telefonon hetesével, gépen tizennégyesével). Képre bökve menü: nagyban, mentés (iPhone-on megosztó lap), jelentés, törlés. A régi „nincs nagyítás” (FELADAT12) szabály ezzel megszűnt.
- Tabella (2026-12-23, a natív mintájára): minden felvétel a + gomb alatt; egy játékhoz bármennyi meccs rögzíthető. A webből maradt a névre bökős játékonkénti bontás és a beírható pontszám.
- Profil (2026-12-23, a natív mintájára): külön oldal (profil/) a korábbi profilmenü, Csoport adatok és Beállítások ablak helyett; a sorok `<details name="profil">`, gépen a csoport mindig nyitva. A webből maradt a név automatikus mentése; a hibajelentő csak a natívban van. A körökben névbetű van, nem fénykép (előbb az adatvédelmi szöveg kellene).
- Kinézet = „Letisztítva” (2026-12-24, Zolcs választása, a natívval közös): semleges háttér (#121212 / fehér), kártyák, keretek, fény és nagybetűs címkék nélkül, vékony elválasztó vonalak, Barlow betű (css/kulso/barlow). A sárga (`--accent-color`) csak kitöltés, szövegnek `--accent-text`. Három téma: Világos, Sötét, Rendszer; a megszűnt témák helyett Sötét. A belépő képernyő mindig sárga. Az app ikonja, a fekete iPhone indítóképek és a sárga megosztási kép (og-kep.jpg) is a sziluettből készült.
- Italjavaslat szerkesztése (Developer, 2026-12-25): a Ranglista űrlapja nyílik minden adattal (developer-ital-urlap.js tölti be a ranglista/index.html-ből), „Mentés és jóváhagyás” gombbal. A márka csak szerkesztéskor írható, kódként mentődik (kisbetű, kötőjel).
- Üres oldalak: közös elem ötletekkel (js/segedek/ures-kartya.js), Képek, Tabella, Ranglista, Hány napja. A Tartozások és a Tervek a saját mintáját tartja.
- Tartozások nyitott tétel nélkül: ha előzmény sincs, „Kezdjük el” útmutató; ha van, „Minden rendezve” sáv és az előzmények.
- Alulról felcsúszó lap telefonon: `.ablak-hatter.alulrol` (ablak.css) + js/segedek/lap-huzas.js.
- Telefonon a Kezdőlapon nincs látható cím; a profil a menüsávban van, nem a fejlécben. Az „ital vár rád” csak a Ranglistán látszik.
- Az Újdonságokhoz és a Feltételek újraelfogadásához Zolcs kérésére nem nyúlunk.
- Tartozásoknál a kifizetés és az egyenlítés nem vonható vissza; az előzmények maradnak.
- Formakorlátozás italfajtánként, developer kivétel nélkül.
- Fejlécgomb rejtéséhez 3 osztályos szabály kell (specificitás).
- Magyar elnevezések és kommentek.

# Ismert hibák / nyitott kérdések
- Live Server az injektált inline szkript miatt CSP-hibát ír a konzolba (élesben nincs ilyen). Ártalmatlan, csak az automatikus újratöltés nem megy; ha zavar: `npx serve .` vagy `python -m http.server`.
- A repó átköltözött (404-not-found-team/Goats-app): a régi remote címet át kell írni.
- A helyi mappás változások csak képernyőképeken (kitalált adatokkal, Supabase nélkül) voltak ellenőrizve.
- Az „Egyedi összegek” sok tagnál hosszú lista.
- Látványtervek: claude.ai/artifact/2cXuupaGh7qxopURTWPidM (ablakok), claude.ai/artifact/2bRfoLhEnXtBegdnnhVtj8 (Tartozások).
