// ============================================================
// 1. VARIABLES GLOBALES
// ============================================================
let monSupabase = null;
let recettesTemporaires = [];
window.attenteReponseIA = false;
window.attenteChoixProduit = false;
window.produitsPossibles = [];
window.dernierProduitSupprime = null;
window.attenteChoixRecette = false;
window.dernieresPropositions = "";
window.historiqueChef = [];
window.modalJour = "";
window.modalMoment = "";
window.modalIdExistant = "";

// Planning
const joursDeLaSemaine = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

// ============================================================
// 2. DÉMARRAGE — UN SEUL window.onload
// ============================================================
window.onload = async () => {
    try {
        const elUrl = document.getElementById('sUrl');
        const elKey = document.getElementById('sKey');

        if (!elUrl?.value || !elKey?.value) {
            afficherToast("❌ Clés Supabase manquantes !");
            return;
        }

        const supabaseLib = window.supabase || supabase;
monSupabase = supabaseLib.createClient(elUrl.value, elKey.value);

        await assurerConnexion();

        setupCollapsibles();
        setupVocal();

        await Promise.all([
			chargerTout(),
            chargerGrimoire(),
            chargerPlanning()
        ]);
await verifierPeremptions();
        await rafraichirApercuEconomies();

        // Les périmés de longue date : on pose la question une fois par jour, pas à chaque ouverture
        try {
            const jour = new Date().toISOString().slice(0, 10);
            if (localStorage.getItem('monFrigo_PerimesVus') !== jour) {
                localStorage.setItem('monFrigo_PerimesVus', jour);
                await detecterPerimes();
            }
        } catch (e) { await detecterPerimes(); }
     

    } catch (err) {
        console.error("Erreur critique au démarrage :", err);
        afficherToast("❌ Erreur de démarrage");
    }
};

// ============================================================
// 3. COLLAPSIBLES
// ============================================================
function setupCollapsibles() {
    document.querySelectorAll(".collapsible").forEach(btn => {
        btn.onclick = function () {
            this.classList.toggle("active");
            const content = this.nextElementSibling;
            if (!content) return;
            if (!content.style.maxHeight || content.style.maxHeight === "0px") {
                content.style.maxHeight = content.scrollHeight + 200 + "px";
                content.style.padding = "15px";
            } else {
                content.style.maxHeight = "0px";
                content.style.padding = "0 15px";
            }
        };
    });
}

// ============================================================
// 4. TOAST NOTIFICATION (remplace les alert())
// ============================================================
// Rend un texte inoffensif avant de l'insérer dans la page :
// un nom de produit reste du texte, il ne peut plus devenir du code.
function echapper(t) {
    return String(t === null || t === undefined ? '' : t)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function afficherToast(message, duree = 3000) {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duree);
}

// ============================================================
// 5. APPEL GEMINI
// ============================================================
async function appelGemini(message) {
    const urlRelais = "https://gemini-relais.laurent235.workers.dev";
    const corps = (typeof message === 'string') ? { prompt: message } : message;

    const resp = await fetch(urlRelais, {
        method: 'POST',
        headers: await entetesIA(),
        body: JSON.stringify(corps)
    });

    const data = await resp.json();
    if (data.error) throw new Error(data.error.message || "Erreur API Gemini");
    return data.candidates[0].content.parts[0].text;
}
