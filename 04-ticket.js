// ============================================================
// 10. SCAN TICKET
// ============================================================
async function scannerTicket(input) {
    const file = input.files[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
        afficherToast("❌ Fichier trop lourd (max 4Mo)");
        input.value = "";
        return;
    }

    const statut = document.getElementById('statut-scan');
    statut.innerText = "⏳ Lecture du ticket...";

    const reader = new FileReader();
    reader.onload = async () => {
        try {
            const base64Data = reader.result.split(',')[1];
            let mimeType = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");

            statut.innerText = "🧠 Analyse IA en cours...";

            const payload = {
                contents: [{
                    parts: [
                        {
                            text: `Tu es un expert en ticket de caisse alimentaire.
Extrais TOUS les articles alimentaires et ménagers.

RÈGLES :
- Nettoie les noms : enlève codes, poids, promotions
- Garde un nom clair et reconnaissable
- Détermine l'emplacement : FRIGO, PLACARD, CONGELATEUR, ANIMAUX, SALLE_DE_BAIN, AUTRES
- Génère un nom_alexa court (2-3 mots max, prononçable)

QUANTITÉ ACHETÉE — très important :
- "quantite" = le nombre d'articles identiques ACHETÉS, tel qu'il est écrit sur le ticket.
- Sur un ticket français, elle est souvent sur une ligne à part, juste au-dessus ou
  juste en dessous du libellé : "3 x 1,20", "3 X 1.20 €", "2 * 0,89", "QTE 3", "x3", "3 PIECES".
  Rattache cette ligne au bon article.
- Sans indication de quantité, quantite = 1.
- Un poids ou un volume n'est PAS une quantité : "0,542 kg x 12,90 €/kg" → quantite 1.
- Si le même article apparaît sur plusieurs lignes, rends une entrée par ligne :
  ne les additionne pas toi-même.
- "ligne_quantite" = recopie exacte du morceau de ticket qui donne la quantité
  (ex: "3 x 1,20"). S'il n'y en a pas : null.

CONTENU D'UN ARTICLE :
- "unites_par_pack" = nombre d'unités contenues dans UN article, quand le libellé le dit :
  "YAOURT NATURE X4" → 4, "LAIT 6X1L" → 6, "OEUFS X12" → 12, "LOT DE 3" → 3.
- Sinon 1. Un poids ou un volume seul ("500G", "1,5L") → 1.
- Ne multiplie jamais toi-même quantite par unites_par_pack.

PRIX — important :
- "prix" = le prix d'UN article acheté, en euros (le pack entier si c'est un pack)
- Ligne "3 x 1,20" → prix 1.20. Si seul le total est affiché pour plusieurs articles, divise par quantite
- Article vendu au poids : le prix payé pour la barquette
- Ignore les lignes de remise, total, TVA, rendu monnaie
- Format décimal avec un point (ex: 2.45)
- Si le prix n'est pas lisible, mets null

VÉRIFICATION :
- Relis le ticket ligne par ligne, n'oublie aucun article

Réponds UNIQUEMENT en JSON valide :
[{"nom":"...","nom_alexa":"...","quantite":1,"ligne_quantite":null,"unites_par_pack":1,"emplacement":"...","prix":2.45}]`
                        },
                        { inline_data: { mime_type: mimeType, data: base64Data } }
                    ]
                }],
                generationConfig: { temperature: 0.1, response_mime_type: "application/json" }
            };

            const text = await appelGemini(payload);
            await traiterRetourGemini(text);
            input.value = "";

        } catch (e) {
            console.error(e);
            statut.innerText = "❌ Erreur d'analyse.";
            input.value = "";
        }
    };
    reader.readAsDataURL(file);
}

// ============================================================
// QUANTITÉ D'UN ARTICLE DU TICKET
// L'IA lit deux choses séparées : combien d'articles ont été achetés ("3 x 1,20")
// et combien d'unités contient un article ("YAOURT X4"). C'est ici qu'on en fait
// la quantité à mettre en stock, pour que le calcul soit toujours le même.
// ============================================================
function calculerQuantiteTicket(a) {
    const borner = function(v, max) {
        const n = parseInt(v);
        return (n >= 1 && n <= max) ? n : 1;
    };
    const achetes = borner(a.quantite, 99);
    const parPack = borner(a.unites_par_pack, 48);
    const prix = parseFloat(String(a.prix === null || a.prix === undefined ? '' : a.prix).replace(',', '.'));

    // Les produits qu'on compte à l'unité (yaourts, lait, œufs…) : pack de 4 acheté 2 fois → 8
    const compteAUnite = parPack > 1 && estProduitPack(a.nom || '');

    a.quantiteAchetee = achetes;
    a.quantite = compteAUnite ? achetes * parPack : achetes;
    a.prix = isNaN(prix) ? null : (compteAUnite ? Math.round(prix / parPack * 100) / 100 : prix);

    // Ce qu'on montre pour que tu puisses vérifier
    const morceaux = [];
    const ligne = (typeof a.ligne_quantite === 'string') ? a.ligne_quantite.trim().slice(0, 40) : '';
    if (ligne) morceaux.push('« ' + ligne + ' »');
    else if (achetes > 1) morceaux.push(achetes + ' achetés');
    if (compteAUnite) morceaux.push((achetes > 1 ? achetes + ' × ' : '') + 'pack de ' + parPack + ' → ' + a.quantite);
    a.detailQuantite = morceaux.join(' · ');

    delete a.ligne_quantite;
    delete a.unites_par_pack;
}

