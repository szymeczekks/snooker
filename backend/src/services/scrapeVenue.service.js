import * as cheerio from 'cheerio';

const BASE_URL = 'https://cuetracker.net';

const clean = (str) => str?.replace(/\s+/g, ' ').trim() ?? null;

export async function scrapeVenue(slug, venueSlug) {
    const url = `${BASE_URL}/players/${slug}/tournament-record/${venueSlug}/matches`;
    console.log(`Scrapuję venue stats: ${slug} / ${venueSlug}`);

    const res = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
        }
    });

    if (!res.ok) throw new Error(`HTTP ${res.status} dla ${url}`);
    const html = await res.text();
    const $ = cheerio.load(html);

    let matchesWon = 0;
    let matchesLost = 0;
    let framesWon = 0;
    let framesLost = 0;
    let titles = 0;

    $('.match').each((_, matchEl) => {
        const m = $(matchEl);

        // Ustal który gracz to nasz zawodnik
        const p1Link = m.find('.player_1_name a').attr('href') ?? '';
        const p1IsPlayer = p1Link.includes(`/players/${slug}/`);

        const p1ScoreText = clean(m.find('.player_1_score').text());
        const p2ScoreText = clean(m.find('.player_2_score').text());
        const p1Score = parseInt(p1ScoreText) || 0;
        const p2Score = parseInt(p2ScoreText) || 0;

        const playerScore = p1IsPlayer ? p1Score : p2Score;
        const opponentScore = p1IsPlayer ? p2Score : p1Score;

        // Wynik meczu
        const playerWon = playerScore > opponentScore;
        if (playerWon) matchesWon++;
        else matchesLost++;

        framesWon += playerScore;
        framesLost += opponentScore;

        // Tytuły — wygrana w finale
        const round = clean(m.find('.round_name h5').text());
        if (round === 'Final' && playerWon) titles++;
    });

    const matchesPlayed = matchesWon + matchesLost;
    const framesPlayed = framesWon + framesLost;
    const frameWinPct = framesPlayed > 0
        ? Math.round((framesWon / framesPlayed) * 10000) / 100
        : null;

    return {
        slug,
        venueSlug,
        scrapedAt: new Date().toISOString(),
        matchesPlayed,
        matchesWon,
        matchesLost,
        framesPlayed,
        framesWon,
        framesLost,
        frameWinPct,
        titles,
        // Flaga wiarygodności — prompt wymaga min 10 meczów
        reliable: matchesPlayed >= 10,
    };
}