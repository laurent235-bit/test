// ============================================================
// 17. LECTEUR DE CODES-BARRES DANS LE MODE INVENTAIRE
// Le lecteur se comporte comme un clavier : il « tape » le code.
// On ajoute un champ de réception dans l'écran de scan ; chaque
// code reçu suit exactement le même chemin qu'un code vu par la
// caméra (validation, date, emplacement…).
// ============================================================

const LECTEUR_AZERTY = { '&':'1', 'é':'2', '"':'3', "'":'4', '(':'5', '-':'6', 'è':'7', '_':'8', 'ç':'9', 'à':'0' };
let fileLecteurInventaire = [];
let lecteurInventaireOccupe = false;
let minuterieLecteurInventaire = null;

function codesDepuisTexte(texte) {
    const codes = [];
    String(texte).split(/[\r\n\t]+/).forEach(function(m) {
        if (/counter/i.test(m)) return;
        let code = m.split('').map(function(c) { return /\d/.test(c) ? c : (LECTEUR_AZERTY[c] || ''); }).join('');
        if (code.length === 12) code = '0' + code;
        if (code.length >= 8) codes.push(code);
    });
    return codes;
}

function ecranScanInventaireVisible() {
    const modal = document.getElementById('modal-inventaire');
    const etape = document.getElementById('etape-scan-inventaire');
    return modal && modal.style.display === 'flex' && etape && etape.style.display !== 'none';
}

// ------------------------------------------------------------
// Le champ de réception, ajouté sous la caméra
// ------------------------------------------------------------
function creerChampLecteurInventaire() {
    const etape = document.getElementById('etape-scan-inventaire');
    if (!etape || document.getElementById('champ-lecteur-inventaire')) return;

    const bloc = document.createElement('div');
    bloc.className = 'bloc-lecteur-inventaire';
    bloc.innerHTML =
        '<label for="champ-lecteur-inventaire">🔫 Lecteur de codes-barres</label>' +
        '<textarea id="champ-lecteur-inventaire" rows="1" autocomplete="off" autocorrect="off" ' +
        'autocapitalize="off" spellcheck="false" placeholder="Touche ici, puis scanne tes produits"></textarea>' +
        '<small id="etat-lecteur-inventaire">Le cadre doit être vert pour recevoir le lecteur</small>' +
        '<button type="button" id="btn-camera-inventaire" onclick="basculerCameraInventaire()">📷 Couper la caméra</button>';

    const video = document.getElementById('video-inventaire');
    if (video && video.parentNode === etape) etape.insertBefore(bloc, video.nextSibling);
    else etape.insertBefore(bloc, etape.firstChild);

    const z = document.getElementById('champ-lecteur-inventaire');
    const etat = document.getElementById('etat-lecteur-inventaire');

    z.addEventListener('focus', function() { etat.textContent = '✅ Prêt : scanne un produit'; etat.className = 'ok'; });
    z.addEventListener('blur', function() { etat.textContent = 'Touche le cadre pour utiliser le lecteur'; etat.className = ''; });
    z.addEventListener('input', function() {
        clearTimeout(minuterieLecteurInventaire);
        // Code complet (terminé par « Entrée ») : tout de suite ; sinon après un court silence
        const delai = /[\r\n]/.test(z.value) ? 80 : 400;
        minuterieLecteurInventaire = setTimeout(function() {
            const codes = codesDepuisTexte(z.value);
            z.value = '';
            codes.forEach(recevoirCodeLecteurInventaire);
        }, delai);
    });
}

// ------------------------------------------------------------
// Sur ordinateur, le lecteur peut aussi taper sans champ actif
// ------------------------------------------------------------
let tamponLecteurInventaire = '', minuterieTamponInventaire = null;
document.addEventListener('keydown', function(e) {
    if (!ecranScanInventaireVisible()) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Enter' || e.key === 'Tab') {
        if (tamponLecteurInventaire.length >= 8) { e.preventDefault(); recevoirCodeLecteurInventaire(tamponLecteurInventaire); }
        tamponLecteurInventaire = '';
        return;
    }
    const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code || '');
    const chiffre = m ? m[1] : (/^\d$/.test(e.key) ? e.key : LECTEUR_AZERTY[e.key]);
    if (!chiffre) return;
    tamponLecteurInventaire += chiffre;
    clearTimeout(minuterieTamponInventaire);
    minuterieTamponInventaire = setTimeout(function() {
        if (tamponLecteurInventaire.length >= 8) recevoirCodeLecteurInventaire(tamponLecteurInventaire);
        tamponLecteurInventaire = '';
    }, 250);
});

// ------------------------------------------------------------
// Un code reçu : file d'attente, un produit à la fois
// ------------------------------------------------------------
function recevoirCodeLecteurInventaire(code) {
    const statut = document.getElementById('statut-inventaire');
    // Une carte d'emplacement (FRIGO, PLACARD…) : on change d'endroit
    if (typeof estCarteLecteur === 'function' && estCarteLecteur(code)) {
        const lieu = CARTES_LECTEUR[code];
        if (lieu !== 'POUBELLE') {
            emplacementInventaire = lieu;
            const lab = document.getElementById('emplacement-actuel');
            if (lab) lab.innerText = '→ ' + (LABELS_EMPLACEMENT[lieu] || lieu);
            if (statut) statut.innerText = '📍 Maintenant : ' + (LABELS_EMPLACEMENT[lieu] || lieu);
            jouerBip();
        }
        return;
    }
    if (!eanValide(code)) {
        if (statut) statut.innerText = '↻ Lecture ratée, rescanne le produit';
        return;
    }
    fileLecteurInventaire.push(code);
    traiterFileLecteurInventaire();
}

function attendre(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }

async function traiterFileLecteurInventaire() {
    if (lecteurInventaireOccupe) return;
    lecteurInventaireOccupe = true;
    try {
        while (fileLecteurInventaire.length) {
            // On attend que la caméra et les fenêtres de validation soient libres
            let garde = 0;
            while ((scanInventairePause || fenetreInventaireOuverte()) && garde < 1200) {
                await attendre(250); garde++;
            }
            if (!ecranScanInventaireVisible()) { fileLecteurInventaire = []; break; }

            const ean = fileLecteurInventaire.shift();
            scanInventairePause = true;
            derniersEANInventaire.push(ean);   // la caméra ne le relira pas en même temps
            if (navigator.vibrate) navigator.vibrate(150);
            jouerBip();
            try {
                await ajouterProduitInventaire(ean);
            } finally {
                setTimeout(function() {
                    derniersEANInventaire = derniersEANInventaire.filter(function(e) { return e !== ean; });
                }, 3000);
                // Laisse le temps aux fenêtres de validation de s'ouvrir
                await attendre(600);
                scanInventairePause = false;
            }
        }
    } finally {
        lecteurInventaireOccupe = false;
    }
}

// ------------------------------------------------------------
// Remettre le curseur dans le champ après chaque validation
// (les boutons de validation le lui prennent)
// ------------------------------------------------------------
setInterval(function() {
    if (!ecranScanInventaireVisible() || fenetreInventaireOuverte()) return;
    const z = document.getElementById('champ-lecteur-inventaire');
    const actif = document.activeElement;
    if (!z || actif === z) return;
    if (actif && /INPUT|TEXTAREA|SELECT/.test(actif.tagName)) return;
    // Seulement si l'utilisateur s'est déjà servi du lecteur dans cette session
    if (z.dataset.utilise === '1') z.focus({ preventScroll: true });
}, 1000);

document.addEventListener('focusin', function(e) {
    if (e.target && e.target.id === 'champ-lecteur-inventaire') e.target.dataset.utilise = '1';
});

// Avec le lecteur, la caméra ne sert plus : on peut la couper (batterie,
// et elle ne lira pas par erreur un emballage posé à côté)
async function basculerCameraInventaire() {
    const btn = document.getElementById('btn-camera-inventaire');
    const video = document.getElementById('video-inventaire');
    if (scannerInventaire) {
        try { await scannerInventaire.stop(); } catch (e) {}
        scannerInventaire = null;
        video.style.display = 'none';
        btn.textContent = '📷 Rallumer la caméra';
        document.getElementById('statut-inventaire').innerText = '🔫 Caméra coupée : utilise le lecteur';
        const z = document.getElementById('champ-lecteur-inventaire');
        if (z) z.focus({ preventScroll: true });
    } else {
        video.style.display = '';
        btn.textContent = '📷 Couper la caméra';
        await demarrerScanInventaire();
    }
}

// Quand on rouvre le mode inventaire, la caméra redémarre : on remet le bouton d'aplomb
(function() {
    const choisir = window.choisirEmplacementInventaire;
    window.choisirEmplacementInventaire = async function(emplacement) {
        const video = document.getElementById('video-inventaire');
        const btn = document.getElementById('btn-camera-inventaire');
        if (video) video.style.display = '';
        if (btn) btn.textContent = '📷 Couper la caméra';
        return choisir(emplacement);
    };
})();

creerChampLecteurInventaire();
