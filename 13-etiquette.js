let streamEtiquette = null;


// ─────────────────────────────────────────────────────────
// OUVRIR LA CAMÉRA
// ─────────────────────────────────────────────────────────
async function ouvrirPhotoEtiquette() {
    const modale = document.getElementById('modal-etiquette');
    const video = document.getElementById('video-etiquette');
    const statut = document.getElementById('statut-etiquette');
    if (!modale || !video) return;

    statut.innerText = 'Cadre la face avant du paquet';
    modale.style.display = 'flex';

    try {
        streamEtiquette = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }
        });
        video.srcObject = streamEtiquette;
        await video.play();
    } catch (e) {
        console.error('Caméra étiquette :', e.message);
        statut.innerText = '❌ Caméra inaccessible';
    }
}


function fermerPhotoEtiquette() {
    const modale = document.getElementById('modal-etiquette');
    if (streamEtiquette) {
        streamEtiquette.getTracks().forEach(function(t) { t.stop(); });
        streamEtiquette = null;
    }
    if (modale) modale.style.display = 'none';
}


// ─────────────────────────────────────────────────────────
// CAPTURER ET LIRE
// ─────────────────────────────────────────────────────────
async function capturerEtiquette() {
    const video = document.getElementById('video-etiquette');
    const statut = document.getElementById('statut-etiquette');
    if (!video || !streamEtiquette) return;

    statut.innerText = '🧠 Lecture de l\'étiquette...';

    try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

        const payload = {
            contents: [{
                parts: [
                    { text: `Analyse cette photo de la face avant d'un emballage.

MISSION : donne le nom du produit tel qu'on le dirait à voix haute
dans une cuisine, pas tel qu'il est imprimé en majuscules.

  "Coquillettes" et non "COQUILLETTES QUALITE SUPERIEURE 500G"
  "Dés de jambon" et non "DES DE JAMBON SUPERIEUR 2X75G"
  "Nutella" pour une marque qui EST le nom usuel du produit

Règles :
- 2 à 5 mots, en minuscules sauf la première lettre
- pas de poids, pas de code, pas de mention légale
- la marque seulement si elle fait partie du nom courant
- si tu hésites entre plusieurs textes, prends le plus gros
  caractère au centre du paquet

Réponds UNIQUEMENT en JSON, sans markdown :
{
  "nom": "Dés de jambon",
  "marque": "Herta",
  "quantite": "2x75g",
  "categorie": "charcuterie",
  "confiance": 0.9
}

Si l'image est illisible :
{ "nom": null, "confiance": 0 }` },
                    { inline_data: { mime_type: "image/jpeg", data: base64 } }
                ]
            }],
            generationConfig: { temperature: 0.1 }
        };

        const brut = await appelGemini(payload);
        const propre = brut.replace(/```json/g, '').replace(/```/g, '').trim();
        const jsonStr = propre.substring(propre.indexOf('{'), propre.lastIndexOf('}') + 1);
        const lu = JSON.parse(jsonStr);

        if (!lu.nom || (lu.confiance || 0) < 0.4) {
            statut.innerText = '⚠️ Illisible — rapproche-toi et réessaie';
            return;
        }

        console.log('🏷️ Étiquette lue :', JSON.stringify(lu));

        // ── Le nom lu alimente la fenêtre d'association ──
        nomDetecteAssociation = lu.nom;
        window.etiquetteLue = lu;   // marque, quantité, catégorie : pour la contribution

        const info = document.getElementById('association-info');
        if (info) {
            info.innerHTML = 'Lu sur l\'emballage : <b>' + echapper(lu.nom) + '</b>'
                + (lu.marque ? ' <small>(' + echapper(lu.marque) + ')</small>' : '')
                + '<br><small>EAN ' + echapper(eanAAssocier) + '</small>';
        }

        // Reclasser la liste du stock sur ce nouveau nom : peut-être
        // que le produit y est déjà sous une autre écriture
        if (typeof stockAssociation !== 'undefined' && stockAssociation.length) {
            const mots = extraireMotsCles(lu.nom);
            stockAssociation.sort(function(a, b) {
                return compterMotsCommuns(b.nom, mots) - compterMotsCommuns(a.nom, mots);
            });
            afficherListeAssociation(stockAssociation);
        }

        fermerPhotoEtiquette();
        if (typeof afficherToast === 'function') {
            afficherToast('🏷️ ' + lu.nom);
        }
        if (navigator.vibrate) navigator.vibrate(150);

    } catch (e) {
        console.error('Lecture étiquette :', e.message);
        statut.innerText = '❌ ' + e.message;
    }
}
