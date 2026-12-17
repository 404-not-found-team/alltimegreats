// A tesztelőoldal "Újdonságok" listája. Új kiadásnál a LISTA ELEJÉRE írj egy új bejegyzést
// (a legfrissebb kerül felülre, és az kapja az "Új" jelet). A dátum ÉÉÉÉ-HH-NN formátumú,
// a szövegek magyarul (hu), angolul (en) és németül (de) kellenek. Csak sima szöveg, HTML nélkül.
// Ugyanezt a listát mutatja a nyilvános Újdonságok oldal is (ujdonsagok.html, js/pages/tesztelok/ujdonsagok.js).
export const UJDONSAGOK = [
    {
        datum: '2026-12-17',
        hu: [
            'Ranglista: a fejlécben, a szűrő mellett egy csengő gomb mutatja, hány ital vár rád; azokat is, amiket a „Nem ittam”-mal kihagytál',
            'Ranglista: a „Mind” / „Kevesebb” helyett nyíl nyitja a sorokat, és a „Még nincs a listán” csík tele indul, majd ahogy besoroltok, fogy',
            'Tabella: új Állás (összpont szerinti rangsor, névre bökve játékonkénti bontás) és Meccsek kártyák, telefonon élénkebb színekkel',
            'Hány napja: a „Leszoktak” rész új neve Streak',
            'Tartozások: a tartozás a név mellett, egy sorban látszik, a rendezett tagok nem jelennek meg a listában',
            'Tartozások: gépen a részletek középen, ablakban nyílnak meg, és a kifizetett tételeknél már nincs kuka',
            'Főoldal, Egyenleg: a nagy összeg mellett csak a nevek állnak, pl. „Zalántól és Ákostól”',
            'Főoldal: a Közelgő események naptára három hetet mutat',
            'Főoldal: gépen öt kép látszik a képsávban, három méretben; telefonon marad a három',
        ],
        en: [
            'Tier list: a bell button next to the filter shows how many drinks are waiting for you, including the ones you skipped with “Haven’t had it”',
            'Tier list: an arrow opens the rows instead of “All” / “Less”, and the “Not on the list yet” bar starts full and shrinks as you rank',
            'Standings: new Standings (ranked by total points, tap a name for points per game) and Matches cards, with brighter colours on phones',
            'Days since: the “Quit” section is now called Streak',
            'Debts: each debt sits next to the name on the same line, and settled members are no longer listed',
            'Debts: on computers the details open in a centred window, and paid items no longer have a delete button',
            'Home, Balance: next to the big amount only the names are shown, e.g. “from Zalán and Ákos”',
            'Home: the Upcoming events calendar now shows three weeks',
            'Home: on computers the photo strip shows five photos in three sizes; phones keep three',
        ],
        de: [
            'Rangliste: eine Glocke neben dem Filter zeigt, wie viele Getränke auf dich warten, auch die mit „Nicht getrunken“ übersprungenen',
            'Rangliste: ein Pfeil statt „Alle“ / „Weniger“ klappt die Reihen auf, und der Balken „Noch nicht auf der Liste“ startet voll und schrumpft beim Einstufen',
            'Tabelle: neue Karten Stand (nach Gesamtpunkten, Tippen auf einen Namen zeigt die Punkte pro Spiel) und Partien, auf dem Handy mit kräftigeren Farben',
            'Tage seit: der Bereich „Aufgehört“ heißt jetzt Serie',
            'Schulden: die Schuld steht in derselben Zeile neben dem Namen, ausgeglichene Mitglieder werden nicht mehr aufgelistet',
            'Schulden: am Computer öffnen sich die Details in einem Fenster in der Mitte, und bezahlte Einträge haben keinen Löschknopf mehr',
            'Startseite, Kontostand: neben dem großen Betrag stehen nur noch die Namen, z. B. „von Zalán und Ákos“',
            'Startseite: der Kalender bei den anstehenden Terminen zeigt drei Wochen',
            'Startseite: am Computer zeigt der Bildstreifen fünf Bilder in drei Größen, auf dem Handy bleiben es drei',
        ],
    },
    {
        datum: '2026-12-03',
        hu: [
            'Ranglista pontozás: mindenki a saját szavazatát adja, a csoport szintje a szavazatok átlaga; az adatlapon látod, ki mire szavazott',
            'Ranglista: „Rád vár” — fent egy sáv jelzi, hány italt sorolt be már a csoport, amire te még nem szavaztál; az „Értékelem” gombbal egyesével jönnek, egy bökés egy szavazat',
            'A ranglista félpercenként magától frissül, nem kell újratölteni az oldalt',
            'Ranglista: tompítottabb, egymáshoz illő színek az S–D szinteken',
            'Ranglista új kinézet: szintenként egy oldalra görgethető sor, a „Mind” gombbal kinyitható, így az egész lista elfér egy képernyőn; a még be nem sorolt kategóriáknál egy sáv mutatja, mennyit tettetek már be',
            'Tartozások: a csoport többi tartozása mindig nyitva van, alatta a Legutóbbi tételek; a saját sorod csak fent, Az én egyenlegem kártyán van',
            'Főoldal: kéthetes naptársáv a Közelgő eseményeknél, valamint új Rád vár és Egyenleg kártya',
            'Megújult a Csoport adatok és a Beállítások ablak; a tagok mellett adminként egy ⋯ menüből adhatod át az admin jogot, vagy távolíthatsz el valakit',
            'Értesítést mostantól csak telefonra küldünk',
            'Új ikonok az appban, és átdolgozott, könnyebben olvasható jogi oldalak',
            'A Sötét téma is lila kiemelőszínt kapott, mint az app többi része',
            'Visszajött a lila téma Mélylila néven, megújított, jobban olvasható színekkel',
            'Saját színválasztó (ital színei, Tabella): gyakori színek, a legutóbb használtak és egyéni árnyalat, telefonon alulról felcsúszó lapon',
            'Játékszabályok blokkokból: szöveg, lépések, „ha → akkor” tábla (játék módban húzással vagy dobással), pontozás és időzítő; a játéknak típusa, létszáma (tól–ig) és ideje is lehet',
            'Ha nincs internet, egy sáv jelzi az oldal tetején, hogy az utoljára látott adatokat látod',
            'Meghívó link: a Csoport adatoknál a „Meghívó küldése” gombbal elküldheted, és aki megnyitja, egy koppintással csatlakozik',
            'Új tagoknak a Főoldalon „Kezdő lépések” lista segít elindulni',
            'Csatlakozás vagy új csoport után beállíthatod a neved és a színed; a szín a Tabellán és a Tartozásoknál is látszik',
        ],
        en: [
            'Tier list voting: everyone gives their own vote and the group tier is the average; see who voted what on the drink card',
            'Tier list: “Waiting for you” — a bar at the top shows how many drinks your group has ranked that you haven’t voted on; “Rate them” brings them one by one, one tap per vote',
            'The tier list refreshes itself every 30 seconds, no need to reload the page',
            'Tier list: softer colours for the S–D tiers that go well together',
            'New tier list look: one sideways-scrolling row per tier that opens with “All”, so the whole list fits on one screen; unranked categories show a bar of how many you have ranked',
            'Debts: the rest of the group’s debts are always open, with Recent items below; your own row is only shown at the top, on the My balance card',
            'Home: a two-week calendar strip under Upcoming events, plus new Waiting for you and Balance cards',
            'Group details and Settings were redesigned; as an admin, a ⋯ menu next to each member lets you transfer admin rights or remove them',
            'Notifications are now only sent to phones',
            'New icons in the app, and reworked, easier-to-read legal pages',
            'The Dark theme now uses the purple accent too, like the rest of the app',
            'The purple theme is back as Deep purple, with refreshed, easier-to-read colours',
            'Our own colour picker (drink colours, Scoreboard): common colours, recently used ones and a custom shade, in a sheet that slides up on phones',
            'Game rules from blocks: text, steps, an “if → then” table (drawn or rolled in play mode), scoring and timers; games can have a type, a player range and a duration',
            'Without internet, a bar at the top of the page tells you that you are seeing the last loaded data',
            'Invite link: send it with “Send invite” under Group details, and whoever opens it joins with one tap',
            'New members get a “Getting started” list on the Home page',
            'After joining or creating a group you can set your name and colour; the colour shows on the Scoreboard and in Debts',
        ],
        de: [
            'Ranglisten-Abstimmung: jeder gibt seine eigene Stimme ab, die Gruppenstufe ist der Durchschnitt; auf der Getränkekarte siehst du, wer wie abgestimmt hat',
            'Rangliste: „Wartet auf dich“ — oben zeigt ein Balken, wie viele Getränke deine Gruppe schon eingestuft hat, für die du noch nicht abgestimmt hast; mit „Bewerten“ kommen sie einzeln, ein Tippen pro Stimme',
            'Die Rangliste aktualisiert sich alle 30 Sekunden von selbst, ohne Neuladen',
            'Rangliste: gedämpftere, aufeinander abgestimmte Farben für die Stufen S–D',
            'Neues Aussehen der Rangliste: pro Stufe eine seitlich scrollbare Reihe, mit „Alle“ aufklappbar, so passt die ganze Liste auf einen Bildschirm; bei noch nicht eingestuften Kategorien zeigt ein Balken den Fortschritt',
            'Schulden: die übrigen Schulden der Gruppe sind immer offen, darunter die letzten Einträge; deine eigene Zeile steht nur oben auf der Karte „Mein Saldo“',
            'Startseite: ein Zwei-Wochen-Kalenderstreifen bei den anstehenden Terminen sowie neue Karten „Wartet auf dich“ und „Kontostand“',
            'Gruppendaten und Einstellungen wurden überarbeitet; als Admin kannst du über das ⋯-Menü neben einem Mitglied die Adminrechte übertragen oder es entfernen',
            'Benachrichtigungen gibt es jetzt nur noch auf dem Handy',
            'Neue Symbole in der App und überarbeitete, besser lesbare Rechtsseiten',
            'Auch das Design Dunkel hat jetzt die lila Akzentfarbe wie der Rest der App',
            'Das lila Design ist als Tiefviolett zurück, mit erneuerten, besser lesbaren Farben',
            'Eigene Farbauswahl (Getränkefarben, Tabelle): häufige Farben, zuletzt verwendete und ein eigener Farbton, auf dem Handy als Blatt von unten',
            'Spielregeln aus Blöcken: Text, Schritte, eine „Wenn → dann“-Tabelle (im Spielmodus gezogen oder gewürfelt), Punkte und Timer; Spiele können Art, Spielerzahl (von–bis) und Dauer haben',
            'Ohne Internet zeigt oben auf der Seite ein Hinweis, dass du die zuletzt geladenen Daten siehst',
            'Einladungslink: unter Gruppendaten mit „Einladung senden“ verschicken; wer ihn öffnet, tritt mit einem Tippen bei',
            'Neue Mitglieder sehen auf der Startseite eine Liste „Erste Schritte“',
            'Nach dem Beitreten oder Erstellen einer Gruppe kannst du Namen und Farbe festlegen; die Farbe erscheint in der Tabelle und bei den Schulden',
        ],
    },
    {
        datum: '2026-12-02',
        hu: [
            'Új kinézet: letisztultabb oldalak, gépen is egy oszlopban, alul feliratos menüvel, a profilod a fejléc jobb oldalán',
            'Új alaptéma: Grafit. A Sötét, a Naplemente és a Világos téma is megújult, jobban olvasható színekkel',
            'Főoldal: a naptár helyett a közelgő események listája, „+ Új” gombbal; a képsáv nyilai kisebbek, és telefonon nem maradnak kijelölve',
            'Üres oldalaknál rövid magyarázat és egy gomb segít elindulni',
            'Ranglista: a kis csempéken nincs logó, így jobban látszik az ital; a számláló mutatja, hány ital van még hátra',
            'Új csatlakozás / új csoport ablak: létrehozás után nagyban látod a csoportkódot, és egy gombbal másolhatod',
            'Ha kilépsz a csoportból, egyből a csatlakozás ablak jön fel; kijelentkezés után a kezdőlapra kerülsz',
            'Új kezdőlap a még be nem jelentkezetteknek, képekkel az appból',
            'Javítva: internet nélkül is látszanak az utoljára betöltött adatok akkor is, ha régóta nem nyitottad meg az appot',
        ],
        en: [
            'New look: cleaner pages, a single column on computers too, a labelled menu at the bottom, and your profile on the right of the header',
            'New default theme: Graphite. The Dark, Sunset and Light themes were also refreshed with easier-to-read colours',
            'Home: a list of upcoming events with a “+ New” button instead of the calendar; the picture arrows are smaller and no longer stay highlighted on phones',
            'Empty pages now show a short explanation and a button to get started',
            'Tier list: the small tiles no longer show the logo, so the drink is easier to see; the counter shows how many drinks are left',
            'New join / new group window: after creating a group you see the group code in large letters and can copy it with one tap',
            'If you leave your group, the join window opens right away; after logging out you land on the start page',
            'New start page for people who aren’t logged in yet, with screenshots of the app',
            'Fixed: without internet, your last loaded data now shows even if you haven’t opened the app for a while',
        ],
        de: [
            'Neues Aussehen: aufgeräumtere Seiten, auch am Computer in einer Spalte, unten ein Menü mit Beschriftungen und dein Profil rechts in der Kopfzeile',
            'Neues Standarddesign: Graphit. Auch die Designs Dunkel, Sonnenuntergang und Hell wurden mit besser lesbaren Farben erneuert',
            'Startseite: statt des Kalenders eine Liste der anstehenden Termine mit „+ Neu“-Knopf; die Bildpfeile sind kleiner und bleiben auf dem Handy nicht mehr markiert',
            'Leere Seiten zeigen jetzt eine kurze Erklärung und einen Knopf zum Loslegen',
            'Rangliste: Auf den kleinen Kacheln ist kein Logo mehr, so sieht man das Getränk besser; der Zähler zeigt, wie viele Getränke noch übrig sind',
            'Neues Fenster zum Beitreten / Gruppe erstellen: nach dem Erstellen siehst du den Gruppencode groß und kannst ihn mit einem Tippen kopieren',
            'Wenn du die Gruppe verlässt, öffnet sich sofort das Beitrittsfenster; nach dem Abmelden landest du auf der Startseite',
            'Neue Startseite für alle, die noch nicht angemeldet sind, mit Bildern aus der App',
            'Behoben: Ohne Internet werden deine zuletzt geladenen Daten jetzt auch angezeigt, wenn du die App länger nicht geöffnet hast',
        ],
    },
    {
        datum: '2026-12-01',
        hu: [
            'Egységes ablakok: telefonon teljes képernyőn nyílnak, gépen középen — így nyílik az új esemény, a Hány napja új számlálója, a képek igazítása és jelentése, a Csoport adatok és a Beállítások',
            'A „Több” menü alulról felcsúszó lapként nyílik',
            'Ranglista: új ital-adatlap — nagy kép, ki tette ide, lenyitható előzmények, alul a „Hova kerüljön?” sáv a mostani hellyel',
            'Ranglista: a szűrőt mindenki magának állítja, alapból minden ital látszik (nincs külön csoportszűrő)',
        ],
        en: [
            'Unified windows: on phones they open full screen, on computers in the centre — this is how new events, new Days since counters, image cropping and reporting, Group details and Settings now open',
            'The “More” menu opens as a sheet sliding up from the bottom',
            'Tier list: new drink page — big picture, who placed it, expandable history, and a “Where should it go?” bar at the bottom showing its current place',
            'Tier list: everyone sets their own filter, and every drink is shown by default (there’s no separate group filter)',
        ],
        de: [
            'Einheitliche Fenster: Auf dem Handy öffnen sie im Vollbild, am Computer in der Mitte — so öffnen sich neue Termine, neue Tage-seit-Zähler, das Zuschneiden und Melden von Bildern, die Gruppendaten und die Einstellungen',
            'Das „Mehr“-Menü öffnet sich als Blatt, das von unten hochgleitet',
            'Rangliste: neues Getränkeblatt — großes Bild, wer es hierher gesetzt hat, aufklappbarer Verlauf und unten die Leiste „Wohin soll es?“ mit dem aktuellen Platz',
            'Rangliste: Jeder stellt seinen Filter selbst ein, standardmäßig sind alle Getränke sichtbar (es gibt keinen eigenen Gruppenfilter mehr)',

        ],
    },
    {
        datum: '2026-11-29',
        hu: [
            'Új menüikonok: az alsó sávban saját ikonok vannak az emojik helyett, az éppen megnyitott oldal ikonja kitöltve, a téma színében',
        ],
        en: [
            'New menu icons: the bottom bar uses custom icons instead of emojis, and the icon of the page you’re on is filled in, in the theme’s colour',
        ],
        de: [
            'Neue Menüsymbole: In der unteren Leiste gibt es eigene Symbole statt Emojis, das Symbol der geöffneten Seite ist ausgefüllt, in der Farbe des Designs',
        ],
    },
    {
        datum: '2026-11-25',
        hu: [
            '„Sosem csináltam” számláló: ha valamit sosem csináltál, külön megjelölheted — arany jelvényt kap, és nem versenyez napszámmal a leszokókkal',
            'Hány napja: egyesített nézet — számlálónként egy kártya, fölül a te értéked, alatta a csoport rangsora (nincs külön saját lista és toplista)',
            'A soha-számlálón a „Most csináltam” gombbal jelölheted, ha mégis megtörtént; a kezdőképernyőn pedig nem jelennek meg a soha-számlálók',
            'Új téma: „Naplemente” — tengerészkék, terrakotta kiemeléssel (a beállításokban választható)',
        ],
        en: [
            '“Never done it” counter: if you’ve never done something, you can mark it separately — it gets a gold badge and doesn’t compete on days with those who quit',
            'Days since: a unified view — one card per counter, your own value on top and the group ranking below (no separate list and leaderboard)',
            'On a never counter you can tap “Just did it” if it happened after all; and never counters no longer show on the home screen',
            'New theme: “Sunset” — navy blue with terracotta accents (pick it in Settings)',
        ],
        de: [
            '„Noch nie gemacht“-Zähler: Was du nie getan hast, kannst du gesondert markieren — er bekommt ein goldenes Abzeichen und zählt nicht nach Tagen mit den Aufhörern mit',
            'Tage seit: eine vereinheitlichte Ansicht — eine Karte pro Zähler, oben dein Wert, darunter die Rangliste der Gruppe (keine getrennte Liste und Bestenliste)',
            'Beim Nie-Zähler kannst du mit „Gerade getan“ markieren, falls es doch passiert ist; und Nie-Zähler erscheinen nicht mehr auf dem Startbildschirm',
            'Neues Design: „Sonnenuntergang“ — Marineblau mit Terrakotta-Akzent (in den Einstellungen wählbar)',
        ],
    },
    {
        datum: '2026-11-22',
        hu: [
            'Ranglista: a Tátrateák alkoholfok szerint, növekvő sorrendben jelennek meg',
        ],
        en: [
            'Tier list: Tatratea drinks are shown in increasing order of alcohol content',
        ],
        de: [
            'Rangliste: Tatratea-Getränke werden in aufsteigender Reihenfolge des Alkoholgehalts angezeigt',
        ],
    },
    {
        datum: '2026-11-19',
        hu: [
            'Az üzenetek és megerősítések mostantól az app stílusában jelennek meg: a „Mentve” és a hibaüzenetek alul, rövid sávként',
            'Törlés előtt piros gombos megerősítő ablak, a fiók és a csoport törlése pedig csak a megerősítő szó beírása után lehetséges',
            'Goats Game: egy új meccs pontjait egy ablakban adhatod meg, mindenkiét egyszerre',
        ],
        en: [
            'Messages and confirmations now match the app’s style: “Saved” and error messages appear as a short bar at the bottom',
            'Deleting asks for confirmation with a red button, and deleting your account or a group only works after typing the confirmation word',
            'Goats Game: enter the points of a new match in one window, for everyone at once',
        ],
        de: [
            'Meldungen und Bestätigungen erscheinen jetzt im Stil der App: „Gespeichert“ und Fehlermeldungen als kurze Leiste unten',
            'Vor dem Löschen erscheint ein Bestätigungsfenster mit rotem Knopf, Konto und Gruppe lassen sich nur nach Eingabe des Bestätigungsworts löschen',
            'Goats Game: Die Punkte eines neuen Spiels gibst du in einem Fenster ein, für alle gleichzeitig',
        ],
    },
    {
        datum: '2026-11-16',
        hu: [
            'Tartozások: legfelül látod a saját egyenlegedet, kinek tartozol és ki tartozik neked',
            'Tartozások telefonon: a saját dobozod kerül előre, a többiek összecsukott sorok, koppintásra nyílnak',
            'Telefonon a közelgő események a naptár előtt vannak, a naptár egy koppintással nyílik ki',
            'Ranglista: új üveg-, doboz- és pohárformák sok márkához, árnyékokkal és új mintákkal',
            'Ranglista: eltűnt a felesleges üres hely az italcsoportok alatt',
            'Hány napja: a számlálókat mindig látja a csoport',
            'A kijelentkezés már nem akad meg',
            'Új naptár: Hónap és Lista nézet, a kiválasztott nap eseményei a naptár alatt, „Ma” gomb, és a szomszéd hónapok napjai halványan',
            'Hány napja telefonon: egy Hozzáadás gomb nyitja az új számláló ablakát',
            'Gyorsabban töltődnek be az italok képei a ranglistán',
        ],
        en: [
            'Debts: your own balance is at the top, showing whom you owe and who owes you',
            'Debts on phones: your own box comes first, the others are collapsed rows that open with a tap',
            'On phones, upcoming events come before the calendar, and the calendar opens with a tap',
            'Tier list: new bottle, can and glass shapes for many brands, with shading and new patterns',
            'Tier list: the extra empty space under drink groups is gone',
            'Days since: the group can always see the counters',
            'Signing out no longer gets stuck',
            'New calendar: Month and List view, the selected day’s events below the calendar, a “Today” button, and days of the neighbouring months shown faintly',
            'Days since on phones: an Add button opens the new counter window',
            'Drink pictures on the tier list load faster',
        ],
        de: [
            'Schulden: ganz oben siehst du deinen eigenen Saldo, wem du etwas schuldest und wer dir etwas schuldet',
            'Schulden auf dem Handy: dein eigenes Feld steht vorne, die anderen sind eingeklappte Zeilen, die sich per Tippen öffnen',
            'Auf dem Handy stehen die anstehenden Termine vor dem Kalender, der Kalender öffnet sich per Tippen',
            'Rangliste: neue Flaschen-, Dosen- und Glasformen für viele Marken, mit Schattierung und neuen Mustern',
            'Rangliste: der überflüssige leere Platz unter den Getränkegruppen ist weg',
            'Tage seit: die Gruppe sieht die Zähler immer',
            'Das Abmelden bleibt nicht mehr hängen',
            'Neuer Kalender: Monats- und Listenansicht, die Termine des gewählten Tages unter dem Kalender, eine „Heute“-Schaltfläche und die Tage der Nachbarmonate blass',
            'Tage seit auf dem Handy: eine Hinzufügen-Schaltfläche öffnet das Fenster für einen neuen Zähler',
            'Die Getränkebilder in der Rangliste laden schneller',
        ],
    },
    {
        datum: '2026-11-11',
        hu: [
            'Új Hány napja oldal: számold, hány napja nem csináltál valamit, rekorddal és csoportos toplistával',
            'Értesítés, ha egy számlálód mérföldkőhöz ér (1, 2 és 4 hét, 2 és 3 hónap)',
            'Saját számlálót is javasolhatsz, jóváhagyás után mindenki választhatja',
            'Német nyelv',
            'Telefonon húzással váltasz a Kezdőlap, a Tartozások és a Ranglista között',
            'A főoldali képek maguktól váltanak',
            'Megújult Játékszabályok oldal (Játékok menü), új szabályszerkesztővel',
            'Új profilmenü, a fiók beállításai a Beállításokba kerültek',
            'Új Újdonságok és Impresszum oldal, a jogi oldalak három nyelven',
        ],
        en: [
            'New Days since page: count how many days it has been since you last did something, with a record and a group leaderboard',
            'Notification when one of your counters reaches a milestone (1, 2 and 4 weeks, 2 and 3 months)',
            'You can suggest your own counter; once approved, everyone can pick it',
            'German language',
            'On phones, swipe to switch between Home, Debts and Tier list',
            'The pictures on the home page change automatically',
            'Refreshed Game rules page (Games menu) with a new rule editor',
            'New profile menu, account settings moved to Settings',
            'New What\'s new and Imprint pages, legal pages in three languages',
        ],
        de: [
            'Neue Seite „Tage seit“: zähle, wie viele Tage du etwas nicht mehr getan hast, mit Rekord und Bestenliste der Gruppe',
            'Benachrichtigung, wenn einer deiner Zähler einen Meilenstein erreicht (1, 2 und 4 Wochen, 2 und 3 Monate)',
            'Du kannst eigene Zähler vorschlagen; nach der Freigabe kann jeder sie wählen',
            'Deutsche Sprache',
            'Auf dem Handy wechselst du per Wischen zwischen Start, Schulden und Rangliste',
            'Die Bilder auf der Startseite wechseln automatisch',
            'Überarbeitete Spielregeln-Seite (Menü Spiele) mit neuem Regeleditor',
            'Neues Profilmenü, die Kontoeinstellungen sind in die Einstellungen gewandert',
            'Neue Seiten „Neuigkeiten“ und „Impressum“, rechtliche Seiten in drei Sprachen',
        ],
    },
    {
        datum: '2026-11-09',
        hu: [
            'Ranglista: kétsoros nevek, a márka a név fölött',
            'Ranglista szűrő kategória-csempékkel',
            'Szebb előnézet, ha linket küldesz az appról',
        ],
        en: [
            'Tier list: two-line names with the brand above the name',
            'Tier list filter with category tiles',
            'Nicer preview when you send a link to the app',
        ],
        de: [
            'Rangliste: zweizeilige Namen, die Marke über dem Namen',
            'Ranglistenfilter mit Kategorie-Kacheln',
            'Schönere Vorschau, wenn du einen Link zur App schickst',
        ],
    },
    {
        datum: '2026-11-08',
        hu: [
            'Értesítést kapsz, ha valaki új eseményt vesz fel a csoport naptárába',
            'Megújult főoldal: kiemelt képsáv és a közelgő események listája (gépen)',
            'Egységes fejlécek és gombok minden oldalon, megújult Képek oldal',
            'Kerek ATG ikon a böngészőfülön',
        ],
        en: [
            'You get a notification when someone adds a new event to the group calendar',
            'Refreshed home page: featured picture strip and upcoming events (on desktop)',
            'Consistent headers and buttons on every page, refreshed Pictures page',
            'Round ATG icon on the browser tab',
        ],
        de: [
            'Du wirst benachrichtigt, wenn jemand einen neuen Termin im Gruppenkalender anlegt',
            'Überarbeitete Startseite: hervorgehobene Bildleiste und anstehende Termine (am Computer)',
            'Einheitliche Kopfzeilen und Schaltflächen auf allen Seiten, überarbeitete Bilder-Seite',
            'Rundes ATG-Symbol im Browser-Tab',
        ],
    },
    {
        datum: '2026-11-05',
        hu: [
            'Új, oldalsó menü gépen, a profil és a csoport jobb oldalt',
            'Javított admin oldal telefonon',
        ],
        en: [
            'New side menu on desktop, profile and group on the right',
            'Fixed admin page on phones',
        ],
        de: [
            'Neues Seitenmenü am Computer, Profil und Gruppe rechts',
            'Admin-Seite auf dem Handy repariert',
        ],
    },
    {
        datum: '2026-11-03',
        hu: [
            'Push-értesítések a tartozásokról, első indításkor felkínálva',
            'Angol nyelv: automatikusan a telefon nyelvét követi',
            'Kártyás téma- és nyelvválasztó a Beállításokban',
            'Képek jelentése a galériában',
        ],
        en: [
            'Push notifications for debts, offered on first launch',
            'English language: follows your phone language automatically',
            'Theme and language picker cards in Settings',
            'Report pictures in the gallery',
        ],
        de: [
            'Push-Benachrichtigungen zu Schulden, beim ersten Start angeboten',
            'Englische Sprache: folgt automatisch der Sprache deines Telefons',
            'Theme- und Sprachauswahl als Karten in den Einstellungen',
            'Bilder in der Galerie melden',
        ],
    },
    {
        datum: '2026-10-26',
        hu: [
            'Ranglista-napló: az ital ablakában látszik, ki és mikor tette a helyére, és az előzmények is',
            'Új italformák: sörös és cideres üveg, nagy doboz, vodkás, whiskys és likőrös üveg, fröccsös, boros és rumos pohár',
        ],
        en: [
            'Tier list history: the drink’s window shows who placed it and when, plus its earlier moves',
            'New drink shapes: beer and cider bottles, large can, vodka, whisky and liqueur bottles, spritzer, wine and rum glasses',
        ],
        de: [
            'Ranglisten-Verlauf: Im Getränkefenster siehst du, wer es wann platziert hat, und die bisherigen Änderungen',
            'Neue Getränkeformen: Bier- und Ciderflasche, große Dose, Wodka-, Whisky- und Likörflasche, Schorle-, Wein- und Rumglas',
        ],
    },
    {
        datum: '2026-10-25',
        hu: [
            'Új név: ATG – All-Time Greats',
            'Mintás italképek, saját mintaszínnel',
        ],
        en: [
            'New name: ATG – All-Time Greats',
            'Patterned drink pictures with their own pattern colour',
        ],
        de: [
            'Neuer Name: ATG – All-Time Greats',
            'Gemusterte Getränkebilder mit eigener Musterfarbe',
        ],
    },
    {
        datum: '2026-10-20',
        hu: [
            'Mentett színek az italképekhez (közös színpaletta)',
        ],
        en: [
            'Saved colours for drink pictures (shared colour palette)',
        ],
        de: [
            'Gespeicherte Farben für Getränkebilder (gemeinsame Farbpalette)',
        ],
    },
    {
        datum: '2026-10-19',
        hu: [
            'Az oldalak azonnal megnyílnak az utoljára látott adatokkal, a friss adat a háttérben érkezik',
            'A Tabella pontjai a felhőben mentődnek, mindenkinek saját színnel',
            'Teljes képernyős mód Android 15-től',
        ],
        en: [
            'Pages open instantly with the data you last saw; fresh data arrives in the background',
            'Scoreboard points are saved in the cloud, with a colour for everyone',
            'Full-screen mode from Android 15',
        ],
        de: [
            'Seiten öffnen sofort mit den zuletzt gesehenen Daten, die neuen kommen im Hintergrund',
            'Tabellenpunkte werden in der Cloud gespeichert, mit eigener Farbe für jeden',
            'Vollbildmodus ab Android 15',
        ],
    },
    {
        datum: '2026-10-17',
        hu: [
            'Játékszabályok: lépésről lépésre lapozható léptető a hosszú görgetés helyett',
        ],
        en: [
            'Game rules: a step-by-step viewer instead of long scrolling',
        ],
        de: [
            'Spielregeln: Schritt-für-Schritt-Ansicht statt langem Scrollen',
        ],
    },
    {
        datum: '2026-10-14',
        hu: [
            'Új Játékszabályok oldal, a szabályokat más csoportokkal is megoszthatjátok',
            '0,33 literes doboz kiszerelés az italoknál',
        ],
        en: [
            'New Game rules page; you can share rules with other groups',
            '0.33 litre can size for drinks',
        ],
        de: [
            'Neue Spielregeln-Seite; Regeln lassen sich mit anderen Gruppen teilen',
            '0,33-Liter-Dose als Größe bei Getränken',
        ],
    },
    {
        datum: '2026-10-13',
        hu: [
            'Ranglista: új italkatalógus kategóriákkal és alkategóriákkal, kétszintű szűrővel',
            'Cukormentes jelvény az italokon',
        ],
        en: [
            'Tier list: new drink catalogue with categories and subcategories and a two-level filter',
            'Sugar-free badge on drinks',
        ],
        de: [
            'Rangliste: neuer Getränkekatalog mit Kategorien und Unterkategorien und zweistufigem Filter',
            'Zuckerfrei-Abzeichen bei Getränken',
        ],
    },
    {
        datum: '2026-10-09',
        hu: [
            'Új Képek oldal: a csoport összes képe egy helyen, feltöltéssel, törléssel és jelentéssel',
            'Feltöltéskor négyzetes kivágás és tömörítés, a képek gyorsabban töltődnek',
        ],
        en: [
            'New Pictures page: all of the group’s pictures in one place, with upload, delete and report',
            'Square cropping and compression on upload; pictures load faster',
        ],
        de: [
            'Neue Bilder-Seite: alle Bilder der Gruppe an einem Ort, mit Hochladen, Löschen und Melden',
            'Quadratischer Zuschnitt und Komprimierung beim Hochladen; Bilder laden schneller',
        ],
    },
    {
        datum: '2026-10-08',
        hu: [
            'Tartozások: összevont nézet hitelezőnként, kölcsönös egyenlítés és visszavonás',
            'Látszik, ki vette fel a tételeket és ki töltötte fel a képeket',
            'Saját megjelenített név',
        ],
        en: [
            'Debts: combined view per creditor, mutual settlement and undo',
            'You can see who added items and who uploaded pictures',
            'Your own display name',
        ],
        de: [
            'Schulden: zusammengefasste Ansicht pro Gläubiger, gegenseitiger Ausgleich und Rückgängig',
            'Sichtbar, wer Einträge erfasst und wer Bilder hochgeladen hat',
            'Eigener Anzeigename',
        ],
    },
    {
        datum: '2026-10-07',
        hu: [
            'Jogi oldalak: Jogi információk és Felhasználási feltételek',
            'Átalakított Profil adatok és Csoport adatok ablak',
        ],
        en: [
            'Legal pages: Legal information and Terms of use',
            'Redesigned Profile details and Group details windows',
        ],
        de: [
            'Rechtliche Seiten: Rechtliche Informationen und Nutzungsbedingungen',
            'Überarbeitete Fenster für Profil- und Gruppendaten',
        ],
    },
    {
        datum: '2026-10-06',
        hu: [
            'Közös költség elosztása: egyenlő vagy egyedi összegekkel',
            'Jobban olvasható, kontrasztosabb témák',
            'Gyorsabb oldalváltás',
        ],
        en: [
            'Splitting shared costs: equal or custom amounts',
            'More readable, higher-contrast themes',
            'Faster page switching',
        ],
        de: [
            'Gemeinsame Kosten aufteilen: gleiche oder individuelle Beträge',
            'Besser lesbare Themes mit mehr Kontrast',
            'Schnellerer Seitenwechsel',
        ],
    },
    {
        datum: '2026-10-05',
        hu: [
            'Bejelentkezés Google-fiókkal',
            'Adatvédelmi és fióktörlési oldal',
            'Tabella: játékok felvétele, szebb telefonos nézet',
        ],
        en: [
            'Sign in with Google',
            'Privacy and account deletion pages',
            'Scoreboard: adding games, nicer phone layout',
        ],
        de: [
            'Anmeldung mit Google',
            'Datenschutz- und Kontolöschungsseite',
            'Tabelle: Spiele hinzufügen, schönere Handyansicht',
        ],
    },
    {
        datum: '2026-09-28',
        hu: [
            'Saját naptár a főoldalon',
            'Ranglista: szűrés, alkoholfok a kártyákon, koktél, energiaital és rum kategória',
            'Új telefonos menü alul',
        ],
        en: [
            'Our own calendar on the home page',
            'Tier list: filters, alcohol content on the cards, cocktail, energy drink and rum categories',
            'New bottom menu on phones',
        ],
        de: [
            'Eigener Kalender auf der Startseite',
            'Rangliste: Filter, Alkoholgehalt auf den Karten, Kategorien Cocktail, Energydrink und Rum',
            'Neues Menü unten auf dem Handy',
        ],
    },
    {
        datum: '2026-09-17',
        hu: [
            'Több csoport kezelése',
            'Saját italok felvétele',
            'Színtémák',
        ],
        en: [
            'Support for multiple groups',
            'Adding your own drinks',
            'Colour themes',
        ],
        de: [
            'Mehrere Gruppen',
            'Eigene Getränke hinzufügen',
            'Farbthemes',
        ],
    },
    {
        datum: '2026-09-09',
        hu: [
            'Tabella: a játékok pontjainak nyilvántartása',
        ],
        en: [
            'Scoreboard: keeping track of game points',
        ],
        de: [
            'Tabelle: Punkte der Spiele festhalten',
        ],
    },
    {
        datum: '2026-08-29',
        hu: [
            'Az első változat: főoldal, tartozások, tervek, ital-ranglista és képfeltöltés, telefonra szabva',
        ],
        en: [
            'The first version: home page, debts, plans, drink tier list and picture upload, made for phones',
        ],
        de: [
            'Die erste Version: Startseite, Schulden, Pläne, Getränke-Rangliste und Bilder-Upload, fürs Handy gemacht',
        ],
    },
];
