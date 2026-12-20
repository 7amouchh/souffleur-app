// Vérifie les 2 fonctionnalités sémantiques du 20/12/2026 :
// 1) détection des questions pièges en entretien, désormais sémantique en
//    repli (pas seulement regex) ;
// 2) mémoire inter-réunions (findSimilarPast), désormais sémantique en
//    repli (pas seulement mots-clés/Jaccard).
// Les deux doivent continuer à fonctionner SANS clé Gemini (ancien
// comportement, regex / Jaccard) et être améliorées AVEC une clé (via les
// embeddings de test déterministes patchés par patchDeterministicEmbeddings).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // --- 1) pièges : match regex exact (fonctionne même sans clé) ---
      const tipRegexNoKey = await detectTrapTip('Quel est votre plus grand défaut ?', '');
      const tipRegexWithKey = await detectTrapTip('Quel est votre plus grand défaut ?', 'FAKE_KEY_FOR_TEST');

      // --- 1) pièges : reformulation que la regex ne couvre pas (proche de
      // l'exemple canonique "prétentions salariales" sans utiliser ces mots) ---
      const rewordedTrap = 'Quelles sont vos espérances salariales ?';
      const tipRewordedNoKey = await detectTrapTip(rewordedTrap, '');
      const tipRewordedWithKey = await detectTrapTip(rewordedTrap, 'FAKE_KEY_FOR_TEST');

      // --- 1) pièges : question normale, ne doit jamais matcher ---
      const tipUnrelated = await detectTrapTip('Quel temps fait-il aujourd\\'hui ?', 'FAKE_KEY_FOR_TEST');

      // --- 2) mémoire inter-réunions : ajout d'une entrée + repli mots-clés ---
      pushQaHistory('Quelle est ta disponibilité pour commencer ?', 'Je peux démarrer sous un mois.', '');
      const similarKeywordMatch = await findSimilarPast('Quelle est ta disponibilité pour commencer ?', '');
      const similarKeywordNoMatch = await findSimilarPast('Quel est ton plat préféré ?', '');

      // --- 2) mémoire inter-réunions : reformulation que le repli par
      // mots-clés rate (jaccard < 0.5, seuls "ce poste propose" / "cette
      // offre reçue" diffèrent) mais que la similarité sémantique rattrape ---
      const qaPrefix = 'Est ce que tu peux me dire ce que tu penses vraiment de ';
      pushQaHistory(qaPrefix + 'ce poste propose', 'Oui, ça m\\'intéresse beaucoup.', 'FAKE_KEY_FOR_TEST');
      await new Promise((r) => setTimeout(r, 30)); // laisser appendQaHistoryVector (fire-and-forget) se terminer
      const rewordedQuestion = qaPrefix + 'cette offre reçue';
      const similarKeywordOnlyMisses = findSimilarPastKeyword(rewordedQuestion) === null;
      const similarSemantic = await findSimilarPast(rewordedQuestion, 'FAKE_KEY_FOR_TEST');
      const similarSemanticUnrelated = await findSimilarPast('Quel est ton plat préféré ?', 'FAKE_KEY_FOR_TEST');

      window.__TEST__ = {
        done: true,
        tipRegexNoKey, tipRegexWithKey,
        tipRewordedNoKey, tipRewordedWithKey,
        tipUnrelated,
        similarKeywordMatch: similarKeywordMatch ? similarKeywordMatch.answer : null,
        similarKeywordNoMatch,
        similarKeywordOnlyMisses,
        similarSemantic: similarSemantic ? similarSemantic.answer : null,
        similarSemanticUnrelated,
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
  checks.push({ ok: typeof result.tipRegexNoKey === 'string' && result.tipRegexNoKey.length > 0, label: 'piège détecté par regex sans clé Gemini (ancien comportement intact)' });
  checks.push({ ok: result.tipRegexWithKey === result.tipRegexNoKey, label: 'un match regex exact ne change pas avec une clé (pas d\'appel API inutile)' });
  checks.push({ ok: result.tipRewordedNoKey === null, label: 'une reformulation n\'est PAS détectée sans clé Gemini (pas de sémantique possible)' });
  checks.push({ ok: typeof result.tipRewordedWithKey === 'string' && result.tipRewordedWithKey.length > 0, label: 'une reformulation EST détectée avec une clé Gemini (repli sémantique)' });
  checks.push({ ok: result.tipUnrelated === null, label: 'une question sans rapport n\'est jamais signalée comme piège' });
  checks.push({ ok: result.similarKeywordMatch === 'Je peux démarrer sous un mois.', label: 'mémoire inter-réunions : question identique retrouvée sans clé (repli mots-clés)' });
  checks.push({ ok: result.similarKeywordNoMatch === null, label: 'mémoire inter-réunions : question sans rapport ne matche jamais (repli mots-clés)' });
  checks.push({ ok: result.similarKeywordOnlyMisses === true, label: 'mémoire inter-réunions : le repli par mots-clés seul RATE une reformulation proche' });
  checks.push({ ok: result.similarSemantic === 'Oui, ça m\'intéresse beaucoup.', label: 'mémoire inter-réunions : cette même reformulation EST retrouvée avec une clé Gemini (embedding incrémental)' });
  checks.push({ ok: result.similarSemanticUnrelated === null, label: 'mémoire inter-réunions sémantique : question sans rapport ne matche jamais' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'semantic-memory', patchEmbeddings: true, injectScript: injectScript, assert: assert };
