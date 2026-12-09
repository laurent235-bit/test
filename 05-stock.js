// ============================================================
// 13. CHARGER TOUT L'INVENTAIRE
// Avec distinction date scannée / date estimée
// ============================================================
// ============================================================
// CHARGER TOUT L'INVENTAIRE
// Avec filtrage des produits a quantite zero
// ============================================================
async function chargerTout() {
    if (!utilisateurActuel) return;

    const { data: items, error } = await monSupabase
        .from('inventaire2')
        .select('*')
        .eq('proprietaire', utilisateurActuel)
        .or('quantite.gt.0,etat.eq.Vide,etat.eq.Tup,unitaire.eq.true')
        .order('nom');

    if (error) { console.error("Erreur chargement :", error.message); return; }
    rendreConsommables(items);

    const mapping = {
        'FRIGO': 'list-Frigo',
        'CONGELATEUR': 'list-Congélateur',
        'PLACARD': 'list-Placard',
        'ANIMAUX': 'list-Animaux',
        'SALLE_DE_BAIN': 'list-SalleBain',
        'AUTRES': 'list-Autres'
    };

    // Reset
    Object.values(mapping).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = "";
    });
    const sl = document.getElementById('shoppingList');
    if (sl) sl.innerHTML = "";
    const lt = document.getElementById('listeTups');
    if (lt) lt.innerHTML = "";

    let nbDanger = 0;
    if (!items) return;

    items.forEach(item => {

        // Les consommables ont leur propre panneau : on ne les répète pas dans les emplacements
        // (ils restent sur la liste de courses quand ils y sont)
        if (item.unitaire === true && item.etat !== 'Vide') return;

        // ── CAS A : LISTE DE COURSES ──
        if (item.etat === 'Vide') {
            if (sl) sl.innerHTML += `
                <div class="item" style="background:#fff5f5; border:1px solid #fed7d7;">
                    <span style="font-weight:600; color:#c53030;">🛒 ${echapper(item.nom)}</span>
                    <div style="display:flex; gap:8px; align-items:center;">
                        <button data-nom="${echapper(item.nom)}" onclick="copierNom(this.dataset.nom, this)"
                                style="background:#4a5568; color:white; border:none; border-radius:6px; padding:6px 12px; cursor:pointer; font-size:12px;">Copier</button>
                        <button onclick="supprimerDefinitif(${item.id})"
                                style="background:none; border:none; color:#9b2c2c; cursor:pointer; font-size:18px;">🗑️</button>
                    </div>
                </div>`;
        }

        // ── CAS B : ANTI-GASPI ──
        else if (item.etat === 'Tup') {
            if (lt) {
                const joursPasses = Math.floor((new Date() - new Date(item.emplacement)) / 86400000);
                let couleur = "#48bb78", msg = "Frais";
                if (joursPasses >= 3) { couleur = "#ed8936"; msg = "À consommer"; }
                if (joursPasses >= 5) { couleur = "#e53e3e"; msg = "DANGER"; nbDanger++; }

                lt.innerHTML += `
                    <div class="item" style="border-left:6px solid ${couleur};">
                        <div>
                            <b>🍱 ${echapper(item.nom)}</b><br>
                            <small style="color:gray;">Il y a ${joursPasses} jour(s)</small>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="background:${couleur}; color:white; font-size:10px; padding:2px 8px; border-radius:10px; font-weight:bold;">${msg}</span>
                            <button onclick="supprimerDefinitif(${item.id})" style="background:none; border:none; color:#9b2c2c; cursor:pointer; font-size:18px;">🗑️</button>
                        </div>
                    </div>`;
            }
        }

        // ── CAS C : STOCK CLASSIQUE ──
        else {
            // Securite : ignorer les produits a quantite nulle
            if ((parseInt(item.quantite) || 0) <= 0) return;

            const containerId = mapping[item.emplacement] || 'list-Placard';
            const container = document.getElementById(containerId);
            if (!container) return;

            const couleurEtat = item.etat === 'Entamé' ? '#ef6c00' : '#333';

            // Label d'etat avec duree depuis l'ouverture
            let labelEtat = '📦 Plein';
            if (item.etat === 'Entamé') {
                if (item.date_entame) {
                    const jours = Math.floor((new Date() - new Date(item.date_entame)) / 86400000);
                    labelEtat = jours === 0
                        ? '⚠️ Entamé aujourd\'hui'
                        : jours === 1
                            ? '⚠️ Entamé hier'
                            : `⚠️ Entamé depuis ${jours}j`;
                } else {
                    labelEtat = '⚠️ Entamé';
                }
            }

            // Affichage de la date de peremption
            let alerteHtml = "";
            if (item.date_peremption && item.emplacement === 'FRIGO') {
                const diff = Math.ceil((new Date(item.date_peremption) - new Date()) / 86400000);
                const icone = diff <= 1 ? "🔴" : diff <= 3 ? "🟠" : "🟢";

                const estScannee = item.date_scannee === true;
                const prefixe = estScannee ? '' : '~';
                const suffixe = estScannee ? '' : ' (est.)';
                const couleurTexte = estScannee ? '#2f855a' : '#a0aec0';
                const styleGras = estScannee ? 'font-weight:bold;' : '';

                alerteHtml = `
                    <div style="display:flex; align-items:center; gap:5px; margin-top:2px;">
                        <span>${icone}</span>
                        <small style="font-size:10px; color:${couleurTexte}; ${styleGras}">
                            Exp: ${prefixe}${echapper(item.date_peremption)}${suffixe}
                        </small>
                        <button data-date="${echapper(item.date_peremption)}" onclick="prolongerDate(${item.id}, this.dataset.date)"
                                style="font-size:9px; background:#edf2f7; border:1px solid #cbd5e0; border-radius:3px; padding:0 4px; cursor:pointer;">+2j</button>
                    </div>`;
            }

            const destinations = ['FRIGO', 'CONGELATEUR', 'PLACARD', 'ANIMAUX', 'SALLE_DE_BAIN', 'AUTRES'];
            const optionsHtml = destinations.map(d =>
                `<option value="${d}" ${d === item.emplacement ? 'selected' : ''}>${d}</option>`
            ).join('');

            container.innerHTML += `
    <div class="item" id="item-${item.id}" style="border-left:4px solid ${item.etat === 'Entamé' ? '#ef6c00' : '#4a5568'}; width:100%; box-sizing:border-box; justify-content:space-between;">

        <input type="checkbox"
               id="check-${item.id}"
               onchange="mettreAJourBoutonSupprimer()"
               style="width:18px; height:18px; cursor:pointer; margin-right:8px; flex-shrink:0;">

        <div style="flex:1;">
            <b style="color:${couleurEtat};">${echapper(item.nom)}</b>
            ${alerteHtml}
            <div style="display:flex; align-items:center; gap:8px; margin-top:4px;">
                <select onchange="changerEmplacement(${item.id}, this.value)"
                        style="font-size:10px; border:1px solid #ddd; border-radius:4px; background:#f7fafc; color:#4a5568; cursor:pointer; padding:2px;">
                    ${optionsHtml}
                </select>
                <small style="cursor:pointer; color:gray;" data-etat="${echapper(item.etat)}" onclick="basculerEtat(${item.id}, this.dataset.etat)">${labelEtat}</small>
            </div>
        </div>
        <div style="display:flex; align-items:center; gap:5px;">
            <button class="qte-btn" onclick="modifierQuantite(${item.id}, ${parseInt(item.quantite) || 0}, -1)">−</button>
            <b style="width:28px; text-align:center;">${echapper(item.quantite)}</b>
            <button class="qte-btn" onclick="modifierQuantite(${item.id}, ${parseInt(item.quantite) || 0}, 1)">+</button>
            <button data-etat="${echapper(item.etat)}" onclick="basculerEtat(${item.id}, this.dataset.etat)"
                    style="background:none; border:none; font-size:20px; cursor:pointer;">
                ${item.etat === 'Entamé' ? '🍴' : '🍽️'}
            </button>
        </div>
    </div>`;
        }
    });

    // Badge danger
    const badge = document.getElementById('badge-danger');
    if (badge) {
        badge.innerText = nbDanger;
        badge.style.display = nbDanger > 0 ? "inline-block" : "none";
    }

    remplirSuggestions();
    mettreAJourBoutonSupprimer();
    verifierPeremptions();
     rafraichirDisponibiliteFiltres();
}