async function traiterRetourGemini(text) {
    if (!utilisateurActuel) {
        document.getElementById('statut-scan').innerText = "❌ Session expirée.";
        return;
    }

    try {
        // ÉTAPE 1 : Parser le JSON du ticket
        const debut = text.indexOf('[');
        const fin = text.lastIndexOf(']') + 1;
        if (debut === -1) throw new Error("Aucun JSON trouvé dans la réponse");
        const articles = JSON.parse(text.substring(debut, fin));

        if (!articles || articles.length === 0) {
            document.getElementById('statut-scan').innerText = "⚠️ Aucun article détecté.";
            return;
        }

        articles.forEach(calculerQuantiteTicket);

        document.getElementById('statut-scan').innerText = `🧠 Génération des noms vocaux...`;

        // ÉTAPE 2 : UN SEUL appel Gemini pour TOUS les nom_alexa
        const produitsAvecAlias = articles.filter(a => !a.nom_alexa || a.nom_alexa.trim() === "");

        if (produitsAvecAlias.length > 0) {
            try {
                const promptAliases = `Pour chaque produit de cette liste, génère un nom court (2-3 mots maximum) naturel et prononçable à voix haute pour Alexa.
Supprime : marques, poids, codes, adjectifs marketing.
Garde : l'essentiel du nom en minuscules.

Exemples :
"CORDON BLEU DINDE 2X100G" → "cordon bleu"
"YAOURT BRASSE NATURE 0% MG 4X125G" → "yaourt nature"
"PETIT BEURRE CHOCOLAT LU 200G" → "petit beurre chocolat"
"PAPIER TOILETTE 12 ROULEAUX" → "papier toilette"
"LESSIVE LIQUIDE ARIEL 2L" → "lessive"

Réponds UNIQUEMENT en JSON valide, sans markdown, sans backticks :
{"NOM_EXACT_DU_PRODUIT": "alias_court", ...}

Produits à traiter :
${produitsAvecAlias.map(a => `"${a.nom}"`).join('\n')}`;

                const aliasesRaw = await appelGemini(promptAliases);

                const aliasesPropre = aliasesRaw
                    .replace(/```json\n?/g, '')
                    .replace(/```\n?/g, '')
                    .trim();

                const aliases = JSON.parse(aliasesPropre);

                articles.forEach(a => {
                    if (!a.nom_alexa || a.nom_alexa.trim() === "") {
                        a.nom_alexa = aliases[a.nom] ||
                                      aliases[a.nom.toUpperCase()] ||
                                      a.nom.split(' ').slice(0, 2).join(' ').toLowerCase();
                    }
                });

            } catch(e) {
                console.error("Erreur génération aliases groupée :", e);
                articles.forEach(a => {
                    if (!a.nom_alexa) {
                        a.nom_alexa = a.nom.split(' ').slice(0, 2).join(' ').toLowerCase();
                    }
                });
            }
        }

        // ÉTAPE 3 : Vérification des packs et doublons AVANT insertion
        document.getElementById('statut-scan').innerText = `🔍 Vérification des quantités...`;

        await preparerVerificationPacks(articles);

    } catch(e) {
        console.error("Erreur traiterRetourGemini :", e);
        document.getElementById('statut-scan').innerText = "❌ Erreur de traitement : " + e.message;
    }
}

// ============================================================
// 12. SAUVER RECETTE
// ============================================================
async function sauverRecetteDirect(i) {
    if (!utilisateurActuel) { afficherToast("Session expirée !"); return; }
    const r = recettesTemporaires[i];
    if (!r) return;

    const { error } = await monSupabase.from('recettes_sauvees').insert([{
        titre: r.titre,
        contenu: r.contenu,
        proprietaire: utilisateurActuel
    }]);

    if (error) {
        afficherToast("❌ Erreur de sauvegarde");
        return;
    }

    afficherToast("✅ Recette sauvée dans le Grimoire !");
    await chargerGrimoire();

    document.getElementById('zone-recette').style.display = "none";
    document.getElementById('zone-recette').innerHTML = "";
    document.getElementById('recette-zone').innerHTML = "";
}
