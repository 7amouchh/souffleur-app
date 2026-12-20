// Vérifie les 3 améliorations RAG du 19/12/2026 (commit cce687f) :
// chevauchement de chunks, recherche hybride (mots-clés + sémantique),
// top-K adaptatif — plus l'isolation de scope (Daijour / Standard-Entretien)
// qui doit continuer à tenir après ces changements. Vérifie aussi
// l'optimisation du 20/12/2026 (searchText précalculé à l'indexation plutôt
// qu'à chaque recherche), y compris le repli pour un passage venu d'un cache
// antérieur à cette optimisation (searchText absent).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      document.getElementById('geminiKey').value = 'FAKE_KEY_FOR_TEST';

      // --- chevauchement de chunks (splitLargeChunk) ---
      const longSection = '## Décisions du jour\\n' +
        Array.from({ length: 40 }, (_, i) => 'Paragraphe ' + i + ' avec du texte varié pour remplir la section et dépasser la taille maximale d un seul morceau.').join('\\n\\n');
      const bigFile = { path: 'Test/long.md', modified: '2026-12-19', text: longSection };
      const chunks1 = chunkDriveFileForRag(bigFile, 'daijour');
      const overlapOk = chunks1.length > 1 && chunks1.slice(1).every((c, i) => {
        const prevTailSample = chunks1[i].text.slice(-50);
        return c.text.indexOf(prevTailSample.slice(0, 30)) !== -1;
      });

      // --- recherche hybride mots-clés + sémantique ---
      const fileA = { path: 'Test/clientA.md', modified: '2026-12-19', text: '## Réunion Hutchinson\\nPoint sur le contrat Hutchinson et les livrables Q1.' };
      const fileB = { path: 'Test/clientB.md', modified: '2026-12-19', text: '## Réunion générique\\nPoint sur divers sujets sans rapport avec le client mentionné.' };
      await buildRagIndex([fileA, fileB], 'FAKE_KEY_FOR_TEST', 'daijour');
      const ctx = await ragRetrieveContext('Quel est le point sur Hutchinson ?', 'daijour');
      const foundHutchinson = ctx.indexOf('Hutchinson') !== -1;

      // --- top-K adaptatif selon la taille du pool ---
      const topKSmall = adaptiveTopK(5);
      const topKMedium = adaptiveTopK(50);
      const topKLarge = adaptiveTopK(150);

      // --- isolation de scope toujours respectée ---
      const fileStd = { path: 'Standard/NAO/notes.md', modified: '2026-12-19', text: '## Notes NAO\\nDiscussion sur la négociation annuelle.' };
      await buildRagIndex([fileStd], 'FAKE_KEY_FOR_TEST', 'standard:NAO');
      const ctxStdOnly = await ragRetrieveContext('négociation annuelle', 'standard:NAO');
      const ctxDaijourStillThere = ragIndex.some((c) => c.scope === 'daijour');
      const ctxStdDoesNotLeakDaijour = ctxStdOnly.indexOf('Hutchinson') === -1;

      // --- searchText précalculé à l'indexation (optimisation du 20/12) ---
      const searchTextPrecomputed = ragIndex
        .filter((c) => c.scope === 'daijour')
        .every((c) => typeof c.searchText === 'string' && c.searchText.length > 0);

      // --- repli pour un chunk venu d'un cache antérieur à cette optim
      // (searchText absent) : ne doit pas planter, et doit rester trouvable
      // par la recherche hybride (mots-clés calculés à la volée cette
      // fois-là, puis mémorisés sur l'objet).
      ragIndex.push({
        source: 'Test/legacyCache.md', modified: '2026-12-19', title: 'Réunion Legacy',
        text: 'Point sur le contrat Zorglub, ancien cache sans searchText.',
        scope: 'daijour', vector: await ragEmbedOne('FAKE_KEY_FOR_TEST', 'Point sur le contrat Zorglub'),
      });
      const ctxLegacy = await ragRetrieveContext('Que dit-on sur Zorglub ?', 'daijour');
      const legacyChunk = ragIndex.find((c) => c.title === 'Réunion Legacy');
      const legacyFoundAndBackfilled = ctxLegacy.indexOf('Zorglub') !== -1 &&
        typeof legacyChunk.searchText === 'string' && legacyChunk.searchText.indexOf('zorglub') !== -1;

      window.__TEST__ = {
        done: true,
        overlapOk: overlapOk,
        foundHutchinson: foundHutchinson,
        topKSmall: topKSmall,
        topKMedium: topKMedium,
        topKLarge: topKLarge,
        ctxDaijourStillThere: ctxDaijourStillThere,
        ctxStdDoesNotLeakDaijour: ctxStdDoesNotLeakDaijour,
        ctxStdOnlyNonEmpty: !!ctxStdOnly,
        searchTextPrecomputed: searchTextPrecomputed,
        legacyFoundAndBackfilled: legacyFoundAndBackfilled,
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
  checks.push({ ok: result.overlapOk === true, label: 'chevauchement présent entre morceaux adjacents (splitLargeChunk)' });
  checks.push({ ok: result.foundHutchinson === true, label: 'recherche hybride retrouve un chunk par nom propre exact (Hutchinson)' });
  checks.push({
    ok: result.topKSmall === 5 && result.topKMedium === 7 && result.topKLarge === 10,
    label: 'top-K adaptatif correct (5/7/10 selon taille du pool)',
    detail: JSON.stringify({ small: result.topKSmall, medium: result.topKMedium, large: result.topKLarge }),
  });
  checks.push({ ok: result.ctxDaijourStillThere === true, label: 'le scope daijour n\'est pas effacé par l\'indexation d\'un autre scope' });
  checks.push({ ok: result.ctxStdDoesNotLeakDaijour === true, label: 'un scope standard ne voit jamais le contenu daijour' });
  checks.push({ ok: result.ctxStdOnlyNonEmpty === true, label: 'la recherche dans un scope standard renvoie bien du contenu' });
  checks.push({ ok: result.searchTextPrecomputed === true, label: 'searchText est précalculé à l\'indexation pour chaque chunk' });
  checks.push({ ok: result.legacyFoundAndBackfilled === true, label: 'un chunk venu d\'un cache sans searchText reste trouvable (repli + rattrapage)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'rag', patchEmbeddings: true, injectScript: injectScript, assert: assert };
