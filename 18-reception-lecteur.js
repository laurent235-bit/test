// ============================================================
// 18. RÉCEPTION DU LECTEUR (mode stockage + cartes)
// Le lecteur reste toujours en mode stockage. Avant de ranger des
// courses, on scanne une carte (FRIGO, PLACARD…) ; la carte POUBELLE
// remet les scans suivants à la poubelle. À l'envoi, l'appli trie :
//   - après une carte d'emplacement → validation habituelle de l'inventaire
//   - sinon (ou après POUBELLE)     → liste « À valider » de la poubelle
// ============================================================

// Codes des cartes (Code 128). Ce ne sont pas des codes-barres de vrais produits.
const CARTES_LECTEUR = {
    '98000110': 'FRIGO',
    '98000220': 'PLACARD',
    '98000330': 'CONGELATEUR',
    '98000440': 'ANIMAUX',
    '98000550': 'SALLE_DE_BAIN',
    '98000660': 'AUTRES',
    '98000990': 'POUBELLE'
};
function estCarteLecteur(code) { return Object.prototype.hasOwnProperty.call(CARTES_LECTEUR, code); }

const AZERTY_LECTEUR = { '&':'1', 'é':'2', '"':'3', "'":'4', '(':'5', '-':'6', 'è':'7', '_':'8', 'ç':'9', 'à':'0' };
function extraireCodesLecteur(texte) {
    const codes = [];
    String(texte).split(/[\r\n\t]+/).forEach(function(m) {
        if (/counter/i.test(m)) return;
        let code = m.split('').map(function(c) { return /\d/.test(c) ? c : (AZERTY_LECTEUR[c] || ''); }).join('');
        if (code.length === 12) code = '0' + code;
        if (code.length >= 8) codes.push(code);
    });
    return codes;
}

// Le lecteur ne vide pas sa mémoire : chaque envoi recommence par les
// codes déjà reçus. On retient le dernier envoi (même mémoire que la borne).
function lireDernierLotLecteur() { try { return JSON.parse(localStorage.getItem('borneDernierLot') || '[]'); } catch (e) { return []; } }
function garderDernierLotLecteur(l) { try { localStorage.setItem('borneDernierLot', JSON.stringify(l)); } catch (e) {} }

// Produits à ranger pas encore validés (survit à une fermeture de l'appli)
function lireARanger() { try { return JSON.parse(localStorage.getItem('lecteurARanger') || '[]'); } catch (e) { return []; } }
function garderARanger(l) { try { localStorage.setItem('lecteurARanger', JSON.stringify(l)); } catch (e) {} majCarteLecteur(); }

// ------------------------------------------------------------
// La carte sur l'accueil
// ------------------------------------------------------------
function creerCarteLecteur() {
    if (document.getElementById('carte-lecteur')) return;
    const accueil = document.getElementById('onglet-accueil');
    if (!accueil) return;
    const carte = document.createElement('div');
    carte.id = 'carte-lecteur';
    carte.className = 'carte-lecteur';
    carte.innerHTML =
        '<div class="carte-borne-texte"><b id="carte-lecteur-titre">🔫 Lecteur de codes-barres</b>' +
        '<small id="carte-lecteur-detail">Scanne « Envoyer » pour tout recevoir</small></div>' +
        '<button type="button" id="carte-lecteur-bouton" onclick="ouvrirReceptionLecteur()">Recevoir</button>';
    const borne = document.getElementById('carte-borne');
    if (borne && borne.parentNode === accueil) accueil.insertBefore(carte, borne.nextSibling);
    else {
        const titre = accueil.querySelector('.titre-onglet');
        accueil.insertBefore(carte, titre ? titre.nextSibling : accueil.firstChild);
    }
    majCarteLecteur();
}

function majCarteLecteur() {
    const n = lireARanger().length;
    const titre = document.getElementById('carte-lecteur-titre');
    if (!titre) return;
    const detail = document.getElementById('carte-lecteur-detail');
    const bouton = document.getElementById('carte-lecteur-bouton');
    if (n) {
        titre.textContent = '📦 ' + n + (n > 1 ? ' produits à ranger' : ' produit à ranger');
        detail.textContent = 'Reçus du lecteur, pas encore validés';
        bouton.textContent = 'Reprendre';
        bouton.onclick = lancerRangementLecteur;
    } else {
        titre.textContent = '🔫 Lecteur de codes-barres';
        detail.textContent = 'Scanne « Envoyer » pour tout recevoir';
        bouton.textContent = 'Recevoir';
        bouton.onclick = ouvrirReceptionLecteur;
    }
}

// ------------------------------------------------------------
// La fenêtre de réception
// ------------------------------------------------------------