// ============================================================
// 14. AJOUT MANUEL
// ============================================================
async function ajouterManuel() {
    if (!utilisateurActuel) { alert("⚠️ Tu n'es pas connecté."); return; }
 
    const n = document.getElementById('add-nom').value.trim().replace(/\s+/g, ' ');
    const e = document.getElementById('add-emplacement').value;
    const q = parseInt(document.getElementById('add-qte').value) || 1;
 
    if (!n) return;
 
    // Chercher si le produit existe déjà
    const { data: existant } = await monSupabase
        .from('inventaire2')
        .select('*')
        .ilike('nom', n)
        .eq('emplacement', e)
        .eq('proprietaire', utilisateurActuel)
        .neq('etat', 'Vide')
        .maybeSingle();
 
    if (existant) {
        // Produit existant → update quantité
        await monSupabase
            .from('inventaire2')
            .update({ quantite: (parseInt(existant.quantite) || 0) + q, etat: 'Plein' })
            .eq('id', existant.id);
    } else {
        // Nouveau produit → générer nom_alexa puis insérer
        let nAlexa = n;
        try {
            const reponseIA = await appelGemini(
                `En 2-3 mots max, nom simplifié prononçable pour Alexa. Supprime marques, poids, détails.
Exemples: "Litière Catsan 10L" → "litière", "Yaourt Danone x8" → "yaourt"
Produit: "${n}"
Réponds UNIQUEMENT le nom simplifié en minuscules, sans ponctuation.`
            );
            if (reponseIA) nAlexa = reponseIA.trim().toLowerCase();
        } catch(err) {
            nAlexa = n.split(' ').slice(0, 2).join(' ').toLowerCase();
        }
 
        const { error } = await monSupabase
            .from('inventaire2')
            .insert([{
                nom: n,
                nom_alexa: nAlexa,
                emplacement: e,
                quantite: q,
                etat: 'Plein',
                proprietaire: utilisateurActuel
            }]);
 
        if (error) { alert("Erreur : " + error.message); return; }
    }
 
    classerEnArrierePlan();
    document.getElementById('add-nom').value = "";
    document.getElementById('add-qte').value = "1";
    await chargerTout();
}
// ============================================================
// 15. ACTIONS INVENTAIRE
// ============================================================
async function supprimerDefinitif(id) {
    if (!utilisateurActuel) return;
    if (confirm("Supprimer cet article définitivement ?")) {
        await monSupabase.from('inventaire2').delete().eq('id', id).eq('proprietaire', utilisateurActuel);
        await chargerTout();
    }
}

