// Something fetched once and kept for all who ask. If it fails it is forgotten, and the next who asks fetches it again: one bad answer of the server must not leave a visit without near faces.
export const kept = make => { let p = null; return () => p ??= make().catch(e => { p = null; throw e; }); };