function ouvrirReceptionLecteur() {
    if (document.getElementById('fenetre-reception')) return;
    const fond = document.createElement('div');
    fond.id = 'fenetre-reception';
    fond.className = 'feuille-fond';
    fond.style.zIndex = '9000';
    fond.onclick = function(e) { if (e.target === fond) fermerReceptionLecteur(); };

    const f = document.createElement('div');
    f.className = 'feuille';
    f.setAttribute('role', 'dialog');
    f.setAttribute('aria-label', 'Recevoir les scans du lecteur');
    f.innerHTML =
        '<div class="feuille-titre">Recevoir les scans du lecteur · V2</div>' +
        '<ol class="reception-etapes"><li><b>Touche le cadre</b> ci-dessous (il devient vert)</li>' +
        '<li>Scanne le code <b>« Envoyer »</b> de ta fiche (papier, pas sur ce téléphone)</li>' +
        '<li>Attends le bip de fin, puis appuie sur Traiter les scans</li></ol>' +
        '<textarea id="cadre-reception" rows="5" autocomplete="off" autocorrect="off" autocapitalize="off" ' +
        'spellcheck="false" placeholder="👆 Touche ici, puis scanne « Envoyer »"></textarea>' +
        '<div id="etat-reception" class="etat-reception">Le cadre doit être vert</div>';
    const fermer = document.createElement('button');
    fermer.type = 'button';
    fermer.className = 'feuille-annuler';
    fermer.textContent = 'Fermer';
    fermer.onclick = fermerReceptionLecteur;
    f.appendChild(fermer);
    fond.appendChild(f);
    document.body.appendChild(fond);

    const z = document.getElementById('cadre-reception');
    const etat = document.getElementById('etat-reception');
    const traiter = document.createElement('button');
    traiter.type = 'button';
    traiter.className = 'feuille-annuler';
    traiter.textContent = 'Traiter les scans';
    traiter.disabled = true;
    f.insertBefore(traiter, fermer);
    let occupe = false;
    let dernierInput = 0;
    function actualiserReception() {
        const n = extraireCodesLecteur(z.value).length;
        etat.textContent = n + ' code(s) reçu(s) · Attends le bip de fin';
        traiter.disabled = occupe || !n;
    }
    z.addEventListener('focus', function() {
        etat.className = 'etat-reception ok';
        if (!z.value) etat.textContent = 'Prêt : scanne « Envoyer »';
    });
    z.addEventListener('blur', function() {
        etat.className = 'etat-reception';
        if (!z.value) etat.textContent = 'Touche le cadre pour recevoir le lecteur';
    });
    z.addEventListener('keydown', function(e) { e.stopPropagation(); });
    z.addEventListener('keyup', function(e) { e.stopPropagation(); });
    z.addEventListener('input', function() {
        dernierInput = Date.now();
        actualiserReception();
    });
    traiter.onclick = async function() {
        if (occupe) return;
        if (Date.now() - dernierInput < 2000) {
            etat.textContent = 'Attends la fin du transfert avant de traiter.';
            z.focus();
            return;
        }
        const codes = extraireCodesLecteur(z.value);
        if (!codes.length) return;
        occupe = true;
        traiter.disabled = true;
        z.readOnly = true;
        etat.textContent = 'Traitement des scans…';
        try {
            await traiterEnvoiLecteur(codes);
            z.value = '';
        } catch (e) {
            console.error(e);
            etat.textContent = 'Erreur de traitement. Codes conservés : vérifie avant de réessayer.';
        } finally {
            occupe = false;
            z.readOnly = false;
            traiter.disabled = !extraireCodesLecteur(z.value).length;
        }
    };
}

function fermerReceptionLecteur() {
    const f = document.getElementById('fenetre-reception');
    if (f) f.remove();
}

