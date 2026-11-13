import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://orqdnajsfwmlanxwmpce.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_oxfGSHPkNHqwrAvCRBw-0Q_vtvG-yzn';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
