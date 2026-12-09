 
let historiqueComplet = [];

// ============================================================
// ENREGISTRER UNE ACTION DANS L'HISTORIQUE
// À appeler à chaque scan
// ============================================================
async function enregistrerHistorique(produit, action, quantite, quantiteRestante) {
    try {
        await monSupabase.from('historique_scans').insert([{
            produit_id: produit.id,
            nom_produit: produit.nom,
            action: action,
            quantite: quantite || 1,
            quantite_restante: quantiteRestante,
            emplacement: produit.emplacement || null,
            proprietaire: utilisateurActuel
        }]);
    } catch (err) {
        console.log('Historique non enregistré:', err.message);
    }
}

// ============================================================
// OUVRIR L'HISTORIQUE
// ============================================================
async function ouvrirHistoriqueScans() {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('❌ Connecte-toi d\'abord !');
        return;
    }

    document.getElementById('modal-historique').style.display = 'flex';
    document.getElementById('recherche-historique').value = '';
    await chargerHistorique();
}

// ============================================================
// CHARGER L'HISTORIQUE DEPUIS SUPABASE
// ============================================================
async function chargerHistorique() {
    const liste = document.getElementById('liste-historique');
    liste.innerHTML = '<p style="text-align:center; color:#a0aec0; font-size:13px;">Chargement...</p>';

    try {
        const { data, error } = await monSupabase
            .from('historique_scans')
            .select('*')
            .eq('proprietaire', utilisateurActuel)
            .order('date_scan', { ascending: false })
            .limit(200);

        if (error) throw error;

        historiqueComplet = data || [];
        afficherHistorique(historiqueComplet);

    } catch (err) {
        console.error('Erreur chargement historique:', err);
        liste.innerHTML = '<p style="text-align:center; color:#e53e3e; font-size:13px;">❌ Erreur de chargement</p>';
    }
}

// ============================================================
// AFFICHER L'HISTORIQUE GROUPÉ PAR JOUR
// ============================================================
function afficherHistorique(donnees) {
    const liste = document.getElementById('liste-historique');

    if (!donnees.length) {
        liste.innerHTML = '<p style="text-align:center; color:#a0aec0; font-size:13px; padding:30px 0;">Aucun scan enregistré pour le moment</p>';
        return;
    }

    // Grouper par jour
    const groupes = {};
    donnees.forEach(h => {
        const date = new Date(h.date_scan);
        const cle = date.toISOString().split('T')[0];
        if (!groupes[cle]) groupes[cle] = [];
        groupes[cle].push(h);
    });

    const aujourdhui = new Date().toISOString().split('T')[0];
    const hier = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    let html = '';

    Object.keys(groupes).sort().reverse().forEach(cle => {
        // Titre du jour
        let titreJour;
        if (cle === aujourdhui) titreJour = "Aujourd'hui";
        else if (cle === hier) titreJour = "Hier";
        else {
            const d = new Date(cle);
            const jours = Math.floor((new Date() - d) / 86400000);
            titreJour = `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} — il y a ${jours}j`;
        }

        html += `<div style="margin-bottom:18px;">
            <b style="font-size:12px; color:#805ad5; text-transform:uppercase; display:block; margin-bottom:8px;">
                ${titreJour}
            </b>`;

        groupes[cle].forEach(h => {
            const heure = new Date(h.date_scan).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

            let icone, couleur, texteAction;
            switch(h.action) {
                case 'entame':
                    icone = '⚠️'; couleur = '#ed8936'; texteAction = 'entamé';
                    break;
                case 'vide':
                    icone = '🛒'; couleur = '#e53e3e'; texteAction = 'épuisé → courses';
                    break;
                case 'ajout':
                    icone = '➕'; couleur = '#38a169'; texteAction = `+${h.quantite}`;
                    break;
                default:
                    icone = '🗑️'; couleur = '#4a5568';
                    texteAction = `−${h.quantite}` + (h.quantite_restante !== null ? ` → reste ${h.quantite_restante}` : '');
            }

            html += `
                <div style="background:white; border-radius:10px; padding:10px 12px; margin-bottom:6px; display:flex; align-items:center; justify-content:space-between; border-left:3px solid ${couleur};">
                    <div style="flex:1;">
                        <b style="font-size:13px; color:#2d3748;">${icone} ${echapper(h.nom_produit)}</b>
                        <small style="display:block; font-size:11px; color:${couleur}; margin-top:2px;">
                            ${echapper(texteAction)}
                        </small>
                    </div>
                    <small style="font-size:11px; color:#a0aec0;">${heure}</small>
                </div>`;
        });

        html += '</div>';
    });

    liste.innerHTML = html;
}

