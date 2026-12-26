// Vérifie (26/12/2026) la refonte du bloc "Crédit Deepgram" : plus de champ
// de seuil visible en permanence (repro de la plainte "je n'ai pas aimé
// meme chose que le menu principal à gauche qui se replie") — le seuil est
// maintenant caché derrière une icône crayon (#deepgramThresholdToggleBtn)
// qui révèle/masque #deepgramThresholdEdit au clic (classe .hidden), comme
// le menu latéral replié mais au clic plutôt qu'au survol. Vérifie aussi que
// le bloc de résultat change de couleur (classe 'ok'/'warn'/'muted') selon
// le statut, via setDeepgramBalanceStatusClass().

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // --- Le panneau de seuil est replié par défaut ---
      const startsHidden = deepgramThresholdEditEl.classList.contains('hidden');
      const toggleStartsInactive = !deepgramThresholdToggleBtn.classList.contains('active');

      // --- Un clic le déplie ---
      deepgramThresholdToggleBtn.click();
      const opensOnClick = !deepgramThresholdEditEl.classList.contains('hidden') &&
        deepgramThresholdToggleBtn.classList.contains('active');

      // --- Un second clic le replie ---
      deepgramThresholdToggleBtn.click();
      const closesOnSecondClick = deepgramThresholdEditEl.classList.contains('hidden') &&
        !deepgramThresholdToggleBtn.classList.contains('active');

      // --- Statut "pas configuré" (bouton manuel) : classe 'muted' ---
      driveUrlEl.value = '';
      await checkDeepgramBalance(false);
      const notConfiguredIsMuted = deepgramBalanceResultEl.className.indexOf('muted') !== -1;

      // --- Statut "solde correct" (au-dessus du seuil) : classe 'ok' ---
      driveUrlEl.value = 'https://example.com/macros/exec';
      driveTokenEl.value = 'TEST-TOKEN';
      deepgramKeyEl.value = 'dg_test_key';
      deepgramBalanceThresholdEl.value = '50';
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ ok: true, totalBalance: 150, units: 'usd', balances: [], checkedAt: '2026-12-26T00:00:00.000Z' }),
      });
      await checkDeepgramBalance(false);
      const aboveThresholdIsOk = deepgramBalanceResultEl.className.indexOf('ok') !== -1 &&
        deepgramBalanceResultEl.className.indexOf('warn') === -1;

      // --- Statut "solde faible" (sous le seuil) : classe 'warn' ---
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ ok: true, totalBalance: 12, units: 'usd', balances: [], checkedAt: '2026-12-26T00:00:00.000Z' }),
      });
      await checkDeepgramBalance(false);
      const belowThresholdIsWarn = deepgramBalanceResultEl.className.indexOf('warn') !== -1;

      // --- Statut "erreur" : classe 'warn' aussi ---
      window.fetch = async () => { throw new Error('offline'); };
      await checkDeepgramBalance(false);
      const errorIsWarn = deepgramBalanceResultEl.className.indexOf('warn') !== -1;

      window.__TEST__ = {
        done: true,
        startsHidden: startsHidden,
        toggleStartsInactive: toggleStartsInactive,
        opensOnClick: opensOnClick,
        closesOnSecondClick: closesOnSecondClick,
        notConfiguredIsMuted: notConfiguredIsMuted,
        aboveThresholdIsOk: aboveThresholdIsOk,
        belowThresholdIsWarn: belowThresholdIsWarn,
        errorIsWarn: errorIsWarn,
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
  checks.push({ ok: result.startsHidden === true, label: 'le panneau de seuil est replié par défaut (pas de champ visible en permanence)' });
  checks.push({ ok: result.toggleStartsInactive === true, label: 'le bouton crayon n\'est pas actif au départ' });
  checks.push({ ok: result.opensOnClick === true, label: 'cliquer sur le crayon déplie le panneau de seuil' });
  checks.push({ ok: result.closesOnSecondClick === true, label: 'un second clic replie le panneau de seuil' });
  checks.push({ ok: result.notConfiguredIsMuted === true, label: 'statut "pas configuré" affiché en gris (classe muted)' });
  checks.push({ ok: result.aboveThresholdIsOk === true, label: 'solde au-dessus du seuil affiché en couleur "ok"' });
  checks.push({ ok: result.belowThresholdIsWarn === true, label: 'solde sous le seuil affiché en couleur "warn"' });
  checks.push({ ok: result.errorIsWarn === true, label: 'une erreur de vérification est affichée en couleur "warn"' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'deepgram-balance-threshold-toggle', patchEmbeddings: false, injectScript: injectScript, assert: assert };
