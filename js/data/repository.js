// =============================================================
// repository.js · Sélection automatique de l'implémentation
//
// Si Supabase est configuré (voir supabaseConfig.js) -> mode cloud
// (supabaseRepo + authentification). Sinon -> mode local (localStorage).
// Aucune autre partie de l'app n'importe une implémentation concrète :
// elles importent uniquement `repo` (et `cloud`) d'ici.
//
// Contrat (toutes méthodes async) :
//   init() · getDataset() · getTransactions() · getMembers()
//   getCategories() · getBudgets() · saveTransaction(tx)
//   deleteTransaction(id) · setBudget(categoryKey, amount)
//   replaceTransactions(txs) · replaceAll(data) · resetTransactions()
//   exportSnapshot() · subscribe(onChange)
// =============================================================

import { isConfigured } from './supabaseConfig.js';

export const cloud = isConfigured;

// import dynamique : en mode local, supabase-js n'est jamais chargé
export const repo = isConfigured
    ? (await import('./supabaseRepo.js')).supabaseRepo
    : (await import('./localRepo.js')).localRepo;
