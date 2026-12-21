// Vérifie l'ajout du 21/12/2026 : SambaNova comme 4ᵉ fournisseur gratuit
// (après Groq, Gemini et Cohere, avant la clé perso — 5ᵉ fournisseur).
// SambaNova est compatible OpenAI (comme Groq et le fallback perso), donc
// askSambaNova/streamSambaNova réutilisent la même forme de requête/réponse
// que askGroq/streamGroq — jamais testé avec une vraie clé (voir les
// commentaires dans app.js : les infos trouvées sur la gratuité réelle de
// SambaNova ne sont pas toutes cohérentes entre elles).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    const realFetch = window.fetch;
    const calls = [];
    try {
      // --- Cas 1 : Groq, Gemini et Cohere échouent, SambaNova répond. ---
      window.fetch = async (url, opts) => {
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
          // Forme de réponse compatible OpenAI (comme Groq/le fallback perso).
          return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'réponse sambanova test' } }] }) };
        }
        throw new Error('URL inattendue dans le test : ' + url);
      };
      cohereKeyEl.value = 'fake-cohere-key';
      sambanovaKeyEl.value = 'fake-sambanova-key';
      fallbackKeyEl.value = ''; // pour ne pas masquer un bug qui sauterait SambaNova
      const answerViaSambaNova = await askAI('fake-groq-key', 'fake-gemini-key', 'question test');
      const sambanovaUsed = calls.some((u) => u.indexOf('api.sambanova.ai') !== -1);
      const idxGroq = calls.findIndex((u) => u.indexOf('api.groq.com') !== -1);
      const idxGemini = calls.findIndex((u) => u.indexOf('generativelanguage.googleapis.com') !== -1);
      const idxCohere = calls.findIndex((u) => u.indexOf('api.cohere.com') !== -1);
      const idxSambaNova = calls.findIndex((u) => u.indexOf('api.sambanova.ai') !== -1);
      const triedInOrder = idxGroq < idxGemini && idxGemini < idxCohere && idxCohere < idxSambaNova;

      // --- Cas 2 : sans clé SambaNova configurée, on saute direct au fallback perso. ---
      calls.length = 0;
      cohereKeyEl.value = '';
      sambanovaKeyEl.value = '';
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
        answerViaSambaNova, sambanovaUsed, triedInOrder,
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
  checks.push({ ok: result.answerViaSambaNova === 'réponse sambanova test', label: 'Groq+Gemini+Cohere KO → SambaNova répond et sa réponse (forme OpenAI) est bien extraite' });
  checks.push({ ok: result.sambanovaUsed === true, label: 'SambaNova a bien été appelé (fetch vers api.sambanova.ai)' });
  checks.push({ ok: result.triedInOrder === true, label: 'ordre respecté : Groq puis Gemini puis Cohere puis SambaNova' });
  checks.push({ ok: result.answerViaFallback === 'réponse fallback test', label: 'sans clé SambaNova, bascule directe sur le fallback perso' });
  checks.push({ ok: result.sambanovaSkippedWhenNoKey === true, label: 'SambaNova non appelé quand aucune clé n\'est renseignée' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'sambanova-fallback', patchEmbeddings: false, injectScript: injectScript, assert: assert };