// ------------------------------------------------------------
// Le tri d'un envoi
// ------------------------------------------------------------
async function traiterEnvoiLecteur(codes) {
    const etat = document.getElementById('etat-reception');

    // 1. Ignorer le début déjà reçu la dernière fois
    const avant = lireDernierLotLecteur();
    let debut = 0;
    if (avant.length && codes.length >= avant.length &&
        avant.every(function(c, i) { return codes[i] === c; })) debut = avant.length;
    garderDernierLotLecteur(codes);

    // 2. Suivre les cartes depuis le début de la mémoire (même la partie déjà reçue :
    //    une carte FRIGO scannée avant le dernier envoi vaut encore pour la suite)
    let destination = 'POUBELLE';
    const poubelle = [], ranger = [];
    codes.forEach(function(code, i) {
        if (estCarteLecteur(code)) { destination = CARTES_LECTEUR[code]; return; }
        if (i < debut) return;
        if (destination === 'POUBELLE') poubelle.push(code);
        else ranger.push({ ean: code, emplacement: destination });
    });

    // 3. La poubelle : dans la liste « À valider »
    let okPoubelle = 0;
    for (const ean of poubelle) {
        let nom = null;
        try {
            const { data } = await monSupabase.from('inventaire2').select('nom, quantite')
                .eq('proprietaire', utilisateurActuel)[methodeEan(ean)]('ean', valeurEan(ean))
                .neq('etat', 'Vide').limit(5);
            if (data && data.length) {
                const enStock = data.find(function(x) { return (parseInt(x.quantite) || 0) > 0; });
                nom = (enStock || data[0]).nom;
            }
        } catch (e) {}
        const { error } = await monSupabase.from('poubelle_attente').insert({ ean: ean, nom: nom });
        if (!error) okPoubelle++;
    }
    if (typeof compterAttenteBorne === 'function') compterAttenteBorne();

    // 4. Les courses : file « à ranger », validées une par une
    if (ranger.length) garderARanger(lireARanger().concat(ranger));

    const morceaux = [];
    if (okPoubelle) morceaux.push(okPoubelle + ' emballage(s) jeté(s) à valider');
    if (ranger.length) morceaux.push(ranger.length + ' produit(s) à ranger');
    if (debut) morceaux.push(debut + ' déjà reçu(s), ignoré(s)');
    const resume = morceaux.length ? morceaux.join(' · ') : 'Rien de nouveau';
    if (etat) etat.textContent = '✅ ' + resume;
    afficherToast('📥 ' + resume, 4500);
    if (poubelle.length && okPoubelle < poubelle.length)
        afficherToast('⚠️ ' + (poubelle.length - okPoubelle) + ' emballage(s) non enregistré(s)', 5000);

    if (codes.length > 60) setTimeout(function() {
        afficherToast('🧹 Mémoire du lecteur bien remplie : scanne « Vider la mémoire » quand tu peux', 6000);
    }, 4800);

    if (ranger.length) {
        setTimeout(function() { fermerReceptionLecteur(); lancerRangementLecteur(); }, 1200);
    }
}

// ------------------------------------------------------------
// Ranger les produits reçus : on réutilise le mode inventaire,
// sans caméra, produit par produit, avec le bon emplacement
// ------------------------------------------------------------
let rangementLecteurEnCours = false;

async function lancerRangementLecteur() {
    if (rangementLecteurEnCours) return;
    if (!lireARanger().length) { majCarteLecteur(); return; }
    rangementLecteurEnCours = true;

    await ouvrirModeInventaire();
    document.getElementById('etape-emplacement').style.display = 'none';
    document.getElementById('etape-scan-inventaire').style.display = 'block';
    const video = document.getElementById('video-inventaire');
    if (video) video.style.display = 'none';
    const statut = document.getElementById('statut-inventaire');
    const modal = document.getElementById('modal-inventaire');

    try {
        while (modal.style.display === 'flex') {
            const liste = lireARanger();
            if (!liste.length) break;
            const item = liste[0];

            emplacementInventaire = item.emplacement;
            const lab = document.getElementById('emplacement-actuel');
            if (lab) lab.innerText = '→ ' + (LABELS_EMPLACEMENT[item.emplacement] || item.emplacement) +
                ' · encore ' + liste.length + ' à ranger';

            // Attendre que la fenêtre précédente soit fermée
            let garde = 0;
            while ((scanInventairePause || fenetreInventaireOuverte()) && modal.style.display === 'flex' && garde < 2400) {
                await new Promise(function(r) { setTimeout(r, 250); }); garde++;
            }
            if (modal.style.display !== 'flex') break;

            scanInventairePause = true;
            try { await ajouterProduitInventaire(item.ean); }
            catch (e) { console.error(e); }
            finally {
                const reste = lireARanger();
                if (reste.length && reste[0].ean === item.ean) { reste.shift(); garderARanger(reste); }
                await new Promise(function(r) { setTimeout(r, 600); });
                scanInventairePause = false;
            }
        }
        // Fin : on attend la dernière validation, puis on referme
        let garde = 0;
        while (fenetreInventaireOuverte() && modal.style.display === 'flex' && garde < 2400) {
            await new Promise(function(r) { setTimeout(r, 250); }); garde++;
        }
        if (modal.style.display === 'flex' && !lireARanger().length) {
            statut.innerText = '✅ Tout est rangé';
            setTimeout(function() {
                if (video) video.style.display = '';
                fermerModeInventaire();
            }, 1200);
        }
    } finally {
        rangementLecteurEnCours = false;
        majCarteLecteur();
    }
}

// ------------------------------------------------------------
// Une entrée dans le menu du bouton Scanner
// ------------------------------------------------------------
(function() {
    const ouvrir = window.ouvrirMenuScanner;
    if (typeof ouvrir !== 'function') return;
    window.ouvrirMenuScanner = function() {
        ouvrir();
        const feuille = document.querySelector('#menu-scanner .feuille');
        const titre = feuille && feuille.querySelector('.feuille-titre');
        if (!titre) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'feuille-choix';
        b.innerHTML = '<span class="feuille-icone">📥</span><span class="feuille-texte"><b>Recevoir le lecteur</b>' +
            '<small>Poubelle et courses scannées avec la scannette</small></span>';
        b.onclick = function() { fermerMenuScanner(); ouvrirReceptionLecteur(); };
        feuille.insertBefore(b, titre.nextSibling);
    };
})();

creerCarteLecteur();
