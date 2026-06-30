// =============================================================
// auth.js · Authentification par lien magique + amorçage du foyer
// Affiche un écran plein page tant que l'utilisateur n'est pas
// connecté ET rattaché à un foyer. Chargé dynamiquement, uniquement
// en mode cloud (voir app.js).
// =============================================================

import { sb } from './data/sbClient.js';

const redirectTo = () => window.location.origin + window.location.pathname;

export const Auth = {
    async session() {
        const { data } = await sb.auth.getSession();
        return data.session;
    },

    // Renvoie true si connecté + foyer prêt. Sinon affiche l'écran adéquat.
    async ensureReady() {
        const session = await this.session();
        if (!session) { this.renderGate(this._loginView()); return false; }

        const { data, error } = await sb.from('members').select('household_id').eq('user_id', session.user.id).limit(1);
        if (error) { this.renderGate(this._errorView(error.message)); return false; }
        if (!data || !data.length) { this.renderGate(this._onboardingView(session)); return false; }

        this.removeGate();
        return true;
    },

    async signOut() { await sb.auth.signOut(); window.location.reload(); },

    // ---------- vues ----------
    _loginView() {
        return {
            icon: 'fa-wallet',
            title: 'FamilyBudget',
            subtitle: 'Connecte-toi pour accéder au budget de la famille.',
            html: `
                <label class="form-label" for="auth-email">Adresse email</label>
                <input type="email" id="auth-email" class="form-input" placeholder="prenom@email.com" autocomplete="email">
                <button class="btn btn-primary" id="auth-send" style="width:100%;margin-top:14px;justify-content:center;">
                    <i class="fas fa-paper-plane"></i> Recevoir le lien de connexion
                </button>
                <p class="form-hint" style="text-align:center;margin-top:14px;">Tu recevras un lien par email, sans mot de passe à retenir.</p>`,
            wire: () => {
                const send = document.getElementById('auth-send');
                send.addEventListener('click', async () => {
                    const email = document.getElementById('auth-email').value.trim();
                    if (!email) return;
                    send.disabled = true; send.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Envoi...';
                    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
                    if (error) {
                        send.disabled = false; send.innerHTML = '<i class="fas fa-paper-plane"></i> Recevoir le lien de connexion';
                        this._setMessage(error.message, 'bad');
                    } else {
                        this.renderGate(this._sentView(email));
                    }
                });
            }
        };
    },

    _sentView(email) {
        return {
            icon: 'fa-envelope-circle-check',
            title: 'Email envoyé',
            subtitle: `Un lien de connexion vient d'être envoyé à ${email}. Ouvre-le sur cet appareil pour continuer.`,
            html: `<button class="btn btn-secondary" id="auth-back" style="width:100%;justify-content:center;"><i class="fas fa-arrow-left"></i> Utiliser une autre adresse</button>`,
            wire: () => document.getElementById('auth-back').addEventListener('click', () => this.renderGate(this._loginView()))
        };
    },

    _onboardingView(session) {
        return {
            icon: 'fa-people-roof',
            title: 'Créons ton foyer',
            subtitle: 'Première connexion : on prépare le budget de ta famille.',
            html: `
                <label class="form-label" for="ob-house">Nom du foyer</label>
                <input type="text" id="ob-house" class="form-input" placeholder="Ex : Famille Martin" value="Ma famille">
                <label class="form-label" for="ob-name" style="margin-top:12px;">Ton prénom</label>
                <input type="text" id="ob-name" class="form-input" placeholder="Ex : Papa" value="Papa">
                <button class="btn btn-primary" id="ob-create" style="width:100%;margin-top:16px;justify-content:center;">
                    <i class="fas fa-check"></i> Créer le foyer
                </button>
                <p class="form-hint" style="margin-top:12px;">Les autres membres (Maman + 3 enfants) seront créés automatiquement, renommables ensuite.</p>`,
            wire: () => {
                const btn = document.getElementById('ob-create');
                btn.addEventListener('click', async () => {
                    const house = document.getElementById('ob-house').value.trim() || 'Ma famille';
                    const name = document.getElementById('ob-name').value.trim() || 'Moi';
                    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Création...';
                    const { error } = await sb.rpc('create_household', { p_household_name: house, p_member_name: name });
                    if (error) {
                        btn.disabled = false; btn.innerHTML = '<i class="fas fa-check"></i> Créer le foyer';
                        this._setMessage(error.message, 'bad');
                    } else {
                        window.location.reload();
                    }
                });
            }
        };
    },

    _errorView(msg) {
        return {
            icon: 'fa-triangle-exclamation',
            title: 'Erreur',
            subtitle: msg,
            html: `<button class="btn btn-secondary" id="auth-retry" style="width:100%;justify-content:center;">Réessayer</button>`,
            wire: () => document.getElementById('auth-retry').addEventListener('click', () => window.location.reload())
        };
    },

    // ---------- rendu de l'écran ----------
    renderGate(view) {
        this.removeGate();
        const el = document.createElement('div');
        el.id = 'auth-gate';
        el.className = 'auth-gate';
        el.innerHTML = `
            <div class="auth-card">
                <div class="auth-mark"><i class="fas ${view.icon}"></i></div>
                <h1 class="auth-title">${view.title}</h1>
                <p class="auth-subtitle">${view.subtitle}</p>
                <div class="auth-body">${view.html}</div>
                <div class="auth-message" id="auth-message"></div>
            </div>`;
        document.body.appendChild(el);
        view.wire?.();
    },

    removeGate() { document.getElementById('auth-gate')?.remove(); },

    _setMessage(msg, kind = 'bad') {
        const m = document.getElementById('auth-message');
        if (m) m.innerHTML = `<span class="pill ${kind}">${msg}</span>`;
    }
};
