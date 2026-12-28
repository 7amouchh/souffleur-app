// Vérifie le correctif du 28/12/2026 : Deepgram a rejeté toutes les
// connexions (micro ET son système, à chaque fois) avec l'erreur "Keyterm
// limit exceeded. The maximum number of tokens across all keyterms is 500"
// (vu dans les logs Deepgram) — un glossaire DAIJOUR plein de phrases
// ("Enterprise Agreement Lifecycle") et de noms complets ("Mohamed Ayadi")
// dépassait 500 MOTS au total avec bien moins de 100 termes, alors que
// l'ancien code ne limitait que le nombre de TERMES (100), pas de mots.
// buildKeytermsParam() doit désormais compter les mots et s'arrêter avant
// DG_KEYTERM_MAX_TOKENS (480, marge sous la limite Deepgram de 500).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // Compte les "&keyterm=xxx" produits par un paramètre construit.
      function countKeyterms(param) {
        return (param.match(/&keyterm=/g) || []).length;
      }
      // Décode les valeurs des keyterms, dans l'ordre, pour vérifier le contenu.
      function decodedTerms(param) {
        return param.split('&keyterm=').slice(1).map((v) => decodeURIComponent(v));
      }

      // --- Glossaire vide : aucun paramètre ---
      glossary.length = 0;
      const emptyParam = buildKeytermsParam();
      const emptyOk = emptyParam === '';

      // --- Petit glossaire (bien sous la limite) : tout passe ---
      glossary.length = 0;
      glossary.push({ term: 'DFC' }, { term: 'CDI' }, { term: 'Enterprise Agreement Lifecycle' });
      const smallParam = buildKeytermsParam();
      const smallOk = countKeyterms(smallParam) === 3
        && decodedTerms(smallParam).join('|') === 'DFC|CDI|Enterprise Agreement Lifecycle';

      // --- Glossaire avec beaucoup de termes courts (> 100 termes, mais
      // largement sous 500 mots) : doit TOUS passer désormais (l'ancien
      // code les aurait coupés à 100 termes alors que Deepgram les aurait
      // acceptés sans problème, vu le faible nombre de mots). ---
      glossary.length = 0;
      for (let i = 0; i < 150; i++) glossary.push({ term: 'T' + i });
      const manyShortParam = buildKeytermsParam();
      const manyShortOk = countKeyterms(manyShortParam) === 150; // 150 mots au total, bien sous 480/500

      // --- Glossaire avec peu de termes mais très verbeux (le cas réel
      // de Mohamed) : doit s'arrêter avant d'atteindre la limite de mots,
      // même avec largement moins de 100 termes. ---
      glossary.length = 0;
      const longPhrase = 'Enterprise Agreement Lifecycle Management Process Review'; // 7 mots
      for (let i = 0; i < 100; i++) glossary.push({ term: longPhrase + ' ' + i }); // 8 mots chacun, x100 = 800 mots
      const verboseParam = buildKeytermsParam();
      const verboseTerms = decodedTerms(verboseParam);
      const totalWords = verboseTerms.reduce((sum, t) => sum + t.trim().split(/\\s+/).length, 0);
      const verboseStoppedBeforeLimit = totalWords <= DG_KEYTERM_MAX_TOKENS && verboseTerms.length < 100;
      // Les premiers termes du glossaire (les plus prioritaires) sont bien ceux conservés.
      const verboseKeptFirstOnes = verboseTerms[0] === (longPhrase + ' 0');

      // --- Un terme à espaces multiples ou vide dans le glossaire ne casse pas le calcul ---
      glossary.length = 0;
      glossary.push({ term: '  ' }, { term: 'OK' });
      const blankSkippedParam = buildKeytermsParam();
      const blankSkippedOk = countKeyterms(blankSkippedParam) === 1 && decodedTerms(blankSkippedParam)[0] === 'OK';

      window.__TEST__ = {
        done: true,
        emptyOk: emptyOk,
        smallOk: smallOk,
        manyShortOk: manyShortOk,
        verboseStoppedBeforeLimit: verboseStoppedBeforeLimit,
        verboseKeptFirstOnes: verboseKeptFirstOnes,
        blankSkippedOk: blankSkippedOk,
        totalWords: totalWords,
        verboseTermsCount: verboseTerms.length,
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
  checks.push({ ok: result.emptyOk === true, label: 'glossaire vide -> aucun paramètre keyterm' });
  checks.push({ ok: result.smallOk === true, label: 'petit glossaire (3 termes, dont une phrase) -> tous les termes présents dans l\'ordre' });
  checks.push({ ok: result.manyShortOk === true, label: '150 termes courts (150 mots, sous la limite) -> tous passent, plus de coupe arbitraire à 100 termes' });
  checks.push({ ok: result.verboseStoppedBeforeLimit === true, label: 'glossaire verbeux (800 mots potentiels) -> s\'arrête avant la limite de mots Deepgram', detail: 'totalWords=' + result.totalWords + ' termsKept=' + result.verboseTermsCount });
  checks.push({ ok: result.verboseKeptFirstOnes === true, label: 'les premiers termes du glossaire (prioritaires) sont conservés en premier' });
  checks.push({ ok: result.blankSkippedOk === true, label: 'un terme vide/blanc dans le glossaire est ignoré sans casser le calcul' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'deepgram-keyterms-budget', patchEmbeddings: false, injectScript: injectScript, assert: assert };
