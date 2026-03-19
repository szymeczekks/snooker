import 'dotenv/config';
import { db } from './db.service.js';
import { scrapePlayer } from './scrapePlayer.service.js';
import { scrapeH2H } from './scrapeH2H.service.js';
import { scrapeElo } from './scrapeElo.service.js';
import { buildPrompt } from './buildPrompt.service.js';
import { callModel } from './callModel.service.js';
import { isFresh, slugToName, orderSlugs, nameToSlug } from '../utils/helpers.js';

const CACHE_TTL = {
  player: 24 * 60 * 60 * 1000,
  h2h:    24 * 60 * 60 * 1000,
  elo:     7 * 24 * 60 * 60 * 1000,
};

export async function analyze({ playerA, playerB, tournament, round, format, oddsA, oddsB }) {
  playerA = nameToSlug(playerA);
  playerB = nameToSlug(playerB);
  console.log(`\n🎱 Analiza: ${playerA} vs ${playerB} | ${tournament} ${round} ${format}`);
  console.log(`   Kursy: A=${oddsA} B=${oddsB}\n`);
  const [dataA, dataB, dataH2H, eloA, eloB] = await Promise.all([
    fetchPlayer(playerA),
    fetchPlayer(playerB),
    fetchH2H(playerA, playerB),
    fetchElo(playerA),
    fetchElo(playerB),
  ]);

  console.log('\n📦 Dane zebrane:');
  console.log(`   ${playerA}: ${dataA.matches?.length ?? 0} meczów`);
  console.log(`   ${playerB}: ${dataB.matches?.length ?? 0} meczów`);
  console.log(`   H2H: ${dataH2H.matches?.length ?? 0} meczów`);
  console.log(`   ELO ${playerA}: ${eloA?.current_elo ?? 'brak'}`);
  console.log(`   ELO ${playerB}: ${eloB?.current_elo ?? 'brak'}`);

  const meta = { playerA, playerB, tournament, round, format, oddsA, oddsB };
  const dataPrompt = await buildPrompt({ dataA, dataB, dataH2H, eloA, eloB, meta });

  if (process.env.DEBUG_PROMPT === 'true') {
    console.log('\n─── PROMPT (DEBUG) ───\n');
    console.log(dataPrompt);
    console.log('\n─────────────────────\n');
  }

  const analysis = await callModel(dataPrompt);
  return analysis;
}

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