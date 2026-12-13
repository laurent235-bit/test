// ============================================================
// PRÉPARER LA VÉRIFICATION APRÈS SCAN GEMINI
// Appelée à la place de l'insertion directe
// ============================================================
async function preparerVerificationPacks(articles) {
    produitsAVerifier = [];
    produitsAInserer = [];

    // Nettoyer les noms abreges avant tout
    const statut = document.getElementById('statut-scan');
    if (statut) statut.innerText = '🧹 Nettoyage des noms...';
    articles = await nettoyerNomsProduits(articles);

    const groupes = detecterDoublons(articles);

    Object.keys(groupes).forEach(function(cle) {
        const groupe = groupes[cle];

        if (groupe.length > 1) {
            // Doublon : fusionner
            const qteTotale = groupe.reduce(function(s, a) {
                return s + (parseInt(a.quantite) || 1);
            }, 0);
            produitsAVerifier.push(Object.assign({}, groupe[0], {
                quantite: qteTotale,
                raison: 'doublon',
                nbLignes: groupe.length,
                detailQuantite: groupe.map(function(a) { return a.quantite; }).join(' + ') + ' = ' + qteTotale
            }));

        } else if (estProduitPack(groupe[0].nom)) {
            // Produit souvent vendu en pack
            produitsAVerifier.push(Object.assign({}, groupe[0], {
                raison: 'pack'
            }));

        } else if ((parseInt(groupe[0].quantiteAchetee) || 1) > 1) {
            // Plusieurs exemplaires lus sur le ticket : tu verifies le chiffre
            produitsAVerifier.push(Object.assign({}, groupe[0], {
                raison: 'quantite'
            }));

        } else if (groupe[0].aEteNettoye) {
            // Nom qui a ete corrige : a verifier
            produitsAVerifier.push(Object.assign({}, groupe[0], {
                raison: 'renomme'
            }));

        } else {
            produitsAInserer.push(groupe[0]);
        }
    });

    if (produitsAVerifier.length === 0) {
        await insererTousLesProduits(produitsAInserer.slice());
        return;
    }

    afficherModaleVerifPacks();
}

