const ELO_URL = 'https://snooker-predictions.com/json/elo.json';
const PERF_URL = 'https://snooker-predictions.com/json/perf.json';
import { normalizePlayerName } from '../utils/helpers.js';
import { supabase } from './db.service.js';

export async function scrapeElo() {
  console.log('📊 Pobieranie ELO + PERF z snooker-predictions.com...');

  // Pobieramy oba pliki równolegle
  const [eloRes, perfRes] = await Promise.all([
    fetch(ELO_URL, { headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://snooker-predictions.com/' } }),
    fetch(PERF_URL, { headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://snooker-predictions.com/' } }),
  ]);

  if (!eloRes.ok) throw new Error(`HTTP ${eloRes.status} dla ${ELO_URL}`);
  if (!perfRes.ok) throw new Error(`HTTP ${perfRes.status} dla ${PERF_URL}`);

  const eloRaw = await eloRes.json();
  const perfRaw = await perfRes.json();

  // Buduj mapę name → matches_3m z perf.json
  // Format: [name, isPro, matches, eloScore]
  const stripApostrophes = (s) => s.replace(/['\u2019\u0060]/g, '');

  const matches3mMap = {};
  for (const [name, , matches] of (perfRaw.perf_3m ?? [])) {
    matches3mMap[stripApostrophes(name)] = matches;
  }

  const now = new Date().toISOString();

  const rows = eloRaw.map(([name, isPro, change3m, currentElo, ...history]) => ({
    player_name: name,
    normalized_name: normalizePlayerName(name),
    is_pro: isPro === 1,
    current_elo: currentElo,
    change_3m: change3m,
    history: history,
    matches_3m: matches3mMap[stripApostrophes(name)] ?? null,
    scraped_at: now,
  }));

  const { error } = await supabase
    .from('elo_ratings')
    .upsert(rows, { onConflict: 'player_name' });

  if (error) {
    console.error('❌ ELO upsert error:', error.message);
    throw error;
  }

  console.log(`✅ Zapisano ELO+PERF dla ${rows.length} graczy`);
  return rows;
}