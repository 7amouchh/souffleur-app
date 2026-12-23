// Vérifie checkDeepgramBalance() (24/12/2026) : l'API Management/Balances
// de Deepgram bloque les appels CORS depuis un navigateur, donc la
// vérification du crédit restant passe par le même Apps Script que la
// synchro Drive (mode=deepgram_balance&dgKey=...), comme unified-drive-sync
// pour le reste de la synchro. Mock de fetch (pas d'appel réseau réel).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      driveUrlEl.value = 'https://example.com/macros/exec';
      driveTokenEl.value = 'TEST-TOKEN';
      deepgramKeyEl.value = 'dg_test_key';
      deepgramBalanceThresholdEl.value = '10';

      // --- Cas 1 : config Drive absente -> message d'erreur clair (appel manuel), rien (appel auto) ---
      driveUrlEl.value = '';
      await checkDeepgramBalance(false);
      const manualNoConfigMsgOk = /synchro Google Drive/.test(deepgramBalanceResultEl.textContent);
      deepgramBalanceResultEl.textContent = '';
      const autoResultNoConfig = await checkDeepgramBalance(true);
      const autoNoConfigSilent = autoResultNoConfig === null && deepgramBalanceResultEl.textContent === '';
      driveUrlEl.value = 'https://example.com/macros/exec';

      // --- Cas 2 : clé Deepgram absente -> message d'erreur clair ---
      deepgramKeyEl.value = '';
      await checkDeepgramBalance(false);
      const manualNoKeyMsgOk = /clé API Deepgram/.test(deepgramBalanceResultEl.textContent);
      deepgramKeyEl.value = 'dg_test_key';

      // --- Cas 3 : appel réussi, plusieurs soldes additionnés, en USD, en dessous du seuil -> warning ---
      let seenUrl = null;
      window.fetch = async (url) => {
        seenUrl = String(url);
        return {
          ok: true,
          json: async () => ({
            ok: true,
            projectId: 'proj-123',
            totalBalance: 3.5, // somme déjà faite côté Apps Script (2 + 1.5)
            units: 'usd',
            balances: [{ amount: 2, units: 'usd' }, { amount: 1.5, units: 'usd' }],
            checkedAt: '2026-12-24T00:00:00.000Z',
          }),
        };
      };
      let warnSeen = false;
      const realSetStatus = setStatus;
      setStatus = function (msg, kind) {
        if (kind === 'warn' && /Crédit Deepgram faible/.test(msg)) warnSeen = true;
        return realSetStatus(msg, kind);
      };
      const data = await checkDeepgramBalance(false);
      const urlHasModeAndKey = seenUrl.indexOf('mode=deepgram_balance') !== -1 &&
        seenUrl.indexOf('dgKey=dg_test_key') !== -1 &&
        seenUrl.indexOf('token=TEST-TOKEN') !== -1;
      const dataOk = data.totalBalance === 3.5 && data.units === 'usd';
      const resultTextOk = /\\$3\\.50/.test(deepgramBalanceResultEl.textContent);
      const warningShownBelowThreshold = warnSeen === true;

      // --- Cas 4 : solde au-dessus du seuil -> pas de warning ---
      warnSeen = false;
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ ok: true, totalBalance: 150, units: 'usd', balances: [], checkedAt: '2026-12-24T00:00:00.000Z' }),
      });
      await checkDeepgramBalance(false);
      const noWarningAboveThreshold = warnSeen === false;

      // --- Cas 5 : unités non-USD -> pas de comparaison au seuil (on ne devine pas), juste affiché tel quel ---
      warnSeen = false;
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ ok: true, totalBalance: 1, units: 'minutes', balances: [], checkedAt: '2026-12-24T00:00:00.000Z' }),
      });
      await checkDeepgramBalance(false);
      const nonUsdNoWarning = warnSeen === false;
      const nonUsdDisplayedRaw = /1 minutes/.test(deepgramBalanceResultEl.textContent);

      // --- Cas 6 : erreur réseau/HTTP -> affichée, pas de warning ---
      warnSeen = false;
      window.fetch = async () => { throw new Error('offline'); };
      const errData = await checkDeepgramBalance(false);
      const errorSurfaced = !!errData.error && /offline/.test(deepgramBalanceResultEl.textContent) && warnSeen === false;

      window.__TEST__ = {
        done: true,
        manualNoConfigMsgOk: manualNoConfigMsgOk,
        autoNoConfigSilent: autoNoConfigSilent,
        manualNoKeyMsgOk: manualNoKeyMsgOk,
        urlHasModeAndKey: urlHasModeAndKey,
        dataOk: dataOk,
        resultTextOk: resultTextOk,
        warningShownBelowThreshold: warningShownBelowThreshold,
        noWarningAboveThreshold: noWarningAboveThreshold,
        nonUsdNoWarning: nonUsdNoWarning,
        nonUsdDisplayedRaw: nonUsdDisplayedRaw,
        errorSurfaced: errorSurfaced,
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
  checks.push({ ok: result.manualNoConfigMsgOk === true, label: 'sans config Drive, un appel manuel affiche un message clair' });
  checks.push({ ok: result.autoNoConfigSilent === true, label: 'sans config Drive, un appel auto (démarrage réunion) reste silencieux' });
  checks.push({ ok: result.manualNoKeyMsgOk === true, label: 'sans clé Deepgram, un appel manuel affiche un message clair' });
  checks.push({ ok: result.urlHasModeAndKey === true, label: 'l\'appel passe bien par mode=deepgram_balance avec la clé Deepgram et le token Drive' });
  checks.push({ ok: result.dataOk === true, label: 'le solde total et les unités renvoyés par l\'Apps Script sont bien lus' });
  checks.push({ ok: result.resultTextOk === true, label: 'le solde est affiché formaté en dollars ($3.50)' });
  checks.push({ ok: result.warningShownBelowThreshold === true, label: 'un solde USD sous le seuil déclenche l\'avertissement "Crédit Deepgram faible"' });
  checks.push({ ok: result.noWarningAboveThreshold === true, label: 'un solde USD au-dessus du seuil ne déclenche aucun avertissement' });
  checks.push({ ok: result.nonUsdNoWarning === true, label: 'des unités non-USD ne déclenchent jamais de comparaison au seuil' });
  checks.push({ ok: result.nonUsdDisplayedRaw === true, label: 'des unités non-USD sont affichées telles quelles (pas de "$" inventé)' });
  checks.push({ ok: result.errorSurfaced === true, label: 'une erreur réseau est affichée sans déclencher de faux avertissement de solde' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'deepgram-balance-check', patchEmbeddings: false, injectScript: injectScript, assert: assert };
