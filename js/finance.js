// =============================================================
// finance.js · Calculs financiers PURS
// Aucune dépendance au DOM ni au stockage : ces fonctions reçoivent
// les données brutes et renvoient des métriques. Facilement testables,
// inchangées que la source soit localStorage ou Supabase.
//
// `data` = { transactions, members, categories, budgets }
// =============================================================

// ---- helpers ----
export function txInMonth(txs, y, m) {
    return txs.filter(t => { const d = new Date(t.date); return d.getFullYear() === y && d.getMonth() === m; });
}
export function sumType(txs, type) {
    return txs.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
}
export function categoryById(categories, type, id) {
    return categories[type]?.find(c => c.id === id);
}
export function categoryLabel(categories, type, id) {
    return categoryById(categories, type, id)?.name || id;
}
export function memberById(members, id) {
    return members.find(m => m.id === id);
}
export function isChild(members, id) {
    return memberById(members, id)?.role === 'child';
}
export function adults(members) { return members.filter(m => m.role === 'adult'); }
export function children(members) { return members.filter(m => m.role === 'child'); }

// ---- filtrage (page Transactions) ----
export function filterTransactions(txs, filters = {}) {
    let r = [...txs];
    if (filters.type) r = r.filter(t => t.type === filters.type);
    if (filters.category) r = r.filter(t => t.category === filters.category);
    if (filters.member) r = r.filter(t => t.member === filters.member || t.paidBy === filters.member);
    if (filters.payment) r = r.filter(t => t.paymentMethod === filters.payment);
    if (filters.dateFrom) r = r.filter(t => t.date >= filters.dateFrom);
    if (filters.dateTo) r = r.filter(t => t.date <= filters.dateTo);
    if (filters.search) {
        const s = filters.search.toLowerCase();
        r = r.filter(t => t.label.toLowerCase().includes(s) || (t.notes || '').toLowerCase().includes(s));
    }
    return r.sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function recentTransactions(txs, limit = 6) {
    return [...txs].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit);
}

// ---- métriques du mois ----
export function getStats(data, y, m) {
    const { transactions, members, categories } = data;
    const cur = txInMonth(transactions, y, m);
    const income = sumType(cur, 'income');
    const expense = sumType(cur, 'expense');
    const balance = income - expense;

    const exp = cur.filter(t => t.type === 'expense');
    let needs = 0, wants = 0, savings = 0, fixedCosts = 0;
    exp.forEach(t => {
        const c = categoryById(categories, 'expense', t.category);
        const b = c?.bucket || 'wants';
        if (b === 'needs') needs += t.amount; else if (b === 'savings') savings += t.amount; else wants += t.amount;
        if (c?.fixed) fixedCosts += t.amount;
    });

    const prevM = m === 0 ? 11 : m - 1, prevY = m === 0 ? y - 1 : y;
    const prev = txInMonth(transactions, prevY, prevM);
    const prevIncome = sumType(prev, 'income'), prevExpense = sumType(prev, 'expense');

    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const now = new Date();
    const isCurrent = now.getFullYear() === y && now.getMonth() === m;
    const daysElapsed = isCurrent ? now.getDate() : daysInMonth;

    return {
        income, expense, balance,
        savingsRate: income ? (balance / income * 100) : 0,
        needs, wants, savings,
        fixedCosts, fixedRatio: income ? (fixedCosts / income * 100) : 0,
        restAVivre: income - fixedCosts,
        perMember: expense / (members.length || 1),
        perDay: expense / daysElapsed,
        incomeChange: prevIncome ? ((income - prevIncome) / prevIncome * 100) : null,
        expenseChange: prevExpense ? ((expense - prevExpense) / prevExpense * 100) : null,
        emergencyMonths: emergencyMonths(transactions)
    };
}

// Fonds d'urgence : cumul de l'épargne / dépense mensuelle moyenne (12 mois)
export function emergencyMonths(transactions) {
    const pot = transactions.filter(t => t.type === 'expense' && t.category === 'epargne').reduce((s, t) => s + t.amount, 0);
    const now = new Date(); let total = 0, months = 0;
    for (let i = 0; i < 12; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const e = sumType(txInMonth(transactions, d.getFullYear(), d.getMonth()), 'expense');
        if (e > 0) { total += e; months++; }
    }
    const avg = months ? total / months : 0;
    return avg ? pot / avg : 0;
}

export function monthlyData(transactions, months, refY, refM) {
    const res = [];
    for (let i = months - 1; i >= 0; i--) {
        const d = new Date(refY, refM - i, 1);
        const txs = txInMonth(transactions, d.getFullYear(), d.getMonth());
        res.push({
            label: d.toLocaleString('fr-FR', { month: 'short', year: '2-digit' }),
            income: sumType(txs, 'income'),
            expense: sumType(txs, 'expense')
        });
    }
    return res;
}

export function categoryData(data, type, y, m, limit = 8) {
    const { transactions, categories } = data;
    const cur = txInMonth(transactions, y, m).filter(t => t.type === type);
    const map = {};
    cur.forEach(t => map[t.category] = (map[t.category] || 0) + t.amount);
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, limit)
        .map(([cat, amount]) => ({
            category: cat, amount,
            label: categoryLabel(categories, type, cat),
            color: categoryById(categories, type, cat)?.color || '#94a3b8'
        }));
}

// Métriques par membre (bénéficiaire vs payeur)
export function memberData(data, y, m) {
    const { transactions, members } = data;
    const cur = txInMonth(transactions, y, m);
    const res = {};
    members.forEach(mem => {
        const asBenef = cur.filter(t => t.member === mem.id);
        const expenseBenef = sumType(asBenef, 'expense');
        const income = sumType(asBenef, 'income');
        const paidByThem = cur.filter(t => t.type === 'expense' && t.paidBy === mem.id).reduce((s, t) => s + t.amount, 0);
        const selfPaid = asBenef.filter(t => t.type === 'expense' && t.paidBy === mem.id).reduce((s, t) => s + t.amount, 0);
        const parentPaid = expenseBenef - selfPaid;
        const pocket = asBenef.filter(t => t.type === 'expense' && t.category === 'argent-poche').reduce((s, t) => s + t.amount, 0);
        res[mem.id] = { income, expenseBenef, paidByThem, selfPaid, parentPaid, pocket, net: income - expenseBenef };
    });
    return res;
}

export function paymentData(transactions, y, m) {
    const map = {};
    txInMonth(transactions, y, m).filter(t => t.type === 'expense')
        .forEach(t => map[t.paymentMethod] = (map[t.paymentMethod] || 0) + t.amount);
    return map;
}

export function budgetStatus(data, y, m) {
    const { transactions, categories, budgets } = data;
    const cur = txInMonth(transactions, y, m).filter(t => t.type === 'expense');
    const spentMap = {};
    cur.forEach(t => spentMap[t.category] = (spentMap[t.category] || 0) + t.amount);
    return categories.expense.map(c => ({
        id: c.id, name: c.name, icon: c.icon, color: c.color,
        budget: budgets[c.id] || 0, spent: spentMap[c.id] || 0
    }));
}
