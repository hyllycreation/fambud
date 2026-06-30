// =============================================================
// ui.js · Rendu DOM (aucun accès au stockage)
// Reçoit le dataset { transactions, members, categories, budgets }
// et l'utilise avec finance.js pour produire le HTML.
// =============================================================

import { PAYMENTS } from './config.js';
import * as F from './finance.js';

export function val(id) { return document.getElementById(id)?.value || ''; }

export const UI = {
    fmt(a) { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(a); },
    fmt2(a) { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(a); },
    date(s) { return new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' }); },
    pct(n) { return (n >= 0 ? '+' : '') + n.toFixed(1) + '%'; },
    avatar(m, lg) { return `<span class="avatar${lg ? ' avatar-lg' : ''}" style="background:${m?.color || '#94a3b8'}">${m?.avatar || '?'}</span>`; },

    toast(msg, type = 'success') {
        const c = document.getElementById('toast-container');
        const t = document.createElement('div'); t.className = `toast ${type}`;
        const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-info';
        t.innerHTML = `<i class="fas ${icon}"></i><span>${msg}</span>`;
        c.appendChild(t); setTimeout(() => t.remove(), 3000);
    },

    // ---------- Dashboard ----------
    renderKPIs(data, y, m) {
        const s = F.getStats(data, y, m);
        const bal = document.getElementById('kpi-balance');
        bal.textContent = this.fmt(s.balance);
        bal.style.color = s.balance >= 0 ? 'var(--income)' : 'var(--expense)';
        document.getElementById('kpi-income').textContent = this.fmt(s.income);
        document.getElementById('kpi-expense').textContent = this.fmt(s.expense);
        document.getElementById('kpi-savings').textContent = this.fmt(s.balance);
        document.getElementById('kpi-savings-rate').textContent = `Taux d'épargne ${s.savingsRate.toFixed(0)}%`;

        const ic = document.getElementById('kpi-income-change');
        ic.innerHTML = s.incomeChange === null
            ? '<span class="muted">Pas d\'historique</span>'
            : `<span class="${s.incomeChange >= 0 ? 'trend-up' : 'trend-down'}"><i class="fas fa-caret-${s.incomeChange >= 0 ? 'up' : 'down'}"></i> ${this.pct(s.incomeChange)}</span> <span class="muted">vs mois -1</span>`;
        const ec = document.getElementById('kpi-expense-change');
        ec.innerHTML = s.expenseChange === null
            ? '<span class="muted">Pas d\'historique</span>'
            : `<span class="${s.expenseChange <= 0 ? 'trend-up' : 'trend-down'}"><i class="fas fa-caret-${s.expenseChange >= 0 ? 'up' : 'down'}"></i> ${this.pct(s.expenseChange)}</span> <span class="muted">vs mois -1</span>`;
    },

    renderHealth(data, y, m) {
        const s = F.getStats(data, y, m);
        const cards = [
            { name: 'Taux d\'épargne', icon: 'fa-piggy-bank', value: s.savingsRate.toFixed(0) + '%', hint: 'Objectif ≥ 20% du revenu',
              pct: Math.max(0, Math.min(100, s.savingsRate)), status: s.savingsRate >= 20 ? 'good' : s.savingsRate >= 10 ? 'warn' : 'bad' },
            { name: 'Charges fixes', icon: 'fa-lock', value: s.fixedRatio.toFixed(0) + '%', hint: `${this.fmt(s.fixedCosts)} · idéal ≤ 33%`,
              pct: Math.max(0, Math.min(100, s.fixedRatio)), status: s.fixedRatio <= 33 ? 'good' : s.fixedRatio <= 50 ? 'warn' : 'bad' },
            { name: 'Reste à vivre', icon: 'fa-hand-holding-dollar', value: this.fmt(s.restAVivre), hint: 'Revenu − charges fixes',
              pct: s.income ? Math.max(0, Math.min(100, s.restAVivre / s.income * 100)) : 0, status: s.restAVivre > 0 ? 'good' : 'bad' },
            { name: 'Fonds d\'urgence', icon: 'fa-umbrella', value: s.emergencyMonths.toFixed(1) + ' mois', hint: 'Épargne / dépenses · viser 3-6 mois',
              pct: Math.max(0, Math.min(100, s.emergencyMonths / 6 * 100)), status: s.emergencyMonths >= 3 ? 'good' : s.emergencyMonths >= 1 ? 'warn' : 'bad' },
            { name: 'Coût par personne', icon: 'fa-user-group', value: this.fmt(s.perMember), hint: `${data.members.length} membres ce mois`, hideGauge: true, status: 'good' },
            { name: 'Dépense / jour', icon: 'fa-calendar-day', value: this.fmt(s.perDay), hint: 'Moyenne quotidienne', hideGauge: true, status: 'good' }
        ];
        const labelMap = { good: 'Sain', warn: 'À surveiller', bad: 'Attention' };
        const colorMap = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)' };
        document.getElementById('health-grid').innerHTML = cards.map(c => `
            <div class="health-card">
                <div class="h-top">
                    <span class="h-name"><i class="fas ${c.icon}" style="color:var(--brand)"></i> ${c.name}</span>
                    ${c.hideGauge ? '' : `<span class="pill ${c.status}">${labelMap[c.status]}</span>`}
                </div>
                <div class="h-value">${c.value}</div>
                <div class="h-hint">${c.hint}</div>
                ${c.hideGauge ? '' : `<div class="gauge"><span style="width:${c.pct}%;background:${colorMap[c.status]}"></span></div>`}
            </div>`).join('');
    },

    renderRecent(data) {
        const tbody = document.querySelector('#recent-table tbody');
        const txs = F.recentTransactions(data.transactions, 6);
        if (!txs.length) { tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><i class="fas fa-inbox"></i>Aucune transaction</div></td></tr>`; return; }
        tbody.innerHTML = txs.map(tx => this.txRow(data, tx, 'recent')).join('');
    },

    txRow(data, tx, mode) {
        const benef = F.memberById(data.members, tx.member);
        const payer = F.memberById(data.members, tx.paidBy);
        const cat = F.categoryById(data.categories, tx.type, tx.category);
        const amt = `<span class="${tx.type === 'income' ? 'amount-income' : 'amount-expense'}">${tx.type === 'income' ? '+' : '−'} ${this.fmt2(tx.amount)}</span>`;
        const catCell = `<span class="chip"><i class="fas ${cat?.icon || 'fa-tag'}" style="color:${cat?.color || ''}"></i> ${cat?.name || tx.category}</span>`;
        if (mode === 'recent') {
            const onBehalf = tx.type === 'expense' && tx.paidBy !== tx.member;
            return `<tr>
                <td>${this.date(tx.date)}</td>
                <td><strong>${tx.label}</strong></td>
                <td>${catCell}</td>
                <td><span class="who-cell">${this.avatar(benef)} ${benef?.name || '?'}</span>${onBehalf ? `<span class="paid-by-note">payé par ${payer?.name || '?'}</span>` : ''}</td>
                <td>${amt}</td></tr>`;
        }
        const pm = PAYMENTS[tx.paymentMethod];
        return `<tr>
            <td>${this.date(tx.date)}</td>
            <td><strong>${tx.label}</strong>${tx.notes ? `<span class="paid-by-note">${tx.notes}</span>` : ''}</td>
            <td><span class="badge badge-${tx.type}">${tx.type === 'income' ? 'Revenu' : 'Dépense'}</span></td>
            <td>${catCell}</td>
            <td><span class="who-cell">${this.avatar(benef)} ${benef?.name || '?'}</span></td>
            <td>${tx.type === 'expense' ? `<span class="who-cell">${this.avatar(payer)} ${payer?.name || '?'}</span>` : '<span style="color:var(--text-faint)">—</span>'}</td>
            <td><span class="chip"><i class="fas ${pm?.icon || 'fa-money-bill'}"></i> ${pm?.label || tx.paymentMethod}</span></td>
            <td>${amt}</td>
            <td style="white-space:nowrap;">
                <button class="icon-btn btn-sm" style="width:32px;height:32px;" onclick="app.editTransaction('${tx.id}')" aria-label="Modifier"><i class="fas fa-pen"></i></button>
                <button class="icon-btn btn-sm" style="width:32px;height:32px;" onclick="app.deleteTransaction('${tx.id}')" aria-label="Supprimer"><i class="fas fa-trash"></i></button>
            </td></tr>`;
    },

    // ---------- Transactions ----------
    renderTable(data, page = 1) {
        const filters = {
            search: val('search-input'), type: val('filter-type'), category: val('filter-category'),
            member: val('filter-member'), payment: val('filter-payment'),
            dateFrom: val('filter-date-from'), dateTo: val('filter-date-to')
        };
        const all = F.filterTransactions(data.transactions, filters), per = 12, totalPages = Math.ceil(all.length / per);
        const txs = all.slice((page - 1) * per, page * per);
        const tbody = document.querySelector('#transactions-table tbody');
        if (!txs.length) {
            tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><i class="fas fa-inbox"></i>Aucune transaction trouvée</div></td></tr>`;
            document.getElementById('pagination').innerHTML = ''; return;
        }
        tbody.innerHTML = txs.map(tx => this.txRow(data, tx, 'full')).join('');
        let p = '';
        if (totalPages > 1) {
            p += `<button class="page-btn" ${page === 1 ? 'disabled' : ''} onclick="app.renderPage(${page - 1})"><i class="fas fa-chevron-left"></i></button>`;
            for (let i = 1; i <= totalPages; i++) p += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="app.renderPage(${i})">${i}</button>`;
            p += `<button class="page-btn" ${page === totalPages ? 'disabled' : ''} onclick="app.renderPage(${page + 1})"><i class="fas fa-chevron-right"></i></button>`;
        }
        document.getElementById('pagination').innerHTML = p;
    },

    // ---------- Famille ----------
    renderMembers(data, y, m) {
        const md = F.memberData(data, y, m);
        document.getElementById('members-grid').innerHTML = data.members.map(mem => {
            const s = md[mem.id] || { income: 0, expenseBenef: 0, selfPaid: 0, parentPaid: 0, net: 0 };
            const isKid = mem.role === 'child';
            const total = s.expenseBenef || 1;
            const selfPct = isKid ? (s.selfPaid / total * 100) : 0;
            return `<button class="member-card" onclick="app.openMemberModal('${mem.id}')">
                <div class="m-head">
                    ${this.avatar(mem, true)}
                    <div><div class="member-name">${mem.name}</div>
                    <span class="member-role"><i class="fas fa-${isKid ? 'child' : 'user'}"></i> ${isKid ? 'Enfant' : 'Adulte'}</span></div>
                </div>
                ${isKid ? `
                    <div class="budget-figures"><span>Auto-payé ${this.fmt(s.selfPaid)}</span><span>Parent ${this.fmt(s.parentPaid)}</span></div>
                    <div class="progress-bar"><div class="progress-fill" style="width:${selfPct}%;background:${mem.color}"></div></div>
                ` : `
                    <div class="budget-figures"><span>Solde net</span><span style="color:${s.net >= 0 ? 'var(--income)' : 'var(--expense)'}">${this.fmt(s.net)}</span></div>
                    <div class="progress-bar"><div class="progress-fill" style="width:${s.income ? Math.min(100, s.expenseBenef / s.income * 100) : 0}%;background:${mem.color}"></div></div>
                `}
                <div class="m-stats">
                    <div class="m-stat"><div class="v" style="color:var(--income)">${this.fmt(s.income)}</div><div class="l">Revenus</div></div>
                    <div class="m-stat"><div class="v" style="color:var(--expense)">${this.fmt(s.expenseBenef)}</div><div class="l">${isKid ? 'Coût' : 'Dépenses'}</div></div>
                </div>
            </button>`;
        }).join('');
    },

    renderMemberModal(data, id, y, m) {
        const mem = F.memberById(data.members, id);
        const d = F.memberData(data, y, m)[id];
        const isKid = mem.role === 'child';
        document.getElementById('member-modal-title').innerHTML = `${this.avatar(mem)} ${mem.name} · ${isKid ? 'Enfant' : 'Adulte'}`;
        const txs = F.txInMonth(data.transactions, y, m).filter(t => t.member === id || t.paidBy === id)
            .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
        const stat = (l, v, c) => `<div class="health-card" style="padding:14px"><div class="h-name">${l}</div><div class="h-value" style="font-size:1.25rem;color:${c || 'var(--text)'}">${v}</div></div>`;
        let metrics = `
            ${stat('Revenus', this.fmt(d.income), 'var(--income)')}
            ${stat(isKid ? 'Coût total' : 'Dépenses', this.fmt(d.expenseBenef), 'var(--expense)')}
            ${stat('Solde net', this.fmt(d.net), d.net >= 0 ? 'var(--income)' : 'var(--expense)')}`;
        if (isKid) metrics += `${stat('Auto-payé', this.fmt(d.selfPaid))}${stat('Payé par un parent', this.fmt(d.parentPaid), 'var(--brand)')}${stat('Argent de poche', this.fmt(d.pocket), 'var(--savings)')}`;
        else metrics += `${stat('Total réglé (sorties)', this.fmt(d.paidByThem))}`;

        const rows = txs.length ? txs.map(t => {
            const cat = F.categoryById(data.categories, t.type, t.category), payer = F.memberById(data.members, t.paidBy);
            const onBehalf = t.type === 'expense' && t.paidBy !== t.member;
            return `<tr><td>${this.date(t.date)}</td><td>${t.label}${onBehalf ? `<span class="paid-by-note">payé par ${payer?.name}</span>` : ''}</td>
                <td><span class="chip"><i class="fas ${cat?.icon}"></i> ${cat?.name}</span></td>
                <td class="${t.type === 'income' ? 'amount-income' : 'amount-expense'}">${t.type === 'income' ? '+' : '−'} ${this.fmt2(t.amount)}</td></tr>`;
        }).join('') : `<tr><td colspan="4"><div class="empty-state"><i class="fas fa-inbox"></i>Aucune transaction ce mois</div></td></tr>`;

        document.getElementById('member-modal-body').innerHTML = `
            <div class="health-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:18px;">${metrics}</div>
            <div class="card-title" style="margin-bottom:12px;">Transactions du mois</div>
            <div class="table-container"><table><thead><tr><th>Date</th><th>Description</th><th>Catégorie</th><th>Montant</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    },

    // ---------- Budgets ----------
    renderBudgets(data, y, m) {
        const list = F.budgetStatus(data, y, m);
        const totalBudget = list.reduce((s, c) => s + c.budget, 0);
        const totalSpent = list.reduce((s, c) => s + c.spent, 0);
        document.getElementById('budget-total').textContent = this.fmt(totalBudget);
        document.getElementById('budget-spent').textContent = this.fmt(totalSpent);
        document.getElementById('budget-spent-meta').innerHTML = totalBudget ? `<span class="muted">${(totalSpent / totalBudget * 100).toFixed(0)}% du budget</span>` : '';
        const left = totalBudget - totalSpent;
        const le = document.getElementById('budget-left'); le.textContent = this.fmt(left); le.style.color = left >= 0 ? 'var(--income)' : 'var(--expense)';
        document.getElementById('budget-left-meta').textContent = left >= 0 ? 'Dans l\'enveloppe' : 'Dépassement';

        document.getElementById('budget-list').innerHTML = list.map(c => {
            const ratio = c.budget ? c.spent / c.budget : (c.spent ? 1.5 : 0);
            const pct = Math.min(100, ratio * 100);
            const col = ratio > 1 ? 'var(--bad)' : ratio > 0.85 ? 'var(--warn)' : 'var(--good)';
            return `<div class="budget-row">
                <div class="budget-name"><span class="budget-cat-icon" style="background:${c.color}"><i class="fas ${c.icon}"></i></span>${c.name}</div>
                <div>
                    <div class="budget-figures"><span>${this.fmt(c.spent)} dépensés</span><span>${c.budget ? this.fmt(c.budget) : 'pas de budget'}</span></div>
                    <div class="budget-track"><span style="width:${pct}%;background:${col}"></span></div>
                </div>
                <input type="number" min="0" step="10" class="form-control budget-input" value="${c.budget}" onchange="app.setBudget('${c.id}', this.value)" aria-label="Budget ${c.name}">
            </div>`;
        }).join('');
    },

    // ---------- Selects (modal + filtres) ----------
    populateSelects(data) {
        const type = document.querySelector('.seg-card.selected')?.dataset.type || 'expense';
        const catSel = document.getElementById('tx-category'), memSel = document.getElementById('tx-member'),
              paidSel = document.getElementById('tx-paidby'), paySel = document.getElementById('tx-payment');
        const fCat = document.getElementById('filter-category'), fMem = document.getElementById('filter-member'), fPay = document.getElementById('filter-payment');
        const cv = catSel.value, mv = memSel.value, pv = paidSel.value;

        catSel.innerHTML = '<option value="">Choisir...</option>';
        fCat.innerHTML = '<option value="">Toutes catégories</option>';
        data.categories[type]?.forEach(c => catSel.innerHTML += `<option value="${c.id}">${c.name}</option>`);
        [...data.categories.expense, ...data.categories.income].forEach(c => fCat.innerHTML += `<option value="${c.id}">${c.name}</option>`);

        memSel.innerHTML = ''; paidSel.innerHTML = '';
        fMem.innerHTML = '<option value="">Tous les membres</option>';
        data.members.forEach(m => {
            memSel.innerHTML += `<option value="${m.id}">${m.name}</option>`;
            paidSel.innerHTML += `<option value="${m.id}">${m.name}</option>`;
            fMem.innerHTML += `<option value="${m.id}">${m.name}</option>`;
        });

        paySel.innerHTML = ''; fPay.innerHTML = '<option value="">Tous moyens</option>';
        Object.entries(PAYMENTS).forEach(([k, v]) => {
            paySel.innerHTML += `<option value="${k}">${v.label}</option>`;
            fPay.innerHTML += `<option value="${k}">${v.label}</option>`;
        });

        catSel.value = cv || ''; memSel.value = mv || ''; paidSel.value = pv || '';
    }
};