// ============================================================
// AFFICHER LA MODALE DE VÉRIFICATION
// Version sans backticks imbriqués — plus sûre
// ============================================================
function afficherModaleVerifPacks() {
    const liste = document.getElementById('liste-verif-packs');
    const packsDisponibles = [2, 4, 6, 8, 10, 12];

    let html = '';

    produitsAVerifier.forEach(function(p, i) {

        // Badge selon la raison
        let badge;
        if (p.raison === 'doublon') {
            badge = '<span style="background:#fed7d7; color:#c53030; font-size:10px; padding:3px 8px; border-radius:10px; font-weight:bold;">'
                  + '&#9888; ' + p.nbLignes + ' lignes fusionnees</span>';
        } else if (p.raison === 'quantite') {
            badge = '<span style="background:#c6f6d5; color:#276749; font-size:10px; padding:3px 8px; border-radius:10px; font-weight:bold;">'
                  + '&#128290; Quantité lue sur le ticket</span>';
        } else if (p.raison === 'renomme') {
            badge = '<span style="background:#e9d8fd; color:#553c9a; font-size:10px; padding:3px 8px; border-radius:10px; font-weight:bold;">'
                  + '&#9998; Nom corrigé</span>';
        } else {
            badge = '<span style="background:#bee3f8; color:#2c5282; font-size:10px; padding:3px 8px; border-radius:10px; font-weight:bold;">'
                  + '&#128230; Souvent en pack</span>';
        }

        // Nom original si le produit a ete renomme
        const nomOriginal = p.nomOriginal
            ? '<small style="display:block; font-size:10px; color:#a0aec0; margin-top:4px;">Ticket : ' + echapper(p.nomOriginal) + '</small>'
            : '';

        // Options emplacement
        const emplacements = [
            ['FRIGO', '&#129382; FRIGO'],
            ['CONGELATEUR', '&#10052;&#65039; CONGELATEUR'],
            ['PLACARD', '&#127837; PLACARD'],
            ['ANIMAUX', '&#128062; ANIMAUX'],
            ['SALLE_DE_BAIN', '&#128703; SALLE DE BAIN'],
            ['AUTRES', '&#128230; AUTRES']
        ];

        let optionsHtml = '';
        emplacements.forEach(function(e) {
            const selected = (p.emplacement === e[0]) ? ' selected' : '';
            optionsHtml += '<option value="' + e[0] + '"' + selected + '>' + e[1] + '</option>';
        });

        // Boutons packs
        let boutonsPacks = '';
        packsDisponibles.forEach(function(n) {
            boutonsPacks += '<button onclick="setQteVerif(' + i + ', ' + n + ')" '
                + 'style="flex:1; background:#edf2f7; border:1px solid #cbd5e0; border-radius:8px; padding:8px 4px; cursor:pointer; font-size:13px; font-weight:bold; color:#4a5568;">'
                + '&times;' + n + '</button>';
        });

        html += '<div style="background:white; border-radius:14px; padding:14px; margin-bottom:12px; border:1px solid #e2e8f0;">'

            + '<div style="margin-bottom:10px;">' + badge + '</div>'

            // ── CHAMP NOM EDITABLE ──
            + '<label style="font-size:11px; color:#718096; font-weight:bold; display:block; margin-bottom:4px;">Nom du produit</label>'
            + '<input type="text" id="nom-verif-' + i + '" value="' + echapper(p.nom) + '" '
            + 'onchange="modifierNomVerif(' + i + ', this.value)" '
            + 'style="width:100%; padding:10px; border:2px solid #cbd5e0; border-radius:8px; font-size:14px; font-weight:bold; color:#2d3748; margin-bottom:2px; box-sizing:border-box;">'
            + nomOriginal

            + '<div style="height:10px;"></div>'

            + '<select onchange="modifierEmplacementVerif(' + i + ', this.value)" '
            + 'style="width:100%; padding:8px; border:1px solid #cbd5e0; border-radius:8px; font-size:12px; margin-bottom:10px; background:#f7fafc;">'
            + optionsHtml
            + '</select>'

            + (p.detailQuantite
                ? '<small style="display:block; font-size:11px; color:#276749; margin-bottom:6px;">Quantité : '
                  + echapper(p.detailQuantite) + '</small>'
                : '')

            + '<div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">'
            + '<button onclick="modifierQteVerif(' + i + ', -1)" '
            + 'style="background:#e2e8f0; border:none; border-radius:8px; width:40px; height:40px; cursor:pointer; font-size:20px; font-weight:bold;">&minus;</button>'
            + '<input type="number" id="qte-verif-' + i + '" value="' + (parseInt(p.quantite) || 1) + '" min="1" '
            + 'onchange="setQteVerif(' + i + ', this.value)" '
            + 'style="flex:1; padding:10px; border:2px solid #cbd5e0; border-radius:8px; font-size:18px; text-align:center; font-weight:bold;">'
            + '<button onclick="modifierQteVerif(' + i + ', 1)" '
            + 'style="background:#e2e8f0; border:none; border-radius:8px; width:40px; height:40px; cursor:pointer; font-size:20px; font-weight:bold;">+</button>'
            + '</div>'

            + '<div style="display:flex; gap:6px; flex-wrap:wrap;">'
            + '<small style="font-size:11px; color:#718096; width:100%; margin-bottom:4px;">Pack de :</small>'
            + boutonsPacks
            + '</div>'

            + '<button onclick="supprimerLigneVerif(' + i + ')" '
            + 'style="width:100%; background:none; border:none; color:#e53e3e; cursor:pointer; font-size:12px; margin-top:8px;">'
            + '&#128465;&#65039; Ne pas ajouter ce produit</button>'

            + '</div>';
    });

    liste.innerHTML = html;
    document.getElementById('modal-verif-packs').style.display = 'flex';
}


// ============================================================
// SUPPRIMER UNE LIGNE — version corrigee
// ============================================================
function supprimerLigneVerif(index) {
    produitsAVerifier.splice(index, 1);
    if (produitsAVerifier.length === 0) {
        validerVerifPacks();
    } else {
        afficherModaleVerifPacks();
    }
}

// ============================================================
// MODIFIER LA QUANTITÉ
// ============================================================
function modifierQteVerif(index, delta) {
    const nouvelle = Math.max(1, (parseInt(produitsAVerifier[index].quantite) || 1) + delta);
    produitsAVerifier[index].quantite = nouvelle;
    document.getElementById(`qte-verif-${index}`).value = nouvelle;
}

function setQteVerif(index, valeur) {
    const nouvelle = Math.max(1, parseInt(valeur) || 1);
    produitsAVerifier[index].quantite = nouvelle;
    document.getElementById(`qte-verif-${index}`).value = nouvelle;
}

// ============================================================
// MODIFIER L'EMPLACEMENT
// ============================================================
function modifierEmplacementVerif(index, emplacement) {
    produitsAVerifier[index].emplacement = emplacement;
}

// ============================================================
// VALIDER ET INSÉRER TOUT
// ============================================================
async function validerVerifPacks() {
    document.getElementById('modal-verif-packs').style.display = 'none';

    const tousLesProduits = [...produitsAInserer, ...produitsAVerifier.filter(p => !p.supprime)];
    await insererTousLesProduits(tousLesProduits);

    produitsAVerifier = [];
    produitsAInserer = [];
}

