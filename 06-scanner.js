// Bip sonore de confirmation
function jouerBip() {
    try {
        const ctx = window.audioContext;
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 1200;
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
    } catch(e) {
        console.error('Erreur bip:', e);
    }
}

// Petite fenêtre de choix. Renvoie la valeur choisie, ou null si on annule.
// options : [{ libelle, detail, valeur, principal }]
function choisirDansListe(titre, sousTitre, options) {
    return new Promise(function(resoudre) {
        const fond = document.createElement('div');
        fond.className = 'fenetre-attente-scan';
        fond.style.cssText = 'position:fixed; inset:0; z-index:10050; background:rgba(45,55,72,0.92); '
            + 'display:flex; align-items:center; justify-content:center; padding:18px; font-family:"Segoe UI",sans-serif;';

        const boite = document.createElement('div');
        boite.style.cssText = 'background:#fff; border-radius:16px; padding:22px 20px; max-width:420px; width:100%; '
            + 'text-align:center; box-shadow:0 12px 40px rgba(0,0,0,0.3); max-height:90vh; overflow-y:auto;';

        const t = document.createElement('div');
        t.style.cssText = 'font-size:14px; color:#718096; margin-bottom:8px;';
        t.textContent = titre;
        boite.appendChild(t);

        if (sousTitre) {
            const st = document.createElement('div');
            st.style.cssText = 'font-size:20px; font-weight:700; color:#2d3748; line-height:1.3; margin-bottom:16px; word-break:break-word;';
            st.textContent = sousTitre;
            boite.appendChild(st);
        }

        function fermer(valeur) {
            if (fond.parentNode) fond.parentNode.removeChild(fond);
            resoudre(valeur);
        }

        options.forEach(function(o) {
            const b = document.createElement('button');
            b.style.cssText = 'width:100%; padding:15px; border-radius:14px; font-family:inherit; cursor:pointer; '
                + 'margin-bottom:10px; font-size:15px; font-weight:700; '
                + (o.principal
                    ? 'border:none; background:#38a169; color:#fff;'
                    : 'border:2px solid #cbd5e0; background:#fff; color:#2d3748;');
            b.textContent = o.libelle;
            if (o.detail) {
                const d = document.createElement('div');
                d.style.cssText = 'font-size:12px; font-weight:400; opacity:0.8; margin-top:3px;';
                d.textContent = o.detail;
                b.appendChild(d);
            }
            b.onclick = function() { fermer(o.valeur); };
            boite.appendChild(b);
        });

        const annuler = document.createElement('button');
        annuler.style.cssText = 'width:100%; padding:12px; border:none; border-radius:14px; background:#edf2f7; '
            + 'color:#4a5568; font-size:14px; font-family:inherit; cursor:pointer;';
        annuler.textContent = '🔄 Annuler et rescanner';
        annuler.onclick = function() { fermer(null); };
        boite.appendChild(annuler);

        fond.appendChild(boite);
        document.body.appendChild(fond);
    });
}

async function traiterEANContinu(ean) {
    const statut = document.getElementById('statut-scanner');
    const enAttente = function(texte) {
        derniersEAN = derniersEAN.filter(function(e) { return e !== ean; });
        statut.innerText = texte || '🔍 En attente d\'un code-barres...';
    };

    statut.innerText = '🔍 Recherche du produit...';
    eanPoubelleEnCours = ean;

    try {
        // ── 1. Ce code-barres est-il dans ton stock ? ──
        const { data: produits, error } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, emplacement')
            .eq('proprietaire', utilisateurActuel)
            [methodeEan(ean)]('ean', valeurEan(ean))
            .neq('etat', 'Vide');
        if (error) throw new Error(error.message);

        const connus = produits || [];
        const enStock = connus.filter(function(x) { return (parseInt(x.quantite) || 0) > 0; });

        if (enStock.length === 1) {
            ouvrirModaleQuantite(enStock[0]);
            return;
        }

        // Le même produit rangé à plusieurs endroits : c'est toi qui dis lequel
        if (enStock.length > 1) {
            const choisi = await choisirDansListe('Ce produit est rangé à plusieurs endroits', 'Lequel sors-tu ?',
                enStock.map(function(x) {
                    return { libelle: x.nom, detail: (x.emplacement || '') + ' — en stock : ' + x.quantite, valeur: x };
                }));
            if (choisi) ouvrirModaleQuantite(choisi); else enAttente();
            return;
        }

        // Reconnu, mais à 0 : c'est peut-être une erreur d'association, tu peux corriger
        if (connus.length > 0) {
            statut.innerText = '👆 À toi de valider';
            const reponse = await choisirDansListe(
                'Ce code-barres correspond à ce produit, qui est à 0 dans ton stock :',
                connus[0].nom,
                [
                    { libelle: '✏️ Ce n\'est pas ce produit', detail: 'Choisir le bon dans ton stock', valeur: 'non', principal: true },
                    { libelle: '✅ C\'est bien lui', detail: 'Rien à retirer, il est déjà à 0', valeur: 'oui' }
                ]);

            if (reponse === 'non') {
                await decollerEan(connus.map(function(x) { return x.id; }), ean);
                statut.innerText = '✏️ Choisis le bon produit';
                await ouvrirAssociation(ean, null, 'poubelle');
            } else {
                enAttente();
            }
            return;
        }

        // Code du magasin jamais vu : inutile de chercher ailleurs, tu désignes le produit
        if (codeMagasin(ean)) {
            statut.innerText = '🏷️ Étiquette du magasin — choisis le produit';
            await ouvrirAssociation(ean, null, 'poubelle');
            return;
        }

        // ── 2. Code inconnu chez toi : le Worker propose, sans rien écrire ──
        statut.innerText = '🌐 Identification...';

        const response = await fetch('https://mon-assistant-cuisine.laurent235.workers.dev/identifier', {
            method: 'POST',
            headers: await entetesIA(),
            body: JSON.stringify({ ean: ean, enregistrer: false })
        });
        const data = await response.json();

        if (data.error) {
            enAttente('❌ ' + (data.error.message || data.error));
            return;
        }

        // ── 3. Il pense avoir reconnu un produit de ton stock : tu confirmes ──
        if (data.success && data.id) {
            const { data: produit } = await monSupabase
                .from('inventaire2')
                .select('id, nom, quantite, emplacement')
                .eq('id', data.id)
                .eq('proprietaire', utilisateurActuel)
                .maybeSingle();

            if (produit) {
                statut.innerText = '👆 À toi de valider';
                const reponse = await choisirDansListe('C\'est bien ce produit ?', produit.nom, [
                    { libelle: '✅ Oui, c\'est ça', valeur: 'oui', principal: true },
                    { libelle: '✏️ Non, choisir le bon produit', valeur: 'non' }
                ]);

                if (reponse === null) { enAttente(); return; }

                if (reponse === 'oui') {
                    // Maintenant seulement, on retient ce code-barres pour ce produit
                    await modifierStockVerifie(produit.id, { ean: ean });
                    ouvrirModaleQuantite(produit);
                    return;
                }

                // « Non » : on décolle le code si l'ancien Worker l'avait déjà collé
                await monSupabase.from('inventaire2').update({ ean: null })
                    .eq('id', produit.id)[methodeEan(ean)]('ean', valeurEan(ean)).eq('proprietaire', utilisateurActuel);
                statut.innerText = '✏️ Choisis le bon produit';
                await ouvrirAssociation(ean, null, 'poubelle');
                return;
            }
        }

        // ── 4. Pas trouvé : tu le désignes dans ton stock ──
        statut.innerText = '❓ Produit à identifier';
        await ouvrirAssociation(ean, data.nomDetecte || null, 'poubelle');

    } catch (err) {
        console.error('Erreur:', err);
        enAttente('❌ Erreur de connexion — rescanne');
    }
}

