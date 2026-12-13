// ============================================================
// 16. BORNE POUBELLE — LES PRODUITS EN ATTENTE
// La borne (borne.html) dépose les codes-barres scannés dans la
// table poubelle_attente. Ici, tu les valides : on réutilise le
// même retrait que le mode poubelle (historique, liste de courses…).
// ============================================================

let attenteBorne = [];   // groupes { cle, ean, ids[], nb, nom, produits[], enStock[] }

// ------------------------------------------------------------
// La carte sur l'accueil (cachée quand il n'y a rien à valider)
// ------------------------------------------------------------
function creerCarteBorne() {
    if (document.getElementById('carte-borne')) return;
    const accueil = document.getElementById('onglet-accueil');
    if (!accueil) return;

    const carte = document.createElement('div');
    carte.id = 'carte-borne';
    carte.className = 'carte-borne';
    carte.style.display = 'none';
    carte.innerHTML =
        '<div class="carte-borne-texte"><b id="carte-borne-titre"></b><small>Scannés à la borne poubelle</small></div>' +
        '<button type="button" onclick="ouvrirAttenteBorne()">Valider</button>';

    const bandeau = document.getElementById('bandeau-peremption');
    const titre = accueil.querySelector('.titre-onglet');
    if (bandeau && bandeau.parentNode === accueil) accueil.insertBefore(carte, bandeau.nextSibling);
    else if (titre) accueil.insertBefore(carte, titre.nextSibling);
    else accueil.prepend(carte);
}

async function compterAttenteBorne() {
    if (!monSupabase || !utilisateurActuel) return;
    const { count, error } = await monSupabase.from('poubelle_attente')
        .select('id', { count: 'exact', head: true });
    if (error) return;   // table pas encore créée : on ne montre rien
    const carte = document.getElementById('carte-borne');
    if (!carte) return;
    carte.style.display = count > 0 ? 'flex' : 'none';
    document.getElementById('carte-borne-titre').textContent =
        count + (count > 1 ? ' emballages à valider' : ' emballage à valider');
}

// ------------------------------------------------------------
// Charger et regrouper (2 pots de yaourt scannés = 1 ligne « ×2 »)
// ------------------------------------------------------------
async function chargerAttenteBorne() {
    const { data, error } = await monSupabase.from('poubelle_attente')
        .select('id, ean, nom, cree_le').order('cree_le');
    if (error) throw new Error(error.message);

    const groupes = {};
    (data || []).forEach(function(l) {
        const cle = codeMagasin(l.ean) ? racineCodeMagasin(l.ean) : l.ean;
        if (!groupes[cle]) groupes[cle] = { cle: cle, ean: l.ean, ids: [], nb: 0, nom: l.nom };
        groupes[cle].ids.push(l.id);
        groupes[cle].nb++;
    });

    const liste = Object.values(groupes);
    for (const g of liste) {
        const { data: produits } = await monSupabase.from('inventaire2')
            .select('id, nom, quantite, emplacement')
            .eq('proprietaire', utilisateurActuel)
            [methodeEan(g.ean)]('ean', valeurEan(g.ean))
            .neq('etat', 'Vide');
        g.produits = produits || [];
        g.enStock = g.produits.filter(function(x) { return (parseInt(x.quantite) || 0) > 0; });
    }
    attenteBorne = liste;
}

// Reconnu sans hésitation = un seul produit en stock pour ce code
function groupeSur(g) { return g.enStock && g.enStock.length === 1; }

// ------------------------------------------------------------
// La fenêtre « À valider »
// ------------------------------------------------------------
async function ouvrirAttenteBorne() {
    try {
        await chargerAttenteBorne();
    } catch (e) {
        afficherToast('❌ Impossible de lire la liste de la borne');
        return;
    }
    afficherAttenteBorne();
}

function fermerAttenteBorne() {
    const f = document.getElementById('fenetre-borne');
    if (f) f.remove();
    compterAttenteBorne();
    if (typeof chargerTout === 'function') chargerTout();
}

function afficherAttenteBorne() {
    let fond = document.getElementById('fenetre-borne');
    if (!fond) {
        fond = document.createElement('div');
        fond.id = 'fenetre-borne';
        fond.className = 'feuille-fond';
        fond.style.zIndex = '9000';   // sous les fenêtres de l'appli (quantité, association…)
        fond.onclick = function(e) { if (e.target === fond) fermerAttenteBorne(); };
        document.body.appendChild(fond);
    }
    fond.textContent = '';

    if (!attenteBorne.length) { fermerAttenteBorne(); afficherToast('✅ Tout est validé'); return; }

    const feuille = document.createElement('div');
    feuille.className = 'feuille feuille-borne';
    feuille.setAttribute('role', 'dialog');
    feuille.setAttribute('aria-label', 'Produits scannés à la borne');

    const titre = document.createElement('div');
    titre.className = 'feuille-titre';
    titre.textContent = 'Scannés à la borne';
    feuille.appendChild(titre);

    const surs = attenteBorne.filter(groupeSur);
    if (surs.length > 1) {
        const tout = document.createElement('button');
        tout.type = 'button';
        tout.className = 'borne-tout';
        tout.textContent = '✅ Valider les ' + surs.length + ' produits reconnus';
        tout.onclick = validerToutBorne;
        feuille.appendChild(tout);
    }

    const liste = document.createElement('div');
    liste.className = 'borne-liste';
    attenteBorne.forEach(function(g) { liste.appendChild(ligneBorne(g)); });
    feuille.appendChild(liste);

    const fermer = document.createElement('button');
    fermer.type = 'button';
    fermer.className = 'feuille-annuler';
    fermer.textContent = 'Fermer';
    fermer.onclick = fermerAttenteBorne;
    feuille.appendChild(fermer);

    fond.appendChild(feuille);
}

