/**
 * buildPrompt.js
 *
 * Zamienia surowe dane ze scraperów na gotowy prompt dla Claude.
 * Wejście: { dataA, dataB, dataH2H, eloA, eloB, meta }
 * Wyjście: string (prompt tekstowy)
 *
 * Zasada: prompt ma zawierać DANE, nie instrukcje analizy.
 * Instrukcje analizy (7 kroków, format werdyktu) są stałe i wbudowane w SYSTEM_PROMPT.
 */

import { supabase } from './db.service.js';

// ─── SYSTEM PROMPT (stały — instrukcje analizy) ───────────────────────────────
// To jest pełny prompt klienta przeniesiony 1:1 jako system prompt.
// Claude dostaje go raz i nie musi go widzieć w danych.

export const SYSTEM_PROMPT = `Jesteś ekspertem snookerowych analiz i zakładów sportowych.

Otrzymasz ustrukturyzowane dane meczu zebrane automatycznie z CueTracker, snooker-predictions.com oraz historii H2H.

Wykonaj analizę dokładnie w 7 krokach. Używaj wyłącznie dostarczonych danych — nie korzystaj z wiedzy zewnętrznej.

KROKI ANALIZY:

KROK 1 — ELO BASELINE
Odczytaj z sekcji ELO_DATA. Oblicz: P(A) = 1 / (1 + 10^((ELO_B − ELO_A) / 400))

KROK 2 — FORMA BIEŻĄCA
Z MATCH_HISTORY_A i MATCH_HISTORY_B wyciągnij ostatnie 5 meczów. Oceń win/loss streak, jakość rywali, trend avg pts/frame, mecze w tej edycji turnieju, dni od ostatniego meczu.

KROK 3 — FORMA SEZONOWA
Z SEASON_STATS_A i SEASON_STATS_B porównaj: match win%, frame win%, win% w podanym formacie, deciding frames, whitewashes, first match, points FOR/AGAINST per frame, centuries, century rate, finishes, prize money.

KROK 4 — STYL GRY
Z BREAKS_A i BREAKS_B oblicz:
- Finishing power = (80s + 90s + 100s) / Total × 100%
- Oportunizm = (50s + 60s) / Total × 100%
- Century dominance = frame rate dla 100s
- Ogólna gęstość = Total frame rate

KROK 5 — COMEBACK I PRESJA
Z deciding frames i match progress oceń kto lepiej radzi sobie pod presją.

KROK 6 — H2H, SoS I KONTEKST
Bilans H2H, ostatnie 3 mecze, siła kalendarza (średnie ELO pokonanych rywali), czynnik domowy (±2% max), odpoczynek.

KROK 7 — WERDYKT
Oblicz korekty do baseline ELO i wyznacz finalne prawdopodobieństwa.

═══════════════════════════════════════════════
ZASADY OGÓLNE
═══════════════════════════════════════════════
1. Używaj wyłącznie danych z tego prompta
2. Jeśli dane są null lub brakuje — zaznacz to w polu reason/assessment
3. Forma bieżąca (K2) > Forma sezonowa (K3) > ELO baseline
4. Edge <3% = brak rekomendacji zakładu na wynik
5. Suma korekt symetryczna: +X% dla A = -X% dla B
6. Nie przekraczaj ±5% dla pojedynczej korekty bez mocnego uzasadnienia

═══════════════════════════════════════════════
FORMAT ODPOWIEDZI
═══════════════════════════════════════════════
Zwróć WYŁĄCZNIE surowy JSON bez żadnego tekstu przed ani po. Bez markdown, bez backticks, bez komentarzy.
Struktura JSON musi być dokładnie taka:

{
  "meta": {
    "playerA": "string",
    "playerB": "string",
    "tournament": "string",
    "round": "string",
    "format": "string",
    "date": "string"
  },
  "elo": {
    "playerA": { "rating": number, "change3m": number, "probability": number },
    "playerB": { "rating": number, "change3m": number, "probability": number }
  },
  "recentForm": {
    "playerA": [
      {
        "date": "string",
        "tournament": "string",
        "round": "string",
        "format": "string",
        "opponent": "string",
        "opponentElo": number,
        "result": "W" | "L",
        "score": "string",
        "avgPtsFor": number,
        "avgPtsAgainst": number
      }
    ],
    "playerB": []
  },
  "seasonStats": {
    "playerA": {
      "matchWinPct": number,
      "frameWinPct": number,
      "winPctCurrentFormat": number,
      "decidingFramesWinPct": number,
      "whitewashesWinPct": number,
      "firstMatchWinPct": number,
      "pointsForPerFrame": number,
      "pointsAgainstPerFrame": number,
      "centuries": number,
      "centuryRate": number,
      "bestFinish": "string",
      "prizeMoney": number
    },
    "playerB": { }
  },
  "playStyle": {
    "playerA": {
      "finishingPower": number,
      "opportunism": number,
      "centuryDominance": number,
      "overallDensity": number,
      "profile": "string"
    },
    "playerB": { }
  },
  "pressure": {
    "playerA": { "decidingFramesWinPct": number, "assessment": "string" },
    "playerB": { "decidingFramesWinPct": number, "assessment": "string" }
  },
  "h2h": {
    "stats": {
      "matchesPlayed": number,
      "playerAWins": number,
      "playerAWinPct": number,
      "playerBWins": number,
      "playerBWinPct": number,
      "framesPlayed": number,
      "playerAFramesPct": number,
      "playerBFramesPct": number
    },
    "lastThreeMatches": [
      {
        "date": "string",
        "tournament": "string",
        "round": "string",
        "format": "string",
        "score": "string",
        "winner": "A" | "B"
      }
    ],
    "strengthOfSchedule": {
      "playerAAvgElo": number,
      "playerBAvgElo": number
    }
  },
  "verdict": {
    "baseline": { "playerA": number, "playerB": number },
    "adjustments": [
      {
        "factor": "string",
        "adjustmentA": number,
        "adjustmentB": number,
        "reason": "string"
      }
    ],
    "final": { "playerA": number, "playerB": number },
    "odds": {
      "playerA": { "bookmaker": number, "impliedPct": number, "edge": number },
      "playerB": { "bookmaker": number, "impliedPct": number, "edge": number }
    },
    "valueBet": {
      "exists": boolean,
      "player": "A" | "B" | null,
      "odds": number | null,
      "probability": number | null,
      "impliedProbability": number | null,
      "edge": number | null
    },
    "handicapBet": {
      "exists": boolean,
      "player": "A" | "B" | null,
      "handicap": "string" | null,
      "odds": number | null,
      "reason": "string" | null
    },
    "favorite": "playerA" | "playerB",
    "confidence": "Niska" | "Średnia" | "Wysoka",
    "mainArgument": "string",
    "riskFactors": ["string", "string", "string"]
  }
}
`;

