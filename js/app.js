// =============================================================
// app.js · Contrôleur et point d'entrée (module ES)
// Orchestre repo (données) + finance (calculs) + UI/Charts (rendu).
// Exposé en global (window.app) pour les handlers inline du HTML.
// =============================================================

import { THEME_KEY } from './config.js';
import { repo, cloud } from './data/repository.js';
import { UI, val } from './ui.js';
import { Charts } from './charts.js';
import { generateDemoTransactions } from './demo.js';
import * as F from './finance.js';

const FILTER_IDS = ['search-input', 'filter-type', 'filter-category', 'filter-member', 'filter-payment', 'filter-date-from', 'filter-date-to'];

const app = {
    page: 1,
    txId: null,
    type: 'expense',
    current: 'dashboard',
    period: { y: new Date().getFullYear(), m: new Date().getMonth() },
    data: null, // cache en mémoire du dataset (rechargé depuis le repo)

    async init() {
        if (cloud) {
            const { Auth } = await import('./auth.js');
            this.Auth = Auth;
            const ready = await Auth.ensureReady();
            if (!ready) return; // écran de connexion affiché ; init reprend après le lien magique
        }

        await repo.init();
        await this.reload();

        // démo automatique réservée au mode local (le cloud démarre selon le choix d'onboarding)
        if (!cloud && !this.data.transactions.length) {
            await repo.replaceTransactions(generateDemoTransactions(this.data.members));
            await this.reload();
        }

        this.initTheme();
        this.setupNav();
        this.setupFilters();
        this.setupForm();
        this.setupGlobalListeners();
        if (cloud) this.setupCloud();

        Charts.applyTheme();
        this.updateMonthLabels();
        UI.populateSelects(this.data);
        this.refreshActive();

        document.getElementById('tx-date').valueAsDate = new Date();
    },

    // recharge le cache depuis le repo (avec Supabase : refetch réseau)
    async reload() { this.data = await repo.getDataset(); },

    // ---------- Thème ----------
    initTheme() {
        const saved = localStorage.getItem(THEME_KEY) || 'light';
        document.documentElement.setAttribute('data-theme', saved);
        this.syncThemeLabel(saved);
        document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
    },
    toggleTheme() {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(THEME_KEY, next);
        this.syncThemeLabel(next);
        Charts.applyTheme();
        this.refreshActive();
    },
    syncThemeLabel(t) {
        document.getElementById('theme-label').innerHTML = t === 'dark'
            ? '<i class="fas fa-sun"></i> Mode clair' : '<i class="fas fa-moon"></i> Mode sombre';
    },

    // ---------- Mois ----------
    shiftMonth(d) {
        let { y, m } = this.period; m += d;
        if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; }
        this.period = { y, m };
        this.updateMonthLabels();
        this.refreshActive();
    },
    updateMonthLabels() {
        const label = new Date(this.period.y, this.period.m, 1).toLocaleString('fr-FR', { month: 'long', year: 'numeric' });
        document.getElementById('month-label').textContent = label;
        document.querySelectorAll('.month-label-sync').forEach(e => e.textContent = label);
    },

    // ---------- Wiring ----------
    setupNav() {
        document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => this.navigate(b.dataset.page)));
    },
    setupFilters() {
        FILTER_IDS.forEach(id => document.getElementById(id)?.addEventListener('input', () => { this.page = 1; UI.renderTable(this.data, 1); }));
    },
    setupForm() {
        document.querySelectorAll('.seg-card').forEach(c => {
            c.addEventListener('click', () => this.selectType(c.dataset.type));
            c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.selectType(c.dataset.type); } });
        });
    },
    setupGlobalListeners() {
        document.addEventListener('click', e => { if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('active'); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(o => o.classList.remove('active')); });
    },
    setupCloud() {
        // bouton de déconnexion dans la barre latérale
        const footer = document.querySelector('.sidebar-footer');
        if (footer && !document.getElementById('signout-btn')) {
            const b = document.createElement('button');
            b.id = 'signout-btn';
            b.className = 'theme-toggle';
            b.style.marginTop = '8px';
            b.innerHTML = '<span><i class="fas fa-right-from-bracket"></i> Déconnexion</span><i class="fas fa-chevron-right" style="font-size:.7rem;"></i>';
            b.addEventListener('click', () => this.Auth.signOut());
            footer.appendChild(b);
        }
        // temps réel : recharge l'app sur changement distant (autre appareil/membre)
        repo.subscribe(async () => { await this.reload(); this.refreshActive(); });
    },

    // ---------- Navigation / rendu ----------
    navigate(page) {
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.getElementById(page).classList.add('active');
        document.querySelector(`[data-page="${page}"]`).classList.add('active');
        this.current = page;
        this.refreshActive();
        window.scrollTo({ top: 0 });
    },

    refreshActive() {
        const { y, m } = this.period;
        switch (this.current) {
            case 'dashboard':
                UI.renderKPIs(this.data, y, m); UI.renderHealth(this.data, y, m); UI.renderRecent(this.data);
                setTimeout(() => Charts.dashboard(this.data, y, m), 60);
                break;
            case 'transactions':
                UI.renderTable(this.data, this.page);
                break;
            case 'budgets':
                UI.renderBudgets(this.data, y, m);
                break;
            case 'analytics':
                setTimeout(() => Charts.analytics(this.data, y, m), 60);
                break;
            case 'family':
                UI.renderMembers(this.data, y, m);
                setTimeout(() => Charts.family(this.data, y, m), 60);
                break;
        }
    },

    // ---------- Modal transaction ----------
    openModal(txId = null) {
        this.txId = txId;
        document.getElementById('modal-title').textContent = txId ? 'Modifier la transaction' : 'Nouvelle transaction';
        document.getElementById('modal-overlay').classList.add('active');
        if (txId) {
            const tx = this.data.transactions.find(t => t.id === txId);
            if (tx) {
                this.selectType(tx.type);
                document.getElementById('tx-id').value = tx.id;
                document.getElementById('tx-date').value = tx.date;
                document.getElementById('tx-amount').value = tx.amount;
                document.getElementById('tx-label').value = tx.label;
                UI.populateSelects(this.data);
                document.getElementById('tx-category').value = tx.category;
                document.getElementById('tx-member').value = tx.member;
                document.getElementById('tx-paidby').value = tx.paidBy || tx.member;
                document.getElementById('tx-payment').value = tx.paymentMethod;
                document.getElementById('tx-notes').value = tx.notes || '';
                this.onBeneficiaryChange();
            }
        } else {
            document.getElementById('transaction-form').reset();
            document.getElementById('tx-id').value = '';
            document.getElementById('tx-date').valueAsDate = new Date();
            this.selectType('expense');
            this.onBeneficiaryChange();
        }
    },
    closeModal() { document.getElementById('modal-overlay').classList.remove('active'); this.txId = null; },

    selectType(type) {
        this.type = type;
        document.querySelectorAll('.seg-card').forEach(c => c.classList.remove('selected'));
        document.querySelector(`.seg-card[data-type="${type}"]`).classList.add('selected');
        UI.populateSelects(this.data);
        const pg = document.getElementById('paidby-group');
        const ml = document.getElementById('member-label');
        if (type === 'income') { pg.style.display = 'none'; ml.textContent = 'Membre (qui perçoit)'; }
        else { pg.style.display = ''; ml.textContent = 'Bénéficiaire (pour qui)'; }
    },

    onBeneficiaryChange() {
        const benef = document.getElementById('tx-member').value;
        const hint = document.getElementById('paidby-hint');
        hint.textContent = F.isChild(this.data.members, benef)
            ? 'Enfant : peut payer lui-même ou via un parent'
            : 'Qui a réglé la dépense';
    },

    async saveTransaction() {
        const id = val('tx-id') || crypto.randomUUID();
        const date = val('tx-date'), amount = parseFloat(val('tx-amount'));
        const label = val('tx-label').trim(), category = val('tx-category'), member = val('tx-member');
        const paymentMethod = val('tx-payment'), notes = val('tx-notes').trim();
        const paidBy = this.type === 'income' ? member : (val('tx-paidby') || member);
        if (!date || !amount || !label || !category || !member) { UI.toast('Remplissez tous les champs obligatoires', 'error'); return; }
        await repo.saveTransaction({ id, date, amount, label, category, member, paidBy, paymentMethod, notes, type: this.type });
        await this.reload();
        UI.toast(this.txId ? 'Transaction mise à jour' : 'Transaction ajoutée');
        this.closeModal();
        UI.populateSelects(this.data);
        this.refreshActive();
    },

    editTransaction(id) { this.openModal(id); },

    async deleteTransaction(id) {
        if (!confirm('Supprimer cette transaction ?')) return;
        await repo.deleteTransaction(id);
        await this.reload();
        UI.toast('Transaction supprimée');
        this.refreshActive();
    },

    renderPage(p) { this.page = p; UI.renderTable(this.data, p); },

    resetFilters() {
        FILTER_IDS.forEach(id => document.getElementById(id).value = '');
        UI.renderTable(this.data, 1);
    },

    async setBudget(cat, value) {
        await repo.setBudget(cat, value);
        await this.reload();
        UI.renderBudgets(this.data, this.period.y, this.period.m);
    },

    // ---------- Fiche membre ----------
    openMemberModal(id) {
        UI.renderMemberModal(this.data, id, this.period.y, this.period.m);
        document.getElementById('member-overlay').classList.add('active');
    },
    closeMemberModal() { document.getElementById('member-overlay').classList.remove('active'); },

    // ---------- Données ----------
    async generateDemoData(notify) {
        await repo.replaceTransactions(generateDemoTransactions(this.data.members));
        await this.reload();
        if (notify) { UI.toast('Données de démonstration régénérées'); UI.populateSelects(this.data); this.refreshActive(); }
    },

    async exportData() {
        const snapshot = await repo.exportSnapshot();
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = `familybudget_${new Date().toISOString().split('T')[0]}.json`; a.click();
        URL.revokeObjectURL(url); UI.toast('Données exportées');
    },

    importData(input) {
        const file = input.files[0]; if (!file) return;
        const r = new FileReader();
        r.onload = async e => {
            try {
                const d = JSON.parse(e.target.result);
                if (!d.transactions || !d.members) throw new Error('Format invalide');
                await repo.replaceAll(d);
                await this.reload();
                UI.toast('Données importées'); UI.populateSelects(this.data); this.refreshActive();
            } catch (err) { UI.toast('Erreur import : ' + err.message, 'error'); }
        };
        r.readAsText(file); input.value = '';
    },

    async resetAllData() {
        if (!confirm('ATTENTION : toutes les transactions seront supprimées. Continuer ?')) return;
        await repo.resetTransactions();
        await this.reload();
        UI.toast('Données réinitialisées'); UI.populateSelects(this.data); this.refreshActive();
    }
};

// Exposé global pour les handlers inline (onclick="app...") du HTML
window.app = app;

document.addEventListener('DOMContentLoaded', () => app.init());
