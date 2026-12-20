// Vérifie l'historique du quota API ajouté le 20/12/2026 : bumpApiUsage
// alimente désormais un historique par jour (30 jours gardés, pas
// seulement "aujourd'hui"), et l'onglet Réglages > Essentiel affiche un
// graphique en barres des 14 derniers jours, recalculé à chaque ouverture.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      localStorage.setItem('souffleur_web_api_usage_history', JSON.stringify({
        '2026-12-18': { groq: 5, gemini: 2, fallback: 0 },
        '2026-12-19': { groq: 10, gemini: 0, fallback: 1 },
      }));
      bumpApiUsage('groq');
      bumpApiUsage('groq');
      bumpApiUsage('gemini');

      setSettingsCat('essentiel');
      const chartHtml = document.getElementById('apiUsageHistoryChart').innerHTML;
      const hasSvg = chartHtml.indexOf('<svg') !== -1;

      const hist = JSON.parse(localStorage.getItem('souffleur_web_api_usage_history') || '{}');
      const todayEntry = hist[todayKey()];
      const todayCorrect = !!todayEntry && todayEntry.groq === 2 && todayEntry.gemini === 1;
      const oldDaysKept = !!hist['2026-12-18'] && !!hist['2026-12-19'];

      // --- plafond 30 jours : un historique déjà plein ne grossit pas indéfiniment ---
      const bigHist = {};
      for (let i = 0; i < 35; i++) { bigHist['2026-01-' + String((i % 28) + 1).padStart(2, '0')] = { groq: 1, gemini: 0, fallback: 0 }; }
      localStorage.setItem('souffleur_web_api_usage_history', JSON.stringify(bigHist));
      bumpApiUsage('groq');
      const histAfterCap = JSON.parse(localStorage.getItem('souffleur_web_api_usage_history') || '{}');
      const cappedAt30 = Object.keys(histAfterCap).length <= 30;

      window.__TEST__ = { done: true, hasSvg, todayCorrect, oldDaysKept, cappedAt30 };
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
  checks.push({ ok: result.hasSvg === true, label: 'le graphique des 14 derniers jours se dessine dans Réglages > Essentiel' });
  checks.push({ ok: result.todayCorrect === true, label: 'l\'entrée du jour est mise à jour à chaque appel API (pas seulement en fin de journée)' });
  checks.push({ ok: result.oldDaysKept === true, label: 'les jours précédents restent dans l\'historique' });
  checks.push({ ok: result.cappedAt30 === true, label: 'l\'historique reste plafonné à 30 jours' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'api-usage-history', patchEmbeddings: false, injectScript: injectScript, assert: assert };
