import { supabase } from './db.service.js';
import { computePlayerStats } from './computeStats.service.js';

// ─── SYSTEM PROMPT (prompt klienta 1:1) ──────────────────────────────────────
// Wklejasz tutaj dokładnie ten system prompt który dostałeś od klienta
// (plik aktualny_system_prompt_do_AI z projektu)
export { SYSTEM_PROMPT } from './systemPrompt.js';

// ─── GŁÓWNA FUNKCJA ───────────────────────────────────────────────────────────

export async function buildPrompt({
  dataA, dataB,
  historicalA, historicalB,
  careerA, careerB,
  venueA, venueB,
  dataH2H,
  eloA, eloB,
  meta,
}) {
  const { playerA, playerB, tournament, round, format, oddsA, oddsB } = meta;

  // Oblicz zagregowane statystyki dla obu zawodników
  const statsA = computePlayerStats({
    seasonData:   dataA,
    historicalData: historicalA,
    careerData:   careerA,
    venueData:    venueA,
    eloData:      eloA,
  });

  const statsB = computePlayerStats({
    seasonData:   dataB,
    historicalData: historicalB,
    careerData:   careerB,
    venueData:    venueB,
    eloData:      eloB,
  });

  // Zbuduj H2H
  const h2h = buildH2H(dataH2H);

  // Zbuduj obiekt wejściowy zgodny z formatem prompta klienta
  const input = {
    match: {
      format,
      venue_country: resolveVenueCountry(tournament),
      tournament,
      round,
    },
    player_A: {
      name:      slugToName(playerA),
      nationality: statsA.nationality ?? '',

      elo_current:       statsA.elo_current,
      elo_momentum_4w:   statsA.elo_momentum_4w,
      elo_momentum_12w:  statsA.elo_momentum_12w,
      elo_volatility:    statsA.elo_volatility,
      matches_3m:        statsA.matches_3m,

      base_frame_win_pct:    statsA.base_frame_win_pct,
      base_century_rate:     statsA.base_century_rate,
      base_avg_century_size: statsA.base_avg_century_size,
      base_decider_win_pct:  statsA.base_decider_win_pct,
      career_titles:         statsA.career_titles,

      season_frame_win_pct: statsA.season_frame_win_pct,

      venue_frame_win_pct:   statsA.venue_frame_win_pct,
      venue_matches_played:  statsA.venue_matches_played,
      titles_this_tournament: statsA.titles_this_tournament,
    },
    player_B: {
      name:      slugToName(playerB),
      nationality: statsB.nationality ?? '',

      elo_current:       statsB.elo_current,
      elo_momentum_4w:   statsB.elo_momentum_4w,
      elo_momentum_12w:  statsB.elo_momentum_12w,
      elo_volatility:    statsB.elo_volatility,
      matches_3m:        statsB.matches_3m,

      base_frame_win_pct:    statsB.base_frame_win_pct,
      base_century_rate:     statsB.base_century_rate,
      base_avg_century_size: statsB.base_avg_century_size,
      base_decider_win_pct:  statsB.base_decider_win_pct,
      career_titles:         statsB.career_titles,

      season_frame_win_pct: statsB.season_frame_win_pct,

      venue_frame_win_pct:   statsB.venue_frame_win_pct,
      venue_matches_played:  statsB.venue_matches_played,
      titles_this_tournament: statsB.titles_this_tournament,
    },
    h2h,
    bookmaker: {
      name:   'bookmaker',
      odds_A: parseFloat(oddsA),
      odds_B: parseFloat(oddsB),
    },
    notes: {
      player_A_flag: 'none',
      player_B_flag: 'none',
    },
  };

  return JSON.stringify(input, null, 2);
}

// ─── H2H ─────────────────────────────────────────────────────────────────────

function buildH2H(dataH2H) {
  const stats   = dataH2H?.h2hStats ?? {};
  const matches = dataH2H?.matches  ?? [];

  const total_A_won = stats.matchesWonA ?? 0;
  const total_B_won = stats.matchesWonB ?? 0;
  const total       = total_A_won + total_B_won;

  // frame_win_pct_A
  const framesTotal = stats.framesPlayed ?? 0;
  const frame_win_pct_A = framesTotal > 0
    ? Math.round((stats.framesWonA / framesTotal) * 1000) / 1000
    : 0;

  // Ostatnie 5 meczów (lub 3 jeśli mniej)
  const lastMatches = matches.slice(0, 5);
  const last_A_won  = lastMatches.filter(m => m.winner === 'a').length;
  const last_B_won  = lastMatches.filter(m => m.winner === 'b').length;
  const last_matches_count = lastMatches.length >= 5 ? 5
    : lastMatches.length >= 3 ? 3
    : lastMatches.length;

  return {
    total_A_won,
    total_B_won,
    frame_win_pct_A,
    last_A_won,
    last_B_won,
    last_matches_count,
  };
}

// ─── POMOCNICZE ───────────────────────────────────────────────────────────────

function slugToName(slug) {
  return slug
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// Mapa turniej → kraj (dla korekcji venue w prompcie klienta)
const VENUE_COUNTRY_MAP = {
  'world championship':         'England',
  'uk championship':            'England',
  'masters':                    'England',
  'welsh open':                 'Wales',
  'scottish open':              'Scotland',
  'northern ireland open':      'Northern Ireland',
  'german masters':             'Germany',
  'players championship':       'England',
  'world grand prix':           'England',
  'tour championship':          'England',
  'champion of champions':      'England',
  'english open':               'England',
  'british open':               'England',
  'world open':                 'China',
  'china championship':         'China',
  'shanghai masters':           'China',
  'international championship': 'China',
  'wuhan open':                 'China',
  'beijing championships':      'China',
  'xian grand prix':            'China',
  'saudi arabia masters':       'Saudi Arabia',
  'riyadh season championship': 'Saudi Arabia',
};

function resolveVenueCountry(tournament) {
  const key = tournament?.toLowerCase().trim();
  return VENUE_COUNTRY_MAP[key] ?? 'Unknown';
}