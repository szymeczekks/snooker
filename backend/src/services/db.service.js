import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export const db = {
  // ─── PLAYER (bieżący sezon) ───────────────────────────────────────────────
  async getPlayer(slug) {
    const { data, error } = await supabase
      .from('players')
      .select('slug, name, season_data, scraped_at')
      .eq('slug', slug)
      .maybeSingle();
    if (error) { console.error(`❌ DB players/${slug}:`, error.message); return null; }
    return data;
  },

  async upsertPlayer({ slug, name, season_data }) {
    const { error } = await supabase
      .from('players')
      .upsert({ slug, name, season_data, scraped_at: new Date().toISOString() }, { onConflict: 'slug' });
    if (error) console.error(`❌ DB write players/${slug}:`, error.message);
    else console.log(`💾 Zapisano: players/${slug}`);
  },

  // ─── HISTORICAL (4 sezony — permanentny cache) ────────────────────────────
  async getHistorical(slug) {
    const { data, error } = await supabase
      .from('players')
      .select('slug, historical_data, historical_scraped_at')
      .eq('slug', slug)
      .maybeSingle();
    if (error) { console.error(`❌ DB historical/${slug}:`, error.message); return null; }
    return data;
  },

  async upsertHistorical({ slug, historical_data }) {
    const { error } = await supabase
      .from('players')
      .update({ historical_data, historical_scraped_at: new Date().toISOString() })
      .eq('slug', slug);

    if (error) {
      const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const { error: insertError } = await supabase
        .from('players')
        .insert({ slug, name, historical_data, historical_scraped_at: new Date().toISOString() });
      if (insertError) console.error(`❌ DB write historical/${slug}:`, insertError.message);
      else console.log(`💾 Zapisano: historical/${slug}`);
    } else {
      console.log(`💾 Zapisano: historical/${slug}`);
    }
  },

  // ─── CAREER STATS (cache 24h) ──────────────────────────────────────────────
  async getCareer(slug) {
    const { data, error } = await supabase
      .from('players')
      .select('slug, career_data, career_scraped_at')
      .eq('slug', slug)
      .maybeSingle();
    if (error) { console.error(`❌ DB career/${slug}:`, error.message); return null; }
    return data;
  },

  async upsertCareer({ slug, career_data }) {
    const { error } = await supabase
      .from('players')
      .update({ career_data, career_scraped_at: new Date().toISOString() })
      .eq('slug', slug);

    if (error) {
      const name = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const { error: insertError } = await supabase
        .from('players')
        .insert({ slug, name, career_data, career_scraped_at: new Date().toISOString() });
      if (insertError) console.error(`❌ DB write career/${slug}:`, insertError.message);
      else console.log(`💾 Zapisano: career/${slug}`);
    } else {
      console.log(`💾 Zapisano: career/${slug}`);
    }
  },

  // ─── VENUE STATS (cache 24h) ───────────────────────────────────────────────
  async getVenue(slug, venueSlug) {
    const { data, error } = await supabase
      .from('venue_stats')
      .select('player_slug, venue_slug, data, scraped_at')
      .eq('player_slug', slug)
      .eq('venue_slug', venueSlug)
      .maybeSingle();
    if (error) { console.error(`❌ DB venue/${slug}/${venueSlug}:`, error.message); return null; }
    return data;
  },

  async upsertVenue({ slug, venueSlug, data }) {
    const { error } = await supabase
      .from('venue_stats')
      .upsert(
        { player_slug: slug, venue_slug: venueSlug, data, scraped_at: new Date().toISOString() },
        { onConflict: 'player_slug,venue_slug' }
      );
    if (error) console.error(`❌ DB write venue/${slug}/${venueSlug}:`, error.message);
    else console.log(`💾 Zapisano: venue/${slug}/${venueSlug}`);
  },

  // ─── H2H ──────────────────────────────────────────────────────────────────
  async getH2H(slugA, slugB) {
    const { data, error } = await supabase
      .from('h2h')
      .select('player_a_slug, player_b_slug, h2h_data, scraped_at')
      .eq('player_a_slug', slugA)
      .eq('player_b_slug', slugB)
      .maybeSingle();
    if (error) { console.error(`❌ DB h2h:`, error.message); return null; }
    return data;
  },

  async upsertH2H({ slugA, slugB, h2h_data }) {
    const { error } = await supabase
      .from('h2h')
      .upsert(
        { player_a_slug: slugA, player_b_slug: slugB, h2h_data, scraped_at: new Date().toISOString() },
        { onConflict: 'player_a_slug,player_b_slug' }
      );
    if (error) console.error(`❌ DB write h2h:`, error.message);
    else console.log(`💾 Zapisano: h2h/${slugA}__${slugB}`);
  },

  // ─── ELO ──────────────────────────────────────────────────────────────────
  async getElo(slug) {
    // const { slugToNormalized } = await import('../utils/helpers.js');
    // const normalized = slugToNormalized(slug);
    const { data, error } = await supabase
      .from('elo_ratings')
      .select('player_name, current_elo, change_3m, history, matches_3m, scraped_at')
      .eq('player_name', slug)
      .maybeSingle();
    if (error) { console.error(`❌ DB elo/${slug}:`, error.message); return null; }
    return data;
  },
};