// ============================================================
// INSÉRER DANS SUPABASE
// Avec gestion des prix pour le calcul des économies
// ============================================================
async function insererTousLesProduits(articles) {
    const statut = document.getElementById('statut-scan');
    if (statut) statut.innerText = `💾 Ajout de ${articles.length} produits...`;
 
    let ajoutes = 0;
    let fusionnes = 0;
 
    // Estimation de date de péremption si non scannée
    const calculerDatePeremption = (nom, emplacement) => {
        if (emplacement !== 'FRIGO') return null;
        const n = nom.toLowerCase();
        let jours = 10;
        if (n.includes('jambon') || n.includes('viande') || n.includes('poisson') ||
            n.includes('poulet') || n.includes('lardons')) jours = 4;
        else if (n.includes('yaourt') || n.includes('lait') || n.includes('creme') ||
                 n.includes('dessert')) jours = 15;
        else if (n.includes('oeuf') || n.includes('fromage') || n.includes('beurre')) jours = 25;
        const d = new Date();
        d.setDate(d.getDate() + jours);
        return d.toISOString().split('T')[0];
    };
 
    for (const a of articles) {
        try {
            const nomNettoye = (a.nom || '').trim().replace(/\s+/g, ' ');
            if (!nomNettoye) continue;
 
            const qte = parseInt(a.quantite) || 1;
            const emplacement = a.emplacement || 'PLACARD';
 
            // Chercher si le produit existe déjà
            const { data: existant } = await monSupabase
                .from('inventaire2')
                .select('id, quantite, prix')
                .ilike('nom', nomNettoye)
                .eq('emplacement', emplacement)
                .eq('proprietaire', utilisateurActuel)
                .neq('etat', 'Vide')
                .maybeSingle();
 
            if (existant) {
                // Produit existant : on additionne les quantités
                await monSupabase
                    .from('inventaire2')
                    .update({
                        quantite: (parseInt(existant.quantite) || 0) + qte,
                        etat: 'Plein',
                        prix: a.prix || existant.prix
                    })
                    .eq('id', existant.id);
                enregistrerAchatConsommable(existant.id);   // consommable : on apprend le rythme
                fusionnes++;
 
            } else {
                // Déjà acheté avant ? (fiche épuisée, archivée ou à 0 ailleurs)
                // On la réactive : elle garde son code-barres, son alias
                // et son rythme d'achat, au lieu de repartir de zéro.
                const { data: anciennes } = await monSupabase
                    .from('inventaire2')
                    .select('id, ean')
                    .ilike('nom', nomNettoye)
                    .eq('proprietaire', utilisateurActuel)
                    .or('etat.eq.Vide,etat.eq.Archive,quantite.eq.0')
                    .order('id', { ascending: false })
                    .limit(1);
                const ancienne = anciennes && anciennes[0];

                if (ancienne) {
                    const maj = {
                        quantite: qte,
                        etat: 'Plein',
                        est_termine: false,
                        emplacement: emplacement,
                        date_peremption: calculerDatePeremption(nomNettoye, emplacement),
                        prix: a.prix || null
                    };
                    if (!ancienne.ean && a.ean) maj.ean = a.ean;
                    const { error: errMaj } = await monSupabase.from('inventaire2')
                        .update(maj)
                        .eq('id', ancienne.id)
                        .eq('proprietaire', utilisateurActuel);
                    if (errMaj) throw new Error(errMaj.message);
                    enregistrerAchatConsommable(ancienne.id);
                    console.log('♻️ Fiche retrouvée (code-barres conservé) :', nomNettoye);
                    fusionnes++;
                    continue;
                }

                // Vraiment nouveau produit
                await monSupabase.from('inventaire2').insert([{
                    nom: nomNettoye,
                    nom_alexa: a.nom_alexa || nomNettoye.split(' ').slice(0, 2).join(' ').toLowerCase(),
                    quantite: qte,
                    emplacement: emplacement,
                    etat: 'Plein',
                    date_peremption: calculerDatePeremption(nomNettoye, emplacement),
                    prix: a.prix || null,
                    ean: a.ean || null,
                    proprietaire: utilisateurActuel
                }]);
                ajoutes++;
            }
 
        } catch (err) {
            console.error('Erreur insertion:', a.nom, err);
        }
    }
 
    if (statut) {
        statut.innerText = `✅ ${ajoutes} ajouté(s), ${fusionnes} fusionné(s)`;
    }
    afficherToast(`✅ ${ajoutes + fusionnes} produit(s) traité(s) !`);
    if (ajoutes > 0) classerEnArrierePlan();
 
    await chargerTout();
}
