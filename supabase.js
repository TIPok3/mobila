import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://joamqwmmlkekhtjruhya.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpvYW1xd21tbGtla2h0anJ1aHlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0OTE2OTEsImV4cCI6MjA4NzA2NzY5MX0.Bh_JU5n4D14g2iTvjaO1yb6FffSFEQR_szmi4TuSsfU';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});