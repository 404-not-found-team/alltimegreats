// Ranglista: az oldal közös, változó állapota egy objektumban (a modulok ezen keresztül osztoznak rajta),
// valamint a hozzávalók gyorsítótára. Egy ES-modul exportált változóját más modul nem írhatja át, ezért objektum.

export function ujSajatSzuro() {
    return { kategoriak_ki: [], zero: {} };
}

export const allapot = {
    aktivElemId: null,
    aktivItalAdat: null,
    aktualisMod: 'arany',
    szerkesztettItalId: null, // az "Új ital" ablak szerkesztés módban: ennek az italnak az id-ja (null = új felvétel)
    sajatSzuro: ujSajatSzuro(), // { kategoriak_ki: [kod], zero: {fokod: 'mind'|'zero'|'nem_zero'} }
    szinPaletta: [], // [{id, nev, kep_szin_1}] - public.szin_paletta, bármelyik italnál újrahasználható mentett színek
    // Pontozás: mindenki a saját szavazatát adja (S–D), a csoport szintje az átlag (az adatbázis számolja)
    nezet: 'csoport',            // 'csoport' | 'sajat' – melyik ranglista látszik (localStorage-ban megjegyezve)
    csoportHelyek: new Map(),    // 'ital-12' -> 'A' | 'forras' (public.ital_csoport_szintek)
    szavazatok: [],              // [{ ital_id, user_id, tier }] a csoport összes szavazata
};

export const osszetevokItalonkent = new Map();