// Retire un code-barres des produits qui le portaient à tort,
// sinon la même erreur reviendrait à chaque scan.
async function decollerEan(ids, ean) {
    if (!ids || !ids.length || !ean) return;
    await monSupabase.from('inventaire2')
        .update({ ean: null })
        .in('id', ids)
        [methodeEan(ean)]('ean', valeurEan(ean))
        .eq('proprietaire', utilisateurActuel);
}

// Bouton « Ce n'est pas ce produit » de la fenêtre de retrait
async function mauvaisProduitPoubelle() {
    const produit = produitARetirer;
    const ean = eanPoubelleEnCours;

    document.getElementById('modal-quantite').style.display = 'none';
    produitARetirer = null;

    if (!ean) { annulerQuantiteRetrait(); return; }

    // On décolle le code-barres du mauvais produit, sinon l'erreur reviendrait à chaque scan
    if (produit) {
        await monSupabase.from('inventaire2').update({ ean: null })
            .eq('id', produit.id)[methodeEan(ean)]('ean', valeurEan(ean)).eq('proprietaire', utilisateurActuel);
    }
    const statut = document.getElementById('statut-scanner');
    if (statut) statut.innerText = '✏️ Choisis le bon produit';
    await ouvrirAssociation(ean, null, 'poubelle');
}

// ============================================================
// CODES-BARRES DU MAGASIN (produits frais emballés sur place)
// Ils commencent par 2 (ou 02). Deux particularités :
//  - ils ne sont pas uniques : le même numéro désigne autre chose dans un autre magasin,
//    donc Open Food Facts n'a rien de fiable à en dire ;
//  - ils contiennent le prix ou le poids : deux barquettes du même produit ont deux codes.
// On ne compare donc que le DÉBUT du code (l'article), et seulement dans ton stock.
// ============================================================
function codeMagasin(ean) {
    ean = String(ean || '');
    if (ean.length === 13) return ean[0] === '2' || ean.indexOf('02') === 0;
    if (ean.length === 8) return ean[0] === '2';
    return false;
}
function racineCodeMagasin(ean) {
    return String(ean).length === 13 ? String(ean).slice(0, 7) : String(ean);
}
// Pour chercher un code-barres dans le stock : égalité stricte pour un vrai code,
// « commence par » pour un code de magasin.
function methodeEan(ean) { return codeMagasin(ean) && String(ean).length === 13 ? 'like' : 'eq'; }
function valeurEan(ean)  { return methodeEan(ean) === 'like' ? racineCodeMagasin(ean) + '%' : ean; }

function eanValide(code) {
    if (!/^\d+$/.test(code)) return false;
    if (code.length === 12) code = '0' + code;
    if (code.length !== 8 && code.length !== 13) return false;

    const chiffres = code.split('').map(Number);
    const cle = chiffres.pop();
    let somme = 0;

    if (code.length === 13) {
        chiffres.forEach(function(d, i) { somme += d * (i % 2 === 0 ? 1 : 3); });
    } else {
        chiffres.forEach(function(d, i) { somme += d * (i % 2 === 0 ? 3 : 1); });
    }
    return cle === (10 - (somme % 10)) % 10;
}


// La fenetre de validation. Renvoie true si tu confirmes.
function demanderConfirmation(libelle, ean) {
    return new Promise(function(resoudre) {
        const fond = document.createElement('div');
        fond.className = 'fenetre-attente-scan';
        fond.style.cssText =
            'position:fixed; inset:0; z-index:10050;' +
            'background:rgba(45,55,72,0.88);' +
            'display:flex; align-items:center; justify-content:center;' +
            'padding:20px; font-family:"Segoe UI",sans-serif;';

        const boite = document.createElement('div');
        boite.style.cssText =
            'background:#fff; border-radius:15px; padding:26px 22px;' +
            'max-width:420px; width:100%; text-align:center;' +
            'box-shadow:0 12px 40px rgba(0,0,0,0.3);';

        const titre = document.createElement('div');
        titre.style.cssText = 'font-size:14px; color:#718096; margin-bottom:10px;';
        titre.innerText = 'C\'est bien ce produit ?';

        const nom = document.createElement('div');
        nom.style.cssText =
            'font-size:21px; font-weight:700; color:#2d3748;' +
            'line-height:1.3; margin-bottom:8px; word-break:break-word;';
        nom.innerText = libelle;

        const code = document.createElement('div');
        code.style.cssText = 'font-size:12px; color:#a0aec0; margin-bottom:22px;';
        code.innerText = ean || '';

        const oui = document.createElement('button');
        oui.style.cssText =
            'width:100%; padding:16px; border:none; border-radius:15px;' +
            'background:#38a169; color:#fff; font-size:17px; font-weight:700;' +
            'font-family:inherit; cursor:pointer; margin-bottom:10px;';
        oui.innerText = '✅ OUI, C\'EST LUI';

        const non = document.createElement('button');
        non.style.cssText =
            'width:100%; padding:14px; border:2px solid #e53e3e; border-radius:15px;' +
            'background:#fff; color:#e53e3e; font-size:15px; font-weight:600;' +
            'font-family:inherit; cursor:pointer;';
        non.innerText = '✏️ NON, CE N\'EST PAS CE PRODUIT';

        function fermer(reponse) {
            if (fond.parentNode) document.body.removeChild(fond);
            resoudre(reponse);
        }
        oui.onclick = function() { fermer(true); };
        non.onclick = function() { fermer(false); };

        boite.appendChild(titre);
        boite.appendChild(nom);
        boite.appendChild(code);
        boite.appendChild(oui);
        boite.appendChild(non);
        fond.appendChild(boite);
        document.body.appendChild(fond);
    });
}


// Valider, puis ranger, puis passer a la date.
// Si tu refuses, on relance la camera sans rien modifier.
async function confirmerEtRanger(libelle, ean) {
    const accepte = await demanderConfirmation(libelle, ean);
    const statut = document.getElementById('statut-dates');

    if (!accepte) {
        // Mauvais produit : on décolle le code et tu choisis le bon
        const mauvais = produitEnCours;
        produitEnCours = null;
        if (mauvais && mauvais.id) await decollerEan([mauvais.id], ean);
        if (statut) statut.innerText = '✏️ Choisis le bon produit';
        await ouvrirAssociation(ean, null, 'dates');
        return false;
    }

    // Validé : on retient le code-barres pour ce produit (s'il ne l'avait pas encore)
    if (produitEnCours && produitEnCours.id && produitEnCours.ean !== ean) {
        await monSupabase.from('inventaire2').update({ ean: ean })
            .eq('id', produitEnCours.id).eq('proprietaire', utilisateurActuel);
        produitEnCours.ean = ean;
    }

    await rangerUnExemplaire(produitEnCours);
    if (statut) statut.innerText = '✅ ' + libelle + ' (×' + produitEnCours.quantite + ')';
    await passerEtapeDate();
    return true;
}
// ============================================================
// ÉTAPE 1 : SCAN CODE-BARRES
// ============================================================
const LECTURES_REQUISES = 2;

