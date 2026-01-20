import { createClient } from '@supabase/supabase-js';

// Use process.env which is polyfilled in vite.config.ts
// This prevents "undefined is not an object" errors related to import.meta.env
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Fallback to dummy values if not configured to prevent crash on startup.
// This allows the UI to render even if the database connection isn't set up.
// DB operations will fail gracefully via the try/catch blocks in dbService.
const effectiveUrl = supabaseUrl || 'https://placeholder.supabase.co';
const effectiveKey = supabaseAnonKey || 'placeholder-key';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not found in environment variables. Database features will not work.');
}

export const supabase = createClient(
  effectiveUrl,
  effectiveKey
);