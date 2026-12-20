// ============================================================
// LES LÉGUMES SECS — ils traînent tantôt en protéine,
// tantôt en féculent selon le classement. On les cherche
// dans les deux rôles.
// ============================================================
const F_SECS = [
    [/pois casse/,                        'pois casse'],
    [/pois chiche|houmous|falafel/,       'pois chiche'],
    [/lentille/,                          'lentille'],
    [/haricots? rouges?|chili/,           'haricot rouge'],
    [/flageolet/,                         'flageolet'],
    [/haricots? blancs?|cassoulet/,       'flageolet'],
    [/tofu|soja/,                         'soja']
];


// ============================================================
// PROTÉINES
// ============================================================
const F_PROTEINE = [
    // Poissons d'abord : "panes de colin" ne doit pas finir en poulet
    [/colin|cabillaud|lieu noir|merlu|julienne de mer|poisson pane|pane.* poisson/, 'colin'],
    [/saumon|truite/,                     'saumon'],
    [/thon/,                              'thon'],
    [/maquereau/,                         'maquereau'],
    [/sardine|anchois/,                   'sardine'],
    [/crevette|gambas|scampi|surimi|moule|crabe/, 'crevette'],

    // Viandes
    [/cordon bleu|nugget|croquette de poulet|escalope panee|escalope pane/, 'pane volaille'],
    [/poulet|coquelet|volaille/,          'poulet'],
    [/dinde/,                             'dinde'],
    [/agneau|gigot|mouton/,               'agneau'],
    [/knack|saucisse|chipolata|merguez|francfort|strasbourg|diot|boudin|andouill/, 'saucisse'],
    [/lardon|jambon|porc|echine|travers|poitrines? fumees?|bacon|chorizo|rillette|palette/, 'porc'],
    [/boeuf|steak|hache|bourguignon|rosbif|entrecote|bavette|carbonnade|pot au feu|veau|bolognaise/, 'boeuf'],

    // Oeufs
    [/oeuf/,                              'oeuf']
].concat(F_SECS);


// ============================================================
// FÉCULENTS
// ============================================================
const F_FECULENT = [
    // Pâtes à tarte : volontairement une famille absente de la base,
    // pour qu'elles ne servent jamais de pâtes alimentaires
    [/pates? (brisees?|feuilletees?|sablees?|a tarte|a pizza)|pate.*pizza/, 'pate a tarte'],

    [/spaghetti|coquillette|macaroni|tagliatelle|penne|fusilli|farfalle|torsade|vermicelle|nouille|lasagne|cannelloni|ravioli|tortellini|conchiglie|linguine|papardelle|pate/, 'pate'],

    // Pommes de terre : la frite est une famille à part
    [/frite|pommes? noisettes?|potatoes|pommes? dauphines?|smile/, 'frite'],
        [/compote|gourdes?|puree de fruit|puree de pomme(?!s? de terre)|puree pomme|puree de poire|puree de banane|pomme poire|pomme banane|fruits mixes|sans sucres ajoutes/, 'compote'],
        [/rosti|pomme de terre|pommes de terre|patate|dauphinois|grenaille|ratte|mousline|flocons de puree|puree nature|puree mousseline/, 'pomme de terre'],

    [/semoule|couscous|tendres perles|boulgour|ble precuit|ebly/, 'semoule'],
    [/riz|risotto|basmati|thai|pilaf/,    'riz'],
    [/quinoa/,                            'quinoa'],
    [/polenta/,                           'polenta'],
    [/gnocchi/,                           'gnocchi'],
    [/avoine|flocon|cereale/,             'avoine'],
    [/pain|baguette|biscotte|tartine|wrap|tortilla|pita|buns|burger/, 'pain'],
    [/mais/,                              'mais'],

    // Farines et fécules : famille absente de la base, donc inutilisables
    [/farine|fecule|maizena|levure|chapelure/, 'farine']
].concat(F_SECS);


// ============================================================
// LÉGUMES
// ============================================================
const F_LEGUME = [
    [/haricots? verts?/,                  'haricot vert'],
    [/haricots? rouges?/,                 'haricot rouge'],
    [/petits? pois|pois gourmands?/,      'petit pois'],
    [/carotte/,                           'carotte'],
    [/brocoli/,                           'brocolis'],
    [/choux?.?fleurs?/,                   'chou-fleur'],
    [/chou|choucroute/,                   'chou'],
    [/courgette/,                         'courgette'],
    [/aubergine/,                         'aubergine'],
    [/poivron/,                           'poivron'],
    [/tomate/,                            'tomate'],
    [/salade|laitue|mache|roquette|cresson|batavia|scarole|iceberg/, 'salade'],
    [/concombre/,                         'concombre'],
    [/poireau/,                           'poireau'],
    [/epinard/,                           'epinard'],
    [/champignon|cepe|girolle|pleurote/,  'champignon'],
    [/ratatouille/,                       'ratatouille'],
    [/poelee|melange de legume|julienne|jardiniere|legumes pour|legumes du soleil|wok/, 'poelee legumes'],
    [/macedoine/,                         'macedoine'],
    [/salsifi/,                           'salsifi'],
    [/endive/,                            'endive'],
    [/betterave/,                         'betterave'],
    [/potiron|courge|butternut|citrouille/, 'potiron'],
    [/asperge/,                           'asperge'],
    [/mais/,                              'mais'],
    [/fenouil|celeri|navet|panais|radis|artichaut/, 'legume divers'],

    // Aromates : famille absente de la base — jamais un plat à eux seuls
    [/oignon|echalote|ail |ail$|gousse|persil|ciboulette|basilic|coriandre/, 'aromate']
].concat(F_SECS);


// ============================================================
// FROMAGES ET LAITAGES
// ============================================================
const F_FROMAGE = [
    [/rape|gruyere rape|emmental rape/,   'rape'],
    [/parmesan|grana|pecorino/,           'parmesan'],
    [/mozzarella|burrata/,                'mozzarella'],
    [/comte|gruyere|emmental|beaufort|abondance/, 'comte'],
    [/chevre|buchette|feta/,              'chevre'],
    [/cheddar|mimolette/,                 'cheddar'],
    [/raclette|reblochon|morbier/,        'raclette'],
    [/camembert|brie|coulommier/,         'camembert'],
    [/cancoillotte/,                      'cancoillotte'],
    [/mascarpone|ricotta/,                'mascarpone'],
    [/fromage frais|saint moret|philadelphia|carre frais|boursin|kiri|vache qui rit|tartare/, 'fromage frais'],
    [/yaourt|skyr|fromage blanc|petits? suisses?/, 'yaourt'],
    [/creme patissiere|creme dessert|creme anglaise|creme brulee|creme fouettee|chantilly/, 'creme sucree'],
    [/creme|mascarpone/,                  'creme'],
    [/beurre|lait/,                       'laitier divers']
];


// ============================================================
// SAUCES
// ============================================================
const F_SAUCE = [
    [/bechamel/,                          'bechamel'],
    [/pesto/,                             'pesto'],
    [/sauce soja|soja sucre|nuoc mam/,    'sauce soja'],
    [/lait de coco|coco/,                 'coco'],
    [/mayonnaise|mayo|aioli|tartare/,     'mayonnaise'],
    [/moutarde/,                          'moutarde'],
    [/ketchup|barbecue|bbq/,              'condiment divers'],
    [/bouillon|fond de |cube/,            'bouillon'],
    [/creme patissiere|creme dessert|creme anglaise|creme brulee|creme fouettee|chantilly/, 'creme sucree'],
    [/creme/,                             'creme'],
    [/tomate|coulis|passata|napolitaine|arrabiata|provencale/, 'tomate'],
    [/curry|paprika|cumin|herbe|epice|piment|safran|colombo/, 'epice']
];


// ============================================================
// CONDIMENTS
// ============================================================
const F_CONDIMENT = [
    [/cornichon/,                         'cornichon'],
    [/moutarde/,                          'moutarde'],
    [/mayonnaise|mayo/,                   'mayonnaise'],
    [/miel/,                              'miel'],
    [/confiture|gelee/,                   'confiture'],
    [/citron/,                            'citron'],
    [/bouillon|cube/,                     'bouillon'],
    [/olive|caprier|caper/,               'condiment divers'],
    [/vinaigre|huile|sel|poivre|sucre/,   'base cuisine']
];


// ============================================================
// DESSERTS
// ============================================================
const F_DESSERT = [
    [/chocolat|cacao|nutella/,            'chocolat'],
    [/yaourt|skyr|fromage blanc|petits? suisses?/, 'yaourt'],
    [/compote|pomme|poire/,               'pomme'],
    [/mascarpone|ricotta/,                'mascarpone'],
    [/miel/,                              'miel'],
    [/confiture/,                         'confiture'],
    [/creme patissiere|creme dessert|creme anglaise|creme brulee|creme fouettee|chantilly/, 'creme sucree'],
    [/creme/,                             'creme'],
    [/banane|fraise|peche|abricot|ananas|mangue|raisin|clementine|orange|framboise|myrtille|cerise|fruit/, 'fruit'],
    [/biscuit|gateau|madeleine|speculoos|sable/, 'biscuit']
];


// ============================================================
// PETIT DÉJEUNER
// ============================================================
const F_PETITDEJ = [
    [/cafe/,                              'cafe'],
    [/chocolat|cacao|nutella/,            'chocolat'],
    [/confiture|gelee/,                   'confiture'],
    [/miel/,                              'miel'],
    [/cereale|avoine|flocon|muesli/,      'avoine'],
    [/pain|biscotte|brioche/,             'pain'],
    [/yaourt|fromage blanc/,              'yaourt'],
    [/jus|lait/,                          'boisson']
];


// ============================================================
// LA TABLE PAR RÔLE
// ============================================================
const FAMILLES_PAR_ROLE = {
    proteine:        F_PROTEINE,
    feculent:        F_FECULENT,
    legume:          F_LEGUME,
    fromage:         F_FROMAGE,
    sauce:           F_SAUCE,
    condiment:       F_CONDIMENT,
    dessert:         F_DESSERT,
    petit_dejeuner:  F_PETITDEJ,
    grignotage:      F_DESSERT,

    // Un plat tout prêt : on essaie quand même de l'identifier
    plat_complet:    F_PROTEINE.concat(F_FECULENT).concat(F_LEGUME),

    boisson:         [],
    non_alimentaire: []
};


// ============================================================
// LA FONCTION
// ============================================================
function familleIngredient(nom, role) {
    const n = normaliserNom(nom);
    const regles = FAMILLES_PAR_ROLE[role] || FAMILLES_PAR_ROLE.plat_complet;

    for (let i = 0; i < regles.length; i++) {
        if (regles[i][0].test(n)) return regles[i][1];
    }

    // Rien reconnu : famille absente de la base, donc le produit
    // ne pourra pas servir d'ingrédient obligatoire.
    return 'autre';
}


async function diagnostiquerStock() {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }

    const parRole = await chargerStockParRole();
    if (!parRole) {
        console.log('❌ Aucun stock');
        return;
    }

    ['proteine', 'feculent', 'legume', 'fromage', 'sauce', 'inconnu'].forEach(function(role) {
        const produits = parRole[role] || [];
        if (produits.length === 0) {
            console.log('— ' + role.toUpperCase() + ' : aucun');
            return;
        }

        // Regrouper par famille
        const familles = {};
        produits.forEach(function(p) {
            const f = familleIngredient(p.nom);
            if (!familles[f]) familles[f] = [];
            familles[f].push(p.nom);
        });

        console.log('── ' + role.toUpperCase() + ' : '
            + produits.length + ' produits, '
            + Object.keys(familles).length + ' familles');

        Object.keys(familles).sort().forEach(function(f) {
            const lignes = familles[f];
            console.log('   ' + f
                + (lignes.length > 1 ? ' (' + lignes.length + ' lignes)' : '')
                + ' → ' + lignes.join(' | '));
        });
    });
}

async function testerFamilles() {
    const { data } = await monSupabase
        .from('inventaire2')
        .select('nom, role_culinaire')
        .gt('quantite', 0)
        .order('role_culinaire');

    if (!data) { console.log('Pas de données'); return; }

    const parFamille = {};
    const inconnus = [];

    data.forEach(function(p) {
        const r = p.role_culinaire || 'autre';
        if (r === 'non_alimentaire' || r === 'boisson') return;

        const f = familleIngredient(p.nom, r);
        const cle = r + ' / ' + f;
        if (!parFamille[cle]) parFamille[cle] = [];
        parFamille[cle].push(p.nom);

        if (f === 'autre') inconnus.push(r + ' : ' + p.nom);
    });

    console.log('═══ FAMILLES RECONNUES ═══');
    Object.keys(parFamille).sort().forEach(function(cle) {
        if (cle.indexOf('/ autre') === -1) {
            console.log(cle + '  →  ' + parFamille[cle].join(' | '));
        }
    });

    console.log('');
    console.log('═══ NON RECONNUS (' + inconnus.length + ') ═══');
    inconnus.forEach(function(l) { console.log('  ' + l); });
}

function indexerFamilles(parRole) {
    const index = {};

    // L'ordre compte : plusieurs rôles peuvent donner la même famille.
    // La sauce tomate et les tomates fraîches sont toutes deux 'tomate' ;
    // on veut le produit frais en tête de liste, pas la sauce.
    const ordre = ['legume', 'proteine', 'feculent', 'fromage',
                   'plat_complet', 'dessert', 'petit_dejeuner',
                   'sauce', 'condiment', 'grignotage'];

    const roles = ordre.filter(function(r) { return parRole[r]; })
        .concat(Object.keys(parRole).filter(function(r) {
            return ordre.indexOf(r) === -1;
        }));

    roles.forEach(function(role) {
        (parRole[role] || []).forEach(function(p) {
            const f = familleIngredient(p.nom, role);
            if (!index[f]) index[f] = [];
            index[f].push(p);
        });
    });

    return index;
}
function produitNommeDansTitre(nomProduit, titreNormalise) {
    const mots = normaliserNom(nomProduit)
        .split(/[^a-z0-9]+/)
        .filter(function(w) { return w.length >= 4; })
        .map(function(w) { return w.replace(/s$/, ''); });

    for (let i = 0; i < mots.length; i++) {
        if (titreNormalise.indexOf(mots[i]) !== -1) return true;
    }
    return false;
}

const MOTS_NON_SUBSTITUABLES = [
    'cordon bleu', 'nugget', 'bacon', 'jambon', 'lardon', 'chorizo',
    'knack', 'merguez', 'chipolata', 'surimi', 'saucisson',
    'boudin', 'andouille', 'rillette'
];

// Le titre promet-il un produit précis qu'on n'a pas ?
// Renvoie la liste des mots trahis, vide si tout va bien.
function motsTrahisParLeTitre(titreNormalise, produits) {
    const nomsProduits = produits
        .map(function(p) { return normaliserNom(p.nom); })
        .join(' ');

    return MOTS_NON_SUBSTITUABLES.filter(function(mot) {
        return titreNormalise.indexOf(mot) !== -1
            && nomsProduits.indexOf(mot) === -1;
    });
}

async function chargerRecettesFaisables(mode, famillesDispo) {
    let { data: recettes, error } = await monSupabase
        .from('recettes_chef')
        .select('nom, mode, familles_obligatoires, familles_optionnelles, temps_minutes, difficulte, saison, cookeo, image_url')
        .eq('actif', true);

    // Si la base n'a pas encore les colonnes Cookeo / photo, le chef marche quand même
    if (error && /does not exist/i.test(error.message || '')) {
        console.warn('⚠️ Colonnes cookeo/image_url absentes : lance 4-chef-recettes.sql dans Supabase');
        ({ data: recettes, error } = await monSupabase
            .from('recettes_chef')
            .select('nom, mode, familles_obligatoires, familles_optionnelles, temps_minutes, difficulte, saison')
            .eq('actif', true));
    }

    if (error || !recettes) {
        console.error('Erreur recettes :', error ? error.message : 'aucune');
        return [];
    }

    console.log('📖 ' + recettes.length + ' recettes dans la base');

    const faisables = [];

    recettes.forEach(function(r) {
        const obligatoires = r.familles_obligatoires || [];
        if (obligatoires.length === 0) return;

        const manque = obligatoires.filter(function(f) {
            return !famillesDispo[f] || famillesDispo[f].length === 0;
        });
        if (manque.length > 0) return;

        const titre = normaliserNom(r.nom);
        const produits = [];
        const vus = {};
        let titreHonnete = true;

        // ── Choisir un produit par famille ──
        function resoudre(f) {
            const candidats = famillesDispo[f];
            if (!candidats || candidats.length === 0) return null;

            // 1. celui que le titre nomme
            const nomme = candidats.find(function(p) {
                return produitNommeDansTitre(p.nom, titre);
            });
            if (nomme) return nomme;

            // 2. celui du frigo
            const frais = candidats.find(function(p) { return p.emplacement === 'FRIGO'; });
            return frais || candidats[0];
        }

        obligatoires.forEach(function(f) {
            const choisi = resoudre(f);
            if (!choisi) return;
            if (!vus[choisi.id]) {
                vus[choisi.id] = true;
                produits.push(choisi);
            }
        });

        const optionnelles = r.familles_optionnelles || [];
        let bonus = 0;
        optionnelles.forEach(function(f) {
            const candidats = famillesDispo[f];
            if (candidats && candidats.length > 0) {
                bonus++;
                const choisi = resoudre(f);
                if (choisi && !vus[choisi.id]) {
                    vus[choisi.id] = true;
                    produits.push(choisi);
                }
            }
        });
  
        if (produits.length === 0) return;

        // Le titre promet-il un produit precis qu'on n'a pas...
        const trahis = motsTrahisParLeTitre(titre, produits);

        // ...ou une preparation qu'on ne peut pas faire ?
        // « Poulet roti » avec des filets, « Gratin » sans fromage.
        const impossibles = preparationsInventees(r.nom, produits);

        titreHonnete = (trahis.length === 0 && impossibles.length === 0);

        // ── SCORE ──
        const auCookeo = (r.cookeo === true) || (r.mode === 'cookeo');

        let score = 10;
        if (r.mode === mode) score += 8;
        if (mode === 'cookeo' && auCookeo) score += 6;
        else if (mode === 'quotidien' && r.temps_minutes <= 30) score += 3;
        if (mode === 'antigaspi') {
            const urgents = produits.filter(function(p) { return p.urgent; }).length;
            score += urgents * 5;
        }
        if (mode === 'quotidien' && r.temps_minutes > 45) score -= 6;
        if (mode === 'weekend' && r.temps_minutes < 30) score -= 3;
        score += bonus;

        // ── LA SAISON ──
        // Un bonus pour ce qui tombe bien, un malus pour ce qui
        // tombe mal. Jamais une exclusion : un gratin de
        // courgettes en février avec des surgelés reste faisable.
        const saisonDuJour = saisonActuelle();
        if (r.saison && r.saison !== 'toute' && saisonDuJour !== 'toute') {
            if (r.saison === saisonDuJour) score += 5;
            else score -= 8;
        }

        // Un titre juste passe largement devant. Les autres
        // restent possibles, mais en dernier recours.
        if (titreHonnete) score += 4;
        else score -= 12;

        score += Math.random() * 8;

        faisables.push({
            nom: r.nom,
            temps: r.temps_minutes,
            modeRecette: r.mode,
            cookeo: auCookeo,
            image: r.image_url || null,
            produits: produits,
            familles: obligatoires,
            titreHonnete: titreHonnete,
            saison: r.saison || 'toute',
            signature: 'r:' + r.nom,
            score: score
        });
    });

    return faisables;
}

async function preparerVivier(mode) {
    window.messageVivierVide = null;

    const parRole = await chargerStockParRole();
    if (!parRole) return null;

    window.rolesParId = {};
    Object.keys(parRole).forEach(function(role) {
        parRole[role].forEach(function(p) {
            window.rolesParId[p.id] = role;
        });
    });

    const famillesDispo = indexerFamilles(parRole);
    console.log('📦 ' + Object.keys(famillesDispo).length + ' familles en stock');

    let faisables = await chargerRecettesChefV2(mode, parRole);
    faisables = appliquerFiltresChef(faisables);

    if (mode === 'cookeo') {
        const auCookeo = faisables.filter(function(r) { return r.cookeo; });
        if (auCookeo.length === 0 && faisables.length > 0) {
            window.messageVivierVide =
                "Avec ton stock de ce soir, je n'ai pas de plat qui se fait au Cookeo. "
                + "Demande-moi plutôt une idée en mode normal.";
            return null;
        }
        faisables = auCookeo;
    }
    console.log('✅ ' + faisables.length + ' recettes réalisables');

    if (faisables.length === 0) {
        const f = window.filtresChef || {};
        if (f.envie || f.base || f.temps) {
            window.messageVivierVide =
                "Rien ne correspond à ce filtre avec ton stock de ce soir. "
                + "Enlève-en un et redemande-moi.";
        }
        return null;
    }

    const vivier = choisirVivierRecettes(faisables, 18, mode);
    return vivier.length > 0 ? vivier : null;
}


// ============================================================
// 5. LE TEXTE DU VIVIER  (remplace l'ancienne)
//    Le nom du plat, son temps, et les produits réels
// ============================================================
function vivierEnTexte(vivier, mode) {
    const marquer = (mode === 'antigaspi');

    return vivier.map(function(r, i) {
        const produits = r.produits.map(function(p) {
            return p.nom + (marquer && p.urgent ? ' ⚠️' : '');
        }).join(', ');

        if (!r.nom || r.titreHonnete === false) {
            return (i + 1) + '. [à nommer] ' + produits;
        }

        return (i + 1) + '. ' + r.nom
             + (r.temps ? ' (' + r.temps + ' min)' : '')
             + '\n     avec : ' + produits;
    }).join('\n');
}


function normaliserNom(nom) {
    return (nom || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}


function estPlatPrincipal(r) {
    for (let i = 0; i < r.familles.length; i++) {
        if (FAMILLES_PROTEINE.indexOf(r.familles[i]) !== -1) return true;
    }
    return false;
}
const FAMILLES_PROTEINE = [
    'poulet', 'dinde', 'boeuf', 'porc', 'agneau', 'saucisse', 'oeuf',
    'colin', 'saumon', 'thon', 'maquereau', 'sardine', 'crevette',
    'lentille', 'pois casse', 'pois chiche', 'haricot rouge',
    'flageolet', 'soja'
];

// Tour de table par famille, dans un ordre mélangé
function tourDeTable(liste, taille) {
    if (taille <= 0 || liste.length === 0) return [];

    const groupes = {};
    liste.forEach(function(r) {
        const cle = r.familles[0] || 'autre';
        if (!groupes[cle]) groupes[cle] = [];
        groupes[cle].push(r);
    });

    Object.keys(groupes).forEach(function(cle) {
        groupes[cle].sort(function(a, b) { return b.score - a.score; });
    });

    // Ordre aléatoire : aucune famille n'a de privilège permanent
    const ordre = Object.keys(groupes);
    for (let i = ordre.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = ordre[i]; ordre[i] = ordre[j]; ordre[j] = t;
    }

    const choisis = [];
    const curseur = {};
    ordre.forEach(function(c) { curseur[c] = 0; });

    let tour = 0;
    while (choisis.length < taille && tour < 6) {
        let avance = false;
        for (let i = 0; i < ordre.length && choisis.length < taille; i++) {
            const cle = ordre[i];
            if (curseur[cle] < groupes[cle].length) {
                choisis.push(groupes[cle][curseur[cle]]);
                curseur[cle]++;
                avance = true;
            }
        }
        if (!avance) break;
        tour++;
    }

    return choisis;
}

function choisirVivierRecettes(faisables, taille, mode) {
    const modeDemande = mode || 'quotidien';

    // Un dessert n'est pas un dîner, et l'inverse non plus
    let candidates = faisables.filter(function(r) {
        return (modeDemande === 'dessert')
            ? r.modeRecette === 'dessert'
            : r.modeRecette !== 'dessert';
    });

    if (candidates.length === 0) return [];

    // Écarter ce qui a déjà été proposé — sauf s'il ne reste rien
    const servies = window.assiettesServies || [];
    const neuves = candidates.filter(function(r) {
        return servies.indexOf(r.signature) === -1;
    });

    const minimum = Math.min(3, candidates.length);
    if (neuves.length >= minimum) {
        candidates = neuves;
    } else if (servies.length > 0) {
        window.assiettesServies = [];
        console.log('♻️ Tout a déjà été proposé ici — on repart de zéro');
    }

    // ── Deux paniers ──
    const principaux = candidates.filter(estPlatPrincipal);
    const legers     = candidates.filter(function(r) { return !estPlatPrincipal(r); });

    const quotaPrincipaux = Math.max(1, Math.round(taille * 0.75));
    const quotaLegers     = taille - quotaPrincipaux;

    let vivier = tourDeTable(principaux, quotaPrincipaux);
    vivier = vivier.concat(tourDeTable(legers, quotaLegers));

    if (vivier.length < taille) {
        const dejaPris = {};
        vivier.forEach(function(r) { dejaPris[r.signature] = true; });
        const reste = candidates.filter(function(r) { return !dejaPris[r.signature]; });
        vivier = vivier.concat(tourDeTable(reste, taille - vivier.length));
    }

    // Mélanger l'ordre final : le n°1 n'est pas toujours un plat de viande
    for (let i = vivier.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = vivier[i]; vivier[i] = vivier[j]; vivier[j] = t;
    }

    const nbPrinc = vivier.filter(estPlatPrincipal).length;
    console.log('🍽️ Vivier : ' + vivier.length + ' plats — '
        + nbPrinc + ' avec protéine, ' + (vivier.length - nbPrinc) + ' légers');

    return vivier;
}

// ─────────────────────────────────────────────────────────
// LES FILTRES DISPONIBLES
// ─────────────────────────────────────────────────────────
const ENVIES = [
    { id: 'volaille', label: '🍗 Volaille', familles: ['poulet', 'dinde'] },
    { id: 'boeuf',    label: '🥩 Bœuf',     familles: ['boeuf', 'agneau'] },
    { id: 'porc',     label: '🥓 Porc',     familles: ['porc', 'saucisse'] },
    { id: 'poisson',  label: '🐟 Poisson',  familles: ['colin', 'saumon', 'thon',
                                                       'maquereau', 'sardine', 'crevette'] },
    { id: 'oeuf',     label: '🥚 Œufs',     familles: ['oeuf'] },
    { id: 'vege',     label: '🌱 Végé',     exclut:   ['poulet', 'dinde', 'boeuf', 'agneau',
                                                       'porc', 'saucisse', 'colin', 'saumon',
                                                       'thon', 'maquereau', 'sardine', 'crevette'] }
];

const BASES = [
    { id: 'pate',    label: '🍝 Pâtes',   familles: ['pate'] },
    { id: 'riz',     label: '🍚 Riz',     familles: ['riz'] },
    { id: 'patate',  label: '🥔 Patates', familles: ['pomme de terre', 'frite'] },
    { id: 'semoule', label: '🥣 Semoule', familles: ['semoule', 'quinoa', 'polenta', 'gnocchi'] },
    { id: 'pain',    label: '🥖 Pain',    familles: ['pain'] },
    { id: 'sans',    label: '🚫 Sans féculent',
                     exclut: ['pate', 'riz', 'pomme de terre', 'frite', 'semoule',
                              'quinoa', 'polenta', 'gnocchi', 'pain'] }
];

const TEMPS = [
    { id: 'rapide', label: '⏱️ 20 min', max: 20 },
    { id: 'moyen',  label: '⏱️ 30 min', max: 30 }
];

window.filtresChef   = { envie: null, base: null, temps: null };
window.comptesFiltres = null;   // rempli dès qu'on connaît le stock


// ─────────────────────────────────────────────────────────
// UNE RECETTE CORRESPOND-ELLE À UN FILTRE ?
// Une seule règle, utilisée pour filtrer ET pour compter :
// le nombre affiché ne peut donc pas mentir sur le résultat.
// ─────────────────────────────────────────────────────────
function recetteCorrespond(r, f) {
    if (!f) return true;

    if (f.familles) {
        return r.familles.some(function(fam) { return f.familles.indexOf(fam) !== -1; });
    }
    if (f.exclut) {
        return !r.familles.some(function(fam) { return f.exclut.indexOf(fam) !== -1; });
    }
    if (f.max) {
        return r.temps <= f.max;
    }
    return true;
}

function trouverFiltre(type, id) {
    if (!id) return null;
    const table = (type === 'envie') ? ENVIES : (type === 'base') ? BASES : TEMPS;
    return table.find(function(x) { return x.id === id; }) || null;
}


// ─────────────────────────────────────────────────────────
// COMPTER CE QUI EST FAISABLE, FILTRE PAR FILTRE
//
// On compte en tenant compte des AUTRES filtres déjà actifs :
// avec 🐟 Poisson sélectionné, 🍝 Pâtes affiche le nombre de
// plats poisson + pâtes, pas le total des plats de pâtes.
// ─────────────────────────────────────────────────────────
function compterFiltres(faisables) {
    const actif = window.filtresChef || {};
    const comptes = { envie: {}, base: {}, temps: {} };

    function compter(type, f) {
        const autres = ['envie', 'base', 'temps'].filter(function(t) { return t !== type; });
        return faisables.filter(function(r) {
            if (!recetteCorrespond(r, f)) return false;
            for (let i = 0; i < autres.length; i++) {
                if (!recetteCorrespond(r, trouverFiltre(autres[i], actif[autres[i]]))) return false;
            }
            return true;
        }).length;
    }

    ENVIES.forEach(function(e) { comptes.envie[e.id] = compter('envie', e); });
    BASES.forEach(function(b)  { comptes.base[b.id]  = compter('base', b); });
    TEMPS.forEach(function(t)  { comptes.temps[t.id] = compter('temps', t); });

    window.comptesFiltres = comptes;
    rendreFiltresChef();
}


// Recalculer à partir du stock, sans passer par une demande au Chef.
// À appeler à l'ouverture de l'appli et après un changement de stock.
async function rafraichirDisponibiliteFiltres() {
    try {
        const parRole = await chargerStockParRole();
        if (!parRole) return;
        const famillesDispo = indexerFamilles(parRole);
        const faisables = await chargerRecettesChefV2('quotidien', parRole);
        compterFiltres(faisables.filter(function(r) { return r.modeRecette !== 'dessert'; }));
    } catch (e) {
        console.log('Comptage des filtres impossible :', e.message);
        rendreFiltresChef();
    }
}


// ─────────────────────────────────────────────────────────
// AFFICHER LES PASTILLES
// ─────────────────────────────────────────────────────────
function pastille(f, type, actif) {
    const comptes = window.comptesFiltres;
    const n = comptes ? comptes[type][f.id] : null;
    const vide = (n === 0);

    let fond, texte, bord, poids, curseur, opacite;

    if (vide) {
        fond = '#f7fafc'; texte = '#cbd5e0'; bord = '#edf2f7';
        poids = 'normal'; curseur = 'default'; opacite = '1';
    } else if (actif) {
        fond = '#ff9800'; texte = 'white'; bord = '#ff9800';
        poids = 'bold'; curseur = 'pointer'; opacite = '1';
    } else {
        fond = 'white'; texte = '#6d4c41'; bord = '#ffcc80';
        poids = 'normal'; curseur = 'pointer'; opacite = '1';
    }

    const clic = vide ? '' : 'onclick="basculerFiltre(\'' + type + '\',\'' + f.id + '\')"';
    const suffixe = (n === null) ? '' :
        '<span style="opacity:.65; font-size:10px; margin-left:4px;">' + n + '</span>';

    return '<button ' + clic + (vide ? ' disabled' : '') + ' '
         + 'style="background:' + fond + '; color:' + texte + '; border:1px solid ' + bord + '; '
         + 'border-radius:14px; padding:6px 11px; cursor:' + curseur + '; font-size:12px; '
         + 'font-weight:' + poids + '; white-space:nowrap; opacity:' + opacite + ';">'
         + f.label + suffixe + '</button>';
}

function rendreFiltresChef() {
    const zone = document.getElementById('filtres-chef');
    if (!zone) return;

    const f = window.filtresChef;
    const rangee = 'display:flex; gap:5px; flex-wrap:wrap; margin-bottom:5px;';

    let html = '<div style="' + rangee + '">'
        + ENVIES.map(function(e) { return pastille(e, 'envie', f.envie === e.id); }).join('')
        + '</div>'
        + '<div style="' + rangee + '">'
        + BASES.map(function(b) { return pastille(b, 'base', f.base === b.id); }).join('')
        + TEMPS.map(function(t) { return pastille(t, 'temps', f.temps === t.id); }).join('')
        + '</div>';

    if (f.envie || f.base || f.temps) {
        html += '<div style="text-align:right;">'
             +  '<button onclick="effacerFiltresChef()" '
             +  'style="background:none; border:none; color:#a0616a; cursor:pointer; font-size:11px;">'
             +  '✕ Tout enlever</button></div>';
    }

    zone.innerHTML = html;
}


// ─────────────────────────────────────────────────────────
// CLIQUER SUR UNE PASTILLE
// ─────────────────────────────────────────────────────────
let minuterieFiltres = null;

function basculerFiltre(type, id) {
    // Deuxième clic sur la même : on l'enlève
    window.filtresChef[type] = (window.filtresChef[type] === id) ? null : id;
    rendreFiltresChef();

    // On attend un instant : deux taps de suite font une seule demande
    clearTimeout(minuterieFiltres);
    minuterieFiltres = setTimeout(demanderAvecFiltres, 600);
}


function effacerFiltresChef() {
    window.filtresChef = { envie: null, base: null, temps: null };
    rendreFiltresChef();
    rafraichirDisponibiliteFiltres();
}

function phraseDesFiltres() {
    const f = window.filtresChef;
    const bouts = [];
    const sansEmoji = function(s) { return s.replace(/^\S+\s/, '').toLowerCase(); };

    if (f.envie) {
        const e = trouverFiltre('envie', f.envie);
        bouts.push(e.id === 'vege' ? 'sans viande ni poisson' : 'avec ' + sansEmoji(e.label));
    }
    if (f.base) {
        const b = trouverFiltre('base', f.base);
        bouts.push(b.id === 'sans' ? 'sans féculent' : 'avec ' + sansEmoji(b.label));
    }
    if (f.temps) {
        const t = trouverFiltre('temps', f.temps);
        bouts.push('en moins de ' + t.max + ' minutes');
    }

    if (bouts.length === 0) return 'Autre chose ?';
    return 'Une idée de repas ' + bouts.join(', ') + '.';
}

function demanderAvecFiltres() {
    const input = document.getElementById('chef-message');
    if (!input) return;
    input.value = phraseDesFiltres();
    envoyerMessageChef();
}


// ─────────────────────────────────────────────────────────
// APPLIQUER LES FILTRES AUX RECETTES RÉALISABLES
// ─────────────────────────────────────────────────────────
function appliquerFiltresChef(faisables) {
    // Les compteurs se recalent sur le stock du moment
    compterFiltres(faisables.filter(function(r) { return r.modeRecette !== 'dessert'; }));

    const f = window.filtresChef || {};
    let liste = faisables;
    const dits = [];

    ['envie', 'base'].forEach(function(type) {
        const regle = trouverFiltre(type, f[type]);
        if (!regle) return;
        liste = liste.filter(function(r) { return recetteCorrespond(r, regle); });
        dits.push(regle.label);
    });

    if (f.temps) {
        const t = trouverFiltre('temps', f.temps);
        // Le temps cède en premier : mieux vaut un plat de 25 min
        // qui correspond à l'envie que rien du tout
        const serre = liste.filter(function(r) { return recetteCorrespond(r, t); });
        if (serre.length >= 3) {
            liste = serre;
            dits.push(t.label);
        } else {
            console.log('⏱️ Filtre temps relâché : seulement ' + serre.length + ' plat(s)');
        }
    }

    if (dits.length > 0) {
        console.log('🔎 ' + dits.join(' + ') + ' → ' + liste.length + ' recettes');
    }

    return liste;
}

rendreFiltresChef();

async function ignorerAlerte(id) {
    if (!utilisateurActuel) return;

    const { error } = await monSupabase
        .from('inventaire2')
        .update({ sans_alerte: true })
        .eq('id', id)
        .eq('proprietaire', utilisateurActuel);

    if (error) {
        console.error('Alerte :', error.message);
        if (typeof afficherToast === 'function') afficherToast('Pas enregistré');
        return;
    }

    if (typeof afficherToast === 'function') {
        afficherToast('🔕 Alerte masquée, le produit reste en stock');
    }
    await verifierPeremptions();
    await chargerTout();
}


// Tout réafficher, si tu as masqué quelque chose par erreur
async function reactiverToutesLesAlertes() {
    if (!utilisateurActuel) return;

    const { error } = await monSupabase
        .from('inventaire2')
        .update({ sans_alerte: false })
        .eq('proprietaire', utilisateurActuel)
        .eq('sans_alerte', true);

    if (error) {
        console.error('Alerte :', error.message);
        return;
    }

    if (typeof afficherToast === 'function') afficherToast('🔔 Alertes réaffichées');
    await verifierPeremptions();
    await chargerTout();
}

const LABELS_FAMILLES = {
    'agneau': 'Agneau', 'asperge': 'Asperges', 'aubergine': 'Aubergines',
    'avoine': "Flocons d'avoine", 'bechamel': 'Béchamel', 'betterave': 'Betteraves',
    'boeuf': 'Bœuf', 'bouillon': 'Bouillon cube', 'brocolis': 'Brocolis',
    'cafe': 'Café', 'camembert': 'Camembert', 'cancoillotte': 'Cancoillotte',
    'carotte': 'Carottes', 'champignon': 'Champignons', 'cheddar': 'Cheddar',
    'chevre': 'Fromage de chèvre', 'chocolat': 'Chocolat', 'chou': 'Chou',
    'chou-fleur': 'Chou-fleur', 'citron': 'Citron', 'coco': 'Lait de coco',
    'colin': 'Filets de colin', 'comte': 'Comté', 'concombre': 'Concombre',
    'confiture': 'Confiture', 'cornichon': 'Cornichons', 'courgette': 'Courgettes',
    'creme': 'Crème fraîche', 'crevette': 'Crevettes', 'dinde': 'Escalopes de dinde',
    'endive': 'Endives', 'epinard': 'Épinards', 'flageolet': 'Flageolets',
    'frite': 'Frites', 'fromage frais': 'Fromage frais', 'fruit': 'Fruits',
    'gnocchi': 'Gnocchis', 'haricot rouge': 'Haricots rouges',
    'haricot vert': 'Haricots verts', 'lentille': 'Lentilles',
    'macedoine': 'Macédoine de légumes', 'mais': 'Maïs', 'maquereau': 'Maquereaux',
    'mascarpone': 'Mascarpone', 'mayonnaise': 'Mayonnaise', 'miel': 'Miel',
    'moutarde': 'Moutarde', 'mozzarella': 'Mozzarella', 'oeuf': 'Œufs',
    'pain': 'Pain', 'parmesan': 'Parmesan', 'pate': 'Pâtes', 'pesto': 'Pesto',
    'petit pois': 'Petits pois', 'poelee legumes': 'Poêlée de légumes',
    'poireau': 'Poireaux', 'pois casse': 'Pois cassés', 'pois chiche': 'Pois chiches',
    'polenta': 'Polenta', 'pomme': 'Pommes', 'pomme de terre': 'Pommes de terre',
    'porc': 'Lardons ou jambon', 'potiron': 'Potiron', 'poulet': 'Filets de poulet',
    'quinoa': 'Quinoa', 'raclette': 'Fromage à raclette', 'rape': 'Fromage râpé',
    'ratatouille': 'Ratatouille', 'riz': 'Riz', 'salade': 'Salade',
    'salsifi': 'Salsifis', 'sardine': 'Sardines', 'saucisse': 'Saucisses',
    'saumon': 'Saumon', 'semoule': 'Semoule', 'soja': 'Tofu ou pousses de soja',
    'thon': 'Thon', 'tomate': 'Tomates', 'yaourt': 'Yaourts'
};

function labelFamille(f) {
    return LABELS_FAMILLES[f] || (f.charAt(0).toUpperCase() + f.slice(1));
}

async function decouvrirRecettes(manqueMax) {
    const zone = document.getElementById('liste-decouvertes');
    if (!zone) return;

    window.manqueMaxDecouverte = manqueMax || 1;
    zone.innerHTML = '<div style="text-align:center; padding:14px; font-size:12px; '
                   + 'color:#718096;">Je cherche...</div>';

    try {
        const parRole = await chargerStockParRole();
        if (!parRole) throw new Error('Stock illisible');
        const famillesDispo = indexerFamilles(parRole);

        const { data: recettes, error } = await monSupabase
            .from('recettes_chef')
            .select('nom, mode, familles_obligatoires, familles_optionnelles, temps_minutes')
            .eq('actif', true);

        if (error || !recettes) throw new Error(error ? error.message : 'aucune recette');

        const trouvees = [];

        recettes.forEach(function(r) {
            const obl = r.familles_obligatoires || [];
            if (obl.length === 0) return;

            const manque = obl.filter(function(f) {
                return !famillesDispo[f] || famillesDispo[f].length === 0;
            });

            // Rien ne manque : c'est le domaine du Chef, pas le nôtre
            if (manque.length === 0) return;
            if (manque.length > window.manqueMaxDecouverte) return;

            const dejaLa = obl.length - manque.length;

            // Plus tu as déjà d'ingrédients, moins il en manque,
            // plus la recette remonte
            let score = dejaLa * 4 - manque.length * 6;
            if (r.mode === 'quotidien') score += 3;
            score += Math.random() * 7;

            trouvees.push({
                nom: r.nom,
                temps: r.temps_minutes,
                familles: obl,
                manque: manque,
                dejaLa: dejaLa,
                signature: 'd:' + r.nom,
                score: score
            });
        });

        console.log('🔍 ' + trouvees.length + ' recettes à '
            + window.manqueMaxDecouverte + ' ingrédient(s) près');

        // Variété par ingrédient principal — on réutilise tourDeTable
        const liste = (typeof tourDeTable === 'function')
            ? tourDeTable(trouvees, 15)
            : trouvees.sort(function(a, b) { return b.score - a.score; }).slice(0, 15);

        window.decouvertes = liste;
        rendreDecouvertes(liste);

    } catch (e) {
        console.error('Découverte :', e.message);
        zone.innerHTML = '<div style="text-align:center; padding:14px; font-size:12px; '
                       + 'color:#c53030;">Je n\'ai pas réussi à chercher. '
                       + echapper(e.message) + '</div>';
    }
}


// ─────────────────────────────────────────────────────────
// AFFICHER
// ─────────────────────────────────────────────────────────
function rendreDecouvertes(liste) {
    const zone = document.getElementById('liste-decouvertes');
    if (!zone) return;

    const n = window.manqueMaxDecouverte || 1;

    // Les boutons 1 / 2 / 3
    let html = '<div style="display:flex; gap:6px; margin-bottom:10px;">';
    [1, 2, 3].forEach(function(k) {
        const actif = (k === n);
        html += '<button onclick="decouvrirRecettes(' + k + ')" '
             +  'style="flex:1; background:' + (actif ? '#805ad5' : 'white') + '; '
             +  'color:' + (actif ? 'white' : '#6b46c1') + '; '
             +  'border:1px solid #b794f4; border-radius:9px; padding:7px; '
             +  'cursor:pointer; font-size:11px; font-weight:' + (actif ? 'bold' : 'normal') + ';">'
             +  (k === 1 ? '1 ingrédient' : k + ' ingrédients') + '</button>';
    });
    html += '</div>';

    if (!liste || liste.length === 0) {
        html += '<div style="text-align:center; padding:14px; font-size:12px; color:#718096;">'
             +  'Rien à ' + n + ' ingrédient' + (n > 1 ? 's' : '') + ' près. '
             +  'Essaie un cran au-dessus.</div>';
        zone.innerHTML = html;
        return;
    }

    liste.forEach(function(r, i) {
        const manquants = r.manque.map(labelFamille).join(', ');

        html +=
          '<div style="background:white; border-radius:9px; padding:11px 12px; '
        + 'margin-bottom:7px; border:1px solid #e9d8fd;">'

        + '<div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px;">'
        + '<b style="font-size:13px; color:#2d3748;">' + echapper(r.nom) + '</b>'
        + '<small style="font-size:10px; color:#a0aec0; white-space:nowrap;">'
        + (r.temps ? r.temps + ' min' : '') + '</small>'
        + '</div>'

        + '<div style="font-size:11px; color:#6b46c1; margin:5px 0 8px 0;">'
        + 'il te manque : <b>' + echapper(manquants) + '</b>'
        + '</div>'

        + '<button onclick="ajouterManquantsAuxCourses(' + i + ')" '
        + 'style="width:100%; background:#805ad5; color:white; border:none; '
        + 'border-radius:7px; padding:8px; cursor:pointer; font-size:11px; '
        + 'font-weight:bold;">🛒 Ajouter aux courses</button>'

        + '</div>';
    });

    zone.innerHTML = html;
}


// ─────────────────────────────────────────────────────────
// VERSER LES MANQUANTS DANS LA LISTE DE COURSES
// ─────────────────────────────────────────────────────────
async function ajouterManquantsAuxCourses(index) {
    if (!utilisateurActuel) return;

    const liste = window.decouvertes || [];
    const r = liste[index];
    if (!r) return;

    try {
        // Ce qui est déjà sur la liste, pour ne pas doublonner
        const { data: dejaLa } = await monSupabase
            .from('inventaire2')
            .select('nom')
            .eq('proprietaire', utilisateurActuel)
            .eq('etat', 'Vide');

        const presents = (dejaLa || []).map(function(p) {
            return (p.nom || '').toLowerCase().trim();
        });

        const aAjouter = r.manque
            .map(labelFamille)
            .filter(function(label) {
                return presents.indexOf(label.toLowerCase().trim()) === -1;
            });

        if (aAjouter.length === 0) {
            if (typeof afficherToast === 'function') {
                afficherToast('C\'est déjà sur ta liste');
            }
            return;
        }

        const lignes = aAjouter.map(function(label) {
            return {
                nom: label,
                etat: 'Vide',
                emplacement: 'PLACARD',
                quantite: 1,
                proprietaire: utilisateurActuel
            };
        });

        const { error } = await monSupabase.from('inventaire2').insert(lignes);
        if (error) throw new Error(error.message);

        if (typeof afficherToast === 'function') {
            afficherToast('🛒 ' + aAjouter.join(', ') + ' → courses');
        }

        await chargerTout();
        await decouvrirRecettes(window.manqueMaxDecouverte);

    } catch (e) {
        console.error('Courses :', e.message);
        if (typeof afficherToast === 'function') {
            afficherToast('❌ ' + e.message);
        }
    }
}


// ═════════════════════════════════════════════════════════
// LES ACHATS LES PLUS UTILES
//
// L'autre façon de poser la question : non pas « quel plat »,
// mais « quel achat ». Un seul paquet de fromage râpé débloque
// vingt-deux recettes d'un coup. C'est ça qu'on veut savoir
// avant de partir faire les courses.
// ═════════════════════════════════════════════════════════
async function suggererCourses() {
    const zone = document.getElementById('liste-achats-utiles');
    if (!zone) return;

    zone.innerHTML = '<div style="text-align:center; padding:14px; font-size:12px; '
                   + 'color:#718096;">Je calcule...</div>';

    try {
        const parRole = await chargerStockParRole();
        if (!parRole) throw new Error('Stock illisible');
        const famillesDispo = indexerFamilles(parRole);

        const { data: recettes, error } = await monSupabase
            .from('recettes_chef')
            .select('nom, familles_obligatoires, temps_minutes')
            .eq('actif', true);

        if (error || !recettes) throw new Error(error ? error.message : 'aucune recette');

        // Pour chaque famille absente, quels plats elle débloquerait
        const parAchat = {};

        recettes.forEach(function(r) {
            const obl = r.familles_obligatoires || [];
            if (obl.length === 0) return;

            const manque = obl.filter(function(f) {
                return !famillesDispo[f] || famillesDispo[f].length === 0;
            });

            // Un seul ingrédient manquant : cet achat suffit à lui seul
            if (manque.length !== 1) return;

            const f = manque[0];
            if (!parAchat[f]) parAchat[f] = [];
            parAchat[f].push(r.nom);
        });

        const classement = Object.keys(parAchat)
            .map(function(f) {
                return { famille: f, label: labelFamille(f), plats: parAchat[f] };
            })
            .sort(function(a, b) { return b.plats.length - a.plats.length; })
            .slice(0, 10);

        window.achatsUtiles = classement;
        console.log('🛒 ' + classement.length + ' achats utiles calculés');
        rendreAchatsUtiles(classement);

    } catch (e) {
        console.error('Achats utiles :', e.message);
        zone.innerHTML = '<div style="text-align:center; padding:14px; font-size:12px; '
                       + 'color:#c53030;">Calcul impossible. ' + echapper(e.message) + '</div>';
    }
}


function rendreAchatsUtiles(classement) {
    const zone = document.getElementById('liste-achats-utiles');
    if (!zone) return;

    if (!classement || classement.length === 0) {
        zone.innerHTML = '<div style="text-align:center; padding:14px; font-size:12px; '
                       + 'color:#718096;">Rien à signaler : avec ton stock, aucun achat '
                       + 'unique ne débloque de nouveau plat.</div>';
        return;
    }

    let html = '';

    classement.forEach(function(a, i) {
        html +=
          '<div style="background:white; border-radius:9px; padding:10px 12px; '
        + 'margin-bottom:6px; border:1px solid #e9d8fd;">'

        + '<div style="display:flex; align-items:center; gap:8px;">'
        + '<div style="flex:1; min-width:0;">'
        + '<b style="font-size:13px; color:#2d3748;">' + echapper(a.label) + '</b>'
        + '<small style="display:block; font-size:11px; color:#6b46c1;">'
        + 'débloque ' + a.plats.length + ' plat' + (a.plats.length > 1 ? 's' : '')
        + '</small>'
        + '</div>'
        + '<button onclick="voirPlatsDebloques(' + i + ')" '
        + 'style="background:#edf2f7; border:1px solid #cbd5e0; border-radius:7px; '
        + 'padding:7px 10px; cursor:pointer; font-size:11px; flex-shrink:0;">Voir</button>'
        + '<button onclick="ajouterAchatUtile(' + i + ')" '
        + 'style="background:#805ad5; color:white; border:none; border-radius:7px; '
        + 'padding:7px 11px; cursor:pointer; font-size:11px; font-weight:bold; '
        + 'flex-shrink:0;">🛒</button>'
        + '</div>'

        + '<div id="plats-debloques-' + i + '" '
        + 'style="display:none; margin-top:8px; padding-top:8px; '
        + 'border-top:1px solid #f1f5f9; font-size:11px; color:#4a5568; line-height:1.6;">'
        + echapper(a.plats.join(' · '))
        + '</div>'

        + '</div>';
    });

    zone.innerHTML = html;
}


function voirPlatsDebloques(i) {
    const bloc = document.getElementById('plats-debloques-' + i);
    if (!bloc) return;
    bloc.style.display = (bloc.style.display === 'none') ? 'block' : 'none';
}


async function ajouterAchatUtile(i) {
    if (!utilisateurActuel) return;

    const a = (window.achatsUtiles || [])[i];
    if (!a) return;

    try {
        const { data: dejaLa } = await monSupabase
            .from('inventaire2')
            .select('nom')
            .eq('proprietaire', utilisateurActuel)
            .eq('etat', 'Vide');

        const presents = (dejaLa || []).map(function(p) {
            return (p.nom || '').toLowerCase().trim();
        });

        if (presents.indexOf(a.label.toLowerCase().trim()) !== -1) {
            if (typeof afficherToast === 'function') afficherToast('Déjà sur ta liste');
            return;
        }

        const { error } = await monSupabase.from('inventaire2').insert([{
            nom: a.label,
            etat: 'Vide',
            emplacement: 'PLACARD',
            quantite: 1,
            proprietaire: utilisateurActuel
        }]);

        if (error) throw new Error(error.message);

        if (typeof afficherToast === 'function') {
            afficherToast('🛒 ' + a.label + ' → courses (' + a.plats.length + ' plats)');
        }
        await chargerTout();

    } catch (e) {
        console.error('Courses :', e.message);
        if (typeof afficherToast === 'function') afficherToast('❌ ' + e.message);
    }
}


// Chef V2 : pilote écrit, recettes validées uniquement.
function chefV2Tags(p, role) {
    const n = normaliserNom(p.nom).replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
    const tags = [];
    const add = (tag, re) => { if (re.test(n)) tags.push(tag); };
    if (role === 'feculent') {
        add('spaghetti', /\bspaghettis?\b/); add('coquillette', /\bcoquillettes?\b/);
        add('tagliatelle', /\btagliatelles?\b/); add('nouille', /\bnouilles?\b/);
        add('feuille lasagne', /\blasagnes?\b/);
        if (tags.some(t => ['spaghetti','coquillette','tagliatelle'].includes(t)) || /\b(pates?|fusilli|penne|macaroni|farfalle|torsades)\b/.test(n)) tags.push('pate');
    }
    if (role === 'proteine') {
        if (!/\b(panes?|croquettes?|nuggets?|boulettes?|bouchees?|cordon bleu)\b/.test(n)) {
            add('lardons', /\blardons?\b/); add('pancetta', /\bpancetta\b/); add('guanciale', /\bguanciale\b/);
            add('oeuf', /^oeufs?\b/); add('boeuf hache', /\b(boeuf hache|hache de boeuf|steaks? haches?)\b/);
            if (!/\b(cru|sec|seche|serrano|bayonne|parme)\b/.test(n)) add('jambon cuit', /\bjambon (cuit|blanc|superieur|de paris)\b/);
            add('poulet', /\b(filets? de poulet|escalopes? de poulet|blancs? de poulet|aiguillettes? de poulet)\b/);
            add('steak boeuf', /\bsteak de boeuf\b/); add('boeuf a sauter', /\bboeuf a sauter\b/);
            for (const t of ['thon','saumon','sardine','maquereau','crevette','chorizo','lentille']) add(t,new RegExp('\\b'+t+'s?\\b'));
        }
    }
    if (role === 'legume') {
        for (const t of ['champignon','courgette','brocoli','poivron','aubergine','epinard','tomate']) add(t,new RegExp('^'+t+'s?\\b|^trio de '+t+'s?\\b'));
        add('petit pois', /^(petits? pois|pois extra fins)\b/); add('haricot vert', /^haricots? verts?\b/);
        add('poelee legumes', /^poelee de legumes\b/); add('melange legumes', /^melange de legumes\b/); add('ail', /^ail\b/);
    }
    if (role === 'fromage') {
        add('fromage rape', /\b(rape|rapee)\b/); add('parmesan', /\bparmesan\b/); add('pecorino', /\bpecorino\b/);
        add('comte', /\bcomte\b/); add('cancoillotte', /\bcancoillotte\b/); add('fromage chevre', /\bchevre\b/);
    }
    if (role === 'sauce' || role === 'condiment' || role === 'inconnu') {
        if (!/\b(patissiere|dessert|chocolat|vanille|nettoyante|chantilly)\b/.test(n)) add('creme', /\bcreme (fraiche|liquide|legere|semi epaisse|epaisse|entiere|fleurette)\b/);
        add('beurre', /^beurre\b/); add('bechamel', /\bbechamel\b/); add('pesto', /\bpesto\b/);
        add('coulis tomate', /\b(coulis|puree|sauce) (de )?tomates?\b/); add('tomate concassee', /\btomates? concassees?\b/);
        add('sauce soja', /\bsauce (de )?soja\b/); add('capre', /^capres?\b/); add('ail', /^ail\b/); add('huile olive', /\bhuile d olive\b/);
    }
    // Extension conservatrice : produits simples, pas les plats préparés.
    if (role === 'feculent') {
        if (/^riz\b/.test(n) && !/\b(cuisine|cuisines|cantonais|saute|au|aux|avec|lait)\b/.test(n)) {
            tags.push('riz'); add('riz basmati', /\bbasmati\b/); add('riz complet', /\bcomplet\b/);
            add('riz risotto', /\b(risotto|arborio|carnaroli)\b/);
        }
        add('frite', /^frites?\b/);
    }
    if (role === 'feculent' || role === 'legume') add('pomme de terre', /^(pommes? de terre|pdt)\b(?!.*\b(cuites?|sautees?|gratin|puree|chips)\b)/);
    if (role === 'legume') {
        add('carotte', /^carottes?\b/); add('oignon', /^oignons?\b/); add('poireau', /^poireaux?\b|^poireau\b/);
        add('salade', /^(salade verte|laitue|batavia|mache|roquette|iceberg)\b/); add('avocat', /^avocats?\b/); add('mais', /^mais\b/);
    }
    if (role === 'proteine') {
        add('colin', /^(filets? de )?colin\b(?!.*\b(panes?|cuisine)\b)/);
        add('poisson pane', /^(poissons?|colins?|cabillauds?|filets? de poisson) panes?\b/);
        add('cordon bleu', /^cordons? bleus?\b/); add('nuggets', /^nuggets?\b/);
        add('surimi', /^(batonnets? de )?surimi\b/); add('jambon cru', /^jambon (cru|sec|de parme|de bayonne)\b/);
        add('poulet entier', /^poulet (entier|fermier)\b(?!.*\b(roti|cuit)\b)/);
    }
    if (role === 'fromage') { add('raclette', /\braclette\b/); add('reblochon', /\breblochon\b/); }
    if (['sauce','inconnu','condiment','dessert'].includes(role)) {
        add('lait', /^lait (entier|demi ecreme|ecreme|uht)\b(?!.*\b(poudre|chocolat|vanille)\b)/);
        add('bouillon', /^(cubes? de )?bouillon\b/);
    }
    return tags;
}
async function chargerRecettesChefV2(mode, parRole) {
    const index = {};
    Object.entries(parRole).forEach(([role, produits]) => produits.forEach(p => {
        if (p.jours < 0) return; // date dépassée : prudence, DLC/DDM non distinguées
        chefV2Tags(p,p.roleV2 || role).forEach(t => (index[t] ||= []).push(p));
    }));
    const {data,error} = await monSupabase.from('recettes_chef_v2')
        .select('nom,mode,ingredients_precis,familles_obligatoires,temps_minutes,difficulte,saison,cookeo,image_url')
        .eq('actif',true).not('ingredients_precis','is',null);
    if(error) throw error;
    const result = [];
    for(const r of data || []) {
        const groupes = r.ingredients_precis?.obligatoires;
        if(!Array.isArray(groupes) || !groupes.length) continue;
        const produits = []; let ok = true;
        for(const g of groupes) {
            if(!Array.isArray(g) || !g.length) {ok=false;break;}
            const choix = g.flatMap(t => index[t] || []).filter(p => !produits.some(x=>x.id===p.id));
            choix.sort((a,b)=> Number(b.urgent)-Number(a.urgent) || a.jours-b.jours);
            if(!choix.length) {ok=false;break;} produits.push(choix[0]);
        }
        if(!ok) continue;
        const cookeo = r.cookeo === true || r.mode === 'cookeo';
        result.push({nom:r.nom,temps:r.temps_minutes,modeRecette:r.mode,cookeo,image:r.image_url||null,produits,
            familles:r.familles_obligatoires||[],titreHonnete:true,saison:r.saison||'toute',signature:'r:'+r.nom,
            difficulte:r.difficulte,score:10+(r.mode===mode?8:0)+(mode==='antigaspi'?produits.filter(p=>p.urgent).length*5:0),chefV2:true});
    }
    return result;
}
