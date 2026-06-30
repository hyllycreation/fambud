// =============================================================
// charts.js · Rendu des graphiques (Chart.js)
// `Chart` est un global fourni par le CDN chargé dans index.html.
// Les données viennent de finance.js ; aucun accès au stockage.
// =============================================================

import { PAYMENTS } from './config.js';
import * as F from './finance.js';

export const Charts = {
    charts: {},

    css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); },

    applyTheme() {
        Chart.defaults.color = this.css('--text-secondary');
        Chart.defaults.borderColor = this.css('--border');
        Chart.defaults.font.family = "'IBM Plex Sans', sans-serif";
    },

    grid() { return { color: this.css('--border'), drawBorder: false }; },
    legendBottom() { return { position: 'bottom', labels: { usePointStyle: true, padding: 14, boxWidth: 8 } }; },
    base() { return { responsive: true, maintainAspectRatio: false }; },
    destroy(id) { if (this.charts[id]) { this.charts[id].destroy(); delete this.charts[id]; } },

    empty(id) {
        const c = document.getElementById(id); if (!c) return;
        const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = this.css('--text-faint'); ctx.font = "14px 'IBM Plex Sans'"; ctx.textAlign = 'center';
        ctx.fillText('Aucune donnée pour ce mois', c.width / 2, c.height / 2);
    },

    expensePie(data, y, m) {
        this.destroy('pie');
        const d = F.categoryData(data, 'expense', y, m, 8);
        const el = document.getElementById('chart-expense-pie'); if (!el) return;
        if (!d.length) return this.empty('chart-expense-pie');
        this.charts.pie = new Chart(el, {
            type: 'doughnut',
            data: { labels: d.map(x => x.label), datasets: [{ data: d.map(x => x.amount), backgroundColor: d.map(x => x.color), borderWidth: 2, borderColor: this.css('--surface') }] },
            options: { ...this.base(), cutout: '64%', plugins: { legend: this.legendBottom() } }
        });
    },

    trendLine(data, y, m) {
        this.destroy('trend');
        const d = F.monthlyData(data.transactions, 6, y, m);
        this.charts.trend = new Chart(document.getElementById('chart-trend-line'), {
            type: 'line',
            data: { labels: d.map(x => x.label), datasets: [
                { label: 'Revenus', data: d.map(x => x.income), borderColor: this.css('--income'), backgroundColor: this.css('--income-soft'), fill: true, tension: .4, pointRadius: 3 },
                { label: 'Dépenses', data: d.map(x => x.expense), borderColor: this.css('--expense'), backgroundColor: this.css('--expense-soft'), fill: true, tension: .4, pointRadius: 3 }
            ] },
            options: { ...this.base(), plugins: { legend: this.legendBottom() }, scales: { y: { beginAtZero: true, grid: this.grid() }, x: { grid: { display: false } } } }
        });
    },

    categories(data, y, m) {
        this.destroy('cats');
        const d = F.categoryData(data, 'expense', y, m, 10);
        if (!d.length) return this.empty('chart-categories');
        this.charts.cats = new Chart(document.getElementById('chart-categories'), {
            type: 'bar',
            data: { labels: d.map(x => x.label), datasets: [{ data: d.map(x => x.amount), backgroundColor: d.map(x => x.color), borderRadius: 6 }] },
            options: { ...this.base(), indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: this.grid() }, y: { grid: { display: false } } } }
        });
    },

    buckets(data, y, m) {
        this.destroy('buckets');
        const s = F.getStats(data, y, m);
        if (!(s.needs + s.wants + s.savings)) return this.empty('chart-buckets');
        this.charts.buckets = new Chart(document.getElementById('chart-buckets'), {
            type: 'doughnut',
            data: { labels: ['Besoins (50%)', 'Envies (30%)', 'Épargne (20%)'], datasets: [{ data: [s.needs, s.wants, s.savings], backgroundColor: [this.css('--info'), this.css('--savings'), this.css('--income')], borderWidth: 2, borderColor: this.css('--surface') }] },
            options: { ...this.base(), cutout: '60%', plugins: { legend: this.legendBottom() } }
        });
    },

    members(data, y, m) {
        this.destroy('members');
        const md = F.memberData(data, y, m), mem = data.members;
        this.charts.members = new Chart(document.getElementById('chart-members'), {
            type: 'bar',
            data: { labels: mem.map(x => x.name), datasets: [{ label: 'Dépenses (€)', data: mem.map(x => md[x.id]?.expenseBenef || 0), backgroundColor: mem.map(x => x.color), borderRadius: 6 }] },
            options: { ...this.base(), plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: this.grid() }, x: { grid: { display: false } } } }
        });
    },

    payment(data, y, m) {
        this.destroy('pay');
        const pd = F.paymentData(data.transactions, y, m), entries = Object.entries(pd);
        if (!entries.length) return this.empty('chart-payment');
        this.charts.pay = new Chart(document.getElementById('chart-payment'), {
            type: 'polarArea',
            data: { labels: entries.map(([k]) => PAYMENTS[k]?.label || k), datasets: [{ data: entries.map(([, v]) => v), backgroundColor: entries.map(([k]) => PAYMENTS[k]?.color || '#94a3b8'), borderWidth: 0 }] },
            options: { ...this.base(), plugins: { legend: this.legendBottom() }, scales: { r: { grid: this.grid(), ticks: { display: false } } } }
        });
    },

    comparison(data, y, m) {
        this.destroy('comp');
        const d = F.monthlyData(data.transactions, 12, y, m);
        this.charts.comp = new Chart(document.getElementById('chart-comparison'), {
            type: 'line',
            data: { labels: d.map(x => x.label), datasets: [
                { label: 'Revenus', data: d.map(x => x.income), borderColor: this.css('--income'), backgroundColor: this.css('--income-soft'), fill: true, tension: .3, pointRadius: 2 },
                { label: 'Dépenses', data: d.map(x => x.expense), borderColor: this.css('--expense'), backgroundColor: this.css('--expense-soft'), fill: true, tension: .3, pointRadius: 2 }
            ] },
            options: { ...this.base(), plugins: { legend: this.legendBottom() }, scales: { y: { beginAtZero: true, grid: this.grid() }, x: { grid: { display: false } } } }
        });
    },

    childrenCost(data, y, m) {
        this.destroy('kids');
        const md = F.memberData(data, y, m), kids = F.children(data.members);
        if (!kids.length) return;
        this.charts.kids = new Chart(document.getElementById('chart-children-cost'), {
            type: 'bar',
            data: { labels: kids.map(k => k.name), datasets: [{ label: 'Coût (€)', data: kids.map(k => md[k.id]?.expenseBenef || 0), backgroundColor: kids.map(k => k.color), borderRadius: 6 }] },
            options: { ...this.base(), plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: this.grid() }, x: { grid: { display: false } } } }
        });
    },

    whoPays(data, y, m) {
        this.destroy('who');
        const md = F.memberData(data, y, m), kids = F.children(data.members);
        if (!kids.length) return;
        this.charts.who = new Chart(document.getElementById('chart-who-pays'), {
            type: 'bar',
            data: { labels: kids.map(k => k.name), datasets: [
                { label: 'Auto-payé', data: kids.map(k => md[k.id]?.selfPaid || 0), backgroundColor: this.css('--income'), borderRadius: 5, stack: 's' },
                { label: 'Payé par un parent', data: kids.map(k => md[k.id]?.parentPaid || 0), backgroundColor: this.css('--brand'), borderRadius: 5, stack: 's' }
            ] },
            options: { ...this.base(), plugins: { legend: this.legendBottom() }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, grid: this.grid() } } }
        });
    },

    // groupes de rafraîchissement
    dashboard(data, y, m) { this.expensePie(data, y, m); this.trendLine(data, y, m); },
    analytics(data, y, m) { this.categories(data, y, m); this.buckets(data, y, m); this.members(data, y, m); this.payment(data, y, m); this.comparison(data, y, m); },
    family(data, y, m) { this.childrenCost(data, y, m); this.whoPays(data, y, m); }
};
