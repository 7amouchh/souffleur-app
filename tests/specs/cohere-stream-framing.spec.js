// 30/12/2026 : bug réel trouvé en conditions réelles — Mohamed a confirmé
// via le Playground Cohere (même clé, même modèle command-a-03-2025) que
// Cohere répond bien normalement, mais le Souffleur affichait "réponse vide"
// pour Cohere à chaque fois en réunion. Le vieux streamCohere attendait une
// ligne vide ("\n\n", comme Groq/OpenAI) entre chaque événement SSE. Si le
// flux réel utilise des fins de ligne CRLF ("\r\n\r\n") ou n'envoie pas de
// ligne vide de séparation du tout (un "data: {...}" par ligne), cette
// recherche ne trouvait jamais rien et onDelta n'était JAMAIS appelé — tout
// s'accumulait silencieusement dans le buffer. Le correctif traite chaque
// ligne dès qu'elle est complète (JSON autonome par ligne), sans dépendre
// d'un séparateur par ligne vide. Ce test simule les 3 formats de flux
// plausibles pour s'assurer qu'aucun ne fait plus échouer le parsing.

function sseStreamFromChunks(chunks) {
  // Construit un body.getReader() minimal à partir d'une liste de chaînes
  // (chaque chaîne = un "paquet réseau" reçu en un seul read()).
  const encoder = new TextEncoder();
  let i = 0;
  return {
    getReader() {
      return {
        async read() {
          if (i >= chunks.length) return { done: true, value: undefined };
          const value = encoder.encode(chunks[i++]);
          return { done: false, value };
        },
      };
    },
  };
}

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    const realFetch = window.fetch;
    try {
      const event = { type: 'content-delta', delta: { message: { content: { text: 'Bonjour' } } } };
      const eventJson = JSON.stringify(event);

      // --- Format 1 : SSE standard, ligne vide LF ("\\n\\n") entre événements. ---
      window.fetch = async () => ({ ok: true, status: 200, body: (${sseStreamFromChunks.toString()})(['data: ' + eventJson + '\\n\\n']) });
      let got1 = '';
      await streamCohere('fake-key', 'q', undefined, (d) => { got1 += d; });

      // --- Format 2 : fins de ligne CRLF ("\\r\\n\\r\\n"), comme certains proxies/serveurs. ---
      window.fetch = async () => ({ ok: true, status: 200, body: (${sseStreamFromChunks.toString()})(['data: ' + eventJson + '\\r\\n\\r\\n']) });
      let got2 = '';
      await streamCohere('fake-key', 'q', undefined, (d) => { got2 += d; });

      // --- Format 3 : une ligne "data:" par événement, SANS ligne vide de séparation. ---
      window.fetch = async () => ({ ok: true, status: 200, body: (${sseStreamFromChunks.toString()})(['data: ' + eventJson + '\\n']) });
      let got3 = '';
      await streamCohere('fake-key', 'q', undefined, (d) => { got3 += d; });

      // --- Format 4 : le JSON d'un même événement arrive coupé sur 2 lectures réseau successives. ---
      window.fetch = async () => ({ ok: true, status: 200, body: (${sseStreamFromChunks.toString()})(['data: ' + eventJson.slice(0, 10), eventJson.slice(10) + '\\n']) });
      let got4 = '';
      await streamCohere('fake-key', 'q', undefined, (d) => { got4 += d; });

      window.__TEST__ = { done: true, got1, got2, got3, got4 };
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
  checks.push({ ok: result.got1 === 'Bonjour', label: 'format LF ("\\n\\n") : le texte est bien extrait' });
  checks.push({ ok: result.got2 === 'Bonjour', label: 'format CRLF ("\\r\\n\\r\\n") : le texte est bien extrait (c\'était le bug probable)' });
  checks.push({ ok: result.got3 === 'Bonjour', label: 'format sans ligne vide de séparation : le texte est bien extrait' });
  checks.push({ ok: result.got4 === 'Bonjour', label: 'JSON coupé en 2 lectures réseau successives : reconstitué et extrait correctement' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'cohere-stream-framing', patchEmbeddings: false, injectScript: injectScript, assert: assert };
