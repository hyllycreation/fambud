// =============================================================
// supabaseConfig.js · Identifiants Supabase (côté client)
//
// REMPLACE les deux valeurs ci-dessous par celles de ton projet :
//   Supabase > Settings > API
//     - Project URL          -> SUPABASE_URL
//     - Project API keys: anon public -> SUPABASE_ANON_KEY
//
// La clé `anon` est PUBLIQUE par conception : c'est la Row-Level
// Security qui protège les données. Ne mets JAMAIS la clé `service_role`.
//
// Tant que ces valeurs ne sont pas renseignées, l'app reste en mode
// localStorage (aucune connexion). Dès qu'elles le sont, elle bascule
// automatiquement en mode cloud (connexion + Supabase).
// =============================================================

export const SUPABASE_URL = 'https://gcezfckpesojdkvsmjur.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjZXpmY2twZXNvamRrdnNtanVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI4MjI0MjIsImV4cCI6MjA5ODM5ODQyMn0.ULkTVMzqi_iQAGP0voNNgzdNLU-TtHUs86MLvunJfjk';

export const isConfigured =
    !SUPABASE_URL.includes('VOTRE-PROJET') &&
    !SUPABASE_ANON_KEY.includes('VOTRE_CLE') &&
    SUPABASE_URL.startsWith('http');
