// ============================================================
// AFFICHER LE BANDEAU
// ============================================================
function afficherBandeauPeremption(perimes, urgents, bientot) {
    const bandeau = document.getElementById('bandeau-peremption');
    const icone = document.getElementById('icone-alerte');
    const titre = document.getElementById('titre-alerte');
    const soustitre = document.getElementById('soustitre-alerte');
    const details = document.getElementById('details-peremption');

    const total = perimes.length + urgents.length + bientot.length;

    // Adapter le style selon l'urgence
    if (perimes.length > 0) {
        bandeau.style.background = 'linear-gradient(135deg,#fff5f5,#feb2b2)';
        bandeau.style.borderColor = '#e53e3e';
        icone.innerText = '🔴';
        titre.innerText = `${perimes.length} produit(s) périmé(s) !`;
        titre.style.color = '#c53030';
    } else if (urgents.length > 0) {
        bandeau.style.background = 'linear-gradient(135deg,#fffaf0,#fbd38d)';
        bandeau.style.borderColor = '#ed8936';
        icone.innerText = '⚠️';
        titre.innerText = `${urgents.length} produit(s) à consommer aujourd'hui !`;
        titre.style.color = '#c05621';
    } else {
        bandeau.style.background = 'linear-gradient(135deg,#fffff0,#faf089)';
        bandeau.style.borderColor = '#d69e2e';
        icone.innerText = '🟡';
        titre.innerText = `${bientot.length} produit(s) périment bientôt`;
        titre.style.color = '#975a16';
    }

    soustitre.innerText = 'Touchez pour voir la liste';

    // Construire la liste détaillée
    let html = '';

    if (perimes.length > 0) {
        html += `<div style="margin-bottom:10px;">
            <b style="font-size:12px; color:#c53030;">🔴 PÉRIMÉS</b>
            ${perimes.map(p => ligneProduitPeremption(p, '#c53030')).join('')}
        </div>`;
    }

    if (urgents.length > 0) {
        html += `<div style="margin-bottom:10px;">
            <b style="font-size:12px; color:#c05621;">⚠️ AUJOURD'HUI / DEMAIN</b>
            ${urgents.map(p => ligneProduitPeremption(p, '#c05621')).join('')}
        </div>`;
    }

    if (bientot.length > 0) {
        html += `<div>
            <b style="font-size:12px; color:#975a16;">🟡 DANS 2 À 4 JOURS</b>
            ${bientot.map(p => ligneProduitPeremption(p, '#975a16')).join('')}
        </div>`;
    }

    // Bouton pour lancer le Chef anti-gaspi
    html += `
        <button onclick="event.stopPropagation(); lancerChefAntigaspi()"
                style="width:100%; background:#38a169; color:white; border:none; border-radius:10px; padding:12px; cursor:pointer; font-weight:bold; font-size:13px; margin-top:12px;">
            👨‍🍳 Que cuisiner avec ça ?
        </button>`;

    details.innerHTML = html;
    bandeau.style.display = 'block';
}

// ============================================================
// LIGNE PRODUIT
// ============================================================
function ligneProduitPeremption(p, couleur) {
    const texteJours = p.jours < 0
        ? `périmé depuis ${Math.abs(p.jours)}j`
        : p.jours === 0
            ? "aujourd'hui"
            : p.jours === 1
                ? "demain"
                : `dans ${p.jours}j`;

    const badge = p.date_scannee ? '' : ' <small style="opacity:0.6;">(est.)</small>';

    return `
        <div style="background:white; border-radius:8px; padding:10px 12px; margin-top:6px;">
            <div style="margin-bottom:8px;">
                <b style="font-size:13px; color:#2d3748;">${echapper(p.nom)}</b>
                <small style="display:block; font-size:11px; color:${couleur};">
                    ${texteJours}${badge} • qté ${echapper(p.quantite)}
                </small>
            </div>
            <div style="display:flex; gap:6px; margin-bottom:6px;">
                <button onclick="event.stopPropagation(); marquerConsomme(${p.id}, ${parseInt(p.quantite) || 1})"
                        style="flex:1; background:#48bb78; color:white; border:none; border-radius:6px; padding:8px; cursor:pointer; font-size:11px; font-weight:bold;">
                    ✓ Consommé
                </button>
                <button onclick="event.stopPropagation(); marquerJetePeremption(${p.id}, ${parseInt(p.quantite) || 1})"
                        style="flex:1; background:#e53e3e; color:white; border:none; border-radius:6px; padding:8px; cursor:pointer; font-size:11px; font-weight:bold;">
                    🗑️ Jeté
                </button>
            </div>
            <div style="display:flex; gap:6px;">
                <button data-date="${echapper(p.date_peremption)}" onclick="event.stopPropagation(); prolongerDate(${p.id}, this.dataset.date)"
                        style="flex:1; background:#edf2f7; border:1px solid #cbd5e0; border-radius:6px; padding:8px; cursor:pointer; font-size:11px;">
                    +2j
                </button>
                <button onclick="event.stopPropagation(); ignorerAlerte(${p.id})"
                        title="Le produit reste en stock, l'alerte disparaît"
                        style="flex:1; background:#edf2f7; border:1px solid #cbd5e0; border-radius:6px; padding:8px; cursor:pointer; font-size:11px;">
                    🔕 Plus d'alerte
                </button>
            </div>
        </div>`;
}

