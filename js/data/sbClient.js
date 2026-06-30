// =============================================================
// sbClient.js · Client Supabase partagé (auth.js + supabaseRepo.js)
// supabase-js v2 chargé en module depuis le CDN (aucun build requis).
// =============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseConfig.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true // gère le retour du lien magique
    }
});
