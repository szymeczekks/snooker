import * as cheerio from 'cheerio';

const SEASON = '2025-2026';
const BASE_URL = 'https://cuetracker.net';

export async function scrapePlayer(slug, season = SEASON) {
  const url = `${BASE_URL}/players/${slug}/season/${season}?status=professional`;
  console.log(`Scrapuję zawodnika: ${slug}`);

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
    }
  });

  if (!res.ok) throw new Error(`HTTP ${res.status} dla ${url}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  // ─── Pomocnicze funkcje ───────────────────────────────────────────────────

  const clean = (str) => str?.replace(/\s+/g, ' ').trim() ?? null;

  const parseValuePct = (str) => {
    const m = clean(str)?.match(/^(\d+)\s*\(([0-9.]+)%\)/);
    if (!m) return { value: parseInt(str) || 0, pct: null };
    return { value: parseInt(m[1]), pct: parseFloat(m[2]) };
  };

  // ─── HELPER: znajdź tabelę po nagłówku (szuka h6, strong, b, p z danym tekstem) ──
  // Zamiast polegać na konkretnym tagu, szukamy DOWOLNEGO elementu z danym tekstem
  // i bierzemy następną tabelę w obrębie tego samego kontenera lub rodzica.
  // Normalizuje tekst nagłówka: trim, collapse whitespace, usuwa trailing colon
  // "Match lengths played:" → "match lengths played"
  const normalizeHeading = (str) => clean(str)?.replace(/:$/, '').toLowerCase() ?? '';

  function findTableByHeading(searchText) {
    const needle = normalizeHeading(searchText); // szukana fraza, znormalizowana
    let found = null;

    // Próba 1: szukaj h6
    $('h6').each((_, el) => {
      if (normalizeHeading($(el).text()) === needle && !found) {
        found = $(el).nextAll('table').first();
        if (!found.length) found = null;
      }
    });
    if (found) return found;

    // Próba 2: szukaj strong lub b
    $('strong, b').each((_, el) => {
      if (normalizeHeading($(el).text()) === needle && !found) {
        const parent = $(el).closest('p, div, span, td');
        let next = parent.next('table');
        if (!next.length) next = parent.parent().next('table');
        if (!next.length) next = $(el).parent().nextAll('table').first();
        if (next.length) found = next;
      }
    });
    if (found) return found;

    // Próba 3: dowolny element blokowy — używamy startsWith żeby złapać warianty
    $('p, div, span').each((_, el) => {
      if (normalizeHeading($(el).text()).startsWith(needle) && !found) {
        let next = $(el).next('table');
        if (!next.length) next = $(el).nextAll('table').first();
        if (next.length) found = next;
      }
    });

    return found || null;
  }

  // ─── 0. Nazwa gracza ──────────────────────────────────────────────────────
  // Szukamy nagłówka h1 lub tytułu strony – cuetracker wyświetla tam pełne imię
  const name = clean($('h1').first().text()) || clean($('title').text().split('|')[0]);

  // ─── 1. Matches & Frames ─────────────────────────────────────────────────
  const matchesFrames = {};
  const allScripts = $('script').map((_, el) => $(el).html() || '').get().join('\n');

  // Matches z Chart.js: data: ["18",8,"0"] → Won, Lost, Drawn
  const matchChartMatch = allScripts.match(
    /getElementById\(['"]matches['"]\)[\s\S]{0,500}?data\s*:\s*\[\s*["']?(\d+)["']?\s*,\s*["']?(\d+)["']?\s*,?\s*["']?(\d*)["']?\s*\]/
  );

  const mWon = matchChartMatch ? parseInt(matchChartMatch[1]) : 0;
  const mLost = matchChartMatch ? parseInt(matchChartMatch[2]) : 0;
  const mDrawn = matchChartMatch?.[3] ? parseInt(matchChartMatch[3]) : 0;
  const mPlayed = mWon + mLost + mDrawn;

  matchesFrames.matches = {
    played: mPlayed,
    won: { value: mWon, pct: mPlayed > 0 ? Math.round((mWon / mPlayed) * 10000) / 100 : 0 },
    lost: { value: mLost, pct: mPlayed > 0 ? Math.round((mLost / mPlayed) * 10000) / 100 : 0 },
    drawn: { value: mDrawn, pct: mPlayed > 0 ? Math.round((mDrawn / mPlayed) * 10000) / 100 : 0 },
  };

  // Frames z Chart.js: data: ["126",88] → Won, Lost
  const frameChartMatch = allScripts.match(
    /getElementById\(['"]frames['"]\)[\s\S]{0,500}?data\s*:\s*\[\s*["']?(\d+)["']?\s*,\s*["']?(\d+)["']?\s*\]/
  );

  const fWon = frameChartMatch ? parseInt(frameChartMatch[1]) : 0;
  const fLost = frameChartMatch ? parseInt(frameChartMatch[2]) : 0;
  const fPlayed = fWon + fLost;

  matchesFrames.frames = {
    played: fPlayed,
    won: { value: fWon, pct: fPlayed > 0 ? Math.round((fWon / fPlayed) * 10000) / 100 : 0 },
    lost: { value: fLost, pct: fPlayed > 0 ? Math.round((fLost / fPlayed) * 10000) / 100 : 0 },
  };

  // ─── 2. Finishes ─────────────────────────────────────────────────────────
  const finishes = {};
  $('h6').each((_, el) => {
    if ($(el).text().trim() === 'Finishes') {
      const table = $(el).next('table');
      const headers = [];
      table.find('thead th').each((_, th) => headers.push(clean($(th).text())));
      table.find('tbody tr').each((_, tr) => {
        const cells = $(tr).find('td');
        const category = clean($(cells[0]).text());
        const row = {};
        headers.slice(1).forEach((header, i) => {
          row[header] = parseInt(clean($(cells[i + 1]).text())) || 0;
        });
        finishes[category] = row;
      });
    }
  });

  // ─── 3. Match Statistics ─────────────────────────────────────────────────
  const matchStats = {};
  $('h6').each((_, el) => {
    if ($(el).text().trim() === 'Match Statistics') {
      const table = $(el).next('table');
      table.find('tbody tr').each((_, tr) => {
        const cells = $(tr).find('td');
        const label = clean($(cells[0]).text())
          .replace(/\s*About\s*/gi, '')
          .replace(/:$/, '')
          .trim();
        const col1 = clean($(cells[1]).text());
        const col2 = clean($(cells[2]).text());

        if (label.includes('Deciding frames')) {
          const played = col1.match(/Played:\s*(\d+)/)?.[1];
          const won = col2.match(/Won:\s*(\d+)\s*\(([0-9.]+)%\)/);
          matchStats.decidingFrames = {
            played: parseInt(played) || 0,
            won: { value: parseInt(won?.[1]) || 0, pct: parseFloat(won?.[2]) || 0 },
          };
        } else if (label.includes('Whitewashes')) {
          const played = col1.match(/Played:\s*(\d+)/)?.[1];
          const won = col2.match(/Won:\s*(\d+)\s*\(([0-9.]+)%\)/);
          matchStats.whitewashes = {
            played: parseInt(played) || 0,
            won: { value: parseInt(won?.[1]) || 0, pct: parseFloat(won?.[2]) || 0 },
          };
        } else if (label.includes('First match')) {
          const played = col1.match(/Played:\s*(\d+)/)?.[1];
          const won = col2.match(/Won:\s*(\d+)\s*\(([0-9.]+)%\)/);
          matchStats.firstMatch = {
            played: parseInt(played) || 0,
            won: { value: parseInt(won?.[1]) || 0, pct: parseFloat(won?.[2]) || 0 },
          };
        } else if (label.includes('Points scored')) {
          const forPts = col1.match(/For:\s*([\d,]+)/)?.[1]?.replace(/,/g, '');
          const againstPts = col2.match(/Against:\s*([\d,]+)/)?.[1]?.replace(/,/g, '');
          matchStats.pointsScored = {
            for: parseInt(forPts) || 0,
            against: parseInt(againstPts) || 0,
          };
        } else if (label.includes('Average shot time')) {
          const high = col1.match(/High:\s*([0-9.]+)/)?.[1];
          const low = col2.match(/Low:\s*([0-9.]+)/)?.[1];
          matchStats.avgShotTime = {
            high: parseFloat(high) || null,
            low: parseFloat(low) || null,
          };
        } else if (label.includes('Biggest single prize')) {
          matchStats.biggestPrize = clean(`${col1} ${col2}`);
        }
      });
    }
  });

  // ─── Helper: parsuje tabelę BO/Rounds → { key: { played, won: { value, pct } } } ──
  // Struktura HTML: <b><span class="grey">Nagłówek:</span></b><br><table>...</table>
  // Szukamy <b> lub <strong> zawierającego span z szukanym tekstem,
  // następnie bierzemy następną tabelę (rodzeństwo <b>, nie dziecko <span>).
  function parseStatTable(headingText) {
    const result = {};
    const needle = normalizeHeading(headingText);

    $('b, strong').each((_, el) => {
      const elText = normalizeHeading($(el).text());
      // DEBUG — usuń po naprawie
      if (elText.includes('match') || elText.includes('round')) {
        console.log(`[parseStatTable debug] tag=<${el.tagName}> text="${elText}" needle="${needle}" match=${elText === needle}`);
      }
      if (elText !== needle) return;

      // Tabela jest rodzeństwem <b> — idziemy przez nextAll
      const table = $(el).nextAll('table').first();
      if (!table.length) return;

      table.find('tbody tr').each((_, tr) => {
        const cells = $(tr).find('td');
        const key = clean($(cells[0]).text());
        const played = parseInt(clean($(cells[1]).text())) || 0;
        const wonCell = clean($(cells[2]).text());
        const wonMatch = wonCell?.match(/^(\d+)\s*\(([0-9.]+)%\)/);
        if (key) {
          result[key] = {
            played,
            won: {
              value: parseInt(wonMatch?.[1]) || 0,
              pct: parseFloat(wonMatch?.[2]) || 0,
            },
          };
        }
      });
    });

    return result;
  }

  // ─── 4. Match lengths ────────────────────────────────────────────────────
  // Klucze: "17", "11", "9" itd. — prefiks "BO" dodajemy przy odczycie
  const matchLengthsRaw = parseStatTable('Match lengths played:');
  const matchLengths = Object.fromEntries(
    Object.entries(matchLengthsRaw).map(([k, v]) => [`BO${k}`, v])
  );

  // ─── 5. Rounds played ────────────────────────────────────────────────────
  const roundsPlayed = parseStatTable('Rounds played:');

  // ─── DEBUG LOG — pomaga zdiagnozować strukturę gdy dane wciąż puste ──────
  if (Object.keys(matchLengths).length === 0 || Object.keys(roundsPlayed).length === 0) {
    // Wypisz wszystkie nagłówki znalezione na stronie — pomoże zlokalizować właściwy selektor
    const headings = [];
    $('h6, strong, b, p').each((_, el) => {
      const t = clean($(el).text());
      if (t && t.length < 60) headings.push(`<${el.tagName}> "${t}"`);
    });
    console.warn(`[${slug}] Nagłówki znalezione na stronie:`, [...new Set(headings)].join(' | '));
  }

  // ─── 6. Breaks table ─────────────────────────────────────────────────────
  const breaks = {};
  $('h6').each((_, el) => {
    if ($(el).text().trim() === 'Breaks') {
      const table = $(el).nextAll('table').first();
      const headers = [];
      table.find('thead th').each((_, th) => {
        const t = clean($(th).text());
        if (t) headers.push(t);
      });
      table.find('tbody tr').each((_, tr) => {
        const cells = $(tr).find('td');
        const rowLabel = clean($(cells[0]).text());
        const rowData = {};
        headers.forEach((h, i) => {
          const val = clean($(cells[i + 1]).text());
          rowData[h] = val === '-' || !val ? null : parseFloat(val);
        });
        breaks[rowLabel] = rowData;
      });
    }
  });

  // ─── 7. Centuries ────────────────────────────────────────────────────────
  const centuries = { byTournament: [], total: { centuries: 0, rate: null } };
  $('h6').each((_, el) => {
    if ($(el).text().trim() === 'Centuries') {
      const table = $(el).next('table');
      table.find('tbody tr').each((_, tr) => {
        const cells = $(tr).find('td');
        centuries.byTournament.push({
          tournament: clean($(cells[0]).text()),
          centuries: parseInt(clean($(cells[1]).text())) || 0,
          rate: parseInt(clean($(cells[2]).text())) || null,
        });
      });
      const foot = table.find('tfoot tr td');
      centuries.total = {
        centuries: parseInt(clean($(foot[1]).text())) || 0,
        rate: parseInt(clean($(foot[2]).text())) || null,
      };
    }
  });

  // ─── 8. Prize money ──────────────────────────────────────────────────────
  const prizeMoney = { byTournament: [], total: 0 };
  $('h6').each((_, el) => {
    if ($(el).text().trim() === 'Prize money') {
      const table = $(el).next('table');
      table.find('tbody tr').each((_, tr) => {
        const cells = $(tr).find('td');
        prizeMoney.byTournament.push({
          tournament: clean($(cells[0]).text()),
          finish: clean($(cells[1]).text()),
          prize: parseInt(clean($(cells[2]).text()).replace(/[,\s]/g, '')) || 0,
        });
      });
      const foot = table.find('tfoot tr td');
      prizeMoney.total = parseInt(clean($(foot[2]).text()).replace(/[,\s]/g, '')) || 0;
    }
  });

  // ─── 9. Historia meczów ──────────────────────────────────────────────────
  const matches = [];
  $('.match').each((_, matchEl) => {
    const m = $(matchEl);

    const tournament = clean(m.prevAll('h6').first().find('a').first().text());
    const round = clean(m.find('.round_name h5').text());

    const p1Name = clean(m.find('.player_1_name a').text());
    const p2Name = clean(m.find('.player_2_name a').text());
    const p1Score = parseInt(m.find('.player_1_score').text()) || 0;
    const p2Score = parseInt(m.find('.player_2_score').text()) || 0;
    const p1Won = m.find('.player_1_score b').length > 0;

    const bestOfText = clean(m.find('.best_of').text());
    const bestOf = parseInt(bestOfText?.replace(/[()]/g, '')) || null;

    const playedOn = clean(m.find('.played_on').text());
    const frameScores = clean(m.find('.frame_scores').text());

    const matchProgress = clean(
      m.find('.col-md-3.grey').filter((_, el) => $(el).text().includes('Match progress'))
        .next('.col-md-9').text()
    );

    const pointRows = m.find('.col-md-3.grey').filter((_, el) =>
      $(el).text().includes('Points Scored')
    );
    const pointCols = pointRows.next('.col-md-9').find('.col-4');
    const rawPointsP1 = parseInt(clean($(pointCols[0]).text())) || null;
    const rawPointsP2 = parseInt(clean($(pointCols[1]).text())) || null;

    const avgRows = m.find('.col-md-3.grey').filter((_, el) =>
      $(el).text().includes('Avg. points')
    );
    const avgCols = avgRows.next('.col-md-9').find('.col-4');
    const rawAvgP1 = parseFloat(clean($(avgCols[0]).text())) || null;
    const rawAvgP2 = parseFloat(clean($(avgCols[1]).text())) || null;

    const breakRows = m.find('.col-md-3.grey').filter((_, el) =>
      $(el).text().includes('50+ Breaks')
    );
    const breakCols = breakRows.next('.col-md-9').find('.col-4');
    const rawBreaksP1 = clean($(breakCols[0]).text()) || null;
    const rawBreaksP2 = clean($(breakCols[1]).text()) || null;

    const slugName = slug.replace(/-/g, ' ').toLowerCase();
    const p1IsPlayer = p1Name?.toLowerCase().includes(slugName.split(' ')[0]);
    const playerWon = p1IsPlayer ? p1Won : !p1Won;

    matches.push({
      tournament,
      round,
      bestOf,
      opponent: p1IsPlayer ? p2Name : p1Name,
      playerScore: p1IsPlayer ? p1Score : p2Score,
      opponentScore: p1IsPlayer ? p2Score : p1Score,
      result: playerWon ? 'W' : 'L',
      playedOn,
      frameScores,
      matchProgress,
      // Zawsze z perspektywy scrapowanego zawodnika
      pointsFor: p1IsPlayer ? rawPointsP1 : rawPointsP2,
      pointsAgainst: p1IsPlayer ? rawPointsP2 : rawPointsP1,
      avgPointsFor: p1IsPlayer ? rawAvgP1 : rawAvgP2,
      avgPointsAgainst: p1IsPlayer ? rawAvgP2 : rawAvgP1,
      breaks50plus: {
        player1: p1IsPlayer ? rawBreaksP1 : rawBreaksP2,  // zawsze nasz zawodnik
        player2: p1IsPlayer ? rawBreaksP2 : rawBreaksP1,  // zawsze przeciwnik
      },
    });
  });

  return {
    slug,
    name,
    season,
    scrapedAt: new Date().toISOString(),
    matchRecord: matchesFrames.matches,
    frames: matchesFrames.frames,
    finishes,
    matchStats,
    matchLengths,
    roundsPlayed,
    breaks,
    centuries,
    prizeMoney,
    matches,
  };
}