async function demarrerScanCodeBarre() {
    etapeActuelle = 'codebarre';

    document.getElementById('titre-etape').innerText = '1️⃣ SCANNE LE CODE-BARRES';
    document.getElementById('soustitre-etape').innerText = 'Identifie d\'abord le produit';
    document.getElementById('zone-codebarre').style.display = 'block';
    document.getElementById('zone-date').style.display = 'none';

    const statut = document.getElementById('statut-dates');
    statut.innerText = '🔍 En attente d\'un code-barres...';

    // Remis à zéro à chaque démarrage : les lectures d'un produit
    // précédent ne doivent pas compter pour le suivant.
    const lectures = {};
    let verrou = false;

    try {
        scannerDates = new Html5Qrcode("video-dates");

        await scannerDates.start(
            { facingMode: "environment" },
            { fps: 15, qrbox: { width: 300, height: 200 }, aspectRatio: 1.5 },
            async (ean) => {
                if (etapeActuelle !== 'codebarre' || verrou) return;

                // Garde-fou 1 : la clé de contrôle
                if (!eanValide(ean)) {
                    statut.innerText = '🔍 Lecture incertaine, maintiens le code...';
                    return;
                }

                // Garde-fou 2 : deux lectures identiques
                lectures[ean] = (lectures[ean] || 0) + 1;
                if (lectures[ean] < LECTURES_REQUISES) {
                    statut.innerText = '🔍 Lecture ' + lectures[ean] + '/' + LECTURES_REQUISES + '...';
                    return;
                }

                verrou = true;

                if (navigator.vibrate) navigator.vibrate(150);
                jouerBip();
                statut.innerText = '🔍 Recherche du produit...';

                await scannerDates.stop();
                scannerDates = null;

                await identifierProduitParEAN(ean);
            },
            (error) => {}
        );

    } catch (err) {
        console.error('Erreur:', err);
        document.getElementById('statut-dates').innerText = `❌ ${err.message}`;
    }
}

async function rangerUnExemplaire(produit) {
    if (!produit || !produit.id || !utilisateurActuel) return;

    try {
        // On relit la quantité en base : celle de produitEnCours
        // peut dater, surtout après une remise à zéro.
        const { data: actuel } = await monSupabase
            .from('inventaire2')
            .select('quantite')
            .eq('id', produit.id)
            .maybeSingle();

        const nouvelle = (parseInt(actuel && actuel.quantite) || 0) + 1;

        const { error } = await monSupabase
            .from('inventaire2')
            .update({ quantite: nouvelle, etat: 'Plein', est_termine: false })
            .eq('id', produit.id)
            .eq('proprietaire', utilisateurActuel);

        if (error) throw new Error(error.message);

        produit.quantite = nouvelle;
        console.log('📥 ' + produit.nom + ' → ' + nouvelle);

    } catch (e) {
        console.error('Rangement :', e.message);
        if (typeof afficherToast === 'function') {
            afficherToast('⚠️ Quantité non mise à jour');
        }
    }
}

// ============================================================
// IDENTIFIER LE PRODUIT PAR EAN
// ============================================================
async function identifierProduitParEAN(ean) {
    const statut = document.getElementById('statut-dates');
    console.log('🔍 EAN scanné:', ean);
 
    try {
        // 1. Chercher d'abord dans Supabase par EAN (rapide)
        const { data: produits } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, date_peremption, ean')
            .eq('proprietaire', utilisateurActuel)
            [methodeEan(ean)]('ean', valeurEan(ean))
            .neq('etat', 'Vide');
 
      if (produits?.length > 0) {
            produitEnCours = produits[0];
            await confirmerEtRanger(produitEnCours.nom, ean);
            return;
        }
 
        // Code du magasin jamais vu : tu désignes le produit dans ton stock
        if (codeMagasin(ean)) {
            statut.innerText = '🏷️ Étiquette du magasin — choisis le produit';
            await ouvrirAssociation(ean, null, 'dates');
            return;
        }

        // 2. EAN inconnu → passer par le Worker (Open Food Facts + Gemini)
        statut.innerText = '🌐 Recherche du produit...';
 
        const response = await fetch('https://mon-assistant-cuisine.laurent235.workers.dev/identifier', {
            method: 'POST',
            headers: await entetesIA(),
            body: JSON.stringify({ ean: ean, enregistrer: false })
        });
 
        const data = await response.json();
        console.log('📦 Réponse Worker:', data);
 if (data.success && data.produit) {
            produitEnCours = { id: data.id, nom: data.produit, ean: ean };
            
            ajouterHistoriqueDate(`🔗 EAN lié à ${data.produit}`, '#3182ce');
            await confirmerEtRanger(data.produit, ean);
        } else {
            const msg = data.nomDetecte
                ? `⚠️ "${data.nomDetecte}" pas dans votre stock`
                : `⚠️ Produit inconnu (${ean})`;
            statut.innerText = msg;
            ajouterHistoriqueDate(msg, '#f6ad55');
            setTimeout(() => demarrerScanCodeBarre(), 2500);
        }
 
    } catch (err) {
        console.error('Erreur identification:', err);
        statut.innerText = '❌ Erreur de connexion';
        setTimeout(() => demarrerScanCodeBarre(), 2000);
    }
}
 

// ============================================================
// ÉTAPE 2 : PHOTO DE LA DATE
// ============================================================
async function passerEtapeDate() {
    etapeActuelle = 'date';
    if (produitEnCours && produitEnCours.id) {
        enregistrerAchatConsommable(produitEnCours.id);
    }

    document.getElementById('titre-etape').innerText = '2️⃣ PHOTOGRAPHIE LA DATE';
    document.getElementById('soustitre-etape').innerText = 'Tourne l\'emballage vers la date';
    document.getElementById('zone-codebarre').style.display = 'none';
    document.getElementById('zone-date').style.display = 'block';
    document.getElementById('produit-detecte').innerText = produitEnCours.nom;

    try {
        streamPhotoDate = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }
        });
        const video = document.getElementById('video-photo-date');
        video.srcObject = streamPhotoDate;
        await video.play();

        document.getElementById('statut-dates').innerText = '📸 Cadre la date de péremption';

    } catch (err) {
        console.error('Erreur caméra:', err);
        document.getElementById('statut-dates').innerText = '❌ Erreur caméra';
    }
}

