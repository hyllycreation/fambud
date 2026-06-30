// =============================================================
// demo.js · Génération de données de démonstration réalistes
// Pure : reçoit la liste des membres, renvoie un tableau de transactions.
// =============================================================

import { adults as getAdults, children as getChildren } from './finance.js';

const LABELS = {
    logement: 'Loyer', alimentation: 'Courses', transport: 'Essence', sante: 'Pharmacie',
    education: 'Cantine', telecom: 'Box + mobiles', assurances: 'Assurance habitation',
    impots: 'Impôt sur le revenu', loisirs: 'Cinéma', habits: 'Vêtements',
    'argent-poche': 'Argent de poche', epargne: 'Versement épargne', 'autres-dep': 'Divers'
};

const rand = arr => arr[Math.floor(Math.random() * arr.length)];

export function generateDemoTransactions(members) {
    const adults = getAdults(members).map(m => m.id);
    const kids = getChildren(members).map(m => m.id);
    const txs = [];
    const now = new Date();

    for (let mo = 0; mo < 6; mo++) {
        const y = now.getFullYear(), m = now.getMonth() - mo;
        const day = d => new Date(y, m, d).toISOString().split('T')[0];
        const push = o => txs.push({ id: crypto.randomUUID(), notes: '', ...o });

        // salaires (2 adultes)
        adults.forEach((a, i) => push({ date: day(2 + i), type: 'income', amount: 2200 + Math.floor(Math.random() * 900), label: 'Salaire', category: 'salary', member: a, paidBy: a, paymentMethod: 'transfer' }));
        push({ date: day(5), type: 'income', amount: 380 + Math.floor(Math.random() * 80), label: 'Allocations familiales', category: 'aides', member: 'maman', paidBy: 'maman', paymentMethod: 'transfer' });

        // charges fixes par prélèvement / virement
        [['logement', 1080, 'papa', 'direct_debit'], ['telecom', 72, 'papa', 'direct_debit'], ['assurances', 135, 'maman', 'direct_debit'], ['epargne', 500, 'papa', 'transfer']]
            .forEach(([cat, amt, who, pm]) => push({ date: day(6), type: 'expense', amount: amt, label: LABELS[cat], category: cat, member: who, paidBy: who, paymentMethod: pm, notes: 'Mensuel' }));

        if (mo % 3 === 0) push({ date: day(15), type: 'expense', amount: 280 + Math.floor(Math.random() * 120), label: 'Impôt', category: 'impots', member: 'papa', paidBy: 'papa', paymentMethod: 'direct_debit' });

        // courses
        for (let i = 0; i < 4; i++) push({ date: day(3 + i * 7), type: 'expense', amount: 120 + Math.floor(Math.random() * 130), label: 'Courses', category: 'alimentation', member: rand(adults), paidBy: rand(adults), paymentMethod: rand(['card', 'card', 'cash']) });

        // transport
        push({ date: day(10), type: 'expense', amount: 90 + Math.floor(Math.random() * 90), label: 'Essence', category: 'transport', member: rand(adults), paidBy: rand(adults), paymentMethod: 'card' });

        // dépenses enfants : parfois payées par l'enfant, parfois par un parent
        kids.forEach(k => {
            const cat = rand(['loisirs', 'habits', 'education', 'sante', 'argent-poche']);
            const paidBy = cat === 'argent-poche' ? rand(adults) : (Math.random() > 0.5 ? k : rand(adults));
            push({ date: day(8 + Math.floor(Math.random() * 18)), type: 'expense', amount: 20 + Math.floor(Math.random() * 70), label: LABELS[cat], category: cat, member: k, paidBy, paymentMethod: paidBy === k ? 'cash' : rand(['card', 'cash']) });
        });

        // sortie discrétionnaire
        push({ date: day(20), type: 'expense', amount: 40 + Math.floor(Math.random() * 90), label: rand(['Restaurant', 'Cinéma', 'Sortie famille']), category: 'loisirs', member: rand(adults), paidBy: rand(adults), paymentMethod: 'card' });
    }
    return txs;
}