async function supprimerSelection() {
    if (!utilisateurActuel) return;
    const cases = document.querySelectorAll('input[id^="check-"]:checked');
    if (cases.length === 0) return;

    const nb = cases.length;
    if (!confirm(`Supprimer définitivement ${nb} produit(s) ?`)) return;

    const ids = Array.from(cases).map(c => parseInt(c.id.replace('check-', '')));

    await monSupabase
        .from('inventaire2')
        .delete()
        .in('id', ids)
        .eq('proprietaire', utilisateurActuel);

    await chargerTout();
}

function mettreAJourBoutonSupprimer() {
    const cases = document.querySelectorAll('input[id^="check-"]:checked');
    const btn = document.getElementById('btn-supprimer-selection');
    if (btn) {
        const nb = cases.length;
        if (nb > 0) {
            btn.style.display = 'block';
            btn.innerText = `🗑️ Supprimer la sélection (${nb})`;
        } else {
            btn.style.display = 'none';
        }
    }
}

async function basculerEtat(id, etatActuel) {
    if (!utilisateurActuel) return;
    const nouvelEtat = etatActuel === 'Plein' ? 'Entamé' : 'Plein';
    await monSupabase.from('inventaire2').update({ etat: nouvelEtat }).eq('id', id).eq('proprietaire', utilisateurActuel);
    await chargerTout();
}

async function modifierQuantite(id, qte, delta) {
    if (!utilisateurActuel) return;
    const nv = qte + delta;

    if (nv <= 0) {
        if (confirm("Article épuisé !\nOK = Ajouter à la liste de courses\nAnnuler = Supprimer définitivement")) {
            await monSupabase.from('inventaire2').update({ etat: 'Vide', quantite: 0 }).eq('id', id).eq('proprietaire', utilisateurActuel);
        } else {
            await monSupabase.from('inventaire2').delete().eq('id', id).eq('proprietaire', utilisateurActuel);
        }
    } else {
        await monSupabase.from('inventaire2').update({ quantite: nv, etat: 'Plein' }).eq('id', id).eq('proprietaire', utilisateurActuel);
    }
    await chargerTout();
}

