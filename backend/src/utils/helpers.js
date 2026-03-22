import { PLAYERS_MAP } from './playersMap.js'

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
// Używana przez: scrapeElo (zapis do DB) + db.service (odczyt ELO po normalized_name)

export function normalizePlayerName(name) {
  return name
    .toLowerCase()
    .replace(/['\u2019\u0060]/g, '')
    .replace(/\b[a-z]\b\.?\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugToNormalized(slug) {
  const nameFromSlug = slug.replace(/-/g, ' ');
  return normalizePlayerName(nameFromSlug);
}

// ─── VENUE ─────────────────────────────────────────────────────────────────────

const VENUE_MAP = {
  'welsh open': 'welsh-open',
  'world championship': 'world-championship',
  'uk championship': 'uk-championship',
  'masters': 'masters',
  'players championship': 'players-championship',
  'world grand prix': 'world-grand-prix',
  'german masters': 'german-masters',
  'english open': 'english-open',
  'scottish open': 'scottish-open',
  'northern ireland open': 'northern-ireland-open',
  'british open': 'british-open',
  'champion of champions': 'champion-of-champions',
  'international championship': 'international-championship',
  'world open': 'world-open',
};

export function tournamentToVenueSlug(tournament) {
  const key = tournament?.toLowerCase().trim();
  return VENUE_MAP[key] ?? null;
}

// ─── PLAYER MAPPING ────────────────────────────────────────────────────────────
// Mapuje nazwę gracza (z formularza/API) na slug CueTrackera z gotowej mapy.
// Rzuca błąd gdy gracz nie istnieje — fail fast.

export function mapNameToCueTrackerSlug(name) {
  const entry = PLAYERS_MAP.find(p => p.snookerOrgName === name);
  if (!entry) {
    throw new Error(`Nie znaleziono gracza w PLAYERS_MAP: "${name}"`);
  }
  return entry.cueTrackerSlug;
}