// ============================================================
// FILTRER L'HISTORIQUE PAR RECHERCHE
// ============================================================
function filtrerHistorique() {
    const recherche = document.getElementById('recherche-historique').value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    if (!recherche) {
        afficherHistorique(historiqueComplet);
        return;
    }

    const filtres = historiqueComplet.filter(h => {
        const nom = (h.nom_produit || '').toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        return nom.includes(recherche);
    });

    afficherHistorique(filtres);
}

// ============================================================
// EFFACER L'HISTORIQUE
// ============================================================
async function effacerHistorique() {
    const choix = confirm(
        "Effacer l'historique ?\n\n" +
        "OK = Effacer tout l'historique\n" +
        "Annuler = Garder les 30 derniers jours seulement"
    );

    try {
        if (choix) {
            // Tout effacer
            await monSupabase
                .from('historique_scans')
                .delete()
                .eq('proprietaire', utilisateurActuel);
            afficherToast('🗑️ Historique effacé');
        } else {
            // Garder les 30 derniers jours
            const limite = new Date(Date.now() - 30 * 86400000).toISOString();
            await monSupabase
                .from('historique_scans')
                .delete()
                .eq('proprietaire', utilisateurActuel)
                .lt('date_scan', limite);
            afficherToast('🧹 Historique nettoyé (30 derniers jours gardés)');
        }

        await chargerHistorique();

    } catch (err) {
        console.error('Erreur effacement:', err);
        afficherToast('❌ Erreur');
    }
}

function fermerHistoriqueScans() {
    document.getElementById('modal-historique').style.display = 'none';
}


// ============================================================
// REMPLACE marquerEntame() par cette version
// ============================================================
async function marquerEntame() {
    if (!produitARetirer) return;

    document.getElementById('modal-quantite').style.display = 'none';

    const statut = document.getElementById('statut-scanner');
    const historique = document.getElementById('historique-scans');

    try {
        await monSupabase
            .from('inventaire2')
            .update({
                etat: 'Entamé',
                date_entame: new Date().toISOString()
            })
            .eq('id', produitARetirer.id)
            .eq('proprietaire', utilisateurActuel);

        // ← HISTORIQUE
        await enregistrerHistorique(produitARetirer, 'entame', 0, produitARetirer.quantite);

        const msg = `⚠️ ${produitARetirer.nom} marqué entamé`;
        statut.innerText = msg;
        historique.innerHTML = `
            <div style="background:#2d3748; color:#ed8936; padding:8px 12px; border-radius:8px; margin-bottom:5px; font-size:12px; text-align:left;">
                ${echapper(msg)}
            </div>` + historique.innerHTML;

        compteurScans++;
        document.getElementById('compteur-scans').innerText = compteurScans;

        if (navigator.vibrate) navigator.vibrate(200);
        jouerBip();

    } catch (err) {
        console.error('Erreur entamé:', err);
        statut.innerText = '❌ Erreur';
    }

    produitARetirer = null;
}


// ============================================================
// OUVRIR LE TABLEAU DE BORD
// ============================================================
async function ouvrirEconomies() {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('Connecte-toi d abord');
        return;
    }

    document.getElementById('modal-economies').style.display = 'flex';
    await chargerEconomies();
}

function fermerEconomies() {
    document.getElementById('modal-economies').style.display = 'none';
}

