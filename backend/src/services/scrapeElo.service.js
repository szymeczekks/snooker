/**
 * scrapeElo.js
 *
 * Pobiera dane ELO z snooker-predictions.com i zapisuje do Supabase.
 *
 * Format danych z endpointu (tablica tablic):
 * [nazwa, isPro, zmiana3m, eloAktualny, tydzień1, tydzień2, ..., tydzień25]
 *
 * isPro: 1 = zawodowiec, 0 = amator (a)
 * Indeksy historii: [3] = aktualny, [4..28] = 25 tygodni wstecz
 */

import { slugToNormalized, normalizePlayerName } from '../utils/helpers.js';
import { supabase } from './db.service.js';

const ELO_URL = 'https://snooker-predictions.com/json/elo.json';

// ─── GŁÓWNA FUNKCJA ───────────────────────────────────────────────────────────

export async function scrapeElo() {
  console.log('📊 Pobieranie ELO rankings z snooker-predictions.com...');

  const res = await fetch(ELO_URL, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36',
      'Referer': 'https://snooker-predictions.com/',
      'Accept': 'application/json',
    }
  });

  if (!res.ok) throw new Error(`HTTP ${res.status} dla ${ELO_URL}`);

  const raw = await res.json();
  // raw: Array<[string, 0|1, number, number, ...number[]]>

  const now = new Date().toISOString();

  const rows = raw.map(([name, isPro, change3m, currentElo, ...history]) => ({
    player_name: name,                          // oryginalna nazwa z ELO (klucz)
    normalized_name: normalizePlayerName(name), // do matchowania ze slugami
    is_pro: isPro === 1,
    current_elo: currentElo,
    change_3m: change3m,
    history: history,                           // 25 wartości, [0] = najnowszy
    scraped_at: now,
  }));

  // Upsert — aktualizuje istniejące rekordy, dodaje nowe
  // onConflict: 'player_name' bo to klucz główny
  const { error } = await supabase
    .from('elo_ratings')
    .upsert(rows, { onConflict: 'player_name' });

  if (error) {
    console.error('❌ ELO upsert error:', error.message);
    throw error;
  }

  console.log(`✅ Zapisano ELO dla ${rows.length} graczy`);
  return rows;
}

// ─── POBIERZ ELO DLA JEDNEGO GRACZA (z bazy) ──────────────────────────────────
//
// Używane w fetchElo() w index.js.
// Przyjmuje slug cuetrackera, matchuje po normalized_name.

export async function getEloBySlug(slug) {
  const normalized = slugToNormalized(slug);

  const { data, error } = await supabase
    .from('elo_ratings')
    .select('player_name, current_elo, change_3m, history, scraped_at')
    .eq('normalized_name', normalized)
    .maybeSingle();

  if (error) {
    console.error(`❌ ELO read error dla ${slug}:`, error.message);
    return null;
  }

  if (!data) {
    console.warn(`⚠️  Brak ELO dla: ${slug} (normalized: "${normalized}")`);
    // Wskazówka debugowania — jeśli ELO nie znaleziono, wyświetl podobne
    await debugClosestMatch(normalized);
    return null;
  }

  return data;
}

// ─── DEBUG: pokaż najbliższe dopasowania gdy match nie znaleziony ─────────────

async function debugClosestMatch(normalized) {
  // Pobierz kilka rekordów z bazy żeby porównać
  const { data } = await supabase
    .from('elo_ratings')
    .select('player_name, normalized_name')
    .ilike('normalized_name', `${normalized.split(' ')[0]}%`) // pierwsze słowo
    .limit(5);

  if (data?.length) {
    console.warn(`   Może chodziło o: ${data.map(d => `"${d.player_name}" (${d.normalized_name})`).join(', ')}`);
  }
}