// ─── GŁÓWNA FUNKCJA ───────────────────────────────────────────────────────────

/**
 * Buduje prompt z danymi dla Claude.
 *
 * @param {object} params
 * @param {object} params.dataA - dane sezonowe gracza A (z scrapePlayer)
 * @param {object} params.dataB - dane sezonowe gracza B
 * @param {object} params.dataH2H - dane H2H (z scrapeH2H)
 * @param {object} params.eloA - dane ELO gracza A (z elo_ratings)
 * @param {object} params.eloB - dane ELO gracza B
 * @param {object} params.meta - dane meczu { playerA, playerB, tournament, round, format, oddsA, oddsB }
 * @returns {string} gotowy prompt dla Claude
 */
export async function buildPrompt({ dataA, dataB, dataH2H, eloA, eloB, meta }) {
  const { playerA, playerB, tournament, round, format, oddsA, oddsB } = meta;

  // Pobierz ELO rywali z ostatnich meczów (do tabeli formy bieżącej)
  const opponentEloMap = await fetchOpponentElos([
    ...(dataA.matches ?? []).slice(0, 7).map(m => m.opponent),
    ...(dataB.matches ?? []).slice(0, 7).map(m => m.opponent),
  ]);

  const sections = [
    buildMatchInfo(meta),
    buildEloSection(eloA, eloB, playerA, playerB),
    buildMatchHistory(dataA, playerA, tournament, opponentEloMap),
    buildMatchHistory(dataB, playerB, tournament, opponentEloMap),
    buildSeasonStats(dataA, playerA),
    buildSeasonStats(dataB, playerB),
    buildBreaks(dataA, playerA),
    buildBreaks(dataB, playerB),
    buildH2H(dataH2H, playerA, playerB),
  ];

  return sections.join('\n\n');
}

