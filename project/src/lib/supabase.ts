import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Settings = {
  id: string;
  user_id: string;
  measurement_unit: string;
  yellow_threshold: number;
  red_threshold: number;
  created_at: string;
  updated_at: string;
};

export type Syrup = {
  id: string;
  name: string;
  current_level: number;
  batch_size: number;
  recipe: string;
  instructions: string;
  last_update_notes: string;
  created_at: string;
  updated_at: string;
};

export type UsageLog = {
  id: string;
  syrup_id: string;
  amount_used: number;
  level_after: number;
  notes: string;
  logged_at: string;
};
