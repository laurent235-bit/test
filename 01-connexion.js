// ============================================================
// 0. IDENTITÉ UTILISATEUR
// ============================================================
// Identifiant du FOYER (valeur de la colonne "proprietaire").
// Il n'est plus saisi à la main : il vient du compte connecté (Supabase Auth).
let utilisateurActuel = null;

// ------------------------------------------------------------
// CONNEXION / FOYER
// ------------------------------------------------------------
let _resoudreEtapeAuth = null;
function attendreEtapeAuth() {
    return new Promise(resolve => { _resoudreEtapeAuth = resolve; });
}
function terminerEtapeAuth(valeur) {
    if (_resoudreEtapeAuth) { const r = _resoudreEtapeAuth; _resoudreEtapeAuth = null; r(valeur); }
}

function afficherEcranAuth(etape) {
    document.getElementById('ecran-auth').style.display = 'flex';
    ['connexion', 'foyer', 'nouveau-mdp'].forEach(e => {
        document.getElementById('auth-' + e).style.display = (e === etape) ? 'block' : 'none';
    });
    messageAuth('');
}
function masquerEcranAuth() {
    document.getElementById('ecran-auth').style.display = 'none';
}
function messageAuth(texte, erreur = true) {
    const el = document.getElementById('auth-message');
    el.textContent = texte;
    el.style.color = erreur ? '#c53030' : '#2f855a';
}
function traduireErreurAuth(msg) {
    msg = msg || '';
    if (/Invalid login credentials/i.test(msg)) return 'Email ou mot de passe incorrect.';
    if (/Email not confirmed/i.test(msg)) return "Ton email n'est pas encore confirmé : clique sur le lien reçu par mail.";
    if (/already registered/i.test(msg)) return 'Un compte existe déjà avec cet email.';
    if (/at least 6 characters|Password should be/i.test(msg)) return 'Le mot de passe doit faire au moins 6 caractères.';
    if (/rate limit|too many/i.test(msg)) return 'Trop de tentatives, réessaie dans quelques minutes.';
    if (/Code invalide/i.test(msg)) return "Code d'invitation invalide.";
    if (/déjà partie/i.test(msg)) return "Ce compte fait déjà partie d'un foyer.";
    return msg;
}
function lireIdentifiants() {
    const email = document.getElementById('auth-email').value.trim();
    const mdp = document.getElementById('auth-mdp').value;
    if (!email || !mdp) { messageAuth('Renseigne ton email et ton mot de passe.'); return null; }
    return { email, mdp };
}

async function seConnecter() {
    const id = lireIdentifiants(); if (!id) return;
    messageAuth('Connexion…', false);
    const { error } = await monSupabase.auth.signInWithPassword({ email: id.email, password: id.mdp });
    if (error) return messageAuth(traduireErreurAuth(error.message));
    terminerEtapeAuth(true);
}

async function creerCompte() {
    const id = lireIdentifiants(); if (!id) return;
    messageAuth('Création du compte…', false);
    const { data, error } = await monSupabase.auth.signUp({
        email: id.email, password: id.mdp,
        options: { emailRedirectTo: location.origin + location.pathname }
    });
    if (error) return messageAuth(traduireErreurAuth(error.message));
    if (data.session) return terminerEtapeAuth(true);
    messageAuth('📧 Compte créé ! Confirme ton email avec le lien reçu, puis connecte-toi.', false);
}

async function motDePasseOublie() {
    const email = document.getElementById('auth-email').value.trim();
    if (!email) return messageAuth("Renseigne d'abord ton email.");
    const { error } = await monSupabase.auth.resetPasswordForEmail(email, {
        redirectTo: location.origin + location.pathname
    });
    if (error) return messageAuth(traduireErreurAuth(error.message));
    messageAuth('📧 Si ce compte existe, un lien de réinitialisation vient de partir.', false);
}

async function enregistrerNouveauMdp() {
    const mdp = document.getElementById('auth-nouveau-mdp-champ').value;
    const { error } = await monSupabase.auth.updateUser({ password: mdp });
    if (error) return messageAuth(traduireErreurAuth(error.message));
    messageAuth('✅ Mot de passe changé.', false);
    setTimeout(() => location.replace(location.origin + location.pathname), 1200);
}

async function chargerFoyer() {
    const { data, error } = await monSupabase.rpc('mon_foyer');
    if (error) { console.error('Foyer :', error.message); return null; }
    return data || null;
}

async function creerFoyer() {
    const nom = document.getElementById('auth-nom-foyer').value.trim();
    const { data, error } = await monSupabase.rpc('creer_foyer', { p_nom: nom });
    if (error) return messageAuth(traduireErreurAuth(error.message));
    terminerEtapeAuth(data);
}

async function rejoindreFoyer() {
    const code = document.getElementById('auth-code-foyer').value.trim();
    if (!code) return messageAuth("Entre le code d'invitation.");
    const { data, error } = await monSupabase.rpc('rejoindre_foyer', { p_code: code });
    if (error) return messageAuth(traduireErreurAuth(error.message));
    terminerEtapeAuth(data);
}

// Bloque le démarrage tant que l'utilisateur n'est pas connecté ET rattaché à un foyer
async function assurerConnexion() {
    // Retour depuis le lien "mot de passe oublié"
    if (/type=recovery/.test(location.hash)) {
        afficherEcranAuth('nouveau-mdp');
        await attendreEtapeAuth(); // ne se résout pas : la page se recharge après le changement
    }

    const { data: { session } } = await monSupabase.auth.getSession();
    if (!session) {
        afficherEcranAuth('connexion');
        await attendreEtapeAuth();
    }

    let foyer = await chargerFoyer();
    if (!foyer) {
        afficherEcranAuth('foyer');
        foyer = await attendreEtapeAuth();
    }

    utilisateurActuel = foyer;
    localStorage.setItem('monFrigo_User', foyer); // simple cache, la sécurité est côté serveur
    masquerEcranAuth();

    // Session expirée ou déconnexion dans un autre onglet → retour à l'écran de connexion
    monSupabase.auth.onAuthStateChange((evenement) => {
        if (evenement === 'SIGNED_OUT') location.reload();
    });
}

async function seDeconnecter() {
    localStorage.removeItem('monFrigo_User');
    await monSupabase.auth.signOut();
    location.reload();
}

async function ouvrirMonCompte() {
    const { data: { user } } = await monSupabase.auth.getUser();
    document.getElementById('compte-email').textContent = user?.email || '—';
    const { data } = await monSupabase.rpc('infos_foyer');
    const f = (data && data[0]) || {};
    document.getElementById('compte-foyer').textContent = f.nom || '—';
    document.getElementById('compte-code').textContent = f.code_invitation || '—';
    document.getElementById('compte-membres').textContent = f.nb_membres || '—';
    document.getElementById('modal-compte').style.display = 'flex';
}
function fermerMonCompte() {
    document.getElementById('modal-compte').style.display = 'none';
}
function copierCodeFoyer() {
    const code = document.getElementById('compte-code').textContent;
    navigator.clipboard?.writeText(code).then(() => afficherToast('📋 Code copié'));
}

// En-têtes pour les Workers : on joint le jeton de session, que le Worker vérifie
async function entetesIA() {
    const h = { 'Content-Type': 'application/json' };
    const { data: { session } } = await monSupabase.auth.getSession();
    if (session) h['Authorization'] = 'Bearer ' + session.access_token;
    return h;
}
