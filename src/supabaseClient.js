import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://inrayvhxhbwsnetbtiaa.supabase.co';
const supabaseAnonKey = 'sb_publishable_WCELNvuS5SC2t0xDgU0fgw_VzLoLctV';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