// ============================================================
// PRENDRE LA PHOTO ET LIRE LA DATE
// ============================================================
async function prendrePhotoDate() {
    const statut = document.getElementById('statut-dates');
    const video = document.getElementById('video-photo-date');

    if (!video || !streamPhotoDate) return;

    statut.innerText = '🧠 Lecture de la date...';

    try {
        // Capturer l'image
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);

        const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

        // Envoyer à Gemini Vision
        const payload = {
            contents: [{
                parts: [
                    {
                        text: `Analyse cette photo d'un emballage alimentaire.

MISSION : Trouve la DATE DE PÉREMPTION (DLC, DDM, "à consommer avant", "best before").

Formats possibles : JJ/MM/AAAA, JJ.MM.AAAA, JJ-MM-AA, MM/AAAA, "15 AOU 2026"

Réponds UNIQUEMENT en JSON sans markdown :
{
  "date": "2026-08-25",
  "date_lue": "25/08/2026",
  "confiance": 0.95
}

Si aucune date lisible :
{
  "date": null,
  "date_lue": null,
  "confiance": 0
}

IMPORTANT : Le champ "date" doit être au format AAAA-MM-JJ.
Si seul mois/année visible, prends le dernier jour du mois.`
                    },
                    { inline_data: { mime_type: "image/jpeg", data: base64 } }
                ]
            }],
            generationConfig: { temperature: 0.1 }
        };

        const reponse = await appelGemini(payload);
        const propre = reponse.replace(/```json/g, '').replace(/```/g, '').trim();
        const jsonStr = propre.substring(propre.indexOf('{'), propre.lastIndexOf('}') + 1);
        const resultat = JSON.parse(jsonStr);

        if (resultat.date && resultat.confiance > 0.5) {
            // Enregistrer la date
            await enregistrerDatePeremption(produitEnCours.id, resultat.date);

            compteurDates++;
            document.getElementById('compteur-dates').innerText = compteurDates;
            statut.innerText = `✅ ${resultat.date_lue}`;
            ajouterHistoriqueDate(`✅ ${produitEnCours.nom} → ${resultat.date_lue}`, '#48bb78');

            if (navigator.vibrate) navigator.vibrate(200);
            jouerBip();

            // Produit suivant
            arreterCameraPhoto();
            setTimeout(() => demarrerScanCodeBarre(), 1500);

        } else {
            statut.innerText = '⚠️ Date non lisible — réessaie';
        }

    } catch (err) {
        console.error('Erreur lecture date:', err);
        statut.innerText = '❌ Erreur de lecture';
    }
}

// ============================================================
// ENREGISTRER LA DATE — garde la plus proche
// ============================================================
async function enregistrerDatePeremption(id, nouvelleDate) {
    try {
        // Récupérer la date actuelle
        const { data: produit } = await monSupabase
            .from('inventaire2')
            .select('date_peremption')
            .eq('id', id)
            .maybeSingle();

        let dateAEnregistrer = nouvelleDate;

        // Si une date existe déjà, garder la plus proche
        if (produit?.date_peremption) {
            const dateExistante = new Date(produit.date_peremption);
            const dateNouvelle = new Date(nouvelleDate);
            if (dateExistante < dateNouvelle) {
                dateAEnregistrer = produit.date_peremption;
            }
        }

        await monSupabase
            .from('inventaire2')
            .update({ date_peremption: dateAEnregistrer })
            .eq('id', id)
            .eq('proprietaire', utilisateurActuel);

    } catch (err) {
        console.error('Erreur enregistrement date:', err);
    }
}

// ============================================================
// PASSER CE PRODUIT
// ============================================================
function passerDate() {
    arreterCameraPhoto();
    demarrerScanCodeBarre();
}

// ============================================================
// ARRÊTER LA CAMÉRA PHOTO
// ============================================================
function arreterCameraPhoto() {
    if (streamPhotoDate) {
        streamPhotoDate.getTracks().forEach(t => t.stop());
        streamPhotoDate = null;
    }
}

// ============================================================
// FERMER LE MODE
// ============================================================
async function fermerScannerDates() {
    desactiverWakeLock();
    document.getElementById('modal-dates').style.display = 'none';

    if (scannerDates) {
        try { await scannerDates.stop(); } catch(e) {}
        scannerDates = null;
    }
    arreterCameraPhoto();

    if (compteurDates > 0) {
        afficherToast(`✅ ${compteurDates} date(s) enregistrée(s) !`);
        await chargerTout();
    }
}

// ============================================================
// HISTORIQUE VISUEL
// ============================================================
function ajouterHistoriqueDate(message, couleur) {
    const historique = document.getElementById('historique-dates');
    historique.innerHTML = `
        <div style="background:#2d3748; color:${couleur}; padding:8px 12px; border-radius:8px; margin-bottom:5px; font-size:12px; text-align:left;">
            ${echapper(message)}
        </div>` + historique.innerHTML;
}


let scannerInventaire = null;
let compteurInventaire = 0;
let emplacementInventaire = 'FRIGO';
let derniersEANInventaire = [];
let scanInventairePause = false;

const LABELS_EMPLACEMENT = {
    'FRIGO': '🥦 FRIGO',
    'CONGELATEUR': '❄️ CONGÉLATEUR',
    'PLACARD': '🍝 PLACARD',
    'ANIMAUX': '🐾 ANIMAUX',
    'SALLE_DE_BAIN': '🚿 SALLE DE BAIN',
    'AUTRES': '📦 AUTRES'
};

