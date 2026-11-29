let produitEpuise = null;

// Mots ignores lors de la comparaison
const MOTS_IGNORES = [
    'de', 'du', 'la', 'le', 'les', 'des', 'au', 'aux', 'et', 'a',
    'bio', 'carrefour', 'leclerc', 'auchan', 'lidl', 'marque', 'repere',
    'kg', 'g', 'gr', 'cl', 'ml', 'l', 'x', 'lot', 'pack'
];

// ============================================================
// EXTRAIRE LES MOTS SIGNIFICATIFS D'UN NOM
// ============================================================
function extraireMotsCles(nom) {
    return (nom || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[0-9]+/g, ' ')           // retire les chiffres
        .replace(/[^a-z\s]/g, ' ')         // retire la ponctuation
        .split(/\s+/)
        .filter(function(m) {
            return m.length >= 4 && MOTS_IGNORES.indexOf(m) === -1;
        });
}

// ============================================================
// CHERCHER LES PRODUITS SIMILAIRES EN STOCK
// ============================================================
async function chercherFormatsSimilaires(nomProduit, idExclu) {
    try {
        const motsRecherche = extraireMotsCles(nomProduit);
        if (motsRecherche.length === 0) return [];

        const { data, error } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, emplacement')
            .eq('proprietaire', utilisateurActuel)
            .neq('etat', 'Vide')
            .gt('quantite', 0);

        if (error || !data) return [];

        const similaires = [];

        data.forEach(function(p) {
            if (p.id === idExclu) return;

            const motsProduit = extraireMotsCles(p.nom);

            // Compter les mots en commun
            const communs = motsRecherche.filter(function(m) {
                return motsProduit.some(function(mp) {
                    return mp === m || mp.indexOf(m) === 0 || m.indexOf(mp) === 0;
                });
            });

            // Au moins un mot significatif en commun
            if (communs.length > 0) {
                similaires.push({
                    id: p.id,
                    nom: p.nom,
                    quantite: p.quantite,
                    emplacement: p.emplacement,
                    score: communs.length / motsRecherche.length
                });
            }
        });

        // Trier par pertinence
        similaires.sort(function(a, b) { return b.score - a.score; });

        // Garder les plus pertinents
        return similaires.filter(function(s) { return s.score >= 0.5; }).slice(0, 4);

    } catch (err) {
        console.error('Erreur recherche similaires:', err);
        return [];
    }
}

// ============================================================
// VERIFIER AVANT D'AJOUTER AUX COURSES
// Retourne true si on doit ajouter directement
// ============================================================
async function verifierAvantCourses(produit) {
    const similaires = await chercherFormatsSimilaires(produit.nom, produit.id);

    if (similaires.length === 0) {
        return true;   // rien de similaire, on ajoute aux courses
    }

    // On affiche la modale et on attend la decision
    produitEpuise = produit;
    afficherModaleSimilaires(produit, similaires);
    return false;
}

// ============================================================
// AFFICHER LA MODALE
// ============================================================
function afficherModaleSimilaires(produit, similaires) {
    document.getElementById('similaires-titre').innerText = produit.nom + ' — épuisé';

    let html = '';
    similaires.forEach(function(s) {
        html += '<div style="display:flex; justify-content:space-between; align-items:center; background:white; border-radius:8px; padding:10px 12px; margin-bottom:6px;">'
            + '<div style="flex:1;">'
            + '<b style="font-size:13px; color:#2d3748;">' + echapper(s.nom) + '</b>'
            + '<small style="display:block; font-size:11px; color:#718096;">' + echapper(s.emplacement) + '</small>'
            + '</div>'
            + '<b style="font-size:16px; color:#38a169;">' + echapper(s.quantite) + '</b>'
            + '</div>';
    });

    document.getElementById('similaires-liste').innerHTML = html;
    document.getElementById('modal-similaires').style.display = 'flex';
}

// ============================================================
// CONFIRMER : ajouter aux courses malgre tout
// ============================================================
async function confirmerAjoutCourses() {
    document.getElementById('modal-similaires').style.display = 'none';

    if (produitEpuise) {
        await monSupabase
            .from('inventaire2')
            .update({ quantite: 0, etat: 'Vide' })
            .eq('id', produitEpuise.id)
            .eq('proprietaire', utilisateurActuel);

        afficherToast('🛒 ' + produitEpuise.nom + ' ajouté aux courses');
    }

    produitEpuise = null;
    await chargerTout();
}

