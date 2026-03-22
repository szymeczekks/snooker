// computeStats.service.js

/**
 * Agreguje dane z 4 sezonów historycznych i oblicza pola bazowe:
 * - base_frame_win_pct (2021/22 - 2024/25)
 * - base_century_rate
 * - base_decider_win_pct
 * - base_avg_century_size (z careerBreaks frame rate dla 100s)
 */
export function computeBaseStats(historicalData) {
  let framesWon = 0;
  let framesLost = 0;
  let decidersWon = 0;
  let decidersPlayed = 0;
  let centuriesTotal = 0;

  for (const season of Object.values(historicalData ?? {})) {
    framesWon    += season?.frames?.won?.value ?? 0;
    framesLost   += season?.frames?.lost?.value ?? 0;
    decidersWon  += season?.matchStats?.decidingFrames?.won?.value ?? 0;
    decidersPlayed += season?.matchStats?.decidingFrames?.played ?? 0;
    centuriesTotal += season?.centuries?.total?.centuries ?? 0;
  }

  const framesTotal = framesWon + framesLost;

  return {
    base_frame_win_pct: framesTotal > 0
      ? Math.round((framesWon / framesTotal) * 10000) / 10000
      : null,
    base_century_rate: centuriesTotal > 0 && framesTotal > 0
      ? Math.round((framesTotal / centuriesTotal) * 100) / 100
      : null,
    base_decider_win_pct: decidersPlayed >= 20
      ? Math.round((decidersWon / decidersPlayed) * 10000) / 10000
      : null, // zbyt mała próba
    _meta: { framesTotal, framesWon, framesLost, decidersWon, decidersPlayed, centuriesTotal },
  };
}

/**
 * Oblicza avg_century_size z historii meczów 4 sezonów historycznych
 * Każdy mecz ma breaks50plus.player1/player2 jako string np. "127, 108, 65"
 * Filtrujemy tylko setki (>=100) należące do naszego zawodnika
 */
export function computeAvgCenturySize(historicalData, slug) {
  const centuries = [];

  for (const seasonData of Object.values(historicalData ?? {})) {
    for (const match of (seasonData?.matches ?? [])) {
      // breaks50plus.player1 należy do zawodnika gdy jest on player1
      // scrapePlayer ustawia result W/L z perspektywy zawodnika
      // i breaks50plus.player1 = zawodnik, player2 = przeciwnik
      const breaksStr = match?.breaks50plus?.player1 ?? '';
      if (!breaksStr) continue;

      const breaks = breaksStr
        .split(',')
        .map(b => parseInt(b.trim()))
        .filter(b => !isNaN(b) && b >= 100);

      centuries.push(...breaks);
    }
  }

  if (centuries.length < 20) return null; // za mała próba

  const avg = centuries.reduce((sum, b) => sum + b, 0) / centuries.length;
  return Math.round(avg * 100) / 100;
}

/**
 * ELO momentum i volatility z historii tygodniowej
 * history[] — tablica od najnowszego, indeks 0 = bieżący tydzień
 */
export function computeEloFields(eloData) {
  if (!eloData) return {
    elo_current: null, elo_momentum_4w: null,
    elo_momentum_12w: null, elo_volatility: null, matches_3m: null
  };

  const history = eloData.history ?? [];
  const current = eloData.current_elo ?? null;

  const elo_momentum_4w = history.length >= 5
    ? Math.round((history[0] - history[4]) * 10) / 10 : null;

  const elo_momentum_12w = history.length >= 13
    ? Math.round((history[0] - history[12]) * 10) / 10 : null;

  const window8 = history.slice(0, 8);
  let elo_volatility = null;
  if (window8.length >= 4) {
    const mean = window8.reduce((a, b) => a + b, 0) / window8.length;
    const variance = window8.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / window8.length;
    elo_volatility = Math.round(Math.sqrt(variance) * 10) / 10;
  }

  return {
    elo_current:     current,
    elo_momentum_4w,
    elo_momentum_12w,
    elo_volatility,
    matches_3m:      eloData.matches_3m ?? null,  // ← teraz z bazy
  };
}

/**
 * season_frame_win_pct z bieżącego sezonu
 */
export function computeSeasonFrameWinPct(seasonData) {
  const played = seasonData?.frames?.played ?? 0;
  const won = seasonData?.frames?.won?.value ?? 0;
  if (played < 30) return null; // zbyt mała próba
  return Math.round((won / played) * 10000) / 10000;
}

/**
 * Venue stats — gotowe z scrapeVenue, tylko mapujemy pola
 */
export function computeVenueStats(venueData, baseFrameWinPct) {
  if (!venueData) return {
    venue_frame_win_pct: null,
    venue_matches_played: 0,
    titles_this_tournament: 0,
  };

  return {
    venue_frame_win_pct: venueData.frameWinPct != null
      ? venueData.frameWinPct / 100  // konwertuj % na decimal jak base_frame_win_pct
      : null,
    venue_matches_played: venueData.matchesPlayed ?? 0,
    titles_this_tournament: venueData.titles ?? 0,
  };
}

/**
 * Główna funkcja — składa pełny obiekt dla jednego zawodnika
 * zgodny z formatem input JSON prompta klienta
 */
export function computePlayerStats({ seasonData, historicalData, careerData, venueData, eloData }) {
  const base = computeBaseStats(historicalData);
  const eloFields = computeEloFields(eloData);
  const venue = computeVenueStats(venueData, base.base_frame_win_pct);

  const career_titles = careerData?.careerTitles ?? null;
  const nationality = careerData?.nationality ?? null;

  // avg_century_size z meczów historycznych
  const base_avg_century_size = computeAvgCenturySize(historicalData);

  const season_frame_win_pct = computeSeasonFrameWinPct(seasonData);

  return {
    nationality,
    elo_current:          eloFields.elo_current,
    elo_momentum_4w:      eloFields.elo_momentum_4w,
    elo_momentum_12w:     eloFields.elo_momentum_12w,
    elo_volatility:       eloFields.elo_volatility,
    matches_3m:           eloFields.matches_3m,
    base_frame_win_pct:   base.base_frame_win_pct,
    base_century_rate:    base.base_century_rate,
    base_avg_century_size,
    base_decider_win_pct: base.base_decider_win_pct,
    career_titles,
    season_frame_win_pct,
    venue_frame_win_pct:      venue.venue_frame_win_pct,
    venue_matches_played:     venue.venue_matches_played,
    titles_this_tournament:   venue.titles_this_tournament,
    _base_meta: base._meta,
  };
}