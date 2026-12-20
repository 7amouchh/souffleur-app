// Vérifie le correctif du 20/12/2026 : supprimer une discussion
// Standard/Entretien ("Supprimer ce répertoire") doit aussi retirer ses
// passages déjà indexés du RAG (ragIndex), et laisser les autres scopes
// intacts — sans ça, le texte brut + les embeddings de la discussion
// supprimée restaient pour toujours dans le cache (IndexedDB / sauvegarde
// locale) malgré une suppression demandée comme définitive.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // Pas de Drive ici : on isole le test sur la partie RAG + nettoyage
      // local, qui est ce qu'on vient de corriger.
      driveConfig = () => false;
      window.confirm = () => true;

      ragIndex = [
        { source: 'Standard/NAO/notes.md', title: 'Notes NAO', text: 'Contenu NAO', scope: 'standard:NAO / CV', vector: [1, 0, 0] },
        { source: 'Réunions/x.md', title: 'Réunion X', text: 'Contenu Daijour', scope: 'daijour', vector: [0, 1, 0] },
        { source: 'Standard/Autre/notes.md', title: 'Notes Autre', text: 'Contenu Autre', scope: 'standard:Autre discussion', vector: [0, 0, 1] },
      ];

      standardDiscussions = [{ name: 'NAO / CV' }, { name: 'Autre discussion' }];
      selectedStandardDiscussion = 'NAO / CV';
      standardKb['NAO / CV'] = 'base locale';

      deleteStandardDiscussionBtn.click();

      // Le handler est async (await deleteStandardFolderInDrive si Drive
      // configuré, ici non) : on patiente un court instant pour le laisser
      // finir plutôt que de supposer qu'il est synchrone.
      await new Promise((r) => setTimeout(r, 200));

      const remainingScopes = ragIndex.map((c) => c.scope);

      window.__TEST__ = {
        done: true,
        deletedScopeGone: remainingScopes.indexOf('standard:NAO / CV') === -1,
        daijourScopeIntact: remainingScopes.indexOf('daijour') !== -1,
        otherStandardScopeIntact: remainingScopes.indexOf('standard:Autre discussion') !== -1,
        remainingCount: ragIndex.length,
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
  checks.push({ ok: result.deletedScopeGone === true, label: 'les chunks RAG de la discussion supprimée disparaissent de ragIndex' });
  checks.push({ ok: result.daijourScopeIntact === true, label: 'le scope daijour n\'est pas touché par la suppression' });
  checks.push({ ok: result.otherStandardScopeIntact === true, label: 'une autre discussion Standard/Entretien n\'est pas touchée' });
  checks.push({ ok: result.remainingCount === 2, label: 'il ne reste que les 2 chunks des scopes non supprimés', detail: 'remainingCount=' + result.remainingCount });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'standard-delete-rag-cleanup', patchEmbeddings: false, injectScript: injectScript, assert: assert };
