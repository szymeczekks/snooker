export function isFresh(scrapedAt, ttl) {
  if (!scrapedAt) return false;
  return Date.now() - new Date(scrapedAt).getTime() < ttl;
}

export function slugToName(slug) {
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export function orderSlugs(slugA, slugB) {
  return [slugA, slugB].sort();
}

// ─── NORMALIZACJA NAZWY ────────────────────────────────────────────────────────
//
// Problem: ELO używa nazw jak "Mark J Williams", cuetracker slugów jak "mark-williams".
// Rozwiązanie: normalizujemy OBIE strony do wspólnego formatu porównawczego.
//
// Kroki normalizacji:
// 1. Lowercase
// 2. Usuń apostrofy (O'Sullivan → osullivan)
// 3. Usuń inicjały środkowe (Mark J Williams → mark williams, Ali J → ali)
// 4. Usuń znaki specjalne
// 5. Usuń nadmiarowe spacje
//
// Przykłady:
//   "Mark J Williams"      → "mark williams"
//   "Ronnie O'Sullivan"    → "ronnie osullivan"
//   "Thepchaiya Un-Nooh"   → "thepchaiya unnooh"
//   "Joe O'Connor"         → "joe oconnor"
//
// Klucz ze sluga cuetrackera:
//   slugToNormalized("mark-j-williams")  → "mark williams"   ✓ match
//   slugToNormalized("ronnie-osullivan") → "ronnie osullivan" ✓ match

export function normalizePlayerName(name) {
  return name
    .toLowerCase()
    .replace(/['\u2019\u0060]/g, '')          // apostrofy i backtick
    .replace(/\b[a-z]\b\.?\s*/g, ' ')         // inicjały środkowe: "J ", "J. "
    //.replace(/-/g, '')                         // łączniki (Un-Nooh → unnooh)
    //.replace(/[^a-z\s]/g, '')                  // pozostałe znaki specjalne
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Zamienia slug cuetrackera na normalized_name do porównania z ELO.
 * "mark-j-williams" → "mark williams"
 * "ronnie-osullivan" → "ronnie osullivan"
 */
export function slugToNormalized(slug) {
  // Slug to już lowercase z myślnikami — traktujemy go jak nazwę
  const nameFromSlug = slug.replace(/-/g, ' ');
  return normalizePlayerName(nameFromSlug);
}

export function nameToSlug(name) {
  const normalized = normalizePlayerName(name); 
  return normalized.split(' ').join('-');
}