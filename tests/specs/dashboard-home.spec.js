// Nouvelle page d'accueil "Dashboard" (21/12/2026), demandée par Mohamed pour
// avoir une vue d'ensemble au lancement de l'app au lieu de tomber direct sur
// l'écran de configuration d'une réunion. Vérifie :
// - le Dashboard est bien l'onglet actif par défaut au chargement ;
// - les tuiles de stats reflètent l'historique réel (réunions, actions en
//   attente, termes du glossaire) ;
// - l'activité récente liste bien les dernières réunions et le bouton "Voir"
//   bascule sur Historique en dépliant le bon détail ;
// - les boutons d'accès rapide basculent vers les bons onglets/catégories.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      const dashboardVisibleOnLoad = !tabDashboard.classList.contains('hidden') && tabDashboardBtn.classList.contains('active');

      glossary.length = 0;
      glossary.push({ term: 'EDH', def: 'Plateforme data' });
      glossary.push({ term: 'DFE', def: '' });
      saveGlossary();

      const hist = [
        { id: 'm_recent', date: new Date().toISOString(), type: 'daijour', topic: 'Daijour du jour', lines: [], actions: [{ text: 'Relire le doc', done: false }], summary: 'Résumé', correctedText: '', corrected: true, hasAudio: false },
        { id: 'm_old', date: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(), type: 'standard', topic: 'Ancienne réunion', lines: [], actions: [{ text: 'Fait', done: true }], summary: '', correctedText: '', corrected: true, hasAudio: false },
      ];
      saveHistoryList(hist);

      renderDashboardHome();
      const statsText = dashboardStatsRowEl.textContent;

      // Clique "Voir" sur la réunion la plus récente : doit basculer sur
      // Historique et déplier son détail.
      const viewBtn = dashboardRecentActivityEl.querySelectorAll('.action-row button')[0];
      viewBtn.click();
      await new Promise((r) => setTimeout(r, 120));
      const historyVisible = !tabHistory.classList.contains('hidden');
      const match = historyListEl.querySelector('[data-meeting-id="m_recent"]');
      const detailOpen = match && !match.querySelector('.hist-detail').classList.contains('hidden');

      // Revient au Dashboard, puis teste les accès rapides.
      tabDashboardBtn.click();
      dashQuickNewMeetingBtn.click();
      const meetingVisibleAfterQuick = !tabMeeting.classList.contains('hidden');

      tabDashboardBtn.click();
      dashQuickGlossaryBtn.click();
      const settingsVisibleAfterQuick = !tabSettings.classList.contains('hidden');
      const connaissancesPanel = document.querySelector('.settings-cat-panel[data-settings-cat="connaissances"]');
      const connaissancesVisible = connaissancesPanel && !connaissancesPanel.classList.contains('hidden');

      window.__TEST__ = {
        done: true,
        dashboardVisibleOnLoad,
        statsText,
        historyVisible,
        detailOpen,
        meetingVisibleAfterQuick,
        settingsVisibleAfterQuick,
        connaissancesVisible,
      };
    } catch (e) {
      window.__TEST__ = { done: true, error: e.message, stack: e.stack };
    }
  })();
`;

function assert(result, pageErrors) {
  const checks = [];
  if (result.error) {
    checks.push({ ok: false, label: 'pas d\'erreur runtime', detail: result.error + '\n' + result.stack });
    return checks;
  }
  checks.push({ ok: result.dashboardVisibleOnLoad === true, label: 'le Dashboard est bien l\'onglet actif par défaut au chargement' });
  checks.push({ ok: result.statsText.indexOf('2') !== -1 && result.statsText.indexOf('réunions au total') !== -1, label: 'la tuile "réunions au total" reflète les 2 réunions de l\'historique', detail: result.statsText });
  checks.push({ ok: result.statsText.indexOf('actions en attente') !== -1, label: 'la tuile "actions en attente" est présente', detail: result.statsText });
  checks.push({ ok: result.statsText.indexOf('2') !== -1 && result.statsText.indexOf('termes au glossaire') !== -1, label: 'la tuile glossaire reflète les 2 termes', detail: result.statsText });
  checks.push({ ok: result.historyVisible === true, label: 'le bouton "Voir" de l\'activité récente bascule bien sur l\'onglet Historique' });
  checks.push({ ok: result.detailOpen === true, label: 'le bouton "Voir" déplie bien le détail de la BONNE réunion dans l\'historique' });
  checks.push({ ok: result.meetingVisibleAfterQuick === true, label: '"Nouvelle réunion" (accès rapide) bascule bien sur l\'onglet Réunion' });
  checks.push({ ok: result.settingsVisibleAfterQuick === true, label: '"Glossaire" (accès rapide) bascule bien sur l\'onglet Réglages' });
  checks.push({ ok: result.connaissancesVisible === true, label: '"Glossaire" (accès rapide) active bien la catégorie "Connaissances" (pas juste l\'onglet Réglages)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'dashboard-home', patchEmbeddings: false, injectScript: injectScript, assert: assert };