// ============================================================
// CHARGER ET AFFICHER LES ÉCONOMIES
// ============================================================
async function chargerEconomies() {
    const contenu = document.getElementById('contenu-economies');

    try {
        const { data, error } = await monSupabase
            .from('economies')
            .select('*')
            .eq('proprietaire', utilisateurActuel)
            .eq('type', 'gaspille')
            .order('date_evenement', { ascending: false });

        if (error) throw error;

        const pertes = data || [];

        if (!pertes.length) {
            contenu.innerHTML = '<div style="text-align:center; padding:40px 20px;">'
                + '<div style="font-size:46px;">🌱</div>'
                + '<b style="font-size:16px; color:#2d3748; display:block; margin-top:12px;">'
                + 'Rien de jet&eacute;</b>'
                + '<p style="font-size:12px; color:#718096; margin-top:8px;">'
                + 'Aucune perte enregistr&eacute;e. Les montants n\'apparaissent que pour '
                + 'les produits dont le prix est connu — scanne tes tickets pour les renseigner.'
                + '</p></div>';
            return;
        }

        // ── Découpage par mois ──
        const debutMois = new Date();
        debutMois.setDate(1);
        debutMois.setHours(0, 0, 0, 0);

        const debutMoisPrecedent = new Date(debutMois);
        debutMoisPrecedent.setMonth(debutMoisPrecedent.getMonth() - 1);

        let ceMois = 0, moisPrecedent = 0, total = 0;
        let articlesCeMois = 0;
        const parProduit = {};

        pertes.forEach(function(e) {
            const montant = parseFloat(e.montant) || 0;
            const qte = parseInt(e.quantite) || 1;
            const date = new Date(e.date_evenement);

            total += montant;

            if (date >= debutMois) {
                ceMois += montant;
                articlesCeMois += qte;
            } else if (date >= debutMoisPrecedent) {
                moisPrecedent += montant;
            }

            const cle = (e.nom_produit || 'Inconnu').trim();
            if (!parProduit[cle]) parProduit[cle] = { montant: 0, fois: 0, qte: 0 };
            parProduit[cle].montant += montant;
            parProduit[cle].fois++;
            parProduit[cle].qte += qte;
        });

        let html = '';

        // ── Le chiffre du mois, et la tendance ──
        let tendance = '';
        if (moisPrecedent > 0) {
            const ecart = ceMois - moisPrecedent;
            const pourcent = Math.round(Math.abs(ecart) / moisPrecedent * 100);
            if (Math.abs(ecart) < 0.01) {
                tendance = '<small style="font-size:11px; color:#718096;">comme le mois dernier</small>';
            } else if (ecart < 0) {
                tendance = '<small style="font-size:12px; color:#38a169; font-weight:bold;">▼ '
                    + pourcent + ' % de moins que le mois dernier</small>';
            } else {
                tendance = '<small style="font-size:12px; color:#e53e3e; font-weight:bold;">▲ '
                    + pourcent + ' % de plus que le mois dernier</small>';
            }
        }

        html += '<div style="background:white; border-radius:16px; padding:22px; margin-bottom:14px; text-align:center;">'
            + '<small style="font-size:11px; color:#718096; text-transform:uppercase; font-weight:bold;">'
            + 'Jet&eacute; ce mois-ci</small>'
            + '<div style="font-size:40px; font-weight:bold; color:#e53e3e; margin:8px 0 4px 0;">'
            + ceMois.toFixed(2) + ' &euro;</div>'
            + (articlesCeMois > 0
                ? '<small style="font-size:11px; color:#a0aec0; display:block; margin-bottom:8px;">'
                  + articlesCeMois + ' article' + (articlesCeMois > 1 ? 's' : '') + '</small>'
                : '')
            + tendance
            + '</div>';

        // ── Ce que tu jettes le plus : le seul tableau qui dise quoi faire ──
        const classement = Object.keys(parProduit)
            .map(function(nom) {
                return {
                    nom: nom,
                    montant: parProduit[nom].montant,
                    fois: parProduit[nom].fois,
                    qte: parProduit[nom].qte
                };
            })
            .sort(function(a, b) { return b.montant - a.montant; })
            .slice(0, 6);

        if (classement.length > 1) {
            html += '<div style="background:white; border-radius:16px; padding:18px; margin-bottom:14px;">'
                + '<b style="font-size:13px; color:#2d3748; display:block; margin-bottom:4px;">'
                + 'Ce que tu jettes le plus</b>'
                + '<small style="font-size:11px; color:#718096; display:block; margin-bottom:12px;">'
                + 'Depuis le d&eacute;but. C\'est l&agrave; qu\'il y a quelque chose &agrave; changer.</small>';

            const maxi = classement[0].montant || 1;

            classement.forEach(function(p) {
                const largeur = Math.max(4, Math.round(p.montant / maxi * 100));
                html += '<div style="margin-bottom:11px;">'
                    + '<div style="display:flex; justify-content:space-between; align-items:baseline;">'
                    + '<span style="font-size:12px; color:#2d3748;">' + echapper(p.nom) + '</span>'
                    + '<b style="font-size:12px; color:#e53e3e; white-space:nowrap; padding-left:8px;">'
                    + p.montant.toFixed(2) + ' &euro;</b>'
                    + '</div>'
                    + '<div style="background:#fed7d7; border-radius:6px; height:7px; margin-top:4px; overflow:hidden;">'
                    + '<div style="background:#e53e3e; height:100%; width:' + largeur + '%;"></div>'
                    + '</div>'
                    + '<small style="font-size:10px; color:#a0aec0;">'
                    + p.fois + ' fois' + (p.qte > p.fois ? ', ' + p.qte + ' articles' : '') + '</small>'
                    + '</div>';
            });

            html += '</div>';
        }

        // ── Le cumul, sans emphase ──
        html += '<div style="background:white; border-radius:16px; padding:16px; margin-bottom:14px; text-align:center;">'
            + '<small style="font-size:11px; color:#718096; text-transform:uppercase; font-weight:bold;">'
            + 'Depuis le d&eacute;but</small>'
            + '<div style="font-size:24px; font-weight:bold; color:#4a5568; margin-top:4px;">'
            + total.toFixed(2) + ' &euro;</div>'
            + '</div>';

        // ── Les dernières pertes ──
        html += '<div style="background:white; border-radius:16px; padding:18px;">'
            + '<b style="font-size:13px; color:#2d3748; display:block; margin-bottom:12px;">'
            + 'Derni&egrave;res pertes</b>';

        pertes.slice(0, 15).forEach(function(e) {
            const date = new Date(e.date_evenement)
                .toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
            const qte = parseInt(e.quantite) || 1;

            html += '<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #f1f5f9;">'
                + '<div style="flex:1; min-width:0;">'
                + '<div style="font-size:12px; color:#2d3748;">' + echapper(e.nom_produit)
                + (qte > 1 ? ' <small style="color:#a0aec0;">&times;' + qte + '</small>' : '')
                + '</div>'
                + '<small style="font-size:10px; color:#a0aec0;">' + date + '</small>'
                + '</div>'
                + '<b style="font-size:13px; color:#e53e3e; white-space:nowrap; padding-left:8px;">'
                + parseFloat(e.montant).toFixed(2) + ' &euro;</b>'
                + '</div>';
        });

        html += '</div>';

        contenu.innerHTML = html;

    } catch (err) {
        console.error('Erreur chargement gaspillage:', err);
        contenu.innerHTML = '<p style="text-align:center; color:#e53e3e; font-size:13px;">'
            + 'Erreur de chargement</p>';
    }
}

