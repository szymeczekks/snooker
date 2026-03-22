import { writeFile, appendFile, mkdir, access } from 'fs/promises';
import { join } from 'path';

const LOGS_DIR = './logs';
const CSV_PATH = join(LOGS_DIR, 'analyses.csv');

const CSV_HEADER = 'date;playerA;playerB;tournament;round;format;oddsA;oddsB;recommended;bet_player;bet_odds;model_probability;true_implied;edge;confidence;reason;actual_winner\n';

async function ensureLogsDir() {
  await mkdir(LOGS_DIR, { recursive: true });
}

async function ensureCsvHeader() {
  try {
    await access(CSV_PATH);
  } catch {
    await writeFile(CSV_PATH, CSV_HEADER, 'utf8');
  }
}

function csvEscape(val) {
  const str = String(val ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

export async function logAnalysis({ playerA, playerB, tournament, prompt, result }) {
  await ensureLogsDir();

  const ts = timestamp();
  const label = `${playerA}_vs_${playerB}_${tournament}`.replace(/\s+/g, '_').toLowerCase();
  const filename = `${ts}_${label}`;

  await writeFile(
    join(LOGS_DIR, `${filename}_prompt.json`),
    prompt,
    'utf8'
  );

  await writeFile(
    join(LOGS_DIR, `${filename}_result.json`),
    JSON.stringify(result, null, 2),
    'utf8'
  );

  console.log(`📁 Logi zapisane: logs/${filename}_prompt.json + _result.json`);

  await logToCsv(result);
}

async function logToCsv(result) {
  await ensureCsvHeader();

  const meta = result?.meta ?? {};
  const verdict = result?.verdict ?? {};
  const vb = verdict.value_bet ?? {};

  const row = [
    new Date().toISOString(),
    meta.playerA,
    meta.playerB,
    meta.tournament,
    meta.round,
    meta.format,
    verdict.odds_A,
    verdict.odds_B,
    vb.recommended ?? false,
    vb.player,
    vb.odds,
    vb.model_probability,
    vb.true_implied,
    vb.edge,
    verdict.confidence,
    vb.reason,
    '',
  ].map(csvEscape).join(';');

  await appendFile(CSV_PATH, row + '\n', 'utf8');
  console.log(`📊 CSV: dopisano wiersz do ${CSV_PATH}`);
}

// ─── MISSING DATA LOG ─────────────────────────────────────────────────────────

export async function logMissingData({ slugA, slugB, tournament, data }) {
  await writeFile(
    join(LOGS_DIR, 'test.json'),
    JSON.stringify(data, null, 2),
    'utf8'
  );
  const { dataA, dataB, historicalA, historicalB, careerA, careerB, venueA, venueB, dataH2H, eloA, eloB } = data;

  const issues = [
    ...checkPlayer(slugA, 'A', dataA),
    ...checkPlayer(slugB, 'B', dataB),
    ...checkHistorical(slugA, 'A', historicalA),
    ...checkHistorical(slugB, 'B', historicalB),
    ...checkCareer(slugA, 'A', careerA),
    ...checkCareer(slugB, 'B', careerB),
    ...checkVenue(slugA, 'A', venueA),
    ...checkVenue(slugB, 'B', venueB),
    ...checkH2H(dataH2H),
    ...checkElo(slugA, 'A', eloA),
    ...checkElo(slugB, 'B', eloB),
  ];

  if (issues.length === 0) {
    console.log('✅ Wszystkie dane kompletne — brak braków');
    return;
  }

  console.warn(`⚠️  Wykryto ${issues.length} braków danych:`);
  issues.forEach(i => console.warn(`   - [${i.source}] ${i.player ?? ''}: ${i.field} — ${i.reason}`));

  await ensureLogsDir();
  const ts = timestamp();
  const label = `${slugA}_vs_${slugB}_${tournament}`.replace(/\s+/g, '_').toLowerCase();
  const filename = `${ts}_${label}_missing.json`;

  await writeFile(
    join(LOGS_DIR, filename),
    JSON.stringify({ timestamp: new Date().toISOString(), slugA, slugB, tournament, issues }, null, 2),
    'utf8'
  );

  console.log(`📁 Braki danych: logs/${filename}`);
}

// ─── WALIDATORY ───────────────────────────────────────────────────────────────

function checkPlayer(slug, label, data) {
  const issues = [];
  const src = `player_${label}`;

  if (!data) return [{ source: src, player: slug, field: 'season_data', reason: 'brak danych sezonu — cały obiekt null' }];

  if (!data.frames?.played) issues.push({ source: src, player: slug, field: 'frames.played', reason: 'brak framów w sezonie' });
  if (!data.matchRecord?.played) issues.push({ source: src, player: slug, field: 'matchRecord.played', reason: 'brak meczów w sezonie' });

  return issues;
}

function checkHistorical(slug, label, data) {
  const issues = [];
  const src = `historical_${label}`;

  if (!data) return [{ source: src, player: slug, field: 'historical_data', reason: 'brak danych historycznych — cały obiekt null' }];

  const seasons = Object.keys(data);
  if (seasons.length < 4) issues.push({ source: src, player: slug, field: 'seasons_count', reason: `tylko ${seasons.length}/4 sezonów` });

  for (const season of seasons) {
    const sd = data[season];
    if (!sd?.frames?.won?.value) {
      issues.push({ source: src, player: slug, field: `${season}.frames`, reason: 'brak framów w sezonie historycznym' });
    }
  }

  return issues;
}

function checkCareer(slug, label, data) {
  const issues = [];
  const src = `career_${label}`;

  if (!data) return [{ source: src, player: slug, field: 'career_data', reason: 'brak danych kariery — cały obiekt null' }];

  if (data.careerTitles == null) issues.push({ source: src, player: slug, field: 'careerTitles', reason: 'null' });
  if (!data.nationality) issues.push({ source: src, player: slug, field: 'nationality', reason: 'brak narodowości' });
  if (!data.careerFrames?.played) issues.push({ source: src, player: slug, field: 'careerFrames', reason: 'brak framów karierowych' });

  return issues;
}

function checkVenue(slug, label, data) {
  const src = `venue_${label}`;

  if (data === null) return [{ source: src, player: slug, field: 'venue_data', reason: 'brak venue stats (turniej niezmapowany lub brak danych)' }];
  if (data.matchesPlayed < 10) return [{ source: src, player: slug, field: 'venue_matches', reason: `tylko ${data.matchesPlayed} meczów — poniżej progu wiarygodności (10)` }];

  return [];
}

function checkH2H(data) {
  const src = 'h2h';

  if (!data) return [{ source: src, field: 'h2h_data', reason: 'brak danych H2H — cały obiekt null' }];

  const issues = [];
  const total = (data.h2hStats?.matchesWonA ?? 0) + (data.h2hStats?.matchesWonB ?? 0);
  if (total < 3) issues.push({ source: src, field: 'h2h_matches', reason: `tylko ${total} meczów H2H — za mało do analizy` });

  return issues;
}

function checkElo(slug, label, data) {
  const issues = [];
  const src = `elo_${label}`;

  if (!data) return [{ source: src, player: slug, field: 'elo_data', reason: 'brak danych ELO — gracz nie znaleziony w rankingu' }];

  if (data.current_elo == null) issues.push({ source: src, player: slug, field: 'current_elo', reason: 'null' });
  if (data.matches_3m == null) issues.push({ source: src, player: slug, field: 'matches_3m', reason: 'null — brak danych o aktywności' });
  if (!data.history?.length) issues.push({ source: src, player: slug, field: 'history', reason: 'brak historii ELO — nie obliczę momentum/volatility' });

  return issues;
}