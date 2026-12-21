// Dashboard "dense / data-driven" (22/12/2026), demandé par Mohamed après
// avoir refusé un précédent essai (bento grid + glassmorphism + icônes en
// dégradé, revert le même jour) : au lieu de styliser plus fort les mêmes
// tuiles texte, remplace une partie du Dashboard par des mini-graphiques
// dérivés de l'historique réel (pas de donnée inventée) :
// - réunions par semaine (8 dernières semaines) ;
// - actions faites vs en attente ;
// - réunions par type (Daijour/Standard/Entretien).
// Vérifie que les 3 graphiques comptent juste, et que l'état vide (aucune
// réunion/action) affiche un message plutôt qu'un graphique cassé.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // --- état vide : pas de réunion du tout ---
      saveHistoryList([]);
      renderMeetingsPerWeekChart('dashboardMeetingsPerWeekChart');
      renderActionsBreakdownChart('dashboardActionsChart');
      renderMeetingsByTypeChart('dashboardMeetingsByTypeChart');
      const emptyWeekHint = dashboardMeetingsPerWeekChart.textContent.indexOf('instant') !== -1;
      const emptyActionsHint = dashboardActionsChart.textContent.indexOf('instant') !== -1;
      const emptyTypeHint = dashboardMeetingsByTypeChart.textContent.indexOf('instant') !== -1;

      // --- données réelles : 2 réunions cette semaine, 1 il y a 3 semaines ---
      const now = Date.now();
      const day = 24 * 3600 * 1000;
      const hist = [
        { id: 'm1', date: new Date(now - 1 * day).toISOString(), type: 'daijour', topic: 'R1', lines: [], actions: [{ text: 'a', done: true }, { text: 'b', done: false }], summary: '', correctedText: '', corrected: true, hasAudio: false },
        { id: 'm2', date: new Date(now - 2 * day).toISOString(), type: 'standard', topic: 'R2', lines: [], actions: [{ text: 'c', done: true }], summary: '', correctedText: '', corrected: true, hasAudio: false },
        { id: 'm3', date: new Date(now - 22 * day).toISOString(), type: 'daijour', topic: 'R3', lines: [], actions: [{ text: 'd', done: false }], summary: '', correctedText: '', corrected: true, hasAudio: false },
      ];
      saveHistoryList(hist);

      renderMeetingsPerWeekChart('dashboardMeetingsPerWeekChart');
      renderActionsBreakdownChart('dashboardActionsChart');
      renderMeetingsByTypeChart('dashboardMeetingsByTypeChart');

      // Semaine courante (dernière barre) doit porter le texte "2" (m1+m2) ;
      // la réunion d'il y a 22 jours doit apparaître dans une barre antérieure.
      const weekSvg = dashboardMeetingsPerWeekChart.querySelector('svg');
      const weekTexts = Array.from(weekSvg.querySelectorAll('text')).map((t) => t.textContent);
      const currentWeekHasTwo = weekTexts.indexOf('2') !== -1;
      const oldWeekHasOne = weekTexts.indexOf('1') !== -1;

      // Actions : 2 faites (a, c), 2 en attente (b, d)
      const actionsText = dashboardActionsChart.textContent;
      const actionsCorrect = actionsText.indexOf('2 terminées') !== -1 && actionsText.indexOf('2 en attente') !== -1;

      // Type : 2 Daijour, 1 Standard, 0 Entretien
      const typeText = dashboardMeetingsByTypeChart.textContent;
      const typeCorrect = /Daijour[\\s\\S]*2/.test(typeText) && /Standard[\\s\\S]*1/.test(typeText);

      window.__TEST__ = {
        done: true,
        emptyWeekHint, emptyActionsHint, emptyTypeHint,
        currentWeekHasTwo, oldWeekHasOne,
        actionsCorrect, typeCorrect,
      };
    } catch (e) {
      window.__TEST__ = { done: true, error: e.message, stack: e.stack };
    }
  })();
`;

function assert(result) {
  const checks = [];
  if (result.error) {
    checks.push({ ok: false, label: 'exécution sans erreur', detail: result.error + '\n' + result.stack });
    return checks;
  }
  checks.push({ ok: result.emptyWeekHint, label: 'graphique "réunions/semaine" : message si aucune réunion' });
  checks.push({ ok: result.emptyActionsHint, label: 'graphique "actions" : message si aucune action' });
  checks.push({ ok: result.emptyTypeHint, label: 'graphique "par type" : message si aucune réunion' });
  checks.push({ ok: result.currentWeekHasTwo, label: 'réunions/semaine : la semaine courante compte bien 2 réunions' });
  checks.push({ ok: result.oldWeekHasOne, label: 'réunions/semaine : la réunion d\'il y a 3 semaines compte dans une barre antérieure' });
  checks.push({ ok: result.actionsCorrect, label: 'actions : 2 terminées / 2 en attente (compte juste)' });
  checks.push({ ok: result.typeCorrect, label: 'par type : 2 Daijour / 1 Standard (compte juste)' });
  return checks;
}

module.exports = { name: 'dashboard-charts', injectScript, assert };
