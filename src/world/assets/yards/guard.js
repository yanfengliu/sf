// The renderer and the page call what belongs to them before and while a picture is drawn, and know nothing of washing or steam. Whatever goes wrong here is told and must not cost the picture:
// the part is cleared away and begins anew (o.clear), and after the third time it stays away (o.gone). names: what others call; what: how the part is named in the message.
export function guard(o, what, names, say = (...a) => console.error(...a)) {
  o.falls = 0; for (const name of names) { const f = o[name]; o[name] = (...a) => {
    if (o.gone) return 0; try { return f.apply(o, a); } catch (err) { o.falls++; o.gone = o.falls > 2; say(`[sf] ${what}: ${name}${o.gone ? ', for the third time: it stays away' : ''}`, err); try { o.clear(); } catch (e) { o.gone = true; say(`[sf] ${what}: clear`, e); } return 0; } }; } return o;
}