async function changerEmplacement(id, nouvelEmplacement) {
    if (!utilisateurActuel) return;
    await monSupabase.from('inventaire2').update({ emplacement: nouvelEmplacement }).eq('id', id).eq('proprietaire', utilisateurActuel);
    await chargerTout();
}

async function prolongerDate(id, dateActuelle) {
    if (!utilisateurActuel) return;
    const base = dateActuelle ? new Date(dateActuelle) : new Date();
    base.setDate(base.getDate() + 2);
    await monSupabase.from('inventaire2')
        .update({ date_peremption: base.toISOString().split('T')[0] })
        .eq('id', id)
        .eq('proprietaire', utilisateurActuel);
    await chargerTout();
}

async function supprimerProduitVocal(nomRecherche) {
    if (!utilisateurActuel) { faireParlerIA("Je ne sais pas qui tu es."); return; }

    const { data: produits } = await monSupabase
        .from('inventaire2')
        .select('*')
        .eq('proprietaire', utilisateurActuel)
        .neq('etat', 'Vide')
        .ilike('nom', `%${nomRecherche}%`);

    if (!produits || produits.length === 0) {
        faireParlerIA("Désolé, je n'ai pas trouvé de " + nomRecherche + " dans ton stock.");
        return;
    }

    if (produits.length === 1) {
        await executerLogiqueSuppression(produits[0]);
    } else {
        window.produitsPossibles = produits;
        window.attenteChoixProduit = true;
        faireParlerIA("J'ai trouvé plusieurs produits : " + produits.map(x => x.nom).join(" ou ") + ". Lequel veux-tu retirer ?");
    }
}

async function executerLogiqueSuppression(p) {
    if (!utilisateurActuel || p.proprietaire !== utilisateurActuel) return;

    if (p.quantite > 1) {
        const nouvelleQte = p.quantite - 1;
        await monSupabase.from('inventaire2')
            .update({ quantite: nouvelleQte })
            .eq('id', p.id)
            .eq('proprietaire', utilisateurActuel);
        await chargerTout();
        faireParlerIA(`C'est fait. Il reste ${nouvelleQte} ${p.nom}.`);
    } else {
        window.dernierProduitSupprime = p;
        window.attenteReponseIA = true;
        faireParlerIA(`C'était le dernier ${p.nom}. Veux-tu que je l'ajoute à ta liste de courses ?`);
    }
}

// ============================================================
// 16. LISTE DE COURSES & MUR
// ============================================================
async function ajouterAuMur() {
    if (!utilisateurActuel) { afficherToast("Session expirée !"); return; }
    const input = document.getElementById('nouvelArticleFamille');
    const nom = input.value.trim();
    if (!nom) return;

    const { error } = await monSupabase.from('inventaire2').insert([{
        nom: nom,
        etat: 'Vide',
        emplacement: 'PLACARD',
        quantite: 1,
        proprietaire: utilisateurActuel
    }]);

    if (!error) { input.value = ""; await chargerTout(); }
    else afficherToast("❌ Erreur : " + error.message);
}

async function viderTouteLaListe() {
    if (!utilisateurActuel) return;
    if (!confirm("Vider TOUTE votre liste de courses ?")) return;

    try {
        const { data: lignes } = await monSupabase
            .from('inventaire2')
            .select('id, nom, ean, prix, role_culinaire, nom_alexa, unitaire')
            .eq('proprietaire', utilisateurActuel)
            .eq('etat', 'Vide');

        // Une ligne qui porte un code-barres, un prix, un role ou un
        // nom Alexa represente du travail : on l'archive. Une ligne
        // tapee a la main et sans rien d'autre peut partir.
        const aArchiver = [], aSupprimer = [];
        (lignes || []).forEach(function(l) {
            if (l.ean || l.prix || l.role_culinaire || l.nom_alexa || l.unitaire) {
                aArchiver.push(l.id);
            } else {
                aSupprimer.push(l.id);
            }
        });

        if (aArchiver.length > 0) {
            await monSupabase.from('inventaire2')
                .update({ quantite: 0, etat: 'Archive' })
                .in('id', aArchiver)
                .eq('proprietaire', utilisateurActuel);
        }

        if (aSupprimer.length > 0) {
            await monSupabase.from('inventaire2')
                .delete()
                .in('id', aSupprimer)
                .eq('proprietaire', utilisateurActuel);
        }

        console.log('🗂️ ' + aArchiver.length + ' archivés, ' + aSupprimer.length + ' supprimés');
        await chargerTout();

    } catch (e) {
        console.error('viderTouteLaListe :', e);
        afficherToast('❌ ' + e.message);
    }
}