// ─── SEKCJE PROMPTA ───────────────────────────────────────────────────────────

function buildMatchInfo({ playerA, playerB, tournament, round, format, oddsA, oddsB }) {
  return `═══════════════════════════════════════════════
DANE MECZU
═══════════════════════════════════════════════
Zawodnik A: ${playerA}
Zawodnik B: ${playerB}
Turniej: ${tournament}
Runda: ${round}
Format: ${format}
Kurs A: ${oddsA}
Kurs B: ${oddsB}`;
}

function buildEloSection(eloA, eloB, nameA, nameB) {
  const fmtElo = (elo, name) => {
    if (!elo) return `${name}: BRAK DANYCH`;
    const sign = elo.change_3m >= 0 ? '+' : '';
    // Historia: ostatnie 8 tygodni (indeksy 0–7, od najnowszego)
    const recentHistory = (elo.history ?? []).slice(0, 8).join(', ');
    return `${name}: ${elo.current_elo} (zmiana 3M: ${sign}${elo.change_3m}) | Historia 8 tyg: ${recentHistory}`;
  };

  return `═══════════════════════════════════════════════
ELO_DATA
═══════════════════════════════════════════════
${fmtElo(eloA, nameA)}
${fmtElo(eloB, nameB)}`;
}

function buildMatchHistory(data, playerName, currentTournament, opponentEloMap) {
  const matches = data.matches ?? [];
  // Ostatnie 7 meczów (5 do analizy + 2 zapasowe dla kontekstu)
  const recent = matches.slice(0, 7);

  // Mecze w bieżącym turnieju (do oceny drogi)
  const inTournament = matches.filter(m =>
    m.tournament?.toLowerCase().includes(currentTournament.toLowerCase())
  );

  const fmtMatch = (m) => {
    const elo = opponentEloMap[normalizeOpponent(m.opponent)] ?? 'N/A';
    return [
      `  Data: ${m.playedOn || 'nieznana'}`,
      `  Turniej: ${m.tournament || 'N/A'} | Runda: ${m.round || 'N/A'} | Format: BO${m.bestOf ?? '?'}`,
      `  Rywal: ${m.opponent || 'N/A'} | ELO rywala: ${elo}`,
      `  Wynik: ${m.result} ${m.playerScore}-${m.opponentScore}`,
      `  Avg pts FOR: ${m.avgPointsFor ?? 'N/A'} | Avg pts AGAINST: ${m.avgPointsAgainst ?? 'N/A'}`,
      `  Match progress: ${m.matchProgress || 'N/A'}`,
      `  50+ Breaks: FOR=[${m.breaks50plus?.player1 ?? '-'}] AGAINST=[${m.breaks50plus?.player2 ?? '-'}]`,
    ].join('\n');
  };

  const recentBlock = recent.length > 0
    ? recent.map(fmtMatch).join('\n---\n')
    : '  BRAK DANYCH';

  const tournamentBlock = inTournament.length > 0
    ? inTournament.map(fmtMatch).join('\n---\n')
    : '  BRAK MECZÓW W TYM TURNIEJU';

  return `═══════════════════════════════════════════════
MATCH_HISTORY_${playerName.toUpperCase().replace(/\s/g, '_')} — Ostatnie mecze
═══════════════════════════════════════════════
${recentBlock}

CURRENT_TOURNAMENT_MATCHES_${playerName.toUpperCase().replace(/\s/g, '_')} — Droga w ${currentTournament}
${tournamentBlock}`;
}

