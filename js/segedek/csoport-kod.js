// Közös segédfüggvény a klasszikus (nem modul) oldalscripteknek.
// A csoportkód/taglista forrása az élő auth-állapot; localStorage csak akkor,
// ha az auth-service valamiért még nem futott le (sosem kéne előfordulnia).
// eslint-disable-next-line no-unused-vars -- klasszikus script: a többi oldalscript globálisan hívja
function aktualisGroupCode() {
    return window.goatsAuth?.getState()?.group?.group_code || localStorage.getItem('goats_group_code');
}

// A csoport állandó azonosítója (groups.id): az adatok ehhez kötődnek, a kódcsere után sem változik
// eslint-disable-next-line no-unused-vars -- klasszikus script: a többi oldalscript globálisan hívja
function aktualisGroupId() {
    return window.goatsAuth?.getState()?.group?.id || null;
}
