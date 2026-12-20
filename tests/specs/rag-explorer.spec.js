// Vérifie l'explorateur d'index RAG ajouté le 20/12/2026 : bouton qui
// bascule un panneau (liste groupée par scope + graphique en barres + radar),
// toujours recalculé depuis ragIndex en mémoire à l'ouverture (pas de cache
// séparé, donc jamais de vue périmée).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      ragIndex = [
        { scope: 'daijour', title: 'Réunion Hutchinson', text: 'Point sur le contrat Hutchinson et les livrables Q1. '.repeat(10), vector: [1,0] },
        { scope: 'daijour', title: 'Réunion Sucden', text: 'Discussion sur le projet Sucden.', vector: [1,0] },
        { scope: 'standard:NAO', title: 'Notes NAO', text: 'Négociation annuelle obligatoire, points clés.', vector: [1,0] },
        { scope: 'standard:CV', title: 'CV Mohamed', text: 'Expériences et compétences.', vector: [1,0] },
      ];

      // --- ouverture : panneau visible, graphiques et liste peuplés ---
      document.getElementById('ragExplorerToggleBtn').click();
      await new Promise((r) => setTimeout(r, 50));
      const panelVisibleOnOpen = !document.getElementById('ragExplorerPanel').classList.contains('hidden');
      const chartsHtml = document.getElementById('ragExplorerCharts').innerHTML;
      const listHtml = document.getElementById('ragExplorerList').innerHTML;
      const svgCount = (chartsHtml.match(/<svg/g) || []).length;
      const listHasAllScopes = listHtml.indexOf('Hutchinson') !== -1 &&
        listHtml.indexOf('Sucden') !== -1 &&
        listHtml.indexOf('NAO') !== -1 &&
        listHtml.indexOf('CV') !== -1;
      const listHasCounts = listHtml.indexOf('2 passages') !== -1; // scope daijour = 2 chunks

      // --- re-fermeture : panneau caché, pas de vue périmée laissée visible ---
      document.getElementById('ragExplorerToggleBtn').click();
      const panelHiddenOnClose = document.getElementById('ragExplorerPanel').classList.contains('hidden');

      // --- ragIndex vide : pas de plantage, message clair plutôt qu'une liste vide muette ---
      ragIndex = [];
      document.getElementById('ragExplorerToggleBtn').click();
      await new Promise((r) => setTimeout(r, 50));
      const emptyStateShown = document.getElementById('ragExplorerList').innerHTML.indexOf('Index vide') !== -1;

      window.__TEST__ = {
        done: true,
        panelVisibleOnOpen: panelVisibleOnOpen,
        svgCount: svgCount,
        listHasAllScopes: listHasAllScopes,
        listHasCounts: listHasCounts,
        panelHiddenOnClose: panelHiddenOnClose,
        emptyStateShown: emptyStateShown,
      };
    } catch (e) {
      window.__TEST__ = { done: true, error: e.message, stack: e.stack };
    }
  })();
`;

function assert(result, pageErrors) {
  const checks = [];
  if (result.error) {
    checks.push({ ok: false, label: 'pas d\'erreur runtime', detail: result.error });
    return checks;
  }
  checks.push({ ok: result.panelVisibleOnOpen === true, label: 'le panneau s\'affiche au premier clic' });
  checks.push({ ok: result.svgCount === 2, label: 'les deux graphiques (barres + radar) sont dessinés', detail: 'svgCount=' + result.svgCount });
  checks.push({ ok: result.listHasAllScopes === true, label: 'la liste groupée montre les 3 scopes (Daijour, NAO, CV)' });
  checks.push({ ok: result.listHasCounts === true, label: 'le compteur par scope est correct (2 passages pour daijour)' });
  checks.push({ ok: result.panelHiddenOnClose === true, label: 'un second clic recache le panneau' });
  checks.push({ ok: result.emptyStateShown === true, label: 'un index vide affiche un message clair plutôt qu\'une liste muette' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'rag-explorer', patchEmbeddings: false, injectScript: injectScript, assert: assert };