// ============================================================
// APERÇU SOUS LE BOUTON
// ============================================================
async function rafraichirApercuEconomies() {
    const apercu = document.getElementById('apercu-economies');
    if (!apercu || !utilisateurActuel || !monSupabase) return;

    try {
        const debutMois = new Date();
        debutMois.setDate(1);
        debutMois.setHours(0, 0, 0, 0);

        const { data } = await monSupabase
            .from('economies')
            .select('montant')
            .eq('proprietaire', utilisateurActuel)
            .eq('type', 'gaspille')
            .gte('date_evenement', debutMois.toISOString());

        if (!data || !data.length) {
            apercu.innerHTML = '<b style="color:#38a169;">Rien de jet&eacute; ce mois-ci</b>';
            return;
        }

        let total = 0;
        data.forEach(function(e) { total += parseFloat(e.montant) || 0; });

        apercu.innerHTML = 'Jet&eacute; ce mois-ci : <b style="color:#e53e3e;">'
            + total.toFixed(2) + ' &euro;</b>';

    } catch (err) {
        apercu.innerText = '';
    }
}

let platEnValidation = false;

async function validerPlatCuisine() {
    if (platEnValidation) return;

    const recette = window.recetteEnCours;
    if (!recette || !Array.isArray(recette.ingredients_stock)
        || recette.ingredients_stock.length === 0) {
        afficherToast('⚠️ Ce plat a déjà été validé');
        return;
    }

    const resume = recette.ingredients_stock
        .map(function(i) { return '• ' + i.nom + ' ×' + i.quantite_utilisee; })
        .join('\n');

    if (!confirm('Retirer de ton stock :\n\n' + resume + '\n\nC\'est bon ?')) return;

    platEnValidation = true;
    window.recetteEnCours = null;        // pas de double validation

    const retires = [], echecs = [];

    try {
        for (const ing of recette.ingredients_stock) {

            // On relit la quantite reelle : l'affichage peut dater
            // de plusieurs minutes, et un autre appareil a pu passer.
            const { data: actuel } = await monSupabase
                .from('inventaire2')
                .select('nom, quantite')
                .eq('id', ing.id)
                .eq('proprietaire', utilisateurActuel)
                .maybeSingle();

            if (!actuel) { echecs.push(ing.nom + ' (introuvable)'); continue; }

            const dispo = parseInt(actuel.quantite) || 0;
            if (dispo <= 0) { echecs.push(actuel.nom + ' (déjà à zéro)'); continue; }

            const utilise = Math.min(parseInt(ing.quantite_utilisee) || 1, dispo);
            const reste = dispo - utilise;

            // A zero, le produit passe sur la liste de courses — c'est
            // exactement ce qu'on veut apres avoir fini le dernier paquet.
            const maj = (reste === 0)
                ? { quantite: 0, etat: 'Vide' }
                : { quantite: reste };

            const { error } = await monSupabase
                .from('inventaire2')
                .update(maj)
                .eq('id', ing.id)
                .eq('proprietaire', utilisateurActuel);

            if (error) { echecs.push(actuel.nom + ' (' + error.message + ')'); continue; }

            retires.push(actuel.nom + ' ' + dispo + '→' + reste);
            console.log('🍽️ ' + actuel.nom + ' : ' + dispo + ' → ' + reste);
        }

        if (echecs.length > 0) {
            console.warn('Non retirés : ' + echecs.join(', '));
            afficherToast('⚠️ ' + retires.length + ' retirés, ' + echecs.length + ' en échec');
        } else {
            afficherToast('🍽️ Bon appétit — ' + retires.length + ' produits retirés');
        }

        await chargerTout();
        if (typeof verifierPeremptions === 'function') await verifierPeremptions();

    } catch (e) {
        console.error('validerPlatCuisine :', e);
        afficherToast('❌ Erreur — stock peut-être partiellement modifié');
    } finally {
        platEnValidation = false;
    }
}

