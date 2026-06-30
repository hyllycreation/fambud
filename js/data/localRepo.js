// =============================================================
// localRepo.js · Implémentation localStorage du contrat Repository
// Persistance + CRUD bruts. Aucune logique de calcul (voir finance.js).
// Toutes les méthodes sont async pour rester compatibles avec un
// futur backend (supabaseRepo) : seul l'import changera.
// =============================================================

import { STORAGE_KEY, DEFAULT_MEMBERS, DEFAULT_CATEGORIES, DEFAULT_BUDGETS } from '../config.js';

function freshData() {
    return {
        transactions: [],
        members: structuredClone(DEFAULT_MEMBERS),
        categories: structuredClone(DEFAULT_CATEGORIES),
        budgets: { ...DEFAULT_BUDGETS }
    };
}

export const localRepo = {
    data: freshData(),

    async init() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                const p = JSON.parse(saved);
                // rétro-compat : paidBy par défaut = bénéficiaire
                this.data.transactions = (p.transactions || []).map(t => ({ ...t, paidBy: t.paidBy || t.member }));
                if (p.members) this.data.members = p.members;
                if (p.categories) this.data.categories = p.categories;
                if (p.budgets) this.data.budgets = { ...this.data.budgets, ...p.budgets };
            } catch (e) { console.error('Chargement localStorage:', e); }
        }
    },

    _persist() { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data)); },

    // ---- lectures ----
    async getDataset()      { return this.data; },
    async getTransactions() { return this.data.transactions; },
    async getMembers()      { return this.data.members; },
    async getCategories()   { return this.data.categories; },
    async getBudgets()      { return this.data.budgets; },

    // ---- écritures ----
    async saveTransaction(tx) {
        tx.id = tx.id || crypto.randomUUID();
        const i = this.data.transactions.findIndex(t => t.id === tx.id);
        if (i >= 0) this.data.transactions[i] = tx; else this.data.transactions.push(tx);
        this._persist();
        return tx;
    },

    async deleteTransaction(id) {
        this.data.transactions = this.data.transactions.filter(t => t.id !== id);
        this._persist();
    },

    async setBudget(categoryId, amount) {
        this.data.budgets[categoryId] = parseFloat(amount) || 0;
        this._persist();
    },

    // ---- maintenance / import-export ----
    async replaceTransactions(txs) {
        this.data.transactions = txs;
        this._persist();
    },

    async replaceAll(data) {
        data.transactions = (data.transactions || []).map(t => ({ ...t, paidBy: t.paidBy || t.member }));
        this.data = { ...freshData(), ...data };
        this._persist();
    },

    async resetTransactions() {
        this.data.transactions = [];
        this._persist();
    },

    async exportSnapshot() { return this.data; },

    // ---- temps réel (no-op en local ; implémenté côté Supabase) ----
    subscribe(/* onChange */) { return () => {}; }
};
