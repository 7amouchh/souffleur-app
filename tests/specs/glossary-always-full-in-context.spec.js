// Vérifie le correctif du 21/12/2026 : à la demande de Mohamed, le glossaire
// personnel doit TOUJOURS être injecté EN ENTIER dans le contexte envoyé à
// l'IA (fullAiContext), sans être tronqué à 4000 caractères comme les
// autres morceaux de contexte (budget dédié GLOSSARY_CTX_BUDGET).
//
// base-connaissance-daijour.md, lui, a été volontairement laissé sur son
// circuit normal (RAG + driveKbText tronqué à 4000) après revert du même
// jour : avec le glossaire, les deux cumulés faisaient ~50 Ko par requête,
// risquant de déclencher l'erreur Groq "Request too large" (413) que le
// budget de 4000 caractères existe justement pour éviter. Ce test vérifie
// donc aussi que driveKbText (circuit normal) reste bien tronqué à
// CTX_PART_BUDGET (4000), sans traitement spécial pour ce fichier.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      meetingType = 'daijour';
      topicInput.value = '';
      ragIndex.length = 0; // pas de RAG actif dans ce test : on retombe sur driveKbText

      // Glossaire perso volumineux (> 4000 caractères, comme les 214
      // entrées réelles de Mohamed) : chaque entrée fait ~90 caractères,
      // 100 entrées -> largement au-dessus de l'ancien plafond 4000.
      glossary.length = 0;
      for (let i = 0; i < 100; i++) {
        glossary.push({ term: 'Terme' + i, def: 'Définition assez longue pour le terme numéro ' + i + ' du glossaire de test.' });
      }
      const glossaryFullText = glossaryToText(glossary);

      // driveKbText (fichier Drive classique, ex. base-connaissance-daijour.md
      // traité normalement) : texte long, qui DOIT rester tronqué à 4000.
      driveKbText = 'Section DAIJOUR très longue. '.repeat(300); // ~9000 caractères

      const ctx = await fullAiContext('question de test');

      window.__TEST__ = {
        done: true,
        glossaryFullyPresent: ctx.indexOf(glossaryFullText) !== -1,
        driveKbTextTruncated: ctx.indexOf(driveKbText.trim()) === -1 && ctx.indexOf('[...tronqué') !== -1,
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
  checks.push({ ok: result.driveKbTextTruncated === true, label: 'base-connaissance-daijour.md / driveKbText reste tronqué à 4000 caractères (pas de forçage, pour éviter le 413 Groq)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'glossary-always-full-in-context', patchEmbeddings: false, injectScript: injectScript, assert: assert };
