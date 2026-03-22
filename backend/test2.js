import { supabase } from "./src/services/db.service.js";

const { data } = await supabase
  .from('elo_ratings')
  .select('player_name, current_elo, matches_3m, history, scraped_at')
  .in('normalized_name', ['ronnie osullivan', 'thepchaiya un-nooh']);
console.log(JSON.stringify(data, null, 2));