// ============================================================
// 1. ENREGISTRER UN GASPILLAGE
// ============================================================
async function enregistrerGaspillage(id, nom, quantite) {
    try {
        const { data: produit } = await monSupabase
            .from('inventaire2')
            .select('nom, prix')
            .eq('id', id)
            .maybeSingle();

        const prix = produit && produit.prix ? parseFloat(produit.prix) : null;
        if (!prix) return;

        await monSupabase.from('economies').insert([{
            nom_produit: nom || (produit ? produit.nom : 'Produit'),
            type: 'gaspille',
            quantite: quantite || 1,
            prix_unitaire: prix,
            montant: prix * (quantite || 1),
            proprietaire: utilisateurActuel
        }]);

        await rafraichirApercuEconomies();

    } catch (err) {
        console.log('Gaspillage non enregistre:', err.message);
    }
}


const DELAI_GRACE_PERIME = 5;
let produitsPerimes = [];


// ============================================================
// 4. DETECTER LES PRODUITS PERIMES DEPUIS TROP LONGTEMPS
// ============================================================
async function detecterPerimes() {
    if (!utilisateurActuel || !monSupabase) return;

    try {
        const limite = new Date();
        limite.setDate(limite.getDate() - DELAI_GRACE_PERIME);

        const { data, error } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, prix, date_peremption, emplacement, sans_alerte')
            .eq('proprietaire', utilisateurActuel)
            .neq('etat', 'Vide')
            .gt('quantite', 0)
            .not('date_peremption', 'is', null)
            .lt('date_peremption', limite.toISOString().split('T')[0]);

        if (error || !data) return;

        // Mêmes exceptions que le bandeau : le congélateur, et ce que tu as masqué
        const aTraiter = data.filter(function(p) {
            return p.emplacement !== 'CONGELATEUR' && p.sans_alerte !== true;
        });
        if (!aTraiter.length) return;

        produitsPerimes = aTraiter;
        afficherModalePerimes();

    } catch (err) {
        console.error('Erreur detection perimes:', err);
    }
}


