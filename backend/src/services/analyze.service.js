import 'dotenv/config';
import { db } from './db.service.js';
import { scrapePlayer } from './scrapePlayer.service.js';
import { scrapeCareer } from './scrapeCareer.service.js';
import { scrapeVenue } from './scrapeVenue.service.js';
import { scrapeH2H } from './scrapeH2H.service.js';
import { scrapeElo } from './scrapeElo.service.js';
import { buildPrompt } from './buildPrompt.service.js';
import { callModel } from './callModel.service.js';
import { isFresh, slugToName, orderSlugs, mapNameToCueTrackerSlug, tournamentToVenueSlug } from '../utils/helpers.js';
import { logAnalysis, logMissingData } from './logger.service.js';

const HISTORICAL_SEASONS = ['2024-2025', '2023-2024', '2022-2023', '2021-2022'];

const CACHE_TTL = {
  player: 12 * 60 * 60 * 1000,
  career: 12 * 60 * 60 * 1000,
  venue: 12 * 60 * 60 * 1000,
  h2h: 12 * 60 * 60 * 1000,
  elo: 7 * 24 * 60 * 60 * 1000,
  historical: Infinity,
};

export async function analyze({ playerA, playerB, tournament, round, format, oddsA, oddsB }) {
  const slugA = mapNameToCueTrackerSlug(playerA);
  const slugB = mapNameToCueTrackerSlug(playerB);
  const venueSlug = tournamentToVenueSlug(tournament);

  console.log(`\n🎱 Analiza: ${playerA} vs ${playerB} | ${tournament} ${round} ${format}`);
  console.log(`   Slugi: ${slugA} vs ${slugB}`);
  console.log(`   Kursy: A=${oddsA} B=${oddsB}\n`);

  const [
    dataA, dataB,
    historicalA, historicalB,
    careerA, careerB,
    venueA, venueB,
    dataH2H,
    eloA, eloB,
  ] = await Promise.all([
    fetchPlayer(slugA),
    fetchPlayer(slugB),
    fetchHistorical(slugA),
    fetchHistorical(slugB),
    fetchCareer(slugA),
    fetchCareer(slugB),
    fetchVenue(slugA, venueSlug),
    fetchVenue(slugB, venueSlug),
    fetchH2H(slugA, slugB),
    fetchElo(playerA),
    fetchElo(playerB),
  ]);

  // Walidacja kompletności danych — loguje braki do osobnego pliku
  await logMissingData({
    slugA, slugB, tournament,
    data: { dataA, dataB, historicalA, historicalB, careerA, careerB, venueA, venueB, dataH2H, eloA, eloB },
  });

  const meta = { playerA: slugA, playerB: slugB, tournament, round, format, oddsA, oddsB };
  const dataPrompt = await buildPrompt({
    dataA, dataB,
    historicalA, historicalB,
    careerA, careerB,
    venueA, venueB,
    dataH2H, eloA, eloB,
    meta,
  });

  if (process.env.DEBUG_PROMPT === 'true') {
    console.log('\n─── PROMPT (DEBUG) ───\n');
    console.log(dataPrompt);
    console.log('\n─────────────────────\n');
  }

  // const analysis = await callModel(dataPrompt);
  await logAnalysis({
    playerA: slugA,
    playerB: slugB,
    tournament,
    prompt: dataPrompt,
    // result: analysis,
  });
  return analysis;
}

// ─── FETCH FUNCTIONS ──────────────────────────────────────────────────────────

async function fetchPlayer(slug) {
  const cached = await db.getPlayer(slug);
  if (cached && isFresh(cached.scraped_at, CACHE_TTL.player)) {
    console.log(`✅ Cache hit: players/${slug}`);
    return cached.season_data;
  }
  console.log(`⚠️  Cache miss: players/${slug} — scrapuję...`);
  const data = await scrapePlayer(slug);
  const name = data.name ?? slugToName(slug);
  await db.upsertPlayer({ slug, name, season_data: data });
  return data;
}

async function fetchHistorical(slug) {
  const cached = await db.getHistorical(slug);
  if (cached?.historical_data) {
    console.log(`✅ Cache hit (permanent): historical/${slug}`);
    return cached.historical_data;
  }
  console.log(`⚠️  Cache miss: historical/${slug} — scrapuję 4 sezony...`);

  const seasons = {};
  for (const season of HISTORICAL_SEASONS) {
    seasons[season] = await scrapePlayer(slug, season);
    await new Promise(r => setTimeout(r, 400));
  }

  await db.upsertHistorical({ slug, historical_data: seasons });
  return seasons;
}

async function fetchCareer(slug) {
  const cached = await db.getCareer(slug);
  if (cached?.career_data && isFresh(cached.career_scraped_at, CACHE_TTL.career)) {
    console.log(`✅ Cache hit: career/${slug}`);
    return cached.career_data;
  }
  console.log(`⚠️  Cache miss: career/${slug} — scrapuję...`);
  const data = await scrapeCareer(slug);
  await db.upsertCareer({ slug, career_data: data });
  return data;
}

async function fetchVenue(slug, venueSlug) {
  if (!venueSlug) {
    console.log(`⚠️  Brak venue slug dla turnieju — pomijam venue stats dla ${slug}`);
    return null;
  }
  const cached = await db.getVenue(slug, venueSlug);
  if (cached?.data && isFresh(cached.scraped_at, CACHE_TTL.venue)) {
    console.log(`✅ Cache hit: venue/${slug}/${venueSlug}`);
    return cached.data;
  }
  console.log(`⚠️  Cache miss: venue/${slug}/${venueSlug} — scrapuję...`);
  const data = await scrapeVenue(slug, venueSlug);
  await db.upsertVenue({ slug, venueSlug, data });
  return data;
}

async function fetchH2H(slugA, slugB) {
  const [orderedA, orderedB] = orderSlugs(slugA, slugB);
  const cached = await db.getH2H(orderedA, orderedB);
  if (cached && isFresh(cached.scraped_at, CACHE_TTL.h2h)) {
    console.log(`✅ Cache hit: h2h/${orderedA}__${orderedB}`);
    return cached.h2h_data;
  }
  console.log(`⚠️  Cache miss: h2h/${orderedA}__${orderedB} — scrapuję...`);
  const data = await scrapeH2H(orderedA, orderedB);
  await db.upsertH2H({ slugA: orderedA, slugB: orderedB, h2h_data: data });
  return data;
}

async function fetchElo(slug) {
  const cached = await db.getElo(slug);
  if (cached && isFresh(cached.scraped_at, CACHE_TTL.elo)) {
    console.log(`✅ Cache hit: elo/${slug}`);
    return cached;
  }
  console.log(`⚠️  Cache miss: elo/${slug} — pobieram ranking ELO...`);
  try {
    await scrapeElo();
  } catch (err) {
    console.error('❌ Nie udało się pobrać ELO:', err.message);
    if (cached) { console.warn(`⚠️  Używam przestarzałego ELO dla ${slug}`); return cached; }
    return null;
  }
  return await db.getElo(slug);
}