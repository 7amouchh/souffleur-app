// Vérifie l'ajout du 21/12/2026 : Cohere comme 3ᵉ fournisseur gratuit
// (clé "trial" gratuite, sans carte, 1000 appels/mois), sollicité après Groq
// et Gemini, avant la clé perso (4ᵉ fournisseur). Cohere n'étant PAS
// compatible OpenAI (forme de requête/réponse différente — API v2 Chat),
// on vérifie ici que le parsing dédié (askCohere/streamCohere) extrait bien
// le texte depuis la forme documentée par Cohere (jamais testée avec une
// vraie clé, voir les commentaires dans app.js).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    const realFetch = window.fetch;
    const calls = [];
    try {
      // --- Cas 1 : Groq et Gemini échouent (clé invalide), Cohere répond. ---
      window.fetch = async (url, opts) => {
        calls.push(String(url));
        if (String(url).indexOf('api.groq.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ error: { message: 'clé Groq invalide (test)' } }) };
        }
        if (String(url).indexOf('generativelanguage.googleapis.com') !== -1) {
          return { ok: false, status: 401, json: async () => ({ error: { message: 'clé Gemini invalide (test)' } }) };
        }
        if (String(url).indexOf('api.cohere.com') !== -1) {
          // Forme de réponse Cohere v2 Chat documentée : message.content est un
          // tableau de blocs { type: 'text', text: '...' }.
          return { ok: true, status: 200, json: async () => ({ message: { role: 'assistant', content: [{ type: 'text', text: 'réponse cohere test' }] } }) };
        }
        throw new Error('URL inattendue dans le test : ' + url);
      };
      cohereKeyEl.value = 'fake-cohere-key';
      fallbackKeyEl.value = ''; // pour ne pas masquer un bug qui sauterait Cohere
      const answerViaCohere = await askAI('fake-groq-key', 'fake-gemini-key', 'question test');
      const cohereUsed = calls.some((u) => u.indexOf('api.cohere.com') !== -1);
      const triedGroqThenGeminiThenCohere =
        calls.findIndex((u) => u.indexOf('api.groq.com') !== -1) <
        calls.findIndex((u) => u.indexOf('generativelanguage.googleapis.com') !== -1) &&
        calls.findIndex((u) => u.indexOf('generativelanguage.googleapis.com') !== -1) <
        calls.findIndex((u) => u.indexOf('api.cohere.com') !== -1);

      // --- Cas 2 : sans clé Cohere configurée, on saute direct au fallback perso. ---
      calls.length = 0;
      cohereKeyEl.value = '';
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
      const cohereSkippedWhenNoKey = !calls.some((u) => u.indexOf('api.cohere.com') !== -1);

      window.__TEST__ = {
        done: true,
        answerViaCohere, cohereUsed, triedGroqThenGeminiThenCohere,
        answerViaFallback, cohereSkippedWhenNoKey,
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
  checks.push({ ok: result.answerViaCohere === 'réponse cohere test', label: 'Groq+Gemini KO → Cohere répond et sa réponse (forme v2 Chat) est bien extraite' });
  checks.push({ ok: result.cohereUsed === true, label: 'Cohere a bien été appelé (fetch vers api.cohere.com)' });
  checks.push({ ok: result.triedGroqThenGeminiThenCohere === true, label: 'ordre respecté : Groq puis Gemini puis Cohere' });
  checks.push({ ok: result.answerViaFallback === 'réponse fallback test', label: 'sans clé Cohere, bascule directe sur le fallback perso' });
  checks.push({ ok: result.cohereSkippedWhenNoKey === true, label: 'Cohere non appelé quand aucune clé n\'est renseignée' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'cohere-fallback', patchEmbeddings: false, injectScript: injectScript, assert: assert };