// ============================================================
// ANNULER : le produit reste en stock a zero, pas dans les courses
// ============================================================
async function annulerAjoutCourses() {
    document.getElementById('modal-similaires').style.display = 'none';

    if (produitEpuise) {
        // Hors stock et hors liste de courses, mais la ligne garde son
        // code-barres et son prix pour la prochaine fois.
        await monSupabase
            .from('inventaire2')
            .update({ quantite: 0, etat: 'Archive' })
            .eq('id', produitEpuise.id)
            .eq('proprietaire', utilisateurActuel);

        afficherToast('✓ ' + produitEpuise.nom + ' retiré du stock');
    }

    produitEpuise = null;
    await chargerTout();
}
let eanAAssocier = null;
let nomDetecteAssociation = null;
let stockAssociation = [];
let contexteAssociation = 'poubelle';   // 'poubelle' | 'dates' | 'inventaire'

// ============================================================
// OUVRIR LA MODALE D'ASSOCIATION
// ============================================================
async function ouvrirAssociation(ean, nomDetecte, contexte) {
    eanAAssocier = ean;
    nomDetecteAssociation = nomDetecte || null;
    contexteAssociation = contexte || 'poubelle';

    const info = document.getElementById('association-info');
    info.innerHTML = nomDetecte
        ? 'Détecté : <b>' + echapper(nomDetecte) + '</b><br><small>EAN ' + echapper(ean) + '</small>'
        : '<small>EAN ' + echapper(ean) + '</small>';

    document.getElementById('recherche-association').value = '';

    // Charger le stock
    try {
        const { data } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, emplacement, ean')
            .eq('proprietaire', utilisateurActuel)
            .neq('etat', 'Vide')
            .order('nom');

        stockAssociation = data || [];

        // Pré-filtrer si on a un nom détecté
        if (nomDetecte) {
            const mots = extraireMotsCles(nomDetecte);
            stockAssociation.sort(function(a, b) {
                const scoreA = compterMotsCommuns(a.nom, mots);
                const scoreB = compterMotsCommuns(b.nom, mots);
                return scoreB - scoreA;
            });
        }

        afficherListeAssociation(stockAssociation);
        document.getElementById('modal-association').style.display = 'flex';

    } catch (err) {
        console.error('Erreur chargement stock:', err);
    }
}

// ============================================================
// COMPTER LES MOTS EN COMMUN
// ============================================================
function compterMotsCommuns(nom, motsRecherche) {
    const motsNom = extraireMotsCles(nom);
    return motsRecherche.filter(function(m) {
        return motsNom.some(function(mn) {
            return mn === m || mn.indexOf(m) === 0 || m.indexOf(mn) === 0;
        });
    }).length;
}

// ============================================================
// AFFICHER LA LISTE
// ============================================================
function afficherListeAssociation(produits) {
    const liste = document.getElementById('liste-association');

    if (!produits.length) {
        liste.innerHTML = '<p style="text-align:center; color:#a0aec0; font-size:13px; padding:20px 0;">Aucun produit</p>';
        return;
    }

    let html = '';
    produits.forEach(function(p) {
        const dejaEan = p.ean ? ' <small style="color:#a0aec0;">(a déjà un code)</small>' : '';

        html += '<div onclick="associerEan(' + p.id + ')" '
            + 'style="background:white; border-radius:10px; padding:12px; margin-bottom:6px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; border:1px solid #e2e8f0;">'
            + '<div style="flex:1;">'
            + '<b style="font-size:13px; color:#2d3748;">' + echapper(p.nom) + '</b>' + dejaEan
            + '<small style="display:block; font-size:11px; color:#718096;">' + echapper(p.emplacement) + '</small>'
            + '</div>'
            + '<b style="font-size:17px; color:#38a169;">' + echapper(p.quantite) + '</b>'
            + '</div>';
    });

    liste.innerHTML = html;
}

