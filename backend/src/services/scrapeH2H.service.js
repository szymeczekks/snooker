import * as cheerio from 'cheerio';

const BASE_URL = 'https://cuetracker.net';

function clean(str) {
  if (!str) return '';
  return str.replace(/\s+/g, ' ').trim();
}

export async function scrapeH2H(slugA, slugB) {
  const url = `${BASE_URL}/head-to-head/${slugA}/${slugB}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    }
  });

  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  // ─── CZĘŚĆ 1: COMPARISON TABLE ────────────────────────────────────────────
  const comparison = {};
  const compTable = $('h3.card-title').filter((_, el) => clean($(el).text()) === 'Comparison')
    .closest('.widget').find('tbody tr');

  compTable.each((_, row) => {
    const cells = $(row).find('td');
    const label = clean(cells.eq(2).text());
    if (!label) return;

    if (label === 'Seasons as Professional') {
      comparison.seasonsA = clean(cells.eq(1).text());
      comparison.seasonsB = clean(cells.eq(3).text());
    } else if (label === 'Matches Played | Won') {
      comparison.matchesPlayedA = clean(cells.eq(0).text());
      comparison.matchesWonA = clean(cells.eq(1).text());
      comparison.matchesPlayedB = clean(cells.eq(3).text());
      comparison.matchesWonB = clean(cells.eq(4).text());
    } else if (label === 'Matches Lost | Drawn') {
      comparison.matchesLostA = clean(cells.eq(0).text());
      comparison.matchesDrawnA = clean(cells.eq(1).text());
      comparison.matchesLostB = clean(cells.eq(3).text());
      comparison.matchesDrawnB = clean(cells.eq(4).text());
    } else if (label === 'Frames Played | Won') {
      comparison.framesPlayedA = clean(cells.eq(0).text());
      comparison.framesWonA = clean(cells.eq(1).text());
      comparison.framesPlayedB = clean(cells.eq(3).text());
      comparison.framesWonB = clean(cells.eq(4).text());
    } else if (label === 'Centuries Made | Rate') {
      comparison.centuriesA = clean(cells.eq(0).text());
      comparison.centuryRateA = clean(cells.eq(1).text());
      comparison.centuriesB = clean(cells.eq(3).text());
      comparison.centuryRateB = clean(cells.eq(4).text());
    } else if (label === 'Maximums made') {
      comparison.maximumsA = clean(cells.eq(1).text());
      comparison.maximumsB = clean(cells.eq(3).text());
    } else if (label === 'Deciders Played | Won') {
      comparison.decidersPlayedA = clean(cells.eq(0).text());
      comparison.decidersWonA = clean(cells.eq(1).text());
      comparison.decidersPlayedB = clean(cells.eq(3).text());
      comparison.decidersWonB = clean(cells.eq(4).text());
    } else if (label === 'Whitewashes Played | Won') {
      comparison.whitewashesPlayedA = clean(cells.eq(0).text());
      comparison.whitewashesWonA = clean(cells.eq(1).text());
      comparison.whitewashesPlayedB = clean(cells.eq(3).text());
      comparison.whitewashesWonB = clean(cells.eq(4).text());
    } else if (label === 'Prize Money') {
      comparison.prizeMoneyA = clean(cells.eq(1).text());
      comparison.prizeMoneyB = clean(cells.eq(3).text());
    }
  });

  // ─── CZĘŚĆ 2: H2H STATS ───────────────────────────────────────────────────
  // NAPRAWKA: Chart.js może używać cudzysłowów podwójnych LUB pojedynczych.
  // Szukamy też alternatywnej struktury — dane mogą być w canvas data-attributes
  // lub w osobnych zmiennych JS.
  const h2hStats = {};

  const allScripts = $('script').map((_, el) => $(el).html() || '').get().join('\n');

  // Regex obsługuje: id='matches' lub id="matches", różne białe znaki
  const matchDataMatch = allScripts.match(
    /id\s*[=:]\s*['"]matches['"]\s*[\s\S]{0,300}?data\s*:\s*\[\s*(\d+)\s*,\s*(\d+)\s*,?\s*(\d*)\s*\]/
  );

  if (matchDataMatch) {
    h2hStats.matchesWonA = parseInt(matchDataMatch[1]);
    h2hStats.matchesWonB = parseInt(matchDataMatch[2]);
    h2hStats.matchesDrawn = matchDataMatch[3] ? parseInt(matchDataMatch[3]) : 0;
  } else {
    // Fallback: spróbuj wyciągnąć dane z canvas lub tabel na stronie
    console.warn('[H2H] Nie znaleziono danych meczów w Chart.js — próba fallback z HTML');

    // Szukamy sekcji ze statystykami H2H w tabelach
    $('table').each((_, table) => {
      const text = $(table).text();
      if (text.includes('Matches') && text.includes('Won') && text.includes('Lost')) {
        $(table).find('tbody tr').each((_, row) => {
          const cells = $(row).find('td');
          const label = clean(cells.eq(0).text());
          if (label === 'Matches') {
            const winsA = parseInt(cells.eq(1).text()) || 0;
            const winsB = parseInt(cells.eq(2).text()) || 0;
            if (winsA || winsB) {
              h2hStats.matchesWonA = winsA;
              h2hStats.matchesWonB = winsB;
              h2hStats.matchesDrawn = 0;
            }
          }
        });
      }
    });
  }

  // Oblicz sumy i procenty jeśli mamy dane
  if (h2hStats.matchesWonA !== undefined) {
    h2hStats.matchesPlayed = (h2hStats.matchesWonA || 0) + (h2hStats.matchesWonB || 0) + (h2hStats.matchesDrawn || 0);
    h2hStats.matchesWonAPct = h2hStats.matchesPlayed > 0
      ? Math.round((h2hStats.matchesWonA / h2hStats.matchesPlayed) * 10000) / 100 : 0;
    h2hStats.matchesWonBPct = h2hStats.matchesPlayed > 0
      ? Math.round((h2hStats.matchesWonB / h2hStats.matchesPlayed) * 10000) / 100 : 0;
  }

  // Frames
  const frameDataMatch = allScripts.match(
    /id\s*[=:]\s*['"]frames['"]\s*[\s\S]{0,300}?data\s*:\s*\[\s*(\d+)\s*,\s*(\d+)\s*\]/
  );

  if (frameDataMatch) {
    h2hStats.framesWonA = parseInt(frameDataMatch[1]);
    h2hStats.framesWonB = parseInt(frameDataMatch[2]);
  } else {
    console.warn('[H2H] Nie znaleziono danych framów w Chart.js — próba fallback');
    // Fallback: policz z historii meczów
    // (wypełniamy po parsowaniu matches poniżej)
  }

  if (h2hStats.framesWonA !== undefined) {
    h2hStats.framesPlayed = (h2hStats.framesWonA || 0) + (h2hStats.framesWonB || 0);
    h2hStats.framesWonAPct = h2hStats.framesPlayed > 0
      ? Math.round((h2hStats.framesWonA / h2hStats.framesPlayed) * 10000) / 100 : 0;
    h2hStats.framesWonBPct = h2hStats.framesPlayed > 0
      ? Math.round((h2hStats.framesWonB / h2hStats.framesPlayed) * 10000) / 100 : 0;
  }

  // ─── CZĘŚĆ 3: ROUNDS PLAYED TABLE ────────────────────────────────────────
  const roundsPlayed = {};
  $('h6').filter((_, el) => clean($(el).text()) === 'Rounds Played').next('table').find('tbody tr').each((_, row) => {
    const cells = $(row).find('td');
    const round = clean(cells.eq(0).text());
    if (round) {
      roundsPlayed[round] = {
        played: parseInt(cells.eq(1).text()) || 0,
        winsA: parseInt(cells.eq(2).text()) || 0,
        winsB: parseInt(cells.eq(3).text()) || 0,
      };
    }
  });

  // ─── CZĘŚĆ 4: MATCH HISTORY ───────────────────────────────────────────────
  const matches = [];
  let currentTournament = '';
  let currentCategory = '';

  const matchesContainer = $('h6').filter((_, el) => clean($(el).text()) === 'Past Matches').parent();

  matchesContainer.children().each((_, el) => {
    const tag = el.tagName.toLowerCase();

    if (tag === 'p') {
      currentTournament = clean($(el).find('a').first().text());
      currentCategory = clean($(el).find('.small').text());
      return;
    }

    if (!$(el).hasClass('match')) return;

    const matchEl = $(el);
    const round = clean(matchEl.find('.round_name h5').text());
    const bestOfText = clean(matchEl.find('.best_of').text());
    const bestOf = parseInt(bestOfText.replace(/[()]/g, '')) || null;

    const player1Name = clean(matchEl.find('.player_1_name').text());
    const player2Name = clean(matchEl.find('.player_2_name').text());
    const score1 = clean(matchEl.find('.player_1_score').text());
    const score2 = clean(matchEl.find('.player_2_score').text());

    const p1IsA = player1Name.toLowerCase().includes(slugA.split('-')[0]);
    const s1 = parseInt(score1);
    const s2 = parseInt(score2);
    let winner = 'draw';
    if (s1 > s2) winner = p1IsA ? 'a' : 'b';
    else if (s2 > s1) winner = p1IsA ? 'b' : 'a';

    const scoreA = p1IsA ? s1 : s2;
    const scoreB = p1IsA ? s2 : s1;

    const playedOn = clean(matchEl.find('.played_on').text());
    const frameScores = clean(matchEl.find('.frame_scores').text());

    const matchProgress = clean(matchEl.find('.col-12').filter((_, c) => {
      const text = $(c).text();
      return /^\d+-\d+,/.test(text.trim()) || /^\d+-\d+$/.test(text.trim());
    }).first().text());

    const pointsRows = matchEl.find('.row').filter((_, r) => $(r).find('.matchPropertyAlign').text().trim() === 'Points Scored');
    const pointCols = pointsRows.find('.col-4');
    const pointsP1 = clean(pointCols.eq(0).text());
    const pointsP2 = clean(pointCols.eq(1).text());
    const pointsA = p1IsA ? pointsP1 : pointsP2;
    const pointsB = p1IsA ? pointsP2 : pointsP1;

    const avgRows = matchEl.find('.row').filter((_, r) => $(r).find('.matchPropertyAlign').text().trim() === 'Avg. points/frame');
    const avgCols = avgRows.find('.col-4');
    const avgP1 = clean(avgCols.eq(0).text());
    const avgP2 = clean(avgCols.eq(1).text());
    const avgPointsA = p1IsA ? avgP1 : avgP2;
    const avgPointsB = p1IsA ? avgP2 : avgP1;

    const breaksRows = matchEl.find('.row').filter((_, r) => $(r).find('.matchPropertyAlign').text().trim() === '50+ Breaks');
    const breakCols = breaksRows.find('.col-4');
    const breaksP1 = clean(breakCols.eq(0).text());
    const breaksP2 = clean(breakCols.eq(1).text());
    const breaksA = p1IsA ? breaksP1 : breaksP2;
    const breaksB = p1IsA ? breaksP2 : breaksP1;

    const breaksTable = {};
    matchEl.find('.table_tight tr').each((i, row) => {
      if (i === 0) return;
      const cells = $(row).find('td');
      const playerName = clean(cells.eq(0).text());
      if (!playerName) return;
      const isA = playerName.toLowerCase().includes(slugA.split('-')[0]);
      const key = isA ? 'a' : 'b';
      breaksTable[key] = {
        '50s': clean(cells.eq(1).text()).replace('-', '0'),
        '60s': clean(cells.eq(2).text()).replace('-', '0'),
        '70s': clean(cells.eq(3).text()).replace('-', '0'),
        '80s': clean(cells.eq(4).text()).replace('-', '0'),
        '90s': clean(cells.eq(5).text()).replace('-', '0'),
        '100s': clean(cells.eq(6).text()).replace('-', '0'),
        total: clean(cells.eq(7).text()).replace('-', '0'),
      };
    });

    matches.push({
      tournament: currentTournament,
      category: currentCategory,
      round,
      bestOf,
      player1: player1Name,
      player2: player2Name,
      scoreA,
      scoreB,
      winner,
      playedOn,
      frameScores,
      matchProgress,
      pointsA,
      pointsB,
      avgPointsA: parseFloat(avgPointsA) || null,
      avgPointsB: parseFloat(avgPointsB) || null,
      breaks50plusA: breaksA,
      breaks50plusB: breaksB,
      breaksTable,
    });
  });

  // ─── FALLBACK dla h2hStats — oblicz z meczów jeśli Chart.js nie zadziałał ──
  if (h2hStats.matchesWonA === undefined && matches.length > 0) {
    console.warn('[H2H] Obliczam h2hStats z historii meczów (fallback)');
    let winsA = 0, winsB = 0, draws = 0, framesA = 0, framesB = 0;
    matches.forEach(m => {
      if (m.winner === 'a') winsA++;
      else if (m.winner === 'b') winsB++;
      else draws++;
      framesA += m.scoreA || 0;
      framesB += m.scoreB || 0;
    });
    const total = winsA + winsB + draws;
    const totalFrames = framesA + framesB;
    h2hStats.matchesWonA = winsA;
    h2hStats.matchesWonB = winsB;
    h2hStats.matchesDrawn = draws;
    h2hStats.matchesPlayed = total;
    h2hStats.matchesWonAPct = total > 0 ? Math.round(winsA / total * 10000) / 100 : 0;
    h2hStats.matchesWonBPct = total > 0 ? Math.round(winsB / total * 10000) / 100 : 0;
    h2hStats.framesWonA = framesA;
    h2hStats.framesWonB = framesB;
    h2hStats.framesPlayed = totalFrames;
    h2hStats.framesWonAPct = totalFrames > 0 ? Math.round(framesA / totalFrames * 10000) / 100 : 0;
    h2hStats.framesWonBPct = totalFrames > 0 ? Math.round(framesB / totalFrames * 10000) / 100 : 0;
  }

  return {
    slugA,
    slugB,
    scrapedAt: new Date().toISOString(),
    comparison,
    h2hStats,
    roundsPlayed,
    matches,
  };
}