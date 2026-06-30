// =============================================================
// config.js · Données de référence et constantes
// Aucune dépendance. Importé par les autres modules.
// =============================================================

export const STORAGE_KEY = 'familybudget_data_v2';
export const THEME_KEY = 'familybudget_theme';

// Moyens de paiement (inclut le prélèvement)
export const PAYMENTS = {
    card:         { label: 'Carte bancaire', icon: 'fa-credit-card',     color: '#4f46e5' },
    direct_debit: { label: 'Prélèvement',    icon: 'fa-arrows-rotate',   color: '#0ea5e9' },
    transfer:     { label: 'Virement',       icon: 'fa-right-left',      color: '#059669' },
    cash:         { label: 'Espèces',        icon: 'fa-money-bill-wave', color: '#d97706' },
    check:        { label: 'Chèque',         icon: 'fa-money-check',     color: '#ec4899' }
};

export const DEFAULT_MEMBERS = [
    { id: 'papa',    name: 'Papa',  role: 'adult', color: '#4f46e5', avatar: 'P' },
    { id: 'maman',   name: 'Maman', role: 'adult', color: '#ec4899', avatar: 'M' },
    { id: 'enfant1', name: 'Lucas', role: 'child', color: '#059669', avatar: 'L' },
    { id: 'enfant2', name: 'Emma',  role: 'child', color: '#d97706', avatar: 'E' },
    { id: 'enfant3', name: 'Tom',   role: 'child', color: '#8b5cf6', avatar: 'T' }
];

// bucket: needs | wants | savings  ·  fixed: charge fixe récurrente
export const DEFAULT_CATEGORIES = {
    income: [
        { id: 'salary', name: 'Salaires', icon: 'fa-briefcase', color: '#4f46e5' },
        { id: 'aides', name: 'Aides & Allocations', icon: 'fa-hand-holding-dollar', color: '#059669' },
        { id: 'remboursement', name: 'Remboursements', icon: 'fa-rotate-left', color: '#06b6d4' },
        { id: 'interets', name: 'Intérêts & Dividendes', icon: 'fa-percent', color: '#8b5cf6' },
        { id: 'autres-rev', name: 'Autres revenus', icon: 'fa-circle-plus', color: '#64748b' }
    ],
    expense: [
        { id: 'logement', name: 'Logement', icon: 'fa-house', color: '#f97316', bucket: 'needs', fixed: true },
        { id: 'alimentation', name: 'Alimentation', icon: 'fa-cart-shopping', color: '#ef4444', bucket: 'needs', fixed: false },
        { id: 'transport', name: 'Transport', icon: 'fa-car', color: '#eab308', bucket: 'needs', fixed: false },
        { id: 'sante', name: 'Santé', icon: 'fa-heart-pulse', color: '#ec4899', bucket: 'needs', fixed: false },
        { id: 'education', name: 'Éducation', icon: 'fa-graduation-cap', color: '#3b82f6', bucket: 'needs', fixed: false },
        { id: 'telecom', name: 'Télécom & Internet', icon: 'fa-wifi', color: '#6366f1', bucket: 'needs', fixed: true },
        { id: 'assurances', name: 'Assurances', icon: 'fa-shield-halved', color: '#0ea5e9', bucket: 'needs', fixed: true },
        { id: 'impots', name: 'Impôts & Taxes', icon: 'fa-file-invoice-dollar', color: '#64748b', bucket: 'needs', fixed: true },
        { id: 'loisirs', name: 'Loisirs & Sorties', icon: 'fa-gamepad', color: '#8b5cf6', bucket: 'wants', fixed: false },
        { id: 'habits', name: 'Habits & Chaussures', icon: 'fa-shirt', color: '#14b8a6', bucket: 'wants', fixed: false },
        { id: 'argent-poche', name: 'Argent de poche', icon: 'fa-coins', color: '#f59e0b', bucket: 'wants', fixed: true },
        { id: 'epargne', name: 'Épargne', icon: 'fa-piggy-bank', color: '#10b981', bucket: 'savings', fixed: true },
        { id: 'autres-dep', name: 'Autres dépenses', icon: 'fa-ellipsis', color: '#94a3b8', bucket: 'wants', fixed: false }
    ]
};

export const DEFAULT_BUDGETS = {
    logement: 1100, alimentation: 850, transport: 320, sante: 150, education: 200,
    telecom: 80, assurances: 140, impots: 320, loisirs: 280, habits: 160,
    'argent-poche': 90, epargne: 550, 'autres-dep': 120
};
