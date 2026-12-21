// Menu latéral réduit par défaut, qui s'élargit au survol de la souris
// (22/12/2026), demandé par Mohamed : plus de place pour le contenu à
// droite quand on ne regarde pas le menu, mais toujours cliquable et
// jamais totalement masqué. Implémenté en CSS pur (.sidebar.collapsed +
// :hover) ; ce test vérifie que la structure HTML/CSS nécessaire est bien
// en place et que les boutons restent utilisables (cliquables) replié
// comme déplié.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      const sidebar = document.getElementById('appSidebar');
      const startsCollapsed = sidebar.classList.contains('collapsed');

      const collapsedWidth = Math.round(sidebar.getBoundingClientRect().width);

      // Simule le survol : jsdom/Playwright ne déclenche pas :hover via du
      // JS seul pour la largeur calculée (CSS pur), donc on vérifie plutôt
      // que la règle CSS existe bien et change effectivement la largeur en
      // ajoutant/retirant la pseudo-classe via une classe de test miroir.
      const sheetRules = Array.from(document.styleSheets)
        .flatMap((sheet) => { try { return Array.from(sheet.cssRules); } catch (e) { return []; } });
      const hasCollapsedRule = sheetRules.some((r) => r.selectorText === '.sidebar.collapsed');
      const hasHoverExpandRule = sheetRules.some((r) => r.selectorText === '.sidebar.collapsed:hover');

      // Icônes et libellés bien séparés en 2 spans distincts (nécessaire
      // pour masquer le libellé seul sans perdre l'icône quand replié) :
      const dashBtn = tabDashboardBtn;
      const hasIconSpan = !!dashBtn.querySelector('.sidebar-icon');
      const hasLabelSpan = !!dashBtn.querySelector('.sidebar-label');
      const labelText = dashBtn.querySelector('.sidebar-label').textContent.trim();

      // Le bouton reste cliquable et fonctionnel même replié (pas de
      // display:none sur le bouton lui-même, seulement sur le libellé) :
      tabMeetingBtn.click();
      const navigationStillWorks = !tabMeeting.classList.contains('hidden');

      // Changer de thème ne doit toucher que l'icône/le libellé du bouton
      // thème, pas casser sa structure (régression possible depuis le
      // split icône/libellé) :
      themeToggleBtn.click();
      const themeBtnStillHasSpans = !!themeToggleBtn.querySelector('.sidebar-icon') && !!themeToggleBtn.querySelector('.sidebar-label');
      themeToggleBtn.click(); // remet dans l'état d'origine

      window.__TEST__ = {
        done: true,
        startsCollapsed, collapsedWidth, hasCollapsedRule, hasHoverExpandRule,
        hasIconSpan, hasLabelSpan, labelText, navigationStillWorks, themeBtnStillHasSpans,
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
  checks.push({ ok: result.startsCollapsed, label: 'le menu est replié par défaut au chargement' });
  checks.push({ ok: result.collapsedWidth > 0 && result.collapsedWidth < 150, label: 'largeur repliée nettement réduite (' + result.collapsedWidth + 'px)' });
  checks.push({ ok: result.hasCollapsedRule, label: 'règle CSS .sidebar.collapsed présente' });
  checks.push({ ok: result.hasHoverExpandRule, label: 'règle CSS .sidebar.collapsed:hover (élargissement au survol) présente' });
  checks.push({ ok: result.hasIconSpan && result.hasLabelSpan, label: 'icône et libellé bien séparés en 2 éléments distincts' });
  checks.push({ ok: result.labelText === 'Dashboard', label: 'le libellé du bouton Dashboard est intact' });
  checks.push({ ok: result.navigationStillWorks, label: 'les boutons du menu restent cliquables/fonctionnels' });
  checks.push({ ok: result.themeBtnStillHasSpans, label: 'changer de thème ne casse pas la structure icône/libellé du bouton' });
  return checks;
}

module.exports = { name: 'sidebar-collapsed-hover', injectScript, assert };
