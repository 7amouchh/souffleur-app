// Vérifie (26/12/2026) que la vérification du crédit Deepgram se déclenche
// TOUTE SEULE au chargement de l'app (checkDeepgramBalance(true) juste après
// loadConfig() dans l'init de l'IIFE), sans qu'il soit nécessaire de cliquer
// sur le bouton ni de démarrer une réunion — contrairement à
// deepgram-balance-check.spec.js qui teste checkDeepgramBalance() appelée
// directement. Vérifie aussi que le seuil d'alerte par défaut est désormais
// 50 $ (au lieu de 10 $).
//
// La config (URL/token Drive + clé Deepgram) doit déjà être dans
// localStorage AVANT le premier chargement de page pour que loadConfig() la
// voie dès l'init ; et window.fetch doit déjà être mocké avant ce même
// chargement, sinon l'appel automatique partirait avec le vrai fetch du
// navigateur avant que notre script injecté n'ait la main. D'où
// presetLocalStorage / beforeLoadScript (voir testRunner.js) plutôt que les
// manipulations habituelles en tout début d'injectScript.

const { runPageTest } = require('../lib/testRunner');

const presetLocalStorage = {
  souffleur_web_config: JSON.stringify({
    driveUrl: 'https://example.com/macros/exec',
    driveToken: 'TEST-TOKEN',
    deepgram: 'dg_test_key',
    // deepgramBalanceThreshold volontairement absent : on vérifie que le
    // défaut (50 $) s'applique bien quand rien n'a jamais été sauvegardé.
  }),
};

const beforeLoadScript = `
  window.__autoCheckCalls = [];
  window.fetch = async function (url) {
    window.__autoCheckCalls.push(String(url));
    return {
      ok: true,
      json: async () => ({
        ok: true,
        projectId: 'proj-auto',
        totalBalance: 7.25,
        units: 'usd',
        balances: [{ amount: 7.25, units: 'usd' }],
        checkedAt: '2026-12-26T00:00:00.000Z',
      }),
    };
  };
`;

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      async function waitUntil(fn, timeoutMs) {
        const start = Date.now();
        while (!fn()) {
          if (Date.now() - start > timeoutMs) break;
          await new Promise((r) => setTimeout(r, 20));
        }
      }

      // L'init fait aussi d'autres appels fetch (synchro Drive unifiée :
      // ping/config_read/list_standard), avec le même mock global — on
      // isole donc uniquement les appels mode=deepgram_balance.
      const dgCalls = () => (window.__autoCheckCalls || []).filter((u) => u.indexOf('mode=deepgram_balance') !== -1);

      // L'appel automatique a été lancé pendant l'init (avant même que ce
      // script ne s'exécute) ; on attend juste qu'il ait fini de se
      // résoudre (mock fetch async => au moins un micro-tick).
      await waitUntil(() => dgCalls().length > 0, 2000);

      const calledAutomatically = dgCalls().length >= 1;
      const urlHadModeAndKey = calledAutomatically &&
        dgCalls()[0].indexOf('mode=deepgram_balance') !== -1 &&
        dgCalls()[0].indexOf('dgKey=dg_test_key') !== -1;

      await waitUntil(() => deepgramBalanceResultEl && /\\$7\\.25/.test(deepgramBalanceResultEl.textContent), 2000);
      const resultDisplayedWithoutClick = /\\$7\\.25/.test(deepgramBalanceResultEl.textContent);

      const defaultThresholdIsFifty = deepgramBalanceThresholdEl.value === '50';

      // Pas de second appel caché (ex. doublon depuis startMeeting) : un
      // seul appel mode=deepgram_balance pour tout le cycle de vie du test.
      const onlyOneCall = dgCalls().length === 1;

      window.__TEST__ = {
        done: true,
        calledAutomatically: calledAutomatically,
        urlHadModeAndKey: urlHadModeAndKey,
        resultDisplayedWithoutClick: resultDisplayedWithoutClick,
        defaultThresholdIsFifty: defaultThresholdIsFifty,
        onlyOneCall: onlyOneCall,
        debugCallCount: dgCalls().length,
        debugCalls: window.__autoCheckCalls,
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
  checks.push({ ok: result.calledAutomatically === true, label: 'la vérif du crédit Deepgram part toute seule au chargement de l\'app, sans clic' });
  checks.push({ ok: result.urlHadModeAndKey === true, label: 'l\'appel automatique passe bien par mode=deepgram_balance avec la clé Deepgram sauvegardée' });
  checks.push({ ok: result.resultDisplayedWithoutClick === true, label: 'le solde ($7.25) s\'affiche dans les réglages sans que l\'utilisateur ait cliqué sur le bouton' });
  checks.push({ ok: result.defaultThresholdIsFifty === true, label: 'le seuil d\'alerte par défaut est 50 $ (plus 10 $) quand rien n\'a été sauvegardé' });
  checks.push({ ok: result.onlyOneCall === true, label: 'un seul appel automatique au chargement (pas de doublon)', detail: 'count=' + result.debugCallCount + ' urls=' + JSON.stringify(result.debugCalls) });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = {
  name: 'deepgram-balance-auto-check',
  patchEmbeddings: false,
  injectScript: injectScript,
  presetLocalStorage: presetLocalStorage,
  beforeLoadScript: beforeLoadScript,
  assert: assert,
};
