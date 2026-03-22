import * as cheerio from 'cheerio';

const BASE_URL = 'https://cuetracker.net';

const clean = (str) => str?.replace(/\s+/g, ' ').trim() ?? null;

export async function scrapeCareer(slug) {
    const url = `${BASE_URL}/players/${slug}/career-total-statistics?status=professional`;
    console.log(`Scrapuję career stats: ${slug}`);

    const res = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
        }
    });

    if (!res.ok) throw new Error(`HTTP ${res.status} dla ${url}`);
    const html = await res.text();
    const $ = cheerio.load(html);

    // ─── 1. Nationality ───────────────────────────────────────────────────────
    const nationality = clean($('h6').filter((_, el) => $(el).text().trim() === 'Player Information')
        .next('table').find('tr').first().find('td').last().text());

    // ─── 2. Career frames ─────────────────────────────────────────────────────
    // Dane są w Chart.js script — szukamy canvas id="frames"
    const allScripts = $('script').map((_, el) => $(el).html() || '').get().join('\n');

    const framesMatch = allScripts.match(
        /getElementById\(['"]frames['"]\)[\s\S]{0,500}?data\s*:\s*\{[\s\S]{0,200}?data\s*:\s*\[\s*["']?(\d+)["']?\s*,\s*["']?(\d+)["']?\s*\]/
    );

    const careerFramesWon = framesMatch ? parseInt(framesMatch[1]) : null;
    const careerFramesLost = framesMatch ? parseInt(framesMatch[2]) : null;
    const careerFramesPlayed = (careerFramesWon !== null && careerFramesLost !== null)
        ? careerFramesWon + careerFramesLost
        : null;

    // ─── 3. Career matches ────────────────────────────────────────────────────
    const matchesMatch = allScripts.match(
        /getElementById\(['"]matches['"]\)[\s\S]{0,500}?data\s*:\s*\{[\s\S]{0,200}?data\s*:\s*\[\s*["']?(\d+)["']?\s*,?\s*["']?(\d+)["']?\s*,?\s*["']?(\d*)["']?\s*\]/
    );

    const careerMatchesWon = matchesMatch ? parseInt(matchesMatch[1]) : null;
    const careerMatchesLost = matchesMatch ? parseInt(matchesMatch[2]) : null;
    const careerMatchesDrawn = matchesMatch?.[3] ? parseInt(matchesMatch[3]) : 0;
    const careerMatchesPlayed = (careerMatchesWon !== null && careerMatchesLost !== null)
        ? careerMatchesWon + careerMatchesLost + careerMatchesDrawn
        : null;

    // ─── 4. Deciding frames (career) ──────────────────────────────────────────
    const decidingFrames = { played: null, won: null, pct: null };
    $('h6').filter((_, el) => $(el).text().trim() === 'Match Statistics')
        .next('table').find('tbody tr').each((_, tr) => {
            const cells = $(tr).find('td');
            const label = clean($(cells[0]).text());
            if (label?.includes('Deciding frames')) {
                const played = clean($(cells[1]).text()).match(/Played:\s*(\d+)/)?.[1];
                const wonMatch = clean($(cells[2]).text()).match(/Won:\s*(\d+)\s*\(([0-9.]+)%\)/);
                decidingFrames.played = parseInt(played) || null;
                decidingFrames.won = parseInt(wonMatch?.[1]) || null;
                decidingFrames.pct = parseFloat(wonMatch?.[2]) || null;
            }
        });

    // ─── 5. Career titles — wiersz "Final" z Rounds played ───────────────────
    // career_titles = wartość "Won" z wiersza "Final" w tabeli Rounds played
    let careerTitles = 0;
    $('h6').filter((_, el) => $(el).text().trim() === 'Rounds played:')
        .next('table').find('tbody tr').each((_, tr) => {
            const cells = $(tr).find('td');
            const round = clean($(cells[0]).text());
            if (round === 'Final') {
                const wonText = clean($(cells[2]).text());
                const wonMatch = wonText?.match(/^(\d+)/);
                careerTitles = parseInt(wonMatch?.[1]) || 0;
            }
        });

    // ─── 6. Career centuries per sezon — tabela Centuries ────────────────────
    const centuriesPerSeason = [];
    $('h6').filter((_, el) => $(el).text().trim() === 'Centuries')
        .next('table').find('tbody tr').each((_, tr) => {
            const cells = $(tr).find('td');
            const season = clean($(cells[0]).text());
            const count = parseInt(clean($(cells[1]).text())) || 0;
            if (season) centuriesPerSeason.push({ season, centuries: count });
        });

    // Total centuries z tfoot
    const centuriesTotalText = $('h6').filter((_, el) => $(el).text().trim() === 'Centuries')
        .next('table').find('tfoot td').eq(1).text();
    const centuriesTotal = parseInt(clean(centuriesTotalText)) || 0;

    // ─── 7. Career breaks table ───────────────────────────────────────────────
    const careerBreaks = {};
    $('h6').filter((_, el) => $(el).text().trim() === 'Breaks')
        .nextAll('table').first().find('tbody tr').each((_, tr) => {
            const cells = $(tr).find('td');
            const label = clean($(cells[0]).text());
            if (!label) return;
            const row = {};
            ['50s', '60s', '70s', '80s', '90s', '100s', 'Total'].forEach((key, i) => {
                const val = clean($(cells[i + 1]).text());
                row[key] = val === '-' || !val ? null : parseFloat(val);
            });
            careerBreaks[label] = row;
        });

    return {
        slug,
        scrapedAt: new Date().toISOString(),
        nationality,
        careerFrames: {
            played: careerFramesPlayed,
            won: careerFramesWon,
            lost: careerFramesLost,
        },
        careerMatches: {
            played: careerMatchesPlayed,
            won: careerMatchesWon,
            lost: careerMatchesLost,
            drawn: careerMatchesDrawn,
        },
        careerDecidingFrames: decidingFrames,
        careerTitles,
        centuriesPerSeason,
        centuriesTotal,
        careerBreaks,
    };
}