// ============================================================
// 15. ONGLETS EN BAS DE L'ÉCRAN
// Accueil, Stock, Chef, Courses + le bouton Scanner au centre.
// Ce fichier ne change aucune fonction existante : il range
// seulement les blocs dans des onglets et ouvre le bon onglet
// quand l'appli veut montrer quelque chose qui s'y trouve.
// ============================================================

function afficherOnglet(nom) {
    const cible = document.getElementById('onglet-' + nom);
    if (!cible) return;
    const dejaLa = cible.classList.contains('actif');

    document.querySelectorAll('.onglet').forEach(function(s) {
        s.classList.toggle('actif', s === cible);
    });
    document.querySelectorAll('.barre-onglets [data-cible]').forEach(function(b) {
        const actif = b.getAttribute('data-cible') === nom;
        b.classList.toggle('actif', actif);
        if (actif) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (!dejaLa) window.scrollTo(0, 0);
    try { sessionStorage.setItem('frigoOnglet', nom); } catch (e) {}
}

// Si l'appli fait défiler la page vers un élément (réponse du chef,
// recette, statut…) qui se trouve dans un autre onglet, on ouvre
// d'abord cet onglet. Sinon l'élément resterait invisible.
function ouvrirOngletDe(el) {
    const s = el && el.closest ? el.closest('.onglet') : null;
    if (s && !s.classList.contains('actif')) afficherOnglet(s.getAttribute('data-onglet'));
}
(function() {
    const defiler = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function() {
        ouvrirOngletDe(this);
        return defiler.apply(this, arguments);
    };
    const focaliser = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function() {
        ouvrirOngletDe(this);
        return focaliser.apply(this, arguments);
    };
})();

// ------------------------------------------------------------
// LE BOUTON SCANNER : un petit menu qui monte du bas
// ------------------------------------------------------------
function ouvrirMenuScanner() {
    if (document.getElementById('menu-scanner')) return;

    const choix = [
        { icone: '📦', titre: 'Ranger mes courses', detail: 'Scanner les produits pour les ajouter au stock', action: function() { ouvrirModeInventaire(); } },
        { icone: '🗑️', titre: 'Jeter ou consommer', detail: 'Scanner les emballages vides', action: function() { ouvrirScannerContinu(); } },
        { icone: '🧾', titre: 'Ticket de caisse', detail: 'Photo ou PDF du ticket', action: function() {
            afficherOnglet('accueil');
            document.getElementById('input-photo').click();
        } },
        { icone: '📅', titre: 'Dates de péremption', detail: 'Code-barres puis photo de la date', action: function() { ouvrirScannerDates(); } }
    ];

    const fond = document.createElement('div');
    fond.id = 'menu-scanner';
    fond.className = 'feuille-fond';
    fond.onclick = function(e) { if (e.target === fond) fermerMenuScanner(); };

    const feuille = document.createElement('div');
    feuille.className = 'feuille';
    feuille.setAttribute('role', 'dialog');
    feuille.setAttribute('aria-label', 'Que veux-tu scanner ?');

    const titre = document.createElement('div');
    titre.className = 'feuille-titre';
    titre.textContent = 'Que veux-tu scanner ?';
    feuille.appendChild(titre);

    choix.forEach(function(c) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'feuille-choix';
        const ic = document.createElement('span'); ic.className = 'feuille-icone'; ic.textContent = c.icone;
        const tx = document.createElement('span'); tx.className = 'feuille-texte';
        const t1 = document.createElement('b'); t1.textContent = c.titre;
        const t2 = document.createElement('small'); t2.textContent = c.detail;
        tx.appendChild(t1); tx.appendChild(t2);
        b.appendChild(ic); b.appendChild(tx);
        b.onclick = function() { fermerMenuScanner(); c.action(); };
        feuille.appendChild(b);
    });

    const annuler = document.createElement('button');
    annuler.type = 'button';
    annuler.className = 'feuille-annuler';
    annuler.textContent = 'Annuler';
    annuler.onclick = fermerMenuScanner;
    feuille.appendChild(annuler);

    fond.appendChild(feuille);
    document.body.appendChild(fond);
}

function fermerMenuScanner() {
    const m = document.getElementById('menu-scanner');
    if (m) m.remove();
}

// ------------------------------------------------------------
// DÉMARRAGE : date du jour et onglet affiché
// ------------------------------------------------------------
(function() {
    const el = document.getElementById('salut-date');
    if (el) {
        const t = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
        el.textContent = t.charAt(0).toUpperCase() + t.slice(1);
    }
    let depart = 'accueil';
    try { depart = sessionStorage.getItem('frigoOnglet') || 'accueil'; } catch (e) {}
    afficherOnglet(document.getElementById('onglet-' + depart) ? depart : 'accueil');
})();