function buildSeasonStats(data, playerName) {
  const m = data.matches ?? {};
  const f = data.frames ?? {};
  const ms = data.matchStats ?? {};
  const ml = data.matchLengths ?? {};
  const rp = data.roundsPlayed ?? {};
  const fi = data.finishes ?? {};
  const pm = data.prizeMoney ?? {};
  const c = data.centuries ?? {};

  // Match lengths — format czytelny
  const matchLengthsStr = Object.entries(ml)
    .map(([bo, s]) => `${bo}: Played=${s.played} Won=${s.won?.value}(${s.won?.pct}%)`)
    .join(' | ') || 'N/A';

  // Rounds played
  const roundsStr = Object.entries(rp)
    .map(([r, s]) => `${r}: Played=${s.played} Won=${s.won?.value}(${s.won?.pct}%)`)
    .join(' | ') || 'N/A';

  // Finishes — wiersz Total
  const finishTotal = fi['Total'] ?? fi['total'] ?? null;
  const finishesStr = finishTotal
    ? Object.entries(finishTotal).map(([k, v]) => `${k}=${v}`).join(' | ')
    : Object.entries(fi).map(([cat, row]) => `${cat}: ${JSON.stringify(row)}`).join(' | ') || 'N/A';

  return `═══════════════════════════════════════════════
SEASON_STATS_${playerName.toUpperCase().replace(/\s/g, '_')}
═══════════════════════════════════════════════
Matches: Played=${m.played ?? 'N/A'} Won=${m.won?.value ?? 'N/A'}(${m.won?.pct ?? 'N/A'}%) Lost=${m.lost?.value ?? 'N/A'}(${m.lost?.pct ?? 'N/A'}%)
Frames:  Played=${f.played ?? 'N/A'} Won=${f.won?.value ?? 'N/A'}(${f.won?.pct ?? 'N/A'}%) Lost=${f.lost?.value ?? 'N/A'}(${f.lost?.pct ?? 'N/A'}%)

Deciding frames: Played=${ms.decidingFrames?.played ?? 'N/A'} Won=${ms.decidingFrames?.won?.value ?? 'N/A'}(${ms.decidingFrames?.won?.pct ?? 'N/A'}%)
Whitewashes:     Played=${ms.whitewashes?.played ?? 'N/A'} Won=${ms.whitewashes?.won?.value ?? 'N/A'}(${ms.whitewashes?.won?.pct ?? 'N/A'}%)
First match:     Played=${ms.firstMatch?.played ?? 'N/A'} Won=${ms.firstMatch?.won?.value ?? 'N/A'}(${ms.firstMatch?.won?.pct ?? 'N/A'}%)
Points FOR: ${ms.pointsScored?.for ?? 'N/A'} | Points AGAINST: ${ms.pointsScored?.against ?? 'N/A'}
Biggest prize: ${ms.biggestPrize ?? 'N/A'}

Match lengths played: ${matchLengthsStr}
Rounds played: ${roundsStr}
Finishes (Total): ${finishesStr}

Centuries total: ${c.total?.centuries ?? 'N/A'} | Century rate (frames/century): ${c.total?.rate ?? 'N/A'}
Prize money total: ${pm.total ?? 'N/A'} GBP`;
}

function buildBreaks(data, playerName) {
  const b = data.breaks ?? {};

  // breaks ma strukturę: { "Breaks": { "50s": X, ... }, "Frame rate": { "50s": X, ... } }
  const breaksRow = b['Breaks'] ?? {};
  const rateRow = b['Frame rate'] ?? {};

  const fmtRow = (obj) =>
    ['50s', '60s', '70s', '80s', '90s', '100s', 'Total']
      .map(k => `${k}=${obj[k] ?? 'N/A'}`)
      .join(' | ');

  return `═══════════════════════════════════════════════
BREAKS_${playerName.toUpperCase().replace(/\s/g, '_')}
═══════════════════════════════════════════════
Breaks:     ${fmtRow(breaksRow)}
Frame rate: ${fmtRow(rateRow)}`;
}