function copierNom(nom, btn) {
    navigator.clipboard.writeText(nom).then(() => {
        const orig = btn.innerText;
        btn.innerText = "✅ Copié !";
        btn.style.background = "#48bb78";
        setTimeout(() => { btn.innerText = orig; btn.style.background = "#4a5568"; }, 1500);
    });
}

// ============================================================
// 17. ANTI-GASPI
// ============================================================
async function ajouterTup() {
    if (!utilisateurActuel) { afficherToast("Session expirée !"); return; }
    const input = document.getElementById('nomTup');
    const nom = input.value.trim();
    if (!nom) return;

    const { error } = await monSupabase.from('inventaire2').insert([{
        nom: nom,
        etat: 'Tup',
        emplacement: new Date().toISOString().split('T')[0],
        quantite: 1,
        proprietaire: utilisateurActuel
    }]);

    if (!error) { input.value = ""; await chargerTout(); }
    else afficherToast("❌ Erreur : " + error.message);
}

// ============================================================
// 18. GRIMOIRE
// ============================================================
let toutesLesRecettes = [];

async function chargerGrimoire() {
    if (!utilisateurActuel) return;

    const { data, error } = await monSupabase
        .from('recettes_sauvees')
        .select('*')
        .eq('proprietaire', utilisateurActuel)
        .order('created_at', { ascending: false });

    if (error) { console.error("Erreur Grimoire :", error.message); return; }

    toutesLesRecettes = data || [];
    afficherGrimoire(toutesLesRecettes);
}

function afficherGrimoire(recettes) {
    const g = document.getElementById('grimoire-zone');
    if (!g) return;

    if (!recettes.length) {
        g.innerHTML = "<p style='color:gray; text-align:center;'>Aucune recette sauvée.</p>";
        return;
    }

    g.innerHTML = recettes.map(r => `
        <div style="background:white; padding:15px; border-radius:10px; margin-bottom:10px; border:1px solid #ddd; position:relative;">
            <button onclick="supprimerRecette(${r.id})"
                    style="position:absolute; top:10px; right:10px; background:#ea4335; color:white; border:none; border-radius:5px; cursor:pointer; padding:5px 10px; font-size:11px;">🗑️</button>
            <div style="padding-right:50px;">
                <b style="color:var(--chef); display:block; margin-bottom:5px;">${echapper(r.titre)}</b>
                <p style="font-size:12px; margin:0; white-space:pre-wrap; color:#555;">${echapper(r.contenu)}</p>
            </div>
        </div>`).join('');
}

function filtrerGrimoire() {
    const terme = document.getElementById('search-grimoire').value.toLowerCase().trim();
    const filtrees = terme
        ? toutesLesRecettes.filter(r =>
            r.titre.toLowerCase().includes(terme) ||
            r.contenu.toLowerCase().includes(terme))
        : toutesLesRecettes;
    afficherGrimoire(filtrees);
}

async function supprimerRecette(id) {
    if (!utilisateurActuel) return;
    if (confirm("Supprimer cette recette ?")) {
        await monSupabase.from('recettes_sauvees').delete().eq('id', id).eq('proprietaire', utilisateurActuel);
        await chargerGrimoire();
    }
}

// ============================================================
// 19. PLANNING
// ============================================================
async function chargerPlanning() {
    const grid = document.getElementById('planning-grid');
    if (!grid || !utilisateurActuel) return;

    const { data, error } = await monSupabase
        .from('planning')
        .select('*')
        .eq('proprietaire', utilisateurActuel);

    if (error) { console.error("Erreur planning :", error); return; }

    grid.innerHTML = joursDeLaSemaine.map(jour => `
        <div style="background:white; padding:10px; border-radius:12px; border:1px solid #e2e8f0; box-shadow:0 2px 4px rgba(0,0,0,0.05);">
            <h3 style="margin:0 0 10px 0; font-size:15px; color:#4a5568; text-align:center;">${jour}</h3>
            <div style="display:flex; gap:8px;">
                ${genererCasePlanning(data || [], jour, 'Midi')}
                ${genererCasePlanning(data || [], jour, 'Soir')}
            </div>
        </div>`).join('');
}

