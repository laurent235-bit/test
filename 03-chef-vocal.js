// ============================================================
// 6. VOCAL — CONFIGURATION
// ============================================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = SpeechRecognition ? new SpeechRecognition() : null;

function setupVocal() {
    if (!recognition) {
        const btnVocal = document.getElementById('btn-vocal');
        if (btnVocal) {
            btnVocal.disabled = true;
            btnVocal.style.opacity = '0.5';
            btnVocal.innerText = '🎤 Vocal indisponible sur ce navigateur';
        }
        return;
    }
    recognition.lang = 'fr-FR';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (e) => traiterResultatVocal(e);
    recognition.onerror = (e) => {
        console.error("Erreur micro :", e.error);
        const statut = document.getElementById('statut-vocal');
        if (statut) statut.innerText = "❌ Erreur micro : " + e.error;
    };
}

// Bouton VOCAL
document.getElementById('btn-vocal')?.addEventListener('click', () => {
    if (!utilisateurActuel) { afficherToast("Identifie-toi d'abord !"); return; }
    demarrerMicro();
});


function demarrerMicro() {
    if (!recognition) return;
    try { recognition.start(); } catch(e) {}
}

// ============================================================
// 7. TRAITEMENT VOCAL PRINCIPAL
// ============================================================
async function traiterResultatVocal(e) {
    const phrase = e.results[0][0].transcript.toLowerCase().trim();
    const statut = document.getElementById('statut-vocal');
    if (statut) statut.innerText = "💬 J'ai entendu : " + phrase;

    if (!utilisateurActuel) {
        faireParlerIA("Je ne sais pas qui tu es. Reconnecte-toi.");
        return;
    }

    // STOP / ANNULE
    if (phrase.includes("stop") || phrase.includes("annule")) {
        window.speechSynthesis.cancel();
        window.attenteChoixRecette = false;
        window.attenteReponseIA = false;
        window.attenteChoixProduit = false;
        faireParlerIA("D'accord.");
        return;
    }

    // Une commande claire (retirer, ranger) passe avant le choix d'un plat :
    // sinon, après une proposition du Chef, le micro ne servait plus à rien d'autre.
    const estCommandeStock =
        phrase.includes("supprime") || phrase.includes("retire") || phrase.includes("enlève")
        || phrase.includes("j'ai utilisé") || phrase.includes("j'ai mangé")
        || (phrase.includes("frigo") && (phrase.includes("mis") || phrase.includes("ajoute") || phrase.includes("rangé")));

    // ATTENTE CHOIX RECETTE
    if (window.attenteChoixRecette && !estCommandeStock) {
        await gererChoixRecette(phrase);
        return;
    }

    // DEMANDE AU CHEF
    if (phrase.includes("chef") || phrase.includes("propose") || phrase.includes("recette") ||
        phrase.includes("mange") || phrase.includes("idée") || phrase.includes("cuisin")) {
        await demanderAuChefVocal(phrase);
        return;
    }

    // ATTENTE CHOIX PRODUIT (doublon)
    if (window.attenteChoixProduit) {
        await gererChoixProduit(phrase);
        return;
    }

    // ATTENTE OUI/NON COURSES
    if (window.attenteReponseIA) {
        await gererReponseOuiNon(phrase);
        return;
    }

    // AJOUT AU FRIGO
    if (phrase.includes("frigo") && (phrase.includes("mis") || phrase.includes("ajoute") || phrase.includes("rangé"))) {
        await ajouterAuFrigoVocal(phrase);
        return;
    }

    // SUPPRESSION
    if (phrase.includes("supprime") || phrase.includes("retire") || phrase.includes("enlève") || phrase.includes("j'ai utilisé") || phrase.includes("j'ai mangé")) {
        await supprimerVocal(phrase);
        return;
    }

    faireParlerIA("Je n'ai pas compris. Tu peux me demander de supprimer un produit, d'appeler le chef, ou d'ajouter quelque chose au frigo.");
}
// Historique de la conversation en cours
let conversationChef = [];
let contexteStock = null;


// ============================================================
// RACCOURCIS — equivalents des anciens boutons
// ============================================================
function chefRaccourci(mode) {
    const phrases = {
        quotidien: 'Un repas rapide pour ce soir',
        cookeo: 'Une recette au Cookeo',
        weekend: 'Un bon plat pour le week-end',
        antigaspi: 'Quelque chose avec ce qui doit être mangé en priorité',
        healthy: 'Un repas léger et équilibré',
        dessert: 'Un dessert simple'
    };
    document.getElementById('chef-message').value = phrases[mode] || phrases.quotidien;
    envoyerMessageChef(mode);
}