// ============================================================
// BASCULER L'AFFICHAGE DES DÉTAILS
// ============================================================
function basculerDetailsPeremption() {
    const details = document.getElementById('details-peremption');
    const fleche = document.getElementById('fleche-alerte');

    if (details.style.display === 'none') {
        details.style.display = 'block';
        fleche.innerText = '▲';
    } else {
        details.style.display = 'none';
        fleche.innerText = '▼';
    }
}

// ============================================================
// MARQUER COMME CONSOMMÉ
// ============================================================
async function marquerConsomme(id, quantite) {
    if (!utilisateurActuel) return;

    const nouvelleQte = Math.max(0, (parseInt(quantite) || 1) - 1);

    if (nouvelleQte === 0) {
        await monSupabase
            .from('inventaire2')
            .update({ quantite: 0, etat: 'Vide' })
            .eq('id', id)
            .eq('proprietaire', utilisateurActuel);
        afficherToast('🛒 Ajouté à la liste de courses');
    } else {
        await monSupabase
            .from('inventaire2')
            .update({ quantite: nouvelleQte })
            .eq('id', id)
            .eq('proprietaire', utilisateurActuel);
        afficherToast(`✅ Il en reste ${nouvelleQte}`);
    }

    await chargerTout();
    await verifierPeremptions();
}

// ============================================================
// LANCER LE CHEF EN MODE ANTI-GASPI
// ============================================================
function lancerChefAntigaspi() {
    // Fermer le bandeau
    document.getElementById('details-peremption').style.display = 'none';
    document.getElementById('fleche-alerte').innerText = '▼';

    // Scroller vers le Chef et lancer le mode antigaspi
    document.getElementById('statut-chef')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => chefRaccourci('antigaspi'), 400);
}
// ============================================================
// PRODUITS SOUVENT VENDUS EN PACK
// ============================================================
const PRODUITS_PACKS = [
    'lait', 'yaourt', 'yop', 'oeuf', 'eau', 'biere', 'soda', 'cola',
    'compote', 'creme dessert', 'jus', 'danette', 'petit suisse',
    'fromage blanc', 'liegeois', 'flan', 'actimel', 'briquette',
    'bouteille', 'canette', 'pack', 'brique', 'gourde', 'yaourts'
];

let produitsAVerifier = [];
let produitsAInserer = [];

// ============================================================
// DÉTECTER SI UN PRODUIT EST UN PACK POTENTIEL
// ============================================================
function estProduitPack(nom) {
    const n = nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return PRODUITS_PACKS.some(mot => n.includes(mot));
}

// ============================================================
// DÉTECTER LES DOUBLONS DANS LA LISTE
// ============================================================
function detecterDoublons(articles) {
    const groupes = {};

    articles.forEach((a, index) => {
        // Clé de regroupement : nom simplifié
        const cle = (a.nom_alexa || a.nom)
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[0-9]+|x[0-9]+|g$|kg$|cl$|l$|ml$/g, '')
            .trim();

        if (!groupes[cle]) groupes[cle] = [];
        groupes[cle].push({ ...a, indexOriginal: index });
    });

    return groupes;
}