function ligneBorne(g) {
    const l = document.createElement('div');
    l.className = 'borne-ligne' + (groupeSur(g) ? '' : ' a-voir');

    const txt = document.createElement('div');
    txt.className = 'borne-ligne-texte';
    const b = document.createElement('b');
    const s = document.createElement('small');
    const fois = g.nb > 1 ? ' ×' + g.nb : '';

    if (groupeSur(g)) {
        const p = g.enStock[0];
        const q = parseInt(p.quantite) || 0;
        b.textContent = p.nom + fois;
        s.textContent = (p.emplacement || '') + ' · stock ' + q + ' → ' + Math.max(0, q - g.nb);
    } else if (g.enStock && g.enStock.length > 1) {
        b.textContent = g.enStock[0].nom + fois;
        s.textContent = 'Rangé à plusieurs endroits : à toi de choisir';
    } else if (g.produits && g.produits.length) {
        b.textContent = g.produits[0].nom + fois;
        s.textContent = 'Déjà à 0 dans ton stock : à vérifier';
    } else {
        b.textContent = (g.nom || 'Produit inconnu') + fois;
        s.textContent = 'Code ' + g.ean + ' : à identifier';
    }
    txt.appendChild(b); txt.appendChild(s);
    l.appendChild(txt);

    const actions = document.createElement('div');
    actions.className = 'borne-actions';
    const ok = document.createElement('button');
    ok.type = 'button';
    if (groupeSur(g)) {
        ok.className = 'borne-ok';
        ok.textContent = '✅';
        ok.setAttribute('aria-label', 'Retirer du stock');
        ok.onclick = function() { validerGroupeBorne(g); };
    } else {
        ok.className = 'borne-voir';
        ok.textContent = 'Choisir';
        ok.onclick = function() { identifierGroupeBorne(g); };
    }
    const non = document.createElement('button');
    non.type = 'button';
    non.className = 'borne-non';
    non.textContent = '✖';
    non.setAttribute('aria-label', 'Ignorer ce scan');
    non.onclick = function() { ignorerGroupeBorne(g); };
    actions.appendChild(ok); actions.appendChild(non);
    l.appendChild(actions);
    return l;
}

// ------------------------------------------------------------
// Les actions
// ------------------------------------------------------------
async function supprimerAttente(ids) {
    const { error } = await monSupabase.from('poubelle_attente').delete().in('id', ids);
    if (error) throw new Error(error.message);
}

// Retire du stock avec le même code que le mode poubelle.
// Renvoie false si le retrait n'a pas pu s'enregistrer.
async function retirerGroupeBorne(g) {
    const statut = document.getElementById('statut-scanner');
    if (statut) statut.textContent = '';
    produitARetirer = g.enStock[0];
    await appliquerRetrait(g.nb);
    if (statut && statut.textContent.indexOf('❌') === 0) return false;
    await supprimerAttente(g.ids);
    return true;
}

function fenetreAppliOuverte() {
    return ['modal-similaires', 'modal-quantite', 'modal-association'].some(function(id) {
        const el = document.getElementById(id);
        return el && el.style.display && el.style.display !== 'none';
    });
}

async function validerGroupeBorne(g) {
    try {
        const ok = await retirerGroupeBorne(g);
        if (ok) afficherToast('✅ ' + g.enStock[0].nom + ' retiré du stock');
    } catch (e) {
        afficherToast('❌ ' + e.message);
    }
    await rafraichirAttenteBorne();
}

async function validerToutBorne() {
    const surs = attenteBorne.filter(groupeSur);
    let faits = 0;
    for (const g of surs) {
        try {
            if (await retirerGroupeBorne(g)) faits++;
        } catch (e) { break; }
        // Produit épuisé avec un autre format en stock : l'appli te pose la question, on s'arrête là
        if (fenetreAppliOuverte()) {
            afficherToast('👆 Réponds à la question, puis rouvre la liste pour la suite', 4500);
            break;
        }
    }
    if (faits) afficherToast('✅ ' + faits + (faits > 1 ? ' produits retirés' : ' produit retiré'));
    await rafraichirAttenteBorne();
}

// Cas à vérifier : on passe la main au mode poubelle habituel
// (choix de l'emplacement, correction du code-barres, association…)
async function identifierGroupeBorne(g) {
    try { await supprimerAttente(g.ids); } catch (e) { afficherToast('❌ ' + e.message); return; }
    const f = document.getElementById('fenetre-borne');
    if (f) f.remove();
    compterAttenteBorne();
    if (g.nb > 1) afficherToast('ℹ️ Scanné ' + g.nb + ' fois : indique la quantité dans la fenêtre', 4000);
    await traiterEANContinu(g.ean);
}

async function ignorerGroupeBorne(g) {
    try { await supprimerAttente(g.ids); } catch (e) { afficherToast('❌ ' + e.message); return; }
    await rafraichirAttenteBorne();
}

async function rafraichirAttenteBorne() {
    try { await chargerAttenteBorne(); } catch (e) { return; }
    if (document.getElementById('fenetre-borne')) afficherAttenteBorne();
    compterAttenteBorne();
}

// ------------------------------------------------------------
// Démarrage : on attend que la connexion soit faite
// ------------------------------------------------------------
(function() {
    creerCarteBorne();
    const attendre = setInterval(function() {
        if (monSupabase && utilisateurActuel) {
            clearInterval(attendre);
            compterAttenteBorne();
            setInterval(function() {
                if (document.visibilityState === 'visible') compterAttenteBorne();
            }, 60000);
        }
    }, 1000);
    document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') compterAttenteBorne();
    });
})();
