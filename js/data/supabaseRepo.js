// =============================================================
// supabaseRepo.js · Implémentation Supabase du contrat Repository
// Même interface que localRepo.js -> l'UI et finance.js ne changent pas.
//
// Mapping clé : l'app manipule des identifiants "parlants"
//   - transaction.category = categories.key (ex: 'epargne')
//   - transaction.member / paidBy = members.id (uuid)
// Ce module traduit entre la forme app et les lignes SQL.
// La RLS garantit qu'on ne lit/écrit que les lignes de son foyer.
// =============================================================

import { sb } from './sbClient.js';

export const supabaseRepo = {
    householdId: null,
    _catKeyToId: {},   // 'epargne' -> uuid
    _catIdToObj: {},   // uuid -> ligne categorie (avec key)
    data: { transactions: [], members: [], categories: { income: [], expense: [] }, budgets: {} },

    // L'utilisateur est déjà connecté + foyer garanti par auth.js
    async init() {
        await this._loadHousehold();
        await this._loadAll();
    },

    async _loadHousehold() {
        const { data: { user } } = await sb.auth.getUser();
        const { data, error } = await sb.from('members').select('household_id').eq('user_id', user.id).limit(1);
        if (error) throw error;
        if (!data || !data.length) throw new Error('Aucun foyer pour cet utilisateur');
        this.householdId = data[0].household_id;
    },

    async _loadAll() {
        const h = this.householdId;
        const [cats, members, budgets, txs] = await Promise.all([
            sb.from('categories').select('*').eq('household_id', h),
            sb.from('members').select('*').eq('household_id', h),
            sb.from('budgets').select('*').eq('household_id', h),
            sb.from('transactions').select('*').eq('household_id', h).order('date', { ascending: false })
        ]);
        for (const r of [cats, members, budgets, txs]) if (r.error) throw r.error;

        // catégories -> forme app { income:[], expense:[] }, id = key
        this._catKeyToId = {}; this._catIdToObj = {};
        const income = [], expense = [];
        cats.data.forEach(c => {
            this._catKeyToId[c.key] = c.id;
            this._catIdToObj[c.id] = c;
            (c.type === 'income' ? income : expense).push({
                id: c.key, name: c.name, icon: c.icon, color: c.color, bucket: c.bucket, fixed: c.is_fixed
            });
        });
        this.data.categories = { income, expense };

        this.data.members = members.data.map(m => ({ id: m.id, name: m.name, role: m.role, color: m.color, avatar: m.avatar }));

        const budgetMap = {};
        budgets.data.forEach(b => { const c = this._catIdToObj[b.category_id]; if (c) budgetMap[c.key] = Number(b.amount); });
        this.data.budgets = budgetMap;

        this.data.transactions = txs.data.map(t => this._toApp(t));
    },

    _toApp(t) {
        return {
            id: t.id, date: t.date, type: t.type, amount: Number(t.amount), label: t.label,
            category: this._catIdToObj[t.category_id]?.key,
            member: t.member_id, paidBy: t.paid_by,
            paymentMethod: t.payment_method, notes: t.notes || ''
        };
    },

    // ---- lectures ----
    async getDataset() { return this.data; },
    async getTransactions() { return this.data.transactions; },
    async getMembers() { return this.data.members; },
    async getCategories() { return this.data.categories; },
    async getBudgets() { return this.data.budgets; },

    // ---- écritures ----
    async saveTransaction(tx) {
        const exists = tx.id && this.data.transactions.some(t => t.id === tx.id);
        const row = {
            household_id: this.householdId,
            date: tx.date, type: tx.type, amount: tx.amount, label: tx.label,
            category_id: this._catKeyToId[tx.category] || null,
            member_id: tx.member,
            paid_by: tx.type === 'income' ? tx.member : (tx.paidBy || tx.member),
            payment_method: tx.paymentMethod, notes: tx.notes || null
        };
        if (exists) {
            const { error } = await sb.from('transactions').update(row).eq('id', tx.id);
            if (error) throw error;
        } else {
            const { data: { user } } = await sb.auth.getUser();
            row.created_by = user.id;
            const { error } = await sb.from('transactions').insert(row);
            if (error) throw error;
        }
        await this._loadAll();
        return tx;
    },

    async deleteTransaction(id) {
        const { error } = await sb.from('transactions').delete().eq('id', id);
        if (error) throw error;
        await this._loadAll();
    },

    async setBudget(categoryKey, amount) {
        const cid = this._catKeyToId[categoryKey];
        if (!cid) return;
        const { error } = await sb.from('budgets').upsert(
            { household_id: this.householdId, category_id: cid, amount: parseFloat(amount) || 0 },
            { onConflict: 'household_id,category_id' }
        );
        if (error) throw error;
        await this._loadAll();
    },

    // remplacement en masse (import JSON) : insère les transactions fournies
    async replaceAll(payload) {
        const txs = (payload.transactions || []).map(t => ({
            household_id: this.householdId, date: t.date, type: t.type, amount: t.amount, label: t.label,
            category_id: this._catKeyToId[t.category] || null,
            member_id: this.data.members.some(m => m.id === t.member) ? t.member : null,
            paid_by: this.data.members.some(m => m.id === (t.paidBy || t.member)) ? (t.paidBy || t.member) : null,
            payment_method: t.paymentMethod, notes: t.notes || null
        }));
        if (txs.length) { const { error } = await sb.from('transactions').insert(txs); if (error) throw error; }
        await this._loadAll();
    },

    // non utilisé en mode cloud (la démo est réservée au mode local)
    async replaceTransactions() { /* no-op */ },

    async resetTransactions() {
        const { error } = await sb.from('transactions').delete().eq('household_id', this.householdId);
        if (error) throw error;
        await this._loadAll();
    },

    async exportSnapshot() { return this.data; },

    // temps réel : prévient l'app des changements distants
    subscribe(onChange) {
        const ch = sb.channel('tx-' + this.householdId)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `household_id=eq.${this.householdId}` }, onChange)
            .subscribe();
        return () => sb.removeChannel(ch);
    }
};