// ============================================================
// AFFICHER UNE BULLE DE CONVERSATION
// ============================================================
function ajouterBulleChef(texte, qui) {
    const zone = document.getElementById('chef-conversation');

    const estMoi = qui === 'moi';
    const bulle = document.createElement('div');
    bulle.style.cssText = 'margin-bottom:10px; display:flex; '
        + (estMoi ? 'justify-content:flex-end;' : 'justify-content:flex-start;');

    const contenu = document.createElement('div');
        contenu.style.cssText = 'max-width:85%; padding:10px 13px; border-radius:14px; font-size:13px; line-height:1.5; white-space:pre-wrap; '
    contenu.innerText = texte;

    bulle.appendChild(contenu);
    zone.appendChild(bulle);
    zone.scrollTop = zone.scrollHeight;
}

// ============================================================
// VIGNETTES DES PLATS PROPOSÉS
// Photo si la recette en a une (colonne image_url), sinon une
// illustration : un pictogramme selon le plat, sur une couleur.
// ============================================================
const PICTOS_PAR_NOM = [
    [/soupe|veloute|minestrone|potee|pot.au.feu|bourguignon|blanquette|navarin|goulash|mijot|ragout|daube|choucroute/, '🍲'],
    [/curry|dahl|tajine|couscous|rougail|colombo/, '🍛'],
    [/pizza/, '🍕'], [/burger/, '🍔'], [/hot.dog/, '🌭'],
    [/tacos|fajita|wrap|burrito/, '🌯'],
    [/quiche|tarte|tourte/, '🥧'],
    [/salade|tabouleh|taboule|bowl/, '🥗'],
    [/omelette|oeuf|shakshuka|frittata|tortilla/, '🍳'],
    [/crepe|pancake|pain perdu/, '🥞'],
    [/mousse|fondant|brownie|gateau|cookie|tiramisu|crumble|clafoutis|riz au lait|dessert/, '🍰'],
    [/fruit|compote|pomme/, '🍎'],
    [/risotto|paella|jambalaya|riz/, '🍚'],
    [/pates|spaghetti|lasagne|nouille|gnocchi|coquillette|tagliatelle|carbonara|bolognaise/, '🍝'],
    [/gratin|raclette|savoyard|croque/, '🧀']
];
const PICTOS_PAR_FAMILLE = {
    'poulet': '🍗', 'dinde': '🍗', 'pane volaille': '🍗',
    'boeuf': '🥩', 'agneau': '🍖', 'porc': '🥓', 'saucisse': '🌭',
    'colin': '🐟', 'saumon': '🐟', 'thon': '🐟', 'maquereau': '🐟', 'sardine': '🐟',
    'crevette': '🍤', 'oeuf': '🍳',
    'lentille': '🫘', 'pois chiche': '🫘', 'haricot rouge': '🫘', 'flageolet': '🫘',
    'pate': '🍝', 'riz': '🍚', 'pomme de terre': '🥔', 'frite': '🍟', 'pain': '🥪',
    'chocolat': '🍫', 'fruit': '🍓', 'pomme': '🍎'
};
const COULEURS_VIGNETTE = [
    ['#fbd38d', '#f6ad55'], ['#9ae6b4', '#68d391'], ['#feb2b2', '#fc8181'],
    ['#bee3f8', '#90cdf4'], ['#e9d8fd', '#d6bcfa'], ['#fefcbf', '#faf089']
];

function pictoDuPlat(plat) {
    const nom = sansAccentTitre(plat.nom);
    for (let i = 0; i < PICTOS_PAR_NOM.length; i++) {
        if (PICTOS_PAR_NOM[i][0].test(nom)) return PICTOS_PAR_NOM[i][1];
    }
    const familles = plat.familles || [];
    for (let i = 0; i < familles.length; i++) {
        if (PICTOS_PAR_FAMILLE[familles[i]]) return PICTOS_PAR_FAMILLE[familles[i]];
    }
    return '🍽️';
}

const URL_PHOTO_PLAT = 'https://mon-assistant-cuisine.laurent235.workers.dev/photo-plat';

