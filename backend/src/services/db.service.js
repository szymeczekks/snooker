import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export const db = {
  async getPlayer(slug) {
    const { data, error } = await supabase.from('players').select('slug, name, season_data, scraped_at').eq('slug', slug).maybeSingle();
    if (error) { console.error(`❌ DB players/${slug}:`, error.message); return null; }
    return data;
  },
  async upsertPlayer({ slug, name, season_data }) {
    const { error } = await supabase.from('players').upsert({ slug, name, season_data, scraped_at: new Date().toISOString() }, { onConflict: 'slug' });
    if (error) console.error(`❌ DB write players/${slug}:`, error.message);
    else console.log(`💾 Zapisano: players/${slug}`);
  },
  async getH2H(slugA, slugB) {
    const { data, error } = await supabase.from('h2h').select('player_a_slug, player_b_slug, h2h_data, scraped_at').eq('player_a_slug', slugA).eq('player_b_slug', slugB).maybeSingle();
    if (error) { console.error(`❌ DB h2h:`, error.message); return null; }
    return data;
  },
  async upsertH2H({ slugA, slugB, h2h_data }) {
    const { error } = await supabase.from('h2h').upsert({ player_a_slug: slugA, player_b_slug: slugB, h2h_data, scraped_at: new Date().toISOString() }, { onConflict: 'player_a_slug,player_b_slug' });
    if (error) console.error(`❌ DB write h2h:`, error.message);
    else console.log(`💾 Zapisano: h2h/${slugA}__${slugB}`);
  },
  async getElo(slug) {
    const { slugToNormalized } = await import('../utils/helpers.js');
    const normalized = slugToNormalized(slug);
    const { data, error } = await supabase.from('elo_ratings').select('player_name, current_elo, change_3m, history, scraped_at').eq('normalized_name', normalized).maybeSingle();
    if (error) { console.error(`❌ DB elo/${slug}:`, error.message); return null; }
    return data;
  },
};