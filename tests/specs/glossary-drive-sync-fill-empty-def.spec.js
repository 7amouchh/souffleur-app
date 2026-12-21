// Vérifie le correctif du 21/12/2026 : quand la synchro Drive relit
// glossaire-souffleur.md, un terme déjà présent en local avec une
// définition VIDE doit se faire compléter par la définition venue de Drive
// (au lieu de rester vide pour toujours, comme avant ce correctif — voir le
// commentaire "un terme déjà présent localement garde sa définition
// locale" dans performDriveSync()). En revanche, un terme déjà présent
// avec une définition NON vide (saisie ou modifiée à la main par
// l'utilisateur) ne doit jamais être écrasé par la synchro.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // État local avant synchro : deux termes "orphelins" sans définition
      // (cas typique : ajoutés par une ancienne synchro avec un fichier
      // Drive incomplet), et un terme déjà correctement renseigné à la main.
      glossary.length = 0;
      glossary.push({ term: 'DFE', def: '' });
      glossary.push({ term: 'EDH', def: '' });
      glossary.push({ term: 'Existing', def: 'définition déjà saisie à la main' });
      saveGlossary();

      const driveText = [
        '- **DFE** : Sigle cité dans l\\'audit Black Panther (cockpit 807 à confirmer).',
        '- **EDH** : Plateforme data d\\'Orange, source de référence des données du train.',
        '- **Existing** : définition venue de Drive qui ne doit PAS écraser la définition locale.',
        '- **NewTerm** : terme totalement nouveau, absent du glossaire local avant synchro.',
      ].join('\\n');

      fetchFromDrive = async () => ({ base: [{ path: 'glossaire-souffleur.md', text: driveText }], fresh: [] });
      geminiKeyEl.value = ''; // pas d'indexation RAG déclenchée par ce test

      await performDriveSync();

      const byTerm = (t) => glossary.find((g) => g.term === t);

      window.__TEST__ = {
        done: true,
        dfeFilled: (byTerm('DFE') || {}).def,
        edhFilled: (byTerm('EDH') || {}).def,
        existingUntouched: (byTerm('Existing') || {}).def,
        newTermAdded: (byTerm('NewTerm') || {}).def,
        totalCount: glossary.length,
      };
    } catch (e) {
      window.__TEST__ = { done: true, error: e.message, stack: e.stack };
    }
  })();
`;

function assert(result, pageErrors) {
  const checks = [];
  if (result.error) {
    checks.push({ ok: false, label: 'pas d\'erreur runtime', detail: result.error + '\n' + result.stack });
    return checks;
  }
  checks.push({
    ok: result.dfeFilled === "Sigle cité dans l'audit Black Panther (cockpit 807 à confirmer).",
    label: 'DFE (def locale vide) est complété avec la définition venue de Drive',
  });
  checks.push({
    ok: result.edhFilled === "Plateforme data d'Orange, source de référence des données du train.",
    label: 'EDH (def locale vide) est complété avec la définition venue de Drive',
  });
  checks.push({
    ok: result.existingUntouched === 'définition déjà saisie à la main',
    label: 'Existing (def locale déjà non vide) n\'est jamais écrasé par la synchro',
  });
  checks.push({
    ok: result.newTermAdded === 'terme totalement nouveau, absent du glossaire local avant synchro.',
    label: 'NewTerm (absent avant synchro) est bien ajouté avec sa définition',
  });
  checks.push({ ok: result.totalCount === 4, label: 'aucun doublon créé (4 termes au total)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'glossary-drive-sync-fill-empty-def', patchEmbeddings: false, injectScript: injectScript, assert: assert };