// ============================================================
// 5. AFFICHER LA MODALE DES PERIMES
// ============================================================
function afficherModalePerimes() {
    const liste = document.getElementById('liste-perimes');
    if (!liste) return;

    let html = '';

    produitsPerimes.forEach(function(p, i) {
        const jours = Math.floor((new Date() - new Date(p.date_peremption)) / 86400000);
        const prixTotal = p.prix ? (parseFloat(p.prix) * (parseInt(p.quantite) || 1)).toFixed(2) : null;

        html += '<div style="background:white; border-radius:12px; padding:14px; margin-bottom:10px;">'
            + '<div style="margin-bottom:10px;">'
            + '<b style="font-size:14px; color:#2d3748; display:block;">' + echapper(p.nom) + '</b>'
            + '<small style="font-size:11px; color:#e53e3e;">Perime depuis ' + jours + ' jours'
            + ' &bull; quantite ' + echapper(p.quantite)
            + (prixTotal ? ' &bull; ' + prixTotal + ' &euro;' : '')
            + '</small></div>'
            + '<div style="display:flex; gap:8px;">'
            + '<button onclick="confirmerJete(' + i + ')" '
            + 'style="flex:1; background:#e53e3e; color:white; border:none; border-radius:8px; padding:10px; cursor:pointer; font-size:12px; font-weight:bold;">Jete</button>'
            + '<button onclick="confirmerConsomme(' + i + ')" '
            + 'style="flex:1; background:#38a169; color:white; border:none; border-radius:8px; padding:10px; cursor:pointer; font-size:12px; font-weight:bold;">Consomme</button>'
            + '<button onclick="prolongerPerime(' + i + ')" '
            + 'style="flex:1; background:#edf2f7; color:#4a5568; border:1px solid #cbd5e0; border-radius:8px; padding:10px; cursor:pointer; font-size:12px;">+7j</button>'
            + '</div></div>';
    });

    liste.innerHTML = html;
    document.getElementById('modal-perimes').style.display = 'flex';
}


