// Vérifie le correctif du 21/12/2026 : à la demande de Mohamed ("je veux les
// inclure dans tous pour faciliter au souffleur la réponse"), le glossaire
// personnel et le fichier Drive base-connaissance-daijour.md doivent
// TOUJOURS être injectés EN ENTIER dans le contexte envoyé à l'IA
// (fullAiContext), sans être tronqués à 4000 caractères comme les autres
// morceaux de contexte, et sans dépendre du résultat d'une recherche RAG
// (contrairement aux autres fichiers Drive, qui ne remontent que s'ils sont
// jugés pertinents par ragRetrieveContext, ou via driveKbText en secours).
//
// Ça ne les retire pas du circuit RAG/driveKbText habituel (ils continuent
// d'être indexés comme les autres fichiers) : ce test vérifie seulement
// qu'ils apparaissent en plus, en entier, de façon garantie.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      meetingType = 'daijour';
      topicInput.value = '';
      ragIndex.length = 0; // pas de RAG actif dans ce test
      driveKbText = 'Autre fichier Drive (compte-rendu) tronqué à part.';

      // Glossaire perso volumineux (> 4000 caractères, comme les 214
      // entrées réelles de Mohamed) : chaque entrée fait ~60 caractères,
      // 100 entrées -> ~6000 caractères, largement au-dessus de l'ancien
      // plafond CTX_PART_BUDGET (4000).
      glossary.length = 0;
      for (let i = 0; i < 100; i++) {
        glossary.push({ term: 'Terme' + i, def: 'Définition assez longue pour le terme numéro ' + i + ' du glossaire de test.' });
      }
      const glossaryFullText = glossaryToText(glossary);

      // base-connaissance-daijour.md : texte long (> 4000 caractères) qui
      // ne doit JAMAIS être coupé, qu'il y ait ou non du RAG/driveKbText.
      driveKbAlwaysText = 'Section DAIJOUR très longue. '.repeat(300); // ~9000 caractères

      const ctx = await fullAiContext('question de test');

      window.__TEST__ = {
        done: true,
        ctxLength: ctx.length,
        glossaryFullyPresent: ctx.indexOf(glossaryFullText) !== -1,
        glossaryNotTruncatedMarker: ctx.indexOf('[...tronqué') === -1 || ctx.indexOf(glossaryFullText) !== -1,
        kbAlwaysFullyPresent: ctx.indexOf(driveKbAlwaysText.trim()) !== -1,
        otherDriveFileStillPresent: ctx.indexOf('Autre fichier Drive (compte-rendu) tronqué à part.') !== -1,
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
  checks.push({ ok: result.glossaryFullyPresent === true, label: 'le glossaire perso (100 entrées, >4000 caractères) est inclus EN ENTIER, sans troncature' });
  checks.push({ ok: result.kbAlwaysFullyPresent === true, label: 'base-connaissance-daijour.md (>4000 caractères) est inclus EN ENTIER, sans troncature' });
  checks.push({ ok: result.otherDriveFileStillPresent === true, label: 'driveKbText (autre fichier Drive, base tronquée classique) est toujours présent en parallèle' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'always-include-daijour-kb-and-glossary', patchEmbeddings: false, injectScript: injectScript, assert: assert };