function genererCasePlanning(data, jour, moment) {
    const repas = data.find(r => r.jour === jour && r.moment === moment);
    const bg = repas ? "#e6fffa" : "#f7fafc";
    const couleur = repas ? "#285e61" : "#a0aec0";
    const texte = repas ? repas.plat : "+ Ajouter";
    const id = repas ? repas.id : '';

    return `
        <div data-plat="${echapper(repas ? repas.plat : '')}" onclick="ouvrirModal('${jour}', '${moment}', '${echapper(id)}', this.dataset.plat)"
             style="flex:1; background:${bg}; padding:12px 5px; border-radius:8px; text-align:center; cursor:pointer; border:1px dashed #cbd5e0;">
            <b style="font-size:11px; color:#718096; text-transform:uppercase;">${moment}</b><br>
            <span style="font-size:13px; font-weight:bold; color:${couleur}; display:block; margin-top:4px;">${echapper(texte)}</span>
        </div>`;
}

function ouvrirModal(jour, moment, id, platActuel) {
    window.modalJour = jour;
    window.modalMoment = moment;
    window.modalIdExistant = id;
    document.getElementById('modal-titre').innerText = `${jour} — ${moment}`;
    document.getElementById('modal-input').value = platActuel || '';
    document.getElementById('modal-planning').classList.add('show');
    document.getElementById('modal-input').focus();
}

function fermerModal() {
    document.getElementById('modal-planning').classList.remove('show');
}

async function validerPlanning() {
    const plat = document.getElementById('modal-input').value.trim();
    const { modalJour: jour, modalMoment: moment, modalIdExistant: id } = window;

    if (!plat) { await supprimerPlanning(); return; }

    if (id) {
        await monSupabase.from('planning').update({ plat, proprietaire: utilisateurActuel }).eq('id', id);
    } else {
        await monSupabase.from('planning').insert([{ jour, moment, plat, proprietaire: utilisateurActuel }]);
    }

    fermerModal();
    await chargerPlanning();
}

async function supprimerPlanning() {
    const id = window.modalIdExistant;
    if (id) await monSupabase.from('planning').delete().eq('id', id);
    fermerModal();
    await chargerPlanning();
}

// Fermer modal en cliquant dehors
document.getElementById('modal-planning')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('modal-planning')) fermerModal();
});

// ============================================================
// 20. RECHERCHE & SUGGESTIONS
// ============================================================
function rechercherArticle() {
    const motCle = document.getElementById('mon-filtre-texte').value.toLowerCase().trim();
    document.querySelectorAll('.item').forEach(ligne => {
        const visible = ligne.innerText.toLowerCase().includes(motCle);
        ligne.style.setProperty('display', visible ? 'flex' : 'none', 'important');
    });
}

function remplirSuggestions() {
    const datalist = document.getElementById('liste-suggestions');
    if (!datalist) return;
    datalist.innerHTML = "";
    const noms = new Set();
    document.querySelectorAll('.item b').forEach(el => {
        const nom = el.innerText.trim();
        if (nom) noms.add(nom);
    });
    noms.forEach(nom => {
        const opt = document.createElement('option');
        opt.value = nom;
        datalist.appendChild(opt);
    });
}


let scannerContinu = null;
let compteurScans = 0;
let derniersEAN = [];  // Évite les doublons rapides
let lecturesPoubelle = {};
let eanPoubelleEnCours = null;   // le code-barres dont la fenêtre de retrait est ouverte
let scanEnPause = false;
let cameraAvant = false;

async function ouvrirScannerContinu() {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('❌ Connecte-toi d\'abord !');
        return;
    }

    const modal = document.getElementById('modal-scanner');
    const statut = document.getElementById('statut-scanner');
    modal.style.display = 'flex';

    // Activer l'audio
    if (!window.audioContext) {
        window.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (window.audioContext.state === 'suspended') {
        await window.audioContext.resume();
    }

    // Garder l'écran allumé
    await activerWakeLock();

    statut.innerText = '📷 Démarrage de la caméra...';
    compteurScans = 0;
    derniersEAN = [];
    document.getElementById('compteur-scans').innerText = '0';
    document.getElementById('historique-scans').innerHTML = '';

    await demarrerScanCamera();
}

async function fermerScannerContinu() {
    desactiverWakeLock();
    const modal = document.getElementById('modal-scanner');
    modal.style.display = 'none';

    if (scannerContinu) {
        try { await scannerContinu.stop(); } catch(e) {}
        scannerContinu = null;
    }

    if (compteurScans > 0) {
        afficherToast(`✅ ${compteurScans} produit(s) retiré(s) du stock !`);
        await chargerTout();
    }
}