// ============================================================
// OUVRIR LE MODE INVENTAIRE
// ============================================================
async function ouvrirModeInventaire() {
    if (!utilisateurActuel) {
        utilisateurActuel = localStorage.getItem('monFrigo_User');
    }
    if (!utilisateurActuel) {
        afficherToast('❌ Connecte-toi d\'abord !');
        return;
    }

    const modal = document.getElementById('modal-inventaire');
    modal.style.display = 'flex';

    // Afficher l'étape choix emplacement
    document.getElementById('etape-emplacement').style.display = 'block';
    document.getElementById('etape-scan-inventaire').style.display = 'none';

    compteurInventaire = 0;
    derniersEANInventaire = [];
    document.getElementById('compteur-inventaire').innerText = '0';
    document.getElementById('historique-inventaire').innerHTML = '';

    // Activer l'audio
    if (!window.audioContext) {
        window.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (window.audioContext.state === 'suspended') {
        await window.audioContext.resume();
    }
}

// ============================================================
// CHOISIR L'EMPLACEMENT ET DÉMARRER LE SCAN
// ============================================================
async function choisirEmplacementInventaire(emplacement) {
    emplacementInventaire = emplacement;

    document.getElementById('etape-emplacement').style.display = 'none';
    document.getElementById('etape-scan-inventaire').style.display = 'block';
    document.getElementById('emplacement-actuel').innerText = '→ ' + LABELS_EMPLACEMENT[emplacement];

    await demarrerScanInventaire();
}

// ============================================================
// CHANGER D'EMPLACEMENT EN COURS DE ROUTE
// ============================================================
async function changerEmplacementInventaire() {
    if (scannerInventaire) {
        try { await scannerInventaire.stop(); } catch(e) {}
        scannerInventaire = null;
    }
    document.getElementById('etape-emplacement').style.display = 'block';
    document.getElementById('etape-scan-inventaire').style.display = 'none';
}

// ============================================================
// DÉMARRER LE SCAN
// ============================================================
async function demarrerScanInventaire() {
    const statut = document.getElementById('statut-inventaire');
    statut.innerText = '📷 Démarrage de la caméra...';
    scanInventairePause = false;
    lecturesInventaire = {};

    try {
        scannerInventaire = new Html5Qrcode("video-inventaire");

        await scannerInventaire.start(
            { facingMode: "environment" },
            { fps: 15, qrbox: { width: 300, height: 200 }, aspectRatio: 1.5 },
            async (ean) => {
                if (scanInventairePause || fenetreInventaireOuverte()) return;
                if (derniersEANInventaire.includes(ean)) return;

                // Garde-fou 1 : la clé de contrôle du code-barres
                if (!eanValide(ean)) {
                    statut.innerText = '🔍 Lecture incertaine, maintiens le code...';
                    return;
                }

                // Garde-fou 2 : deux lectures identiques avant d'y croire
                lecturesInventaire[ean] = (lecturesInventaire[ean] || 0) + 1;
                if (lecturesInventaire[ean] < LECTURES_REQUISES) return;
                lecturesInventaire = {};

                scanInventairePause = true;
                derniersEANInventaire.push(ean);
                setTimeout(() => {
                    derniersEANInventaire = derniersEANInventaire.filter(e => e !== ean);
                }, 3000);

                if (navigator.vibrate) navigator.vibrate(150);
                jouerBip();

                await ajouterProduitInventaire(ean);

                setTimeout(() => { scanInventairePause = false; }, 800);
            },
            (error) => {}
        );

        statut.innerText = '🔍 Scanne un produit...';

    } catch (err) {
        console.error('Erreur:', err);
        statut.innerText = `❌ ${err.message}`;
    }
}


// ============================================================
// FERMER LE MODE
// ============================================================
async function fermerModeInventaire() {
    document.getElementById('modal-inventaire').style.display = 'none';

    if (scannerInventaire) {
        try { await scannerInventaire.stop(); } catch(e) {}
        scannerInventaire = null;
    }

    if (compteurInventaire > 0) {
        afficherToast(`✅ ${compteurInventaire} produit(s) ajouté(s) !`);
        classerEnArrierePlan();
        await chargerTout();
    }
}

// ============================================================
// HISTORIQUE VISUEL
// ============================================================
function ajouterHistoriqueInventaire(message, couleur) {
    const historique = document.getElementById('historique-inventaire');
    historique.innerHTML = `
        <div style="background:#2d3748; color:${couleur}; padding:8px 12px; border-radius:8px; margin-bottom:5px; font-size:12px; text-align:left;">
            ${echapper(message)}
        </div>` + historique.innerHTML;
}
let eanEnAttente = null;

// ============================================================
// OUVRIR LA SAISIE MANUELLE
// ============================================================
function ouvrirSaisieManuelle(ean) {
    eanEnAttente = ean;
    document.getElementById('ean-inconnu').innerText = `EAN : ${ean}`;
    document.getElementById('input-nom-manuel').value = '';
    document.getElementById('input-qte-manuel').value = '1';
    document.getElementById('modal-saisie-manuelle').style.display = 'flex';

    // Focus sur le champ après un court délai
    setTimeout(() => {
        document.getElementById('input-nom-manuel').focus();
    }, 300);
}

// ============================================================
// VALIDER LA SAISIE
// ============================================================
async function validerSaisieManuelle() {
    const nom = document.getElementById('input-nom-manuel').value.trim();
    const qte = parseInt(document.getElementById('input-qte-manuel').value) || 1;

    if (!nom) {
        afficherToast('⚠️ Entre un nom de produit');
        return;
    }

    document.getElementById('modal-saisie-manuelle').style.display = 'none';

    const statut = document.getElementById('statut-inventaire');
    if (statut) statut.innerText = '💾 Ajout du produit...';

    try {
        // Générer le nom Alexa
        let nomAlexa = nom.toLowerCase();
        try {
            const reponseIA = await appelGemini(
                `En 2-3 mots max, nom simplifié prononçable pour Alexa.
Exemples: "Papier toilette 12 rouleaux" → "papier toilette", "Lessive Ariel 2L" → "lessive"
Produit: "${nom}"
Réponds UNIQUEMENT le nom simplifié en minuscules, sans ponctuation.`
            );
            if (reponseIA) nomAlexa = reponseIA.trim().toLowerCase();
        } catch(e) {
            nomAlexa = nom.split(' ').slice(0, 2).join(' ').toLowerCase();
        }

        // Insérer dans Supabase
        const { error } = await monSupabase
            .from('inventaire2')
            .insert([{
                nom: nom,
                nom_alexa: nomAlexa,
                ean: eanEnAttente,
                quantite: qte,
                emplacement: emplacementInventaire || 'PLACARD',
                etat: 'Plein',
                proprietaire: utilisateurActuel
            }]);

        if (error) throw error;

        compteurInventaire++;
        document.getElementById('compteur-inventaire').innerText = compteurInventaire;
        if (statut) statut.innerText = `🆕 ${nom} ajouté !`;
        ajouterHistoriqueInventaire(`🆕 ${nom} (saisie manuelle)`, '#805ad5');
        classerEnArrierePlan();

        if (navigator.vibrate) navigator.vibrate(200);
        jouerBip();

    } catch (err) {
        console.error('Erreur saisie manuelle:', err);
        if (statut) statut.innerText = '❌ Erreur d\'ajout';
        afficherToast('❌ Erreur : ' + err.message);
    }

    eanEnAttente = null;
}

// ============================================================
// ANNULER LA SAISIE
// ============================================================
function annulerSaisieManuelle() {
    document.getElementById('modal-saisie-manuelle').style.display = 'none';
    eanEnAttente = null;
    const statut = document.getElementById('statut-inventaire');
    if (statut) statut.innerText = '🔍 Scanne un produit...';
}

let lecturesInventaire = {};

// Le scan se met en pause tant qu'une de ces fenêtres attend une réponse
function fenetreInventaireOuverte() {
    if (document.getElementById('fenetre-confirmation-inventaire')) return true;
    if (document.querySelector('.fenetre-attente-scan')) return true;
    return ['modal-association', 'modal-saisie-manuelle', 'modal-etiquette', 'modal-quantite', 'modal-similaires'].some(function(id) {
        const el = document.getElementById(id);
        return el && el.style.display && el.style.display !== 'none';
    });
}

// ============================================================
// LA FENÊTRE DE VALIDATION DU MODE INVENTAIRE
// Rien n'est écrit dans le stock avant ta réponse.
// Renvoie { action: 'oui', nom, quantite } | { action: 'autre' } | { action: 'annuler' }
// ============================================================
function confirmerProduitInventaire(info) {
    return new Promise(function(resoudre) {
        const fond = document.createElement('div');
        fond.id = 'fenetre-confirmation-inventaire';
        fond.style.cssText = 'position:fixed; inset:0; z-index:10050; background:rgba(45,55,72,0.92); '
            + 'display:flex; align-items:center; justify-content:center; padding:18px; '
            + 'font-family:"Segoe UI",sans-serif;';

        const boite = document.createElement('div');
        boite.style.cssText = 'background:#fff; border-radius:16px; padding:22px 20px; max-width:420px; '
            + 'width:100%; text-align:center; box-shadow:0 12px 40px rgba(0,0,0,0.3);';

        const titre = document.createElement('div');
        titre.style.cssText = 'font-size:14px; color:#718096; margin-bottom:10px;';
        titre.textContent = info.nouveau ? '🆕 Nouveau produit — vérifie le nom' : 'C\'est bien ce produit ?';
        boite.appendChild(titre);

        let champNom = null;
        if (info.nouveau) {
            // Un nouveau produit : le nom se corrige directement ici
            champNom = document.createElement('input');
            champNom.type = 'text';
            champNom.value = info.nom || '';
            champNom.style.cssText = 'width:100%; box-sizing:border-box; padding:13px; border:2px solid #cbd5e0; '
                + 'border-radius:12px; font-size:17px; font-weight:700; color:#2d3748; text-align:center;';
            boite.appendChild(champNom);
        } else {
            const nom = document.createElement('div');
            nom.style.cssText = 'font-size:21px; font-weight:700; color:#2d3748; line-height:1.3; word-break:break-word;';
            nom.textContent = info.nom || '';
            boite.appendChild(nom);

            const stock = document.createElement('div');
            stock.style.cssText = 'font-size:13px; color:#38a169; font-weight:600; margin-top:6px;';
            stock.textContent = info.surListe
                ? 'Sur ta liste de courses — il revient en stock'
                : 'Déjà en stock : ' + (parseInt(info.stock) || 0);
            boite.appendChild(stock);
        }

        const code = document.createElement('div');
        code.style.cssText = 'font-size:12px; color:#a0aec0; margin:8px 0 14px 0;';
        code.textContent = (info.ean || '')
            + (info.codeMagasin ? ' · étiquette du magasin, vérifie bien' : '');
        boite.appendChild(code);

        // ── Combien en ajouter ──
        let quantite = 1;
        const ligneQte = document.createElement('div');
        ligneQte.style.cssText = 'display:flex; align-items:center; justify-content:center; gap:14px; margin-bottom:16px;';

        const styleRond = 'width:46px; height:46px; border-radius:12px; border:1px solid #cbd5e0; '
            + 'background:#edf2f7; font-size:22px; font-weight:700; cursor:pointer; font-family:inherit;';
        const moins = document.createElement('button');
        moins.style.cssText = styleRond; moins.textContent = '−';
        const plus = document.createElement('button');
        plus.style.cssText = styleRond; plus.textContent = '+';
        const affQte = document.createElement('div');
        affQte.style.cssText = 'min-width:70px; font-size:15px; color:#4a5568;';

        const oui = document.createElement('button');
        oui.style.cssText = 'width:100%; padding:16px; border:none; border-radius:14px; background:#38a169; '
            + 'color:#fff; font-size:17px; font-weight:700; font-family:inherit; cursor:pointer; margin-bottom:10px;';

        function rafraichir() {
            affQte.innerHTML = '';
            const b = document.createElement('b');
            b.style.cssText = 'font-size:24px; color:#2d3748; display:block;';
            b.textContent = '×' + quantite;
            affQte.appendChild(b);
            affQte.appendChild(document.createTextNode('à ajouter'));
            oui.textContent = '✅ OUI, J\'AJOUTE' + (quantite > 1 ? ' ×' + quantite : '');
        }
        moins.onclick = function() { quantite = Math.max(1, quantite - 1); rafraichir(); };
        plus.onclick  = function() { quantite = Math.min(99, quantite + 1); rafraichir(); };
        rafraichir();

        ligneQte.appendChild(moins); ligneQte.appendChild(affQte); ligneQte.appendChild(plus);
        boite.appendChild(ligneQte);

        const autre = document.createElement('button');
        autre.style.cssText = 'width:100%; padding:14px; border:2px solid #dd6b20; border-radius:14px; background:#fff; '
            + 'color:#dd6b20; font-size:15px; font-weight:600; font-family:inherit; cursor:pointer; margin-bottom:10px;';
        autre.textContent = info.nouveau
            ? '🔗 Je l\'ai déjà en stock — le choisir'
            : '✏️ Non, ce n\'est pas ce produit';

        const annuler = document.createElement('button');
        annuler.style.cssText = 'width:100%; padding:12px; border:none; border-radius:14px; background:#edf2f7; '
            + 'color:#4a5568; font-size:14px; font-family:inherit; cursor:pointer;';
        annuler.textContent = '🔄 Annuler et rescanner';

        function fermer(reponse) {
            if (fond.parentNode) fond.parentNode.removeChild(fond);
            resoudre(reponse);
        }
        oui.onclick = function() {
            const nomFinal = champNom ? champNom.value.trim().replace(/\s+/g, ' ') : info.nom;
            if (champNom && !nomFinal) { champNom.style.borderColor = '#e53e3e'; champNom.focus(); return; }
            fermer({ action: 'oui', nom: nomFinal, quantite: quantite });
        };
        autre.onclick = function() { fermer({ action: 'autre' }); };
        annuler.onclick = function() { fermer({ action: 'annuler' }); };

        boite.appendChild(oui); boite.appendChild(autre); boite.appendChild(annuler);
        fond.appendChild(boite);
        document.body.appendChild(fond);
    });
}

// Le nom court pour Alexa se calcule après coup, sans ralentir le scan
function genererAliasEnArrierePlan(id, nom) {
    if (!id) return;
    appelGemini(
        'En 2-3 mots max, nom simplifié prononçable pour Alexa. Supprime marques, poids, détails.\n'
        + 'Produit: "' + nom + '"\nRéponds UNIQUEMENT le nom simplifié en minuscules, sans ponctuation.'
    ).then(function(r) {
        const alias = (r || '').trim().toLowerCase().slice(0, 60);
        if (!alias) return;
        return monSupabase.from('inventaire2').update({ nom_alexa: alias })
            .eq('id', id).eq('proprietaire', utilisateurActuel);
    }).catch(function() {});
}

async function ajouterProduitInventaire(ean) {
    const statut = document.getElementById('statut-inventaire');
    statut.innerText = '🔍 Identification...';

    const reprendre = function(texte) {
        // Permet de rescanner le même code tout de suite
        derniersEANInventaire = derniersEANInventaire.filter(function(e) { return e !== ean; });
        statut.innerText = texte || '🔍 Scanne un produit...';
    };

    try {
        // ── 1. CE CODE-BARRES EST-IL DÉJÀ CONNU CHEZ TOI ? ──
        // On regarde aussi la liste de courses : un produit racheté revient en stock
        // au lieu de créer une deuxième ligne.
        const { data: connus } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, emplacement, etat, ean')
            .eq('proprietaire', utilisateurActuel)
            [methodeEan(ean)]('ean', valeurEan(ean));

        const lignes = (connus || []).filter(function(x) { return x.etat !== 'Tup'; });
        let produit = lignes.find(function(x) { return (parseInt(x.quantite) || 0) > 0 && x.etat !== 'Vide'; })
                   || lignes[0] || null;
        let nomDetecte = null;

        // Code du magasin jamais vu : inutile de chercher ailleurs, tu désignes le produit
        if (!produit && codeMagasin(ean)) {
            statut.innerText = '🏷️ Étiquette du magasin — choisis ou crée le produit';
            await ouvrirAssociation(ean, null, 'inventaire');
            return;
        }

        // ── 2. SINON : le Worker cherche (Open Food Facts, puis ton stock par le nom) ──
        if (!produit) {
            statut.innerText = '🌐 Recherche du produit...';

            const response = await fetch('https://mon-assistant-cuisine.laurent235.workers.dev/identifier', {
                method: 'POST',
                headers: await entetesIA(),
                // enregistrer:false → il propose, il n'écrit rien tant que tu n'as pas validé
                body: JSON.stringify({ ean: ean, enregistrer: false })
            });
            const data = await response.json();

            if (data.success && data.id) {
                const { data: trouve } = await monSupabase
                    .from('inventaire2')
                    .select('id, nom, quantite, emplacement, etat, ean')
                    .eq('id', data.id)
                    .eq('proprietaire', utilisateurActuel)
                    .maybeSingle();
                produit = trouve || null;
            }
            if (!produit) nomDetecte = data.nomDetecte || null;

            // Rien trouvé nulle part : saisie à la main
            if (!produit && !nomDetecte) {
                statut.innerText = (data.error && data.error.message)
                    ? '❌ ' + data.error.message
                    : '❓ Produit inconnu — saisie manuelle';
                if (!data.error) ouvrirSaisieManuelle(ean);
                return;
            }
        }

        // ── 3. TU VALIDES, TU CORRIGES, OU TU ANNULES ──
        statut.innerText = '👆 À toi de valider';
        const reponse = await confirmerProduitInventaire({
            ean: ean,
            codeMagasin: codeMagasin(ean),
            nouveau: !produit,
            nom: produit ? produit.nom : nomDetecte,
            stock: produit ? produit.quantite : 0,
            surListe: !!produit && (produit.etat === 'Vide' || produit.etat === 'Archive')
        });

        if (reponse.action === 'annuler') {
            reprendre();
            return;
        }

        if (reponse.action === 'autre') {
            // Ce code-barres était collé au mauvais produit : on le décolle,
            // sinon l'erreur reviendrait à chaque scan.
            if (produit) {
                await monSupabase.from('inventaire2')
                    .update({ ean: null })
                    .eq('id', produit.id)
                    [methodeEan(ean)]('ean', valeurEan(ean))
                    .eq('proprietaire', utilisateurActuel);
            }
            statut.innerText = '✏️ Choisis le bon produit';
            await ouvrirAssociation(ean, nomDetecte, 'inventaire');
            return;
        }

        // ── 4. OUI : maintenant seulement, on écrit ──
        const n = reponse.quantite || 1;

        if (produit) {
            const nouvelleQte = (parseInt(produit.quantite) || 0) + n;
            const { error } = await monSupabase
                .from('inventaire2')
                .update({ quantite: nouvelleQte, etat: 'Plein', ean: ean })
                .eq('id', produit.id)
                .eq('proprietaire', utilisateurActuel);
            if (error) throw new Error(error.message);

            statut.innerText = '✅ ' + produit.nom + ' → ' + nouvelleQte;
            ajouterHistoriqueInventaire('➕ ' + produit.nom + ' → ' + nouvelleQte, '#48bb78');
            enregistrerAchatConsommable(produit.id);
        } else {
            const { data: cree, error } = await monSupabase
                .from('inventaire2')
                .insert([{
                    nom: reponse.nom,
                    nom_alexa: reponse.nom.split(' ').slice(0, 2).join(' ').toLowerCase(),
                    ean: ean,
                    quantite: n,
                    emplacement: emplacementInventaire || 'PLACARD',
                    etat: 'Plein',
                    proprietaire: utilisateurActuel
                }])
                .select()
                .maybeSingle();
            if (error) throw new Error(error.message);

            statut.innerText = '🆕 ' + reponse.nom + ' ajouté !';
            ajouterHistoriqueInventaire('🆕 ' + reponse.nom + (n > 1 ? ' ×' + n : ''), '#3182ce');
            genererAliasEnArrierePlan(cree && cree.id, reponse.nom);
            classerEnArrierePlan();
        }

        compteurInventaire += 1;
        document.getElementById('compteur-inventaire').innerText = compteurInventaire;

    } catch (err) {
        console.error('Erreur ajout inventaire:', err);
        reprendre('❌ Erreur : ' + (err.message || 'connexion'));
    }
}

// ============================================================
// BASCULER ENTRE CAMÉRA AVANT ET ARRIÈRE
// ============================================================
async function basculerCamera() {
    cameraAvant = !cameraAvant;

    const statut = document.getElementById('statut-scanner');
    statut.innerText = cameraAvant ? '🤳 Caméra avant...' : '📷 Caméra arrière...';

    // Arrêter le scanner actuel
    if (scannerContinu) {
        try { await scannerContinu.stop(); } catch(e) {}
        scannerContinu = null;
    }

    // Redémarrer avec l'autre caméra
    await demarrerScanCamera();
}

// ============================================================
// DÉMARRER LE SCAN AVEC LA CAMÉRA CHOISIE
// ============================================================
async function demarrerScanCamera() {
    const statut = document.getElementById('statut-scanner');

    try {
        scannerContinu = new Html5Qrcode("video-scanner");

        await scannerContinu.start(
    { facingMode: cameraAvant ? "user" : "environment" },
    { fps: 20 },
    async (ean) => {
                // Tant qu'une fenêtre attend ta réponse, la caméra ne lit plus rien :
                // avant, elle pouvait relire le même paquet et rouvrir la fenêtre par-dessus ton clic.
                if (scanEnPause || fenetreInventaireOuverte()) return;
                if (derniersEAN.includes(ean)) return;

                if (!eanValide(ean)) {
                    statut.innerText = '🔍 Lecture incertaine, maintiens le code...';
                    return;
                }
                lecturesPoubelle[ean] = (lecturesPoubelle[ean] || 0) + 1;
                if (lecturesPoubelle[ean] < LECTURES_REQUISES) return;
                lecturesPoubelle = {};

                scanEnPause = true;
                derniersEAN.push(ean);
                setTimeout(() => {
                    derniersEAN = derniersEAN.filter(e => e !== ean);
                }, 3000);

                statut.innerText = `✅ ${ean}`;
                if (navigator.vibrate) navigator.vibrate(150);
                jouerBip();

                await traiterEANContinu(ean);

                setTimeout(() => { scanEnPause = false; }, 1000);
            },
            (error) => {}
        );

        statut.innerText = '🔍 En attente d\'un code-barres...';

        } catch (err) {
        console.error('Erreur:', err);
        statut.innerText = `❌ ${err.message}`;
    }
}

let wakeLock = null;

async function activerWakeLock() {
    try {
        if ('wakeLock' in navigator) {
            wakeLock = await navigator.wakeLock.request('screen');
            console.log('✅ Écran maintenu allumé');
        }
    } catch (err) {
        console.log('⚠️ Wake Lock:', err.message);
    }
}

async function desactiverWakeLock() {
    try {
        if (wakeLock) {
            await wakeLock.release();
            wakeLock = null;
        }
    } catch (err) {
        console.log('⚠️ Erreur:', err.message);
    }
}
let produitARetirer = null;  
// Modifie une ligne du stock ET vérifie que la base l'a bien fait.
// Sans cette vérification, un échec (réseau, session expirée) passait pour une réussite.
async function modifierStockVerifie(id, champs) {
    const { data, error } = await monSupabase
        .from('inventaire2')
        .update(champs)
        .eq('id', id)
        .eq('proprietaire', utilisateurActuel)
        .select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('aucune ligne modifiée');
}

async function appliquerRetrait(qteARetirer) {
    if (!produitARetirer) return;

    // On prend le produit tout de suite : plus rien ne peut le remplacer pendant l'écriture
    const produit = produitARetirer;
    produitARetirer = null;

    const statut = document.getElementById('statut-scanner');
    const historique = document.getElementById('historique-scans');

    try {
        // La quantité réelle à cet instant (un autre téléphone du foyer a pu la changer)
        const { data: actuel, error: erreurLecture } = await monSupabase
            .from('inventaire2')
            .select('quantite')
            .eq('id', produit.id)
            .eq('proprietaire', utilisateurActuel)
            .maybeSingle();
        if (erreurLecture) throw new Error(erreurLecture.message);

        const qteActuelle = parseInt(actuel ? actuel.quantite : produit.quantite) || 0;
        const nouvelleQte = Math.max(0, qteActuelle - qteARetirer);

        if (nouvelleQte === 0) {
            // Stock épuisé : quantité à zéro, décision courses ensuite
            await modifierStockVerifie(produit.id, { quantite: 0 });

            await enregistrerHistorique(produit, 'vide', qteARetirer, 0);

            // Y a-t-il un autre format du même produit ?
            const ajouterAuxCourses = await verifierAvantCourses(produit);

            if (ajouterAuxCourses) {
                await modifierStockVerifie(produit.id, { etat: 'Vide' });

                const msg = `🛒 ${produit.nom} → liste de courses`;
                statut.innerText = msg;
                historique.innerHTML = `
                    <div style="background:#2d3748; color:#f6ad55; padding:8px 12px; border-radius:8px; margin-bottom:5px; font-size:12px; text-align:left;">
                        ${echapper(msg)}
                    </div>` + historique.innerHTML;
            }

        } else {
            // Il reste du stock : on décrémente simplement
            await modifierStockVerifie(produit.id, { quantite: nouvelleQte });

            await enregistrerHistorique(produit, 'retire', qteARetirer, nouvelleQte);

            const msg = `✅ ${produit.nom} −${qteARetirer} → reste ${nouvelleQte}`;
            statut.innerText = msg;
            historique.innerHTML = `
                <div style="background:#2d3748; color:#48bb78; padding:8px 12px; border-radius:8px; margin-bottom:5px; font-size:12px; text-align:left;">
                    ${echapper(msg)}
                </div>` + historique.innerHTML;
        }

        compteurScans++;
        document.getElementById('compteur-scans').innerText = compteurScans;

        if (navigator.vibrate) navigator.vibrate(200);
        jouerBip();

    } catch (err) {
        console.error('Erreur retrait:', err);
        statut.innerText = '❌ Retrait NON enregistré — rescanne le produit';
        afficherToast('❌ ' + produit.nom + ' : le retrait n\'a pas été enregistré. Rescanne-le.', 5000);
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
}

// ============================================================
// OUVRIR LA MODALE DE QUANTITÉ
// ============================================================
function ouvrirModaleQuantite(produit) {
    produitARetirer = produit;

    document.getElementById('produit-quantite').innerText = produit.nom;
    document.getElementById('stock-actuel').innerText = `En stock : ${produit.quantite}`;
    document.getElementById('btn-tout-retirer').innerText = `🗑️ TOUT (${produit.quantite})`;
    document.getElementById('input-qte-retrait').value = Math.min(2, produit.quantite);
    document.getElementById('input-qte-retrait').max = produit.quantite;

    document.getElementById('modal-quantite').style.display = 'flex';
}

// ============================================================
// VALIDER — quantité fixe
// ============================================================
async function validerQuantiteRetrait(qte) {
    document.getElementById('modal-quantite').style.display = 'none';
    await appliquerRetrait(qte);
}

// ============================================================
// VALIDER — tout retirer
// ============================================================
async function validerQuantiteRetraitTout() {
    document.getElementById('modal-quantite').style.display = 'none';
    if (!produitARetirer) return;
    await appliquerRetrait(parseInt(produitARetirer.quantite) || 1);
}

// ============================================================
// VALIDER — quantité personnalisée
// ============================================================
async function validerQuantiteRetraitPerso() {
    const qte = parseInt(document.getElementById('input-qte-retrait').value) || 1;
    document.getElementById('modal-quantite').style.display = 'none';
    await appliquerRetrait(qte);
}

// ============================================================
// ANNULER
// ============================================================
function annulerQuantiteRetrait() {
    document.getElementById('modal-quantite').style.display = 'none';
    produitARetirer = null;
    const statut = document.getElementById('statut-scanner');
    if (statut) statut.innerText = '🔍 En attente d\'un code-barres...';
}
async function verifierPeremptions() {
    if (!utilisateurActuel || !monSupabase) return;

    try {
        const { data: produits, error } = await monSupabase
            .from('inventaire2')
            .select('id, nom, quantite, date_peremption, emplacement, date_scannee, sans_alerte')
            .eq('proprietaire', utilisateurActuel)
            .neq('etat', 'Vide')
            .gt('quantite', 0)
            .not('date_peremption', 'is', null)
            .order('date_peremption');

        const bandeau = document.getElementById('bandeau-peremption');

        if (error || !produits?.length) {
            if (bandeau) bandeau.style.display = 'none';
            return;
        }

        // ── Ce qui ne doit pas alerter ──
        // Le congélateur : la DLC imprimée ne s'applique plus.
        // sans_alerte : tu l'as écarté toi-même.
        let masquees = 0;

        const aSurveiller = produits.filter(function(p) {
            if (p.emplacement === 'CONGELATEUR') return false;
            if (p.sans_alerte === true) { masquees++; return false; }
            return true;
        });

        window.alertesMasquees = masquees;

        const aujourdhui = new Date();
        aujourdhui.setHours(0, 0, 0, 0);

        const perimes = [];
        const urgents = [];   // aujourd'hui ou demain
        const bientot = [];   // 2 à 4 jours

        aSurveiller.forEach(function(p) {
            const datePeremption = new Date(p.date_peremption);
            datePeremption.setHours(0, 0, 0, 0);
            const jours = Math.ceil((datePeremption - aujourdhui) / 86400000);

            if (jours < 0) perimes.push({ ...p, jours });
            else if (jours <= 1) urgents.push({ ...p, jours });
            else if (jours <= 4) bientot.push({ ...p, jours });
        });

        const total = perimes.length + urgents.length + bientot.length;

        if (total === 0) {
            if (bandeau) bandeau.style.display = 'none';
            return;
        }

        afficherBandeauPeremption(perimes, urgents, bientot);

        // ── Le rappel de ce qui est masqué ──
        if (masquees > 0) {
            const details = document.getElementById('details-peremption');
            if (details) {
                const rappel = document.createElement('div');
                rappel.style.cssText = 'text-align:center; margin-top:10px; font-size:11px; color:#718096;';
                rappel.innerHTML =
                    masquees + ' alerte' + (masquees > 1 ? 's' : '') + ' masquée'
                  + (masquees > 1 ? 's' : '') + ' · '
                  + '<button onclick="event.stopPropagation(); reactiverToutesLesAlertes()" '
                  + 'style="background:none; border:none; color:#ff9800; cursor:pointer; '
                  + 'font-size:11px; text-decoration:underline;">réafficher</button>';
                details.appendChild(rappel);
            }
        }

    } catch (err) {
        console.error('Erreur vérification péremptions:', err);
    }
}
