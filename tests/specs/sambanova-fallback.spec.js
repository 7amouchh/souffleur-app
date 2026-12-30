// 30/12/2026 : SambaNova a été RETIRÉ de la chaîne de secours (askAI et
// raceStream) après vérification en direct (curl OPTIONS + POST vers
// api.sambanova.ai) que son API ne renvoie AUCUN en-tête
// Access-Control-Allow-Origin — ni sur le préflight, ni sur la réponse —
// contrairement à Groq/Gemini/Cohere/Muse qui l'autorisent explicitement.
// Un appel direct depuis le navigateur y échoue donc TOUJOURS avec une
// erreur CORS (vue côté JS comme un simple TypeError "réseau indisponible"),
// quelle que soit la validité de la clé : ce n'était pas un problème
// ponctuel, c'était structurel pour cette appli 100% navigateur. Ce test
// remplace l'ancien (qui vérifiait que SambaNova était bien appelé) : il
// vérifie maintenant qu'il ne l'est PLUS JAMAIS, même avec une clé
// renseignée, et que la chaîne saute directement de Cohere à Muse puis au
// fallback perso.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    const realFetch = window.fetch;
    const calls = [];
    try {
      // --- Cas 1 : Groq, Gemini et Cohere échouent ; une clé SambaNova EST
      // renseignée mais ne doit jamais être appelée ; Muse répond. ---
      window.fetch = async (url) => {
        calls.push(String(url));
        if (String(url).indexOf('api.groq.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ error: { message: 'clé Groq invalide (test)' } }) };
        }
        if (String(url).indexOf('generativelanguage.googleapis.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ error: { message: 'clé Gemini invalide (test)' } }) };
        }
        if (String(url).indexOf('api.cohere.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ message: 'clé Cohere invalide (test)' }) };
        }
        if (String(url).indexOf('api.sambanova.ai') !== -1) {
          throw new Error('SambaNova ne devrait plus jamais être appelé');
        }
        if (String(url).indexOf('meta.ai') !== -1 || String(url).indexOf('api.llama') !== -1 || String(url).indexOf('dev.meta') !== -1) {
          return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'réponse muse test' } }] }) };
        }
        throw new Error('URL inattendue dans le test : ' + url);
      };
      cohereKeyEl.value = 'fake-cohere-key';
      sambanovaKeyEl.value = 'fake-sambanova-key'; // renseignée exprès : ne doit RIEN déclencher
      museKeyEl.value = 'fake-muse-key';
      fallbackKeyEl.value = ''; // pour ne pas masquer un bug qui bascule trop tôt sur le fallback
      const answerViaMuse = await askAI('fake-groq-key', 'fake-gemini-key', 'question test');
      const sambanovaNeverCalled = !calls.some((u) => u.indexOf('api.sambanova.ai') !== -1);
      const idxGroq = calls.findIndex((u) => u.indexOf('api.groq.com') !== -1);
      const idxGemini = calls.findIndex((u) => u.indexOf('generativelanguage.googleapis.com') !== -1);
      const idxCohere = calls.findIndex((u) => u.indexOf('api.cohere.com') !== -1);
      const triedInOrder = idxGroq < idxGemini && idxGemini < idxCohere;

      // --- Cas 2 : sans aucune clé des 4 premiers, bascule directe sur le fallback perso. ---
      calls.length = 0;
      cohereKeyEl.value = '';
      sambanovaKeyEl.value = '';
      museKeyEl.value = '';
      fallbackKeyEl.value = 'fake-fallback-key';
      fallbackBaseUrlEl.value = 'https://api.openai.com/v1';
      fallbackModelEl.value = 'gpt-4o-mini';
      window.fetch = async (url) => {
        calls.push(String(url));
        if (String(url).indexOf('api.groq.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ error: { message: 'clé Groq invalide (test)' } }) };
        }
        if (String(url).indexOf('generativelanguage.googleapis.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ error: { message: 'clé Gemini invalide (test)' } }) };
        }
        if (String(url).indexOf('openai.com') !== -1) {
          return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'réponse fallback test' } }] }) };
        }
        throw new Error('URL inattendue dans le test (cas 2) : ' + url);
      };
      const answerViaFallback = await askAI('fake-groq-key', 'fake-gemini-key', 'question test 2');
      const sambanovaSkippedWhenNoKey = !calls.some((u) => u.indexOf('api.sambanova.ai') !== -1);

      window.__TEST__ = {
        done: true,
        answerViaMuse, sambanovaNeverCalled, triedInOrder,
        answerViaFallback, sambanovaSkippedWhenNoKey,
      };
    } catch (e) {
      window.__TEST__ = { done: true, error: e.message, stack: e.stack };
    } finally {
      window.fetch = realFetch;
    }
  })();
`;

function assert(result, pageErrors) {
  const checks = [];
  if (result.error) {
    checks.push({ ok: false, label: 'pas d\'erreur runtime', detail: result.error + '\n' + result.stack });
    return checks;
  }
  checks.push({ ok: result.answerViaMuse === 'réponse muse test', label: 'Groq+Gemini+Cohere KO → Muse répond directement (SambaNova sauté)' });
  checks.push({ ok: result.sambanovaNeverCalled === true, label: 'SambaNova JAMAIS appelé, même avec une clé renseignée (CORS non supporté)' });
  checks.push({ ok: result.triedInOrder === true, label: 'ordre respecté : Groq puis Gemini puis Cohere' });
  checks.push({ ok: result.answerViaFallback === 'réponse fallback test', label: 'sans Cohere/Muse, bascule directe sur le fallback perso' });
  checks.push({ ok: result.sambanovaSkippedWhenNoKey === true, label: 'SambaNova non appelé (cas sans clé non plus)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'sambanova-fallback', patchEmbeddings: false, injectScript: injectScript, assert: assert };
