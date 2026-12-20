// Vérifie les 3 améliorations "modernisation" du 20/12/2026 :
// 1) échelle de rayons d'angle à 3 niveaux (--radius-sm/--radius-control/--radius-lg)
//    appliquée aux cartes/panneaux (plus de valeurs disparates en dur) ;
// 2) effet d'élévation au survol sur les cartes de suggestions (#suggestions .item)
//    en plus du simple changement de couleur de bordure déjà présent ;
// 3) apparition en cascade des lignes de l'historique des réunions (chaque ligne
//    arrive avec un léger décalage plutôt que tout d'un coup).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // --- 1) échelle de rayons : les tokens existent et sont bien appliqués
      //     au panneau principal et aux cartes de suggestion ---
      const rootStyles = getComputedStyle(document.documentElement);
      const radiusSm = rootStyles.getPropertyValue('--radius-sm').trim();
      const radiusLg = rootStyles.getPropertyValue('--radius-lg').trim();
      const radiusControl = rootStyles.getPropertyValue('--radius-control').trim();
      const tokensDefined = !!radiusSm && !!radiusLg && !!radiusControl;

      const panelEl = document.querySelector('.panel');
      const panelRadius = panelEl ? getComputedStyle(panelEl).borderRadius : '';
      const panelUsesLg = panelRadius === radiusLg;

      // --- 2) élévation au survol des cartes de suggestion ---
      suggestionsEl.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'item';
      card.innerHTML = '<div class="q">Q</div><div class="a-short">A</div>';
      suggestionsEl.appendChild(card);
      const beforeTransform = getComputedStyle(card).transform;
      // On ne peut pas simuler un vrai :hover en CSS pur sans piloter la souris,
      // donc on vérifie la règle elle-même plutôt que l'état calculé.
      const cssText = Array.from(document.styleSheets)
        .flatMap((sheet) => { try { return Array.from(sheet.cssRules); } catch (e) { return []; } })
        .filter((r) => r.selectorText === '#suggestions .item:hover')
        .map((r) => r.style.cssText)
        .join(' | ');
      const suggestionHoverHasTransform = cssText.indexOf('transform') !== -1;
      const suggestionHoverHasShadow = cssText.indexOf('box-shadow') !== -1;

      // --- 3) apparition en cascade de l'historique ---
      localStorage.setItem('souffleur_web_history', JSON.stringify([
        { id: 'm1', topic: 'Réunion A', date: new Date().toISOString(), lines: [], actions: [], corrected: false },
        { id: 'm2', topic: 'Réunion B', date: new Date().toISOString(), lines: [], actions: [], corrected: false },
        { id: 'm3', topic: 'Réunion C', date: new Date().toISOString(), lines: [], actions: [], corrected: false },
      ]));
      renderHistory();
      const rows = Array.from(historyListEl.querySelectorAll('.history-item'));
      const allHaveStaggerClass = rows.length === 3 && rows.every((r) => r.classList.contains('stagger-in'));
      const delays = rows.map((r) => parseFloat(r.style.animationDelay) || 0);
      const delaysIncrease = delays.length === 3 && delays[0] < delays[1] && delays[1] < delays[2];

      window.__TEST__ = {
        done: true,
        tokensDefined, panelUsesLg,
        suggestionHoverHasTransform, suggestionHoverHasShadow,
        allHaveStaggerClass, delaysIncrease,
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
  checks.push({ ok: result.tokensDefined === true, label: 'les tokens --radius-sm/--radius-control/--radius-lg existent' });
  checks.push({ ok: result.panelUsesLg === true, label: 'le panneau principal (.panel) utilise --radius-lg' });
  checks.push({ ok: result.suggestionHoverHasTransform === true, label: 'le survol d\'une carte de suggestion applique un transform (décollement)' });
  checks.push({ ok: result.suggestionHoverHasShadow === true, label: 'le survol d\'une carte de suggestion applique une ombre portée' });
  checks.push({ ok: result.allHaveStaggerClass === true, label: 'chaque ligne de l\'historique porte bien la classe d\'apparition en cascade' });
  checks.push({ ok: result.delaysIncrease === true, label: 'le délai d\'apparition augmente ligne après ligne (effet cascade)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'modernisation-tweaks', patchEmbeddings: false, injectScript: injectScript, assert: assert };