// Affiche une photo dans la vignette. Si Supabase sait réduire l'image
// (offre payante), on charge une petite version ; sinon l'originale.
function poserPhoto(v, url) {
    if (!url || !/^https:\/\//.test(url)) return;
    const img = document.createElement('img');
    img.alt = '';
    img.style.cssText = 'width:100%; height:100%; object-fit:cover;';
    img.onload = function() { v.textContent = ''; v.appendChild(img); };

    const petite = url.indexOf('/storage/v1/object/public/') !== -1
        ? url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/')
            + '?width=160&height=160&resize=cover'
        : null;
    if (petite) {
        img.onerror = function() { img.onerror = null; img.src = url; };
        img.src = petite;
    } else {
        img.src = url;
    }
}

// Pas encore de photo pour cette recette : on la demande au Worker,
// qui la crée une fois pour toutes. En attendant, l'illustration reste.
async function demanderPhoto(v, plat) {
    try {
        const r = await fetch(URL_PHOTO_PLAT, {
            method: 'POST',
            headers: await entetesIA(),
            body: JSON.stringify({ recette: plat.recette })
        });
        const data = await r.json();
        if (data.image) {
            plat.image = data.image;
            poserPhoto(v, data.image);
        } else if (data.error) {
            console.log('📷 Pas de photo pour « ' + plat.recette + ' » : ' + data.error.message);
        }
    } catch (e) {
        console.log('📷 Photo indisponible : ' + e.message);
    }
}

function creerVignette(plat, i) {
    const v = document.createElement('div');
    v.style.cssText = 'flex:0 0 72px; width:72px; height:72px; border-radius:10px; overflow:hidden; '
        + 'display:flex; align-items:center; justify-content:center; font-size:34px;';

    // Même plat = même couleur, d'une fois sur l'autre
    let h = 0;
    for (const c of (plat.nom || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const coul = COULEURS_VIGNETTE[h % COULEURS_VIGNETTE.length];
    v.style.background = 'linear-gradient(135deg,' + coul[0] + ',' + coul[1] + ')';
    v.textContent = pictoDuPlat(plat);

    if (plat.image) poserPhoto(v, plat.image);
    else if (plat.recette) demanderPhoto(v, plat);

    return v;
}

function afficherBoutonsChoix(plats, mode) {
    if (!plats || plats.length === 0) return;

    const zone = document.getElementById('chef-conversation');
    const couleurs = ['#1a73e8', '#34a853', '#ea4335'];
    const rangs = ['premier plat', 'deuxième plat', 'troisième plat'];

    const conteneur = document.createElement('div');
    conteneur.style.cssText = 'display:flex; flex-direction:column; gap:8px; margin:0 0 14px 0;';

    plats.forEach(function(plat, i) {
        const couleur = couleurs[i] || '#718096';

        const carte = document.createElement('button');
        carte.style.cssText = 'width:100%; display:flex; align-items:center; gap:12px; text-align:left; '
            + 'background:white; border:2px solid ' + couleur + '; border-radius:12px; padding:8px; '
            + 'cursor:pointer; box-shadow:0 1px 4px rgba(0,0,0,0.06);';
        carte.onclick = function() { choisirEtRedigerRecette(mode, rangs[i]); };

        carte.appendChild(creerVignette(plat, i));

        const texte = document.createElement('div');
        texte.style.cssText = 'flex:1; min-width:0;';

        const titre = document.createElement('div');
        titre.style.cssText = 'font-weight:bold; font-size:14px; line-height:1.3; color:' + couleur + ';';
        titre.textContent = plat.nom || '';
        texte.appendChild(titre);

        const infos = [];
        if (plat.temps) infos.push('⏱️ ' + plat.temps + ' min');
        if (plat.cookeo) infos.push('🍲 Cookeo');
        if (infos.length) {
            const ligne = document.createElement('div');
            ligne.style.cssText = 'font-size:12px; color:#4a5568; margin-top:3px;';
            ligne.textContent = infos.join('  ·  ');
            texte.appendChild(ligne);
        }

        if (plat.ingredients && plat.ingredients.length) {
            const ingr = document.createElement('div');
            ingr.style.cssText = 'font-size:11px; color:#a0aec0; margin-top:3px; '
                + 'white-space:nowrap; overflow:hidden; text-overflow:ellipsis;';
            ingr.textContent = plat.ingredients.join(', ');
            texte.appendChild(ingr);
        }

        carte.appendChild(texte);
        conteneur.appendChild(carte);
    });

    zone.appendChild(conteneur);
    zone.scrollTop = zone.scrollHeight;
}
// ============================================================
// DETECTER LE MODE DEPUIS LE MESSAGE
// ============================================================
function detecterModeMessage(message) {
    const m = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    if (/cookeo|cocotte|pression/.test(m)) return 'cookeo';
    if (/week.?end|dimanche|samedi|mijote|longtemps|temps devant/.test(m)) return 'weekend';
    if (/leger|equilibre|healthy|sain|dietetique|calorie|regime/.test(m)) return 'healthy';
    if (/dessert|sucre|gateau|gouter/.test(m)) return 'dessert';
    if (/gaspi|reste|perime|finir|jeter/.test(m)) return 'antigaspi';
    if (/monde|exotique|asiatique|italien|mexicain|indien|depayse/.test(m)) return 'monde';

    return 'quotidien';
}


// ============================================================
// REINITIALISER LA CONVERSATION
// ============================================================
function reinitialiserChef() {
    conversationChef = [];
    contexteStock = null;
    document.getElementById('chef-conversation').innerHTML = '';
    document.getElementById('chef-conversation').style.display = 'none';
    document.getElementById('chef-message').value = '';
    document.getElementById('statut-chef').innerText = '';
    window.platsDejaProposes = [];
    window.produitsRecents = [];
    window.signaturesSorties = [];
    window.assiettesServies = [];
    window.platsProposes = [];
    window.attenteChoixRecette = false;
}
 
function sansAccentTitre(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

const PREPARATIONS_EXIGEANTES = [
    { mot: /\bpane|\bpanure|\bmilanaise\b/,
      exige: /chapelure|panure|pane|corn ?flakes/,
      quoi: 'de la chapelure' },
    { mot: /\bgratin|\bgratine/,
      exige: /rape|gruyere|emmental|parmesan|mozzarella|comte|cheddar|fromage|creme|bechamel/,
      quoi: 'du fromage ou de la crème' },
    { mot: /\bfarci/,
      exige: /farce|chair a saucisse|hache|hachee|boudin|mie de pain/,
      quoi: 'une farce' },
    { mot: /\bfeuillete|\bfriand\b|vol[- ]au[- ]vent|\bchausson/,
      exige: /pate feuilletee|pate a tarte|pate brisee/,
      quoi: 'de la pâte feuilletée' },
    { mot: /\bquiche|\btarte|\btourte|\bpizza/,
      exige: /pate|pizza|tarte/,
      quoi: 'une pâte' },
    { mot: /\bbeignet|\btempura|\bcrumble/,
      exige: /farine|crumble/,
      quoi: 'de la farine' },
    { mot: /\broti\b|\brotie\b|\brotis\b/,
      exige: /roti|entier|cuisse|gigot|epaule|rouelle|coquelet|^poulet$|^boeuf$|^porc$|^agneau$|roulade/,
      quoi: 'une pièce à rôtir' },
    { mot: /\bbrochette/,
      exige: /brochette|pique|pic a/,
      quoi: 'des pics à brochette' },
    { mot: /\brosti|\broesti/,
      exige: /pomme de terre|patate|rosti|grenaille|ratte/,
      quoi: 'des pommes de terre' },
];

function preparationsInventees(titre, produits) {
    const t = sansAccentTitre(titre);
    const panier = (produits || []).map(function(p) { return sansAccentTitre(p.nom); });

    return PREPARATIONS_EXIGEANTES.filter(function(regle) {
        if (!regle.mot.test(t)) return false;
        return !panier.some(function(nom) { return regle.exige.test(nom); });
    });
}

async function choisirEtRedigerRecette(mode, choix) {
    const statut = document.getElementById('statut-chef');
    const zone = document.getElementById('chef-conversation');

    // ── QUELLE ASSIETTE ? ──
    const plats = window.platsProposes || [];
    let rang = 0;
    if (/deuxi/.test(choix)) rang = 1;
    else if (/troisi/.test(choix)) rang = 2;

    const plat = plats[rang];

    if (!plat || !plat.ingredients || plat.ingredients.length === 0) {
        ajouterBulleChef(
            "Je ne retrouve pas cette assiette. Redemande-moi des idées.",
            'chef'
        );
        return;
    }

    if (statut) statut.innerText = '✍️ Le Chef rédige la recette...';

    try {
        // ── LES PRODUITS REELS DE L'ASSIETTE ──
        const { data: produits } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite')
            .in('id', plat.produits);

        if (!produits || produits.length === 0) {
            throw new Error('Produits introuvables');
        }

        const listeProduits = produits
            .map(function(p) {
                return '- ' + p.nom + '  (' + p.quantite + ' en stock, maximum disponible)';
            })
            .join('\n');

        const contextesModes = {
            quotidien: 'Rapide, moins de 25 minutes, un soir de semaine.',
            weekend:   'Tu as le temps : cuisson lente, gratin, mijoté.',
            cookeo:    `RECETTE AU COOKEO (multicuiseur sous pression). Tout se fait dans la cuve, aucune autre casserole.
Pour chaque étape, indique le programme et le temps :
- "Dorer", couvercle ouvert, pour saisir la viande et faire revenir les oignons ;
- "Cuisson sous pression", couvercle fermé, avec un temps précis en minutes ;
- puis "Mijoter" couvercle ouvert si la sauce doit réduire, ou "Maintien au chaud".
Il faut toujours assez de liquide dans la cuve pour la cuisson sous pression (eau, bouillon, sauce) : indique la quantité en ml.
Les pâtes et le riz cuisent directement dans la cuve avec leur liquide.
Les temps sous pression sont bien plus courts qu'à la casserole : adapte-les.
Avant d'ouvrir, rappelle de laisser la vapeur s'échapper complètement.`,
            healthy:   'Cuisson douce, peu de matière grasse.',
            monde:     'Donne-lui une tournure d\'une autre cuisine.',
            antigaspi: 'On finit ce qui doit être mangé.',
            dessert:   'Un dessert.'
        };

        const prompt = `Tu écris une recette pour 4 personnes.

PLAT : ${plat.nom}
${contextesModes[mode] || contextesModes.quotidien}

PRODUITS À UTILISER — ce sont les seuls dont il dispose :
${listeProduits}

RÈGLES :

1. La recette utilise CES produits, et uniquement eux.
   Tu peux ajouter librement : sel, poivre, sucre, eau, huile, vinaigre,
   beurre, épices et herbes sèches. RIEN D'AUTRE.
   Pas d'échalote, pas de crème, pas de persil frais, pas de
   bouillon cube s'ils ne sont pas dans la liste ci-dessus.

2. Si un produit de la liste ne va vraiment pas dans ce plat,
   tu peux l'omettre. Mais tu n'en ajoutes jamais.

3. Dans le texte, nomme les ingrédients en français courant.
   "des panés de colin", pas "PANES COLIN ALASKA MSC U 8X50G".
   "du thon à la tomate", pas "Miettes thon à la tomate pêché ligne".

4. Étapes numérotées, concrètes, avec les temps de cuisson.
   Quelqu'un qui ne sait pas cuisiner doit pouvoir suivre.

RÉPONDS UNIQUEMENT EN JSON valide, sans markdown ni backticks :

{
  "titre": "Nom du plat",
  "contenu": "Ingrédients:\\n- …\\n- …\\n\\nÉtapes:\\n1. …\\n2. …",
  "quantites": [
    { "nom": "nom exact du produit tel qu'écrit dans la liste", "unites": 1 }
  ]
}

Pour "quantites", une ligne par produit utilisé.
"unites" compte des EMBALLAGES, pas des portions :
un paquet de pâtes entamé pour 4 personnes, c'est 1, pas 4.
Mais si le stock compte des pièces — des oeufs, par exemple —
indique le nombre de pièces réellement utilisées.
Dans le doute, mets 1`;

        const brut = await appelGemini(prompt);
        const propre = brut.replace(/```json/g, '').replace(/```/g, '').trim();
        const jsonStr = propre.substring(propre.indexOf('{'), propre.lastIndexOf('}') + 1);
        const recette = JSON.parse(jsonStr);

    // Le titre annonce-t-il une préparation impossible ?
        const inventions = preparationsInventees(recette.titre, produits);
        if (inventions.length > 0) {
            console.warn('✏️ Titre écarté : "' + recette.titre + '" — il manque '
                + inventions.map(function(r) { return r.quoi; }).join(', '));
            recette.titre = preparationsInventees(plat.nom, produits).length === 0
                ? plat.nom
                : composerNomPlat(produits);
        }

        // ── LA DEDUCTION EST CONSTRUITE PAR LE CODE ──
        // Gemini propose un nombre, le code verifie et borne.
        const quantitesGemini = {};
        (recette.quantites || []).forEach(function(q) {
            if (q && q.nom) quantitesGemini[q.nom.toLowerCase().trim()] = parseInt(q.unites) || 1;
        });

        const COMPTES_A_LA_PIECE = [
    'oeuf','oeufs','\u0153uf','\u0153ufs','pomme de terre','pommes de terre',
    'patate','patates','carotte','carottes','oignon','oignons',
    'echalote','echalotes','\u00e9chalote','\u00e9chalotes',
    'tomate','tomates','citron','citrons','pomme','pommes','banane','bananes',
    'orange','oranges','poire','poires','kiwi','kiwis',
    'clementine','clementines','cl\u00e9mentine','cl\u00e9mentines',
    'courgette','courgettes','aubergine','aubergines',
    'poivron','poivrons','gousse','gousses'
];

// Mots qui trahissent une preparation industrielle : une compote de
// pommes se compte en pots, pas en pommes.
const PREPARATIONS = [
    'puree','pur\u00e9e','compote','jus','sauce','coulis','confiture','soupe',
    'veloute','velout\u00e9','sirop','conserve','surgel','flocon','chips',
    'frite','gratin','sachet','boite','bo\u00eete','bocal',
    'concentre','concentr\u00e9','pulpe','pelee','pel\u00e9e','extra fin'
];

// Un poids ou un conditionnement dans le nom : c'est un emballage.
// « POIS EXTRA FINS CAROTTE.U 530G » contient le mot carotte mais
// reste une conserve.
const POIDS_EMBALLAGE = /\d+\s*(g|kg|cl|ml|l|gr)\b|\d+\s*x\s*\d+/i;

function plafondRaisonnable(produit) {
    const nom = (produit.nom || '').toLowerCase();

    if (POIDS_EMBALLAGE.test(nom)) return 2;
    if (PREPARATIONS.some(function(m) { return nom.indexOf(m) !== -1; })) return 2;

    // Mot entier uniquement : « pommes de terre » ne doit pas faire
    // passer « Puree de pommes de terre » pour un legume frais.
    const alaPiece = COMPTES_A_LA_PIECE.some(function(mot) {
        const bord = '[^a-z\u00e0\u00e2\u00e4\u00e9\u00e8\u00ea\u00eb\u00ee\u00ef\u00f4\u00f6\u00f9\u00fb\u00fc\u00e7]';
        const r = new RegExp('(^|' + bord + ')'
                           + mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                           + '($|' + bord + ')');
        return r.test(nom);
    });
    return alaPiece ? 8 : 2;
}

        
                const ingredientsStock = produits.map(function(p) {
            let n = quantitesGemini[p.nom.toLowerCase().trim()];
            if (!n || n < 1) n = 1;

            // Jamais plus que le stock...
            if (n > p.quantite) n = p.quantite;

            // ...ni plus qu'un repas n'en demande raisonnablement.
            const plafond = plafondRaisonnable(p);
            if (n > plafond) {
                console.log('⚖️ ' + p.nom + ' : ' + n + ' → ' + plafond);
                n = plafond;
            }

            return { id: p.id, nom: p.nom, quantite_utilisee: n };
        });

        recette.ingredients_stock = ingredientsStock;

        window.recetteEnCours = recette;
        recettesTemporaires = [recette];

        // ── AFFICHAGE ──
        const listeIngredients = ingredientsStock
            .map(function(i) {
                return '<li style="font-size:12px; color:#4a5568;">' + echapper(i.nom)
                     + ' <b>×' + echapper(i.quantite_utilisee) + '</b></li>';
            })
            .join('');

        const bloc = document.createElement('div');
        bloc.style.cssText = 'margin-bottom:12px; display:flex; justify-content:flex-start;';
        bloc.innerHTML =
            '<div style="max-width:95%; background:#f1f5f9; border-radius:14px; border-bottom-left-radius:4px; padding:14px;">'

            + '<b style="color:#ff9800; font-size:15px; display:block; margin-bottom:10px;">🍽️ '
            + echapper(recette.titre || plat.nom) + '</b>'

            + '<p style="white-space:pre-wrap; font-size:13px; color:#2d3748; margin:0 0 12px 0; line-height:1.6;">'
            + echapper(recette.contenu) + '</p>'

            + (listeIngredients
                ? '<div style="background:#f0fff4; border:1px solid #c6f6d5; border-radius:10px; padding:10px; margin-bottom:12px;">'
                  + '<b style="font-size:11px; color:#2f855a;">📦 Sera retiré de votre stock :</b>'
                  + '<ul style="margin:6px 0 0 0; padding-left:18px;">' + listeIngredients + '</ul>'
                  + '</div>'
                : '')

            + '<button onclick="validerPlatCuisine()" '
            + 'style="width:100%; background:#38a169; color:white; border:none; border-radius:10px; padding:12px; cursor:pointer; font-weight:bold; font-size:14px; margin-bottom:8px;">'
            + '✅ J\'AI CUISINÉ CE PLAT</button>'

            + '<button onclick="sauverRecetteDirect(0)" '
            + 'style="width:100%; background:#805ad5; color:white; border:none; border-radius:10px; padding:10px; cursor:pointer; font-weight:bold; font-size:13px;">'
            + '💾 Sauver dans le grimoire</button>'

            + '</div>';

        zone.appendChild(bloc);
        zone.scrollTop = zone.scrollHeight;

        conversationChef.push({
            role: 'chef',
            texte: 'Recette de ' + (recette.titre || plat.nom) + ' envoyée.'
        });

        console.log('📝 Recette : ' + ingredientsStock.map(function(i) {
            return i.nom + '×' + i.quantite_utilisee;
        }).join(', '));

        window.attenteChoixRecette = false;
        if (statut) statut.innerText = '';

        if (!document.getElementById('mode-silencieux')?.checked) {
            faireParlerIA("C'est prêt, la recette est affichée.");
        }

    } catch (err) {
        console.error('Erreur recette :', err);
        ajouterBulleChef("Je n'ai pas réussi à rédiger la recette. Réessaie ?", 'chef');
        if (statut) statut.innerText = '';
    }
}
 						
async function demanderAuChefVocal(phrase) {
    const statut = document.getElementById('statut-vocal');
    if (statut) statut.innerText = "👨‍🍳 Le Chef réfléchit...";

    try {
        const { data: produits } = await monSupabase
            .from('inventaire2')
            .select('nom, quantite, emplacement')
            .eq('proprietaire', utilisateurActuel)
            .neq('etat', 'Vide');

        const liste = produits?.map(p => `${p.nom} (Qté:${p.quantite})`).join(', ') || "";

        const promptChef = `Tu es un Chef cuisinier expert et pragmatique.
DEMANDE : "${phrase}"
STOCK : ${liste}

RÈGLES STRICTES :
1. Propose UNIQUEMENT des plats réalisables avec le stock.
2. Invisibles autorisés : eau, sel, poivre, huile uniquement.
3. Ne donne PAS la recette maintenant, juste 3 noms de plats.
4. Termine par : "Lequel te tente ?"
${window.historiqueChef.length ? `\nÉVITE : ${window.historiqueChef.slice(-5).join(', ')}` : ''}`;

        const idees = await appelGemini(promptChef);

        window.historiqueChef.push(idees);
        if (window.historiqueChef.length > 10) window.historiqueChef.shift();

        window.dernieresPropositions = idees;
        window.platsProposes = [];   // ces idées-là viennent de la voix, pas des cartes du Chef
        window.attenteChoixRecette = true;
        faireParlerIA(idees);
    } catch (err) {
        console.error("Erreur Chef :", err);
    }
}

 
 
 
 
async function gererChoixRecette(phrase) {
    const statut = document.getElementById('statut-vocal');
    const p = sansAccentTitre(phrase);
    const plats = window.platsProposes || [];
    const refus = /\b(autre|autres|aucun|bof|non|pas ca)\b/.test(p);

    // ── CAS 1 : le Chef a affiché des cartes (propositions écrites) ──
    if (plats.length > 0) {
        if (refus) {
            document.getElementById('chef-message').value = 'Propose-moi autre chose';
            await envoyerMessageChef(window.modeChefActuel);
            return;
        }

        let rang = -1;
        if (/premi|1er/.test(p)) rang = 0;
        else if (/deuxi|second/.test(p)) rang = 1;
        else if (/troisi/.test(p)) rang = 2;

        // Sinon, on cherche le plat dont le nom ressemble le plus à la phrase
        if (rang === -1) {
            let meilleur = 0;
            plats.forEach(function(plat, i) {
                const mots = sansAccentTitre(plat.nom).split(/[^a-z]+/)
                    .filter(function(m) { return m.length >= 4; });
                const score = mots.filter(function(m) { return p.indexOf(m) !== -1; }).length;
                if (score > meilleur) { meilleur = score; rang = i; }
            });
        }
        if (rang === -1 && plats.length === 1) rang = 0;

        if (rang === -1 || !plats[rang]) {
            faireParlerIA("Je n'ai pas compris lequel. Dis-moi le premier, le deuxième ou le troisième.");
            return;
        }

        const rangs = ['premier plat', 'deuxième plat', 'troisième plat'];
        await choisirEtRedigerRecette(window.modeChefActuel || 'quotidien', rangs[rang]);
        return;
    }

    // ── CAS 2 : propositions faites à la voix ──
    try {
        const { data: produits } = await monSupabase
            .from('inventaire2')
            .select('nom, quantite')
            .eq('proprietaire', utilisateurActuel)
            .gt('quantite', 0)
            .neq('etat', 'Vide');

        const liste = (produits || []).map(function(x) { return x.nom; }).join(', ');

        if (refus) {
            if (statut) statut.innerText = "🤔 Le Chef cherche de nouvelles idées...";

            const reponseChef = await appelGemini(`Tu es un assistant cuisine du quotidien. L'utilisateur n'a pas aimé tes idées.
STOCK : ${liste}
DÉJÀ PROPOSÉ, À ÉVITER : ${window.dernieresPropositions}

Propose 3 NOUVELLES idées différentes, simples et rapides, réalisables avec le stock.
Noms simples du quotidien uniquement, en une phrase naturelle.
Termine par : "Lequel te tente cette fois ?"`);

            window.dernieresPropositions = reponseChef;
            faireParlerIA(reponseChef);
            return;
        }

        if (statut) statut.innerText = "✍️ Le Chef rédige la recette...";

        const brut = await appelGemini(`Tu écris une recette simple pour 4 personnes.

TU AVAIS PROPOSÉ : ${window.dernieresPropositions}
L'UTILISATEUR A RÉPONDU : "${phrase}"
STOCK DISPONIBLE : ${liste}

Écris la recette du plat qu'il a choisi, uniquement avec des produits du stock.
Tu peux ajouter : sel, poivre, sucre, eau, huile, vinaigre, beurre, épices sèches. Rien d'autre.
Étapes numérotées, concrètes, avec les temps de cuisson.

RÉPONDS UNIQUEMENT EN JSON valide, sans markdown ni backticks :
{ "titre": "Nom du plat", "contenu": "Ingrédients:\\n- …\\n\\nÉtapes:\\n1. …" }`);

        const propre = brut.replace(/```json/g, '').replace(/```/g, '').trim();
        const recette = JSON.parse(propre.substring(propre.indexOf('{'), propre.lastIndexOf('}') + 1));
        if (!recette.titre || !recette.contenu) throw new Error('Recette incomplète');

        recettesTemporaires = [recette];

        const zone = document.getElementById('zone-recette');
        if (zone) {
            zone.innerHTML = '';
            const carte = document.createElement('div');
            carte.style.cssText = 'background:white; padding:12px; border-radius:12px; border:1px solid #ddd;';

            const titre = document.createElement('b');
            titre.style.cssText = 'color:var(--chef); font-size:16px;';
            titre.textContent = recette.titre;

            const texte = document.createElement('p');
            texte.style.cssText = 'white-space:pre-wrap; font-size:13px; color:#555; margin:10px 0;';
            texte.textContent = recette.contenu;

            const bouton = document.createElement('button');
            bouton.className = 'btn btn-mur';
            bouton.textContent = '💾 SAUVER DANS LE GRIMOIRE';
            bouton.onclick = function() { sauverRecetteDirect(0); };

            carte.appendChild(titre);
            carte.appendChild(texte);
            carte.appendChild(bouton);
            zone.appendChild(carte);
            zone.style.display = 'block';
            zone.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        window.attenteChoixRecette = false;
        if (statut) statut.innerText = '';
        faireParlerIA("C'est prêt ! Je t'ai affiché la recette.");

    } catch (err) {
        console.error("Erreur recette :", err);
        window.attenteChoixRecette = false;
        if (statut) statut.innerText = '';
        faireParlerIA("Mince, j'ai eu un souci pour la recette. Redemande-moi.");
    }
}

async function gererChoixProduit(phrase) {
    const possibles = window.produitsPossibles || [];

    try {
        const liste = possibles
            .map(function(x) { return 'ID:' + x.id + ' | ' + x.nom; })
            .join('\n');

        const textID = await appelGemini(`L'utilisateur doit choisir UN produit dans cette liste :
${liste}

Il a répondu : "${phrase}"

Réponds UNIQUEMENT avec le nombre (l'ID) du produit qu'il désigne.
Si ce n'est pas clair, réponds 0.`);

        const idTrouve = parseInt(String(textID).trim().replace(/[^0-9]/g, ''));
        const p = possibles.find(function(x) { return x.id === idTrouve; });

        if (p && p.proprietaire === utilisateurActuel) {
            window.attenteChoixProduit = false;
            await executerLogiqueSuppression(p);
        } else {
            faireParlerIA("Je n'ai pas compris lequel. Redis-moi son nom, ou dis annule.");
        }
    } catch (err) {
        console.error("Erreur choix produit :", err);
        window.attenteChoixProduit = false;
        faireParlerIA("J'ai eu un souci. Réessaie.");
    }
}

async function gererReponseOuiNon(phrase) {
    const p = window.dernierProduitSupprime;
    if (phrase.includes("oui") || phrase.includes("ajoute") || phrase.includes("vas-y") || phrase.includes("d'accord")) {
        if (p && p.proprietaire === utilisateurActuel) {
            await monSupabase.from('inventaire2')
                .update({ etat: 'Vide', quantite: 0 })
                .eq('id', p.id)
                .eq('proprietaire', utilisateurActuel);
            faireParlerIA("C'est fait, je l'ai ajouté à ta liste de courses.");
            await chargerTout();
        }
    } else {
        faireParlerIA("D'accord, je ne l'ajoute pas.");
    }
    window.attenteReponseIA = false;
    window.dernierProduitSupprime = null;
}

async function ajouterAuFrigoVocal(phrase) {
    try {
        const nomAliment = await appelGemini(`Extrais UNIQUEMENT le nom du plat de cette phrase : "${phrase}".
Enlève : "j'ai mis", "ajoute", "rangé", "au frigo", articles.
Réponds UNIQUEMENT le nom, avec une majuscule.`);

        if (nomAliment?.trim().length > 1) {
            const { error } = await monSupabase.from('inventaire2').insert([{
                nom: nomAliment.trim(),
                etat: 'Tup',
                emplacement: new Date().toISOString().split('T')[0],
                quantite: 1,
                proprietaire: utilisateurActuel
            }]);
            if (!error) {
                faireParlerIA("C'est noté ! J'ai ajouté " + nomAliment.trim() + " dans tes restes.");
                await chargerTout();
            }
        }
    } catch (err) { console.error("Erreur ajout vocal :", err); }
}

async function supprimerVocal(phrase) {
    try {
        const motCle = await appelGemini(`Extrais le nom principal du produit à supprimer de : "${phrase}".
Règles : supprime verbes, articles, mots génériques (boîte, paquet, bouteille).
Garde uniquement le nom essentiel au singulier.
Réponds UNIQUEMENT le résultat.`);

        if (motCle?.trim()) {
            await supprimerProduitVocal(motCle.trim().toLowerCase());
        }
    } catch (err) { console.error("Erreur suppression vocale :", err); }
}

// ============================================================
// 9. SYNTHÈSE VOCALE
// ============================================================
function faireParlerIA(message) {
    window.speechSynthesis.cancel();
    const textePropre = message.replace(/[*#]/g, '').replace(/-/g, ' ');
    const énoncé = new SpeechSynthesisUtterance(textePropre);
    énoncé.lang = 'fr-FR';
    énoncé.rate = 1.05;

    énoncé.onend = () => {
        if (utilisateurActuel && (window.attenteChoixRecette || window.attenteChoixProduit || window.attenteReponseIA)) {
            try { recognition?.start(); } catch(e) {}
        }
    };

    window.speechSynthesis.speak(énoncé);
}