// ============================================================
// 6. ACTIONS SUR LES PERIMES
// ============================================================
async function confirmerJete(index) {
    const p = produitsPerimes[index];
    if (!p) return;

    const enStock = parseInt(p.quantite) || 1;
    let jetes = enStock;

    // Une seule unité : rien à demander
    if (enStock > 1) {
        const rep = prompt(
            'Combien de « ' + p.nom + ' » as-tu jeté ?\n'
            + '(tu en as ' + enStock + ' en stock)',
            enStock
        );
        if (rep === null) return;                 // annulé
        jetes = parseInt(rep);
        if (!jetes || jetes < 1) return;
        if (jetes > enStock) jetes = enStock;
    }

    await enregistrerGaspillage(p.id, p.nom, jetes);

    const restant = enStock - jetes;

    if (restant > 0) {
        // Il en reste : on décrémente sans sortir le produit du stock
        await monSupabase
            .from('inventaire2')
            .update({ quantite: restant })
            .eq('id', p.id)
            .eq('proprietaire', utilisateurActuel);
    } else {
        await monSupabase
            .from('inventaire2')
            .update({ quantite: 0, etat: 'Vide' })
            .eq('id', p.id)
            .eq('proprietaire', utilisateurActuel);
    }

    if (typeof afficherToast === 'function') {
        afficherToast('🗑️ ' + jetes + ' × ' + p.nom + ' compté'
            + (jetes > 1 ? 's' : '') + ' en perte');
    }

    // Même mécanique que l'originale : elle referme la fenêtre
    // quand il n'y a plus rien à traiter, et recharge le stock.
    retirerLignePerime(index);
}


async function confirmerConsomme(index) {
    const p = produitsPerimes[index];
    if (!p) return;

    await monSupabase
        .from('inventaire2')
        .update({ quantite: 0, etat: 'Vide' })
        .eq('id', p.id)
        .eq('proprietaire', utilisateurActuel);

    retirerLignePerime(index);
}

async function prolongerPerime(index) {
    const p = produitsPerimes[index];
    if (!p) return;

    const nouvelleDate = new Date();
    nouvelleDate.setDate(nouvelleDate.getDate() + 7);

    await monSupabase
        .from('inventaire2')
        .update({ date_peremption: nouvelleDate.toISOString().split('T')[0] })
        .eq('id', p.id)
        .eq('proprietaire', utilisateurActuel);

    retirerLignePerime(index);
}

async function toutMarquerJete() {
    if (!confirm('Marquer les ' + produitsPerimes.length + ' produits comme jetes ?')) return;

    for (const p of produitsPerimes) {
        await enregistrerGaspillage(p.id, p.nom, p.quantite);
        await monSupabase
            .from('inventaire2')
            .update({ quantite: 0, etat: 'Vide' })
            .eq('id', p.id)
            .eq('proprietaire', utilisateurActuel);
    }

    produitsPerimes = [];
    fermerModalePerimes();
    afficherToast('Produits perimes traites');
    await chargerTout();
}

function retirerLignePerime(index) {
    produitsPerimes.splice(index, 1);

    if (produitsPerimes.length === 0) {
        fermerModalePerimes();
        afficherToast('Tous les produits perimes traites');
        chargerTout();
    } else {
        afficherModalePerimes();
    }
}

function fermerModalePerimes() {
    document.getElementById('modal-perimes').style.display = 'none';
    produitsPerimes = [];
}


// ============================================================
// 7. MARQUER JETE depuis les alertes de peremption
// ============================================================
async function marquerJetePeremption(id, quantite) {
    if (!utilisateurActuel) return;
    if (!confirm('Marquer comme jete ?\n\nIl sera compte en gaspillage.')) return;

    const { data: produit } = await monSupabase
        .from('inventaire2')
        .select('nom')
        .eq('id', id)
        .maybeSingle();

    await enregistrerGaspillage(id, produit ? produit.nom : 'Produit', quantite);

    await monSupabase
        .from('inventaire2')
        .update({ quantite: 0, etat: 'Vide' })
        .eq('id', id)
        .eq('proprietaire', utilisateurActuel);

    afficherToast('Produit marque comme jete');
    await chargerTout();
    await verifierPeremptions();
}