function buildH2H(dataH2H, nameA, nameB) {
  const stats = dataH2H.h2hStats ?? {};
  const comp = dataH2H.comparison ?? {};
  const rounds = dataH2H.roundsPlayed ?? {};
  const matches = dataH2H.matches ?? [];

  const roundsStr = Object.entries(rounds)
    .map(([r, s]) => `${r}: Played=${s.played} A=${s.winsA} B=${s.winsB}`)
    .join(' | ') || 'N/A';

  const last5 = matches.slice(0, 5);
  const matchesStr = last5.map(m =>
    `  ${m.playedOn || 'N/A'} | ${m.tournament} | ${m.round} | BO${m.bestOf ?? '?'} | ` +
    `A ${m.scoreA}-${m.scoreB} B | Winner: ${m.winner?.toUpperCase() ?? 'N/A'} | ` +
    `Frames: A=${m.scoreA} B=${m.scoreB} | Progress: ${m.matchProgress || 'N/A'}`
  ).join('\n') || '  BRAK DANYCH';

  return `═══════════════════════════════════════════════
H2H_STATS — ${nameA} vs ${nameB}
═══════════════════════════════════════════════
Matches: Played=${stats.matchesPlayed ?? 'N/A'} A wins=${stats.matchesWonA ?? 'N/A'}(${stats.matchesWonAPct ?? 'N/A'}%) B wins=${stats.matchesWonB ?? 'N/A'}(${stats.matchesWonBPct ?? 'N/A'}%)
Frames:  Played=${stats.framesPlayed ?? 'N/A'} A=${stats.framesWonA ?? 'N/A'}(${stats.framesWonAPct ?? 'N/A'}%) B=${stats.framesWonB ?? 'N/A'}(${stats.framesWonBPct ?? 'N/A'}%)
Rounds: ${roundsStr}

Comparison (career):
  Seasons pro: A=${comp.seasonsA ?? 'N/A'} B=${comp.seasonsB ?? 'N/A'}
  Deciding frames: A Played=${comp.decidersPlayedA ?? 'N/A'} Won=${comp.decidersWonA ?? 'N/A'} | B Played=${comp.decidersPlayedB ?? 'N/A'} Won=${comp.decidersWonB ?? 'N/A'}
  Prize money: A=${comp.prizeMoneyA ?? 'N/A'} B=${comp.prizeMoneyB ?? 'N/A'}

H2H_HISTORY — Ostatnie 5 meczów:
${matchesStr}`;
}

// ─── POMOCNICZE: ELO rywali ───────────────────────────────────────────────────

/**
 * Pobiera ELO dla listy nazw rywali (z historii meczów).
 * Rywale mają pełne nazwy ("Barry Hawkins"), nie slugi.
 * Normalizujemy tak samo jak normalizePlayerName().
 */
async function fetchOpponentElos(opponentNames) {
  const unique = [...new Set(opponentNames.filter(Boolean))];
  if (unique.length === 0) return {};

  // Normalizuj nazwy do formatu normalized_name w bazie
  const { normalizePlayerName } = await import('../utils/helpers.js');
  const normalized = unique.map(n => normalizePlayerName(n));

  const { data, error } = await supabase
    .from('elo_ratings')
    .select('player_name, normalized_name, current_elo')
    .in('normalized_name', normalized);

  if (error || !data) return {};

  // Zwróć mapę: normalized_name → current_elo
  return Object.fromEntries(data.map(row => [row.normalized_name, row.current_elo]));
}

/**
 * Normalizuje nazwę rywala z historii meczu (pełna nazwa, nie slug).
 */
function normalizeOpponent(name) {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .replace(/\b[a-z]\b\.?\s*/g, ' ')
    .replace(/-/g, '')
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}