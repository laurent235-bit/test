async function ouvrirScannerDates() {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('❌ Connecte-toi d\'abord !');
        return;
    }

    const modal = document.getElementById('modal-dates');
    modal.style.display = 'flex';

    document.getElementById('etape-emplacement')?.style && null;
    document.getElementById('zone-codebarre').style.display = 'block';
    document.getElementById('zone-date').style.display = 'none';

    compteurDates = 0;
    produitEnCours = null;
    document.getElementById('compteur-dates').innerText = '0';
    document.getElementById('historique-dates').innerHTML = '';

    // Activer l'audio
    if (!window.audioContext) {
        window.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (window.audioContext.state === 'suspended') {
        await window.audioContext.resume();
    }

    // Garder l'écran allumé
    if (typeof activerWakeLock === 'function') {
        await activerWakeLock();
    }

    await demarrerScanCodeBarre();
}

 
 


async function envoyerMessageChef(modeForce) {
    const input = document.getElementById('chef-message');
    const message = input.value.trim();
    if (!message) return;

    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('Connecte-toi d abord');
        return;
    }

    const statut = document.getElementById('statut-chef');
    const zone = document.getElementById('chef-conversation');

    input.value = '';
    zone.querySelectorAll('.chef-v2-liste, .chef-v2-intro').forEach(el => el.remove());
    window.platsProposes = [];
    window.attenteChoixRecette = false;
    zone.style.display = 'block';
    ajouterBulleChef(message, 'moi');
    statut.innerText = '👨‍🍳 Le Chef regarde ton stock...';
    const maDemande = (window.chefDemande || 0) + 1;
    window.chefDemande = maDemande;

    try {
        const mode = modeForce || detecterModeMessage(message);

        // ── LE CODE COMPOSE ──
       const vivier = await preparerVivier(mode);

         if (maDemande !== window.chefDemande) {
        console.log('↩️ Réponse périmée ignorée');
        return;
    }

    if (!vivier || vivier.length === 0) {
        ajouterBulleChef(
            window.messageVivierVide
            || "Je n'arrive plus à composer d'assiette complète avec ce qui reste. "
               + "Il te manque soit une protéine, soit un féculent, soit un légume.",
            'chef'
        );
        statut.innerText = '';
        return;
    }

        statut.innerText = '👨‍🍳 Le Chef choisit...';

        // ── LE MODELE CHOISIT ET REDIGE ──
        const prompt = construirePromptChef(message, mode, vivier);

        let brut = null;
        let tentatives = 0;
        while (!brut && tentatives < 3) {
            try {
                brut = await appelGemini({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.8 }
                });
            } catch(e) {
                tentatives++;
                if (tentatives < 3) {
                    statut.innerText = `⏳ Réessai ${tentatives}/3...`;
                    await new Promise(r => setTimeout(r, 2500));
                } else {
                    throw e;
                }
            }
        }

        const resultat = lireReponseChef(brut, vivier);
 if (maDemande !== window.chefDemande) {
        console.log('↩️ Réponse périmée ignorée');
        return;
    }
        // Marquer comme servies : elles ne reviendront plus
        if (!window.assiettesServies) window.assiettesServies = [];
        resultat.plats.forEach(function(p) {
            if (p.signature && window.assiettesServies.indexOf(p.signature) === -1) {
                window.assiettesServies.push(p.signature);
            }
        });

        conversationChef.push({ role: 'moi', texte: message });
        conversationChef.push({ role: 'chef', texte: resultat.message });
        if (conversationChef.length > 10) {
            conversationChef = conversationChef.slice(-10);
        }

        if (resultat.plats.length) {
            const n = resultat.plats.length;
            ajouterBulleChef(n === 1 ? 'Voici un plat compatible avec ton stock.' : 'Voici ' + n + ' plats compatibles avec ton stock.', 'chef');
            zone.lastElementChild.classList.add('chef-v2-intro');
            afficherCartesChefV2(resultat.plats, mode);
        } else {
            ajouterBulleChef(resultat.message, 'chef');
        }

        window.dernieresPropositions = resultat.message;
        window.platsProposes = resultat.plats;
        window.attenteChoixRecette = resultat.plats.length > 0;
        window.modeChefActuel = mode;

        console.log('✅ ' + window.assiettesServies.length + ' assiettes déjà servies');
        statut.innerText = '';

        if (!document.getElementById('mode-silencieux')?.checked) {
            faireParlerIA(resultat.message);
        }

    } catch (err) {
        console.error('Erreur Chef :', err);
        ajouterBulleChef("Désolé, j'ai eu un problème. Réessaie dans quelques secondes.", 'chef');
        statut.innerText = '';
    }
}


 


 


 
const ROLES_VALIDES = [
    'proteine', 'feculent', 'legume', 'fromage', 'sauce',
    'condiment', 'petit_dejeuner', 'grignotage', 'dessert',
    'boisson', 'non_alimentaire'
];
 

 
// ============================================================
// CLASSER TOUT CE QUI N'A PAS DE ROLE
// ============================================================
let classementEnCours = false;
let minuterieClassement = null;

// À appeler après chaque ajout de produit : classe en silence ce qui n'a pas de rôle.
// Plusieurs ajouts de suite ne font qu'une seule demande.
function classerEnArrierePlan() {
    clearTimeout(minuterieClassement);
    minuterieClassement = setTimeout(function() { classerRolesManquants(true); }, 2000);
}

async function classerRolesManquants(silencieux) {
    silencieux = (silencieux === true);
    if (classementEnCours) return;
    classementEnCours = true;
    try {
        await classerRolesManquantsInterne(silencieux);
    } finally {
        classementEnCours = false;
    }
}

async function classerRolesManquantsInterne(silencieux) {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('Connecte-toi d abord');
        return;
    }
 
    const statut = document.getElementById('statut-roles');
    const dire = function(t) { if (statut && !silencieux) statut.innerText = t; };
 
    dire('🔍 Recherche des produits non classés...');
 
    try {
        const { data: produits, error } = await monSupabase
            .from('inventaire2')
            .select('id, nom, emplacement')
            .eq('proprietaire', utilisateurActuel)
            .is('role_culinaire', null)
            .gt('quantite', 0);
 
        if (error) throw error;
 
        if (!produits || produits.length === 0) {
            dire('✅ Tout est déjà classé');
            if (!silencieux) afficherToast('Tous les produits ont un rôle');
            return;
        }
 
        console.log(`🏷️ ${produits.length} produits à classer`);
 
        // Par lots de 40 : assez gros pour etre economique,
        // assez petit pour que Gemini ne derape pas
        const lots = [];
        for (let i = 0; i < produits.length; i += 40) {
            lots.push(produits.slice(i, i + 40));
        }
 
        let classes = 0;
        let echecs = 0;
 
        for (let n = 0; n < lots.length; n++) {
            dire(`🧠 Lot ${n + 1}/${lots.length}...`);
 
            try {
                const roles = await demanderRoles(lots[n]);
 
                for (const p of lots[n]) {
                    const role = roles[String(p.id)];
                    if (role && ROLES_VALIDES.indexOf(role) !== -1) {
                        await monSupabase
                            .from('inventaire2')
                            .update({ role_culinaire: role })
                            .eq('id', p.id);
                        classes++;
                        console.log(`   ${p.nom} → ${role}`);
                    } else {
                        echecs++;
                        console.warn(`   ⚠️ ${p.nom} : rôle non reconnu (${role})`);
                    }
                }
            } catch (e) {
                console.error(`Lot ${n + 1} en échec :`, e.message);
                echecs += lots[n].length;
            }
 
            // Souffler entre les lots
            if (n < lots.length - 1) {
                await new Promise(r => setTimeout(r, 1500));
            }
        }
 
        dire(`✅ ${classes} classés${echecs > 0 ? ` — ${echecs} en échec` : ''}`);
        if (!silencieux) afficherToast(`${classes} produits classés`);
        if (classes > 0) rafraichirDisponibiliteFiltres();
 
    } catch (err) {
        console.error('Erreur classement :', err);
        dire('❌ Erreur : ' + err.message);
    }
}
 
 
// ============================================================
// UN LOT — UN APPEL GEMINI
// ============================================================
async function demanderRoles(produits) {
    const liste = produits
        .map(function(p) { return p.id + ' | ' + p.nom + ' | ' + (p.emplacement || ''); })
        .join('\n');
 
    const prompt = `Tu classes des produits alimentaires selon leur rôle en cuisine.
 
RÔLES POSSIBLES, un seul par produit :
 
- proteine : viande, volaille, poisson, charcuterie, oeufs, légumineuses
- feculent : pâtes, riz, semoule, pommes de terre, frites, pain de mie, farine
- legume : légumes frais, surgelés ou en conserve, salades, aromates frais
- fromage : tous les fromages
- sauce : sauces, crème, concentré de tomate, lait de coco, bouillon, soja
- condiment : sel, poivre, huile, vinaigre, beurre, sucre, épices, levure, lait
- petit_dejeuner : céréales, pâte à tartiner, confiture, miel, viennoiseries, biscottes
- grignotage : chips, biscuits apéritif, cacahuètes, gressins
- dessert : chocolat, flan, compote, fruits au sirop, entremets, glaces
- boisson : eau, jus, sodas, café, thé, alcools
- non_alimentaire : hygiène, entretien, nourriture pour animaux
 
RÈGLE IMPORTANTE :
Le rôle décrit comment le produit s'utilise VRAIMENT, pas sa matière première.
Le riz soufflé est une céréale de petit-déjeuner, pas un féculent de repas.
Les pâtes à tartiner sont du petit-déjeuner, pas une sauce.
Un gâteau de semoule est un dessert, pas un féculent.
Les cacahuètes sont du grignotage, pas une protéine.
 
PRODUITS À CLASSER, au format  id | nom | emplacement  :
${liste}
 
Réponds UNIQUEMENT en JSON valide, sans markdown ni backticks,
avec l'id en clé et le rôle en valeur :
 
{"1234": "proteine", "1235": "feculent"}`;
 
    const brut = await appelGemini({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 }
    });
 
    const propre = brut.replace(/```json/g, '').replace(/```/g, '').trim();
    const debut = propre.indexOf('{');
    const fin = propre.lastIndexOf('}');
 
    if (debut === -1 || fin <= debut) {
        throw new Error('Réponse illisible');
    }
 
    return JSON.parse(propre.substring(debut, fin + 1));
}
 
 
 


function construirePromptChef(message, mode, vivier) {

    const contextesModes = {
        quotidien: "C'est un soir de semaine : simple et rapide.",
        weekend:   "C'est le week-end, il y a du temps.",
        cookeo:    "Au Cookeo : des plats qui se font entièrement dans la cuve (mijotés, currys, risottos, soupes, pâtes ou riz cuits dans leur sauce).",
        healthy:   "Repas léger.",
        monde:     "Une cuisine d'ailleurs.",
        antigaspi: "On finit en priorité ce qui doit être mangé vite.",
        dessert:   "Un dessert."
    };

    let historique = '';
    if (conversationChef.length > 0) {
        historique = '\nÉCHANGES PRÉCÉDENTS :\n'
            + conversationChef.map(function(c) {
                return (c.role === 'moi' ? 'Lui : ' : 'Toi : ') + c.texte;
              }).join('\n') + '\n';
    }

    const n = vivier.length;
    const combien = (n === 1) ? 'UN SEUL plat est réalisable'
                  : (n < 3)   ? 'SEULEMENT ' + n + ' plats sont réalisables'
                              : n + ' plats sont réalisables';

    const mission = (n < 3)
        ? 'Il n\'y a que ' + n + ' plat' + (n > 1 ? 's' : '') + ' possible'
          + (n > 1 ? 's' : '') + ' ce soir. Propose-'
          + (n > 1 ? 'les TOUS' : 'le') + ', et dis-lui\n'
          + 'simplement qu\'il n\'y a pas plus de choix avec ce qu\'il a.\n'
          + 'N\'en invente surtout pas un autre.'
        : 'Choisis les 3 plats de cette liste qui répondent le mieux à la\n'
          + 'demande, et annonce-les. Les 3 doivent être franchement différents.';

    return `Tu es le Chef. Tu cuisines pour une famille, tu les connais,
tu leur parles comme un pote qui sait cuisiner.

${contextesModes[mode] || contextesModes.quotidien}

DEMANDE : "${message}"
${historique}
═══════════════════════════════════════
PLATS FAISABLES CE SOIR
═══════════════════════════════════════

${combien}. ${n > 1 ? 'Tous leurs ingrédients sont' : 'Tous ses ingrédients sont'} en stock.
Sous chaque plat, les produits réels qui serviront.

LA LISTE COMPTE ${n} PLAT${n > 1 ? 'S' : ''}, ${n > 1 ? 'NUMÉROTÉS DE 1 À ' + n : 'LE NUMÉRO 1'}.
Tout numéro supérieur à ${n} n'existe pas.

${vivierEnTexte(vivier, mode)}

═══════════════════════════════════════
TA MISSION
═══════════════════════════════════════

${mission}

1. Tu choisis UNIQUEMENT dans la liste, par leur numéro, entre 1 et ${n}.
2. NOMME LES PLATS DANS TON MESSAGE. Celui qui lit ta phrase sans
   rien d'autre doit savoir ce que tu proposes.
3. Autant de plats dans "message" que dans "choix" : jamais un plat
   annoncé qui ne soit pas dans la liste.
4. Si la demande est précise — une viande blanche, quelque chose de
   léger, du poisson — choisis ceux qui y répondent vraiment. Si
   aucun ne convient, dis-le et propose ce qui s'en rapproche.
5. Pour un plat marqué [à nommer], invente un nom appétissant de
   2 à 6 mots à partir de ses produits.
6. Un plat marqué ⚑ porte un nom qui ne correspond pas tout à fait
   aux produits listés sous lui. Garde le plat, mais corrige le nom
   d'après les produits réels.
   Exemple : "Bacon et oeufs au plat ⚑ / avec : Lardons fumés, Oeufs bio"
   s'annonce "Lardons et oeufs au plat".
   Dans "choix", écris le nom corrigé.

COMMENT TU PARLES :

Tu dis TU, au singulier. Pas de "vous", pas de "la famille".
Tu ne l'appelles jamais "Chef" : c'est toi, le Chef.
Trois phrases maximum. Direct et chaleureux, sans en faire trop.

Interdits : "pépites", "papilles", "régaler", "concocté", "déniché",
"merveilles", "perle rare", "gourmand", "savoureux", "express",
"sans attendre", "en un clin d'oeil". Pas de superlatifs, pas de
langage de publicité.

Mauvais : "J'ai déniché trois pépites qui vont régaler tes papilles !"
Bon : "Ce soir, carbonara, colin pané aux haricots verts, ou knacks
et ratatouille. Lequel te tente ?"

═══════════════════════════════════════
FORMAT
═══════════════════════════════════════

Réponds UNIQUEMENT en JSON valide, sans markdown ni backticks :

{
  "message": "ta réponse, 3 phrases maximum, les plats nommés",
  "choix": [
    { "numero": 1, "nom": "Nom du plat" }
  ]
}

Un objet dans "choix" par plat annoncé, au maximum 3, et aucun
numéro au-delà de ${n}.
Reprends le nom du plat tel qu'il figure dans la liste, sauf pour
les [à nommer] et les ⚑.
Ne cite jamais les numéros dans "message".

Si la demande n'est pas une demande d'idées — une question sur le
stock, une remarque — réponds dans "message" et laisse "choix" vide.`;
}


async function chargerStockParRole() {
    const { data, error } = await monSupabase
        .from('inventaire2')
        .select('id, nom, nom_alexa, quantite, emplacement, etat, date_peremption, role_culinaire')
        .eq('proprietaire', utilisateurActuel)
        .gt('quantite', 0)
        .not('emplacement', 'in', '("ANIMAUX","SALLE_DE_BAIN","AUTRES")');

    if (error) {
        console.error('Erreur stock :', error.message);
        return null;
    }
    if (!data || data.length === 0) return null;

    const horsCuisine = ['non_alimentaire', 'boisson', 'petit_dejeuner', 'grignotage'];

    const parRole = {
        proteine: [], feculent: [], legume: [],
        fromage: [], sauce: [], dessert: [], inconnu: []
    };

    data.forEach(function(p) {
        if (horsCuisine.indexOf(p.role_culinaire) !== -1) return;

        // Ce qui est sur la liste de courses, archivé, ou noté comme reste
        // n'est pas un ingrédient disponible.
        if (p.etat === 'Vide' || p.etat === 'Archive' || p.etat === 'Tup') return;

        // Jours restants avant peremption, pour la priorite
        let jours = 999;
        if (p.date_peremption) {
            jours = Math.ceil((new Date(p.date_peremption) - new Date()) / 86400000);
        }

        const produit = {
            id: p.id,
            roleV2: p.role_culinaire,
            nom: p.nom,
            emplacement: p.emplacement,
            entame: p.etat === 'Entamé',
            jours: jours,
            urgent: p.etat === 'Entamé' || jours <= 3
        };

        const role = p.role_culinaire || 'inconnu';
        if (parRole[role]) parRole[role].push(produit);
        else parRole.inconnu.push(produit);
    });

    console.log('📦 Par rôle — protéines : ' + parRole.proteine.length
        + ', féculents : ' + parRole.feculent.length
        + ', légumes : ' + parRole.legume.length);

    return parRole;
}

const BRUIT_PRODUIT = [
    /\b\d+\s*x\s*\d+\s*(g|kg|cl|ml|l)?\b/gi,
    /\b\d+\s*(g|kg|cl|ml|l|gr)\b/gi,
    /\bx\s*\d+\b/gi,
    /\b(paquet|sachet|boite|boîte|bocal|barquette|pot|lot|pack|brique|filet de)\b/gi,
    /\b(u|carrefour|leclerc|auchan|lidl|casino|monoprix|bio|msc|igp|aop|label rouge|plein air)\b/gi,
    /\b(surgele|surgelé|surgeles|surgelés|frais|fraiche|fraîche|nature|classique|classiques|extra|fin|fins|original)\b/gi,
    /\b\d+\b/g,
    /[.·•]+/g
];

function nomCourtProduit(p) {
    if (p.nom_alexa && p.nom_alexa.trim()) return p.nom_alexa.trim().toLowerCase();

    let n = (p.nom || '').toLowerCase();
    BRUIT_PRODUIT.forEach(function(r) { n = n.replace(r, ' '); });
    n = n.replace(/\s+/g, ' ').trim();
    return n || (p.nom || '').toLowerCase();
}

// Composer un nom honnete a partir des produits reels.
// Plat, mais jamais faux — c'est tout ce qu'on lui demande.
const ORDRE_NOM = ['proteine', 'feculent', 'legume', 'fromage', 'sauce', 'condiment'];

function composerNomPlat(produits) {
    const tries = (produits || []).slice().sort(function(a, b) {
        const ia = ORDRE_NOM.indexOf(a.role_culinaire || '');
        const ib = ORDRE_NOM.indexOf(b.role_culinaire || '');
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    const noms = tries.slice(0, 3).map(nomCourtProduit).filter(Boolean);
    if (noms.length === 0) return 'Plat du soir';
    if (noms.length === 1) return noms[0].charAt(0).toUpperCase() + noms[0].slice(1);

    const dernier = noms.pop();
    const phrase = noms.join(', ') + ' et ' + dernier;
    return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

// Le modele a-t-il simplement recopie la liste des produits ?
function nomRecopieLesProduits(nom, produits) {
    const n = (nom || '').toLowerCase();
    if (!n) return true;

    // Le code lui-meme joint les produits par ' + '. Si on le recoit
    // en retour, c'est que rien n'a ete nomme.
    if (n.indexOf(' + ') !== -1) return true;

    let touches = 0;
    (produits || []).forEach(function(p) {
        const court = nomCourtProduit(p);
        const brut = (p.nom || '').toLowerCase();
        if ((court.length > 3 && n.indexOf(court) !== -1)
         || (brut.length > 3 && n.indexOf(brut) !== -1)) touches++;
    });

    // Deux produits entiers recopies et aucun mot de cuisine :
    // ce n'est pas un nom de plat, c'est un inventaire.
    const motCuisine = /\b(a la|à la|au|aux|facon|façon|maison|express|gratine|gratiné|mijote|mijoté|poele|poêlé|poêlée|roti|rôti|saute|sauté|braise|braisé|farci|carbonara|bolognaise|basquaise|forestiere|forestière|parmentier|cocotte|four)\b/;

    return touches >= 2 && !motCuisine.test(n);
}

function nomDePlatFiable(nomPropose, assiette) {
    if (!nomPropose || nomRecopieLesProduits(nomPropose, assiette.produits)) {
        const compose = composerNomPlat(assiette.produits);
        console.log('✏️ Nom recomposé : "' + (nomPropose || '(vide)') + '" → "' + compose + '"');
        return compose;
    }
    return nomPropose;
}

function lireReponseChef(brut, vivier) {
    if (!brut) return { message: '', plats: [] };

    let data = null;
    try {
        const propre = brut.replace(/```json/g, '').replace(/```/g, '').trim();
        const debut = propre.indexOf('{');
        const fin = propre.lastIndexOf('}');
        if (debut !== -1 && fin > debut) {
            data = JSON.parse(propre.substring(debut, fin + 1));
        }
    } catch (e) {
        console.log('⚠️ Réponse non JSON');
    }

    if (!data || typeof data.message !== 'string') {
        return { message: brut, plats: [] };
    }

    const choix = Array.isArray(data.choix) ? data.choix : [];
    const plats = [];
    const vus = new Set();

    choix.forEach(function(c) {
        const assiette = vivier[(c.numero || 0) - 1];
        if (!assiette) {
            console.warn('🚫 Assiette inexistante : n°' + c.numero);
            return;
        }
        const nom = assiette.chefV2 ? assiette.nom : nomDePlatFiable(c.nom, assiette);
        const cle = nom.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (vus.has(cle) || plats.length >= 3) return;
        vus.add(cle);
        plats.push({
            nom,
            difficulte: assiette.difficulte,
            entameV2: assiette.produits.some(p => p.entame),
            urgentV2: assiette.produits.some(p => p.urgent),
            signature: assiette.signature,
            produits: assiette.produits.map(function(p) { return p.id; }),
            ingredients: assiette.produits.map(function(p) { return p.nom; }),
            temps: assiette.temps || null,
            image: assiette.image || null,
            recette: String(assiette.signature || '').indexOf('r:') === 0 ? assiette.nom : null,
            cookeo: !!assiette.cookeo,
            familles: assiette.familles || []
        });
    });

    return { message: data.message, plats: plats.slice(0, 3) };
}

function afficherCartesChefV2(plats, mode) {
    const zone = document.getElementById('chef-conversation');
    zone.querySelectorAll('.chef-v2-liste').forEach(el => el.remove());
    const liste = document.createElement('div'); liste.className = 'chef-v2-liste';
    const rangs = ['premier plat','deuxième plat','troisième plat'];
    plats.forEach((plat,i)=>{
        const carte = document.createElement('button'); carte.type='button'; carte.className='chef-v2-carte';
        const photo = document.createElement('div'); photo.className='chef-v2-photo'; photo.textContent=pictoDuPlat(plat);
        if(plat.image) poserPhoto(photo,plat.image); // aucune génération automatique pendant le pilote
        carte.append(photo);
        const corps=document.createElement('div'); corps.className='chef-v2-corps'; carte.append(corps);
        const ligne=(cls,txt)=>{const e=document.createElement('div');e.className=cls;e.textContent=txt;corps.append(e);};
        ligne('chef-v2-statut'+(plat.entameV2||plat.urgentV2?' attention':''),plat.entameV2?'Quantité restante à vérifier':plat.urgentV2?'Priorité anti-gaspi':'Ingrédients principaux présents');
        ligne('chef-v2-titre',plat.nom);
        ligne('chef-v2-meta',[plat.temps?plat.temps+' min':'',plat.difficulte||'',plat.cookeo?'Cookeo':''].filter(Boolean).join(' · '));
        ligne('chef-v2-meta',plat.ingredients.join(', ')); ligne('chef-v2-action','Voir la recette');
        carte.onclick=()=>{if(window.platsProposes!==plats){afficherToast('Choisis une proposition récente');return;} choisirEtRedigerRecette(mode,rangs[i]);};
        liste.append(carte);
    });
    zone.append(liste);
}