// ============================================================
// FILTRER PAR RECHERCHE
// ============================================================
function filtrerAssociation() {
    const recherche = document.getElementById('recherche-association').value
        .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    if (!recherche) {
        afficherListeAssociation(stockAssociation);
        return;
    }

    const filtres = stockAssociation.filter(function(p) {
        const nom = (p.nom || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return nom.indexOf(recherche) !== -1;
    });

    afficherListeAssociation(filtres);
}

// ============================================================
// ASSOCIER L'EAN AU PRODUIT CHOISI
// ============================================================
async function associerEan(produitId) {
    if (!eanAAssocier) return;

    try {
        await monSupabase
            .from('inventaire2')
            .update({ ean: eanAAssocier })
            .eq('id', produitId)
            .eq('proprietaire', utilisateurActuel);

        // Récupérer le produit pour la suite
        const { data: produit } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, emplacement')
            .eq('id', produitId)
            .maybeSingle();

        document.getElementById('modal-association').style.display = 'none';
        afficherToast('🔗 Code-barres associé à ' + (produit ? produit.nom : 'ce produit'));

        // Reprendre le flux selon le contexte
        if (produit) {
            if (contexteAssociation === 'poubelle') {
                ouvrirModaleQuantite(produit);
            } else if (contexteAssociation === 'dates') {
                produitEnCours = produit;
                await passerEtapeDate();
            } else if (contexteAssociation === 'inventaire') {
                const nouvelleQte = (parseInt(produit.quantite) || 0) + 1;
                await monSupabase
                    .from('inventaire2')
                    .update({ quantite: nouvelleQte, etat: 'Plein' })
                    .eq('id', produit.id);
                compteurInventaire++;
                document.getElementById('compteur-inventaire').innerText = compteurInventaire;
                ajouterHistoriqueInventaire('➕ ' + produit.nom + ' → ' + nouvelleQte, '#48bb78');
                enregistrerAchatConsommable(produit.id);
                const statutInv = document.getElementById('statut-inventaire');
                if (statutInv) statutInv.innerText = '✅ ' + produit.nom + ' → ' + nouvelleQte;
            }
        }

        eanAAssocier = null;
        nomDetecteAssociation = null;

    } catch (err) {
        console.error('Erreur association:', err);
        afficherToast('❌ Erreur');
    }
}

// ============================================================
// CRÉER UN NOUVEAU PRODUIT
// ============================================================
async function creerNouveauProduitAssociation() {
    const nomPropose = nomDetecteAssociation || '';
    const nom = prompt('Nom du produit :', nomPropose);
    if (!nom || !nom.trim()) return;

    const emplacement = contexteAssociation === 'inventaire'
        ? (emplacementInventaire || 'PLACARD')
        : 'PLACARD';

    try {
        let nomAlexa = nom.toLowerCase();
        try {
            const reponseIA = await appelGemini(
                'En 2-3 mots max, nom simplifie prononcable pour Alexa. Produit: "'
                + nom + '". Reponds UNIQUEMENT le nom simplifie en minuscules.'
            );
            if (reponseIA) nomAlexa = reponseIA.trim().toLowerCase();
        } catch(e) {
            nomAlexa = nom.split(' ').slice(0, 2).join(' ').toLowerCase();
        }

        const { data: nouveau, error } = await monSupabase
            .from('inventaire2')
            .insert([{
                nom: nom.trim(),
                nom_alexa: nomAlexa,
                ean: eanAAssocier,
                quantite: 1,
                emplacement: emplacement,
                etat: 'Plein',
                proprietaire: utilisateurActuel
            }])
            .select()
            .maybeSingle();

        if (error) throw error;

        document.getElementById('modal-association').style.display = 'none';
        afficherToast('🆕 ' + nom + ' créé');
        classerEnArrierePlan();

        if (contexteAssociation === 'inventaire' && nouveau) {
            compteurInventaire++;
            document.getElementById('compteur-inventaire').innerText = compteurInventaire;
            ajouterHistoriqueInventaire('🆕 ' + nom, '#3182ce');
        }

        eanAAssocier = null;
        nomDetecteAssociation = null;
        await chargerTout();

    } catch (err) {
        console.error('Erreur creation:', err);
        afficherToast('❌ Erreur de création');
    }
}

// ============================================================
// FERMER
// ============================================================
function fermerAssociation() {
    document.getElementById('modal-association').style.display = 'none';
    eanAAssocier = null;
    nomDetecteAssociation = null;

    const statut = document.getElementById('statut-scanner');
    if (statut) statut.innerText = '🔍 En attente d\'un code-barres...';
}

						 
						 
						 

function estNomAbrege(nom) {
    if (!nom) return false;

    const n = nom.trim();

    // Points au milieu du nom : "MAX. BOUL. BOEUF"
    if (/[A-Za-z]{2,}\.\s*[A-Za-z]/.test(n)) return true;

    // Plus de 60% de majuscules sur un nom d'au moins 8 caracteres
    const lettres = n.replace(/[^A-Za-z]/g, '');
    if (lettres.length >= 8) {
        const majuscules = n.replace(/[^A-Z]/g, '').length;
        if (majuscules / lettres.length > 0.6) return true;
    }

    // Mots tres courts colles a des chiffres : "X30", "2X100G"
    if (/\b\d+X\d*\b|\bX\d+\b/i.test(n)) return true;

    // Mots de 3-4 lettres suivis d'un point ou en majuscules isolees
    const mots = n.split(/\s+/);
    const motsSuspects = mots.filter(function(m) {
        return /^[A-Z]{3,5}\.?$/.test(m) && m.length <= 5;
    });
    if (motsSuspects.length >= 2) return true;

    return false;
}
async function nettoyerNomsProduits(articles) {
    // Ne traiter que les noms qui en ont besoin
    const aNettoyer = articles.filter(function(a) {
        return estNomAbrege(a.nom);
    });

    if (aNettoyer.length === 0) return articles;

    console.log('🧹 Noms à nettoyer :', aNettoyer.length);

    try {
        const prompt = `Voici des noms de produits tels qu'ils apparaissent sur un ticket de caisse français.
Ils contiennent des abréviations, des marques et des codes.

Ta mission : réécrire chaque nom de façon claire et lisible.

RÈGLES :
- Développe les abréviations : "BOUL." devient "Boulettes", "FRO." devient "Fromage",
  "TR.FLT" devient "Tranches de filet", "Q.SUPER" se supprime
- Retire les marques : Charal, Président, Carrefour, Leclerc, Marque Repère...
- Retire les poids, quantités et codes : X30, 900G, 2X100G, 500ML
- Garde le type de produit et sa caractéristique principale
- Première lettre en majuscule, le reste en minuscules
- 2 à 4 mots maximum

Exemples :
"MAX. BOUL. BOEUF CHARAL X30 900G" devient "Boulettes de boeuf"
"FRO.FOND.CROQ.MONS.17%" devient "Fromage à croque-monsieur"
"TR.FLT Colin Alaska MSC" devient "Filets de colin"
"SPAGHETTI Q.SUPER. 500G" devient "Spaghetti"
"LARDONS FUMES 2X100G" devient "Lardons fumés"

Réponds UNIQUEMENT en JSON valide, sans markdown ni backticks :
{"NOM_ORIGINAL_EXACT": "Nom nettoyé", ...}

Noms à traiter :
${aNettoyer.map(function(a) { return '"' + a.nom + '"'; }).join('\n')}`;

        const reponse = await appelGemini(prompt);

        const propre = reponse
            .replace(/```json\n?/g, '')
            .replace(/```\n?/g, '')
            .trim();

        const correspondances = JSON.parse(propre);

        // Appliquer les nouveaux noms
        articles.forEach(function(a) {
            const nouveau = correspondances[a.nom]
                         || correspondances[a.nom.toUpperCase()];
            if (nouveau && nouveau.trim()) {
                a.nomOriginal = a.nom;
                a.nom = nouveau.trim();
                a.aEteNettoye = true;
            }
        });

        console.log('✅ Noms nettoyés');

    } catch (err) {
        console.error('Erreur nettoyage noms :', err);
    }

    return articles;
}

function modifierNomVerif(index, valeur) {
    if (valeur && valeur.trim()) {
        produitsAVerifier[index].nom = valeur.trim();
        // Regenerer le nom_alexa a partir du nouveau nom
        produitsAVerifier[index].nom_alexa = valeur.trim()
            .toLowerCase()
            .split(' ')
            .slice(0, 3)
            .join(' ');
    }
}
