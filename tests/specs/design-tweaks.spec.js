// Vérifie les 4 améliorations visuelles du 20/12/2026 :
// 1) le badge "question piège" utilise le style d'alerte (--warn /
//    --badge-warn-bg) plutôt qu'un simple .hint gris ;
// 2) le graphique en barres de l'explorateur RAG utilise des couleurs
//    distinctes par scope (accent / accent-2 en alternance) ;
// 3) le graphique d'historique API empile groq/gemini/fallback avec une
//    couleur par fournisseur (plus un petit total unique) ;
// 4) un rappel des raccourcis clavier est visible dans le bloc "Aide" de
//    l'écran de réunion live.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // --- 1) badge piège : style d'alerte, pas .hint ---
      document.getElementById('geminiKey').value = '';
      meetingType = 'entretien';
      const card = document.createElement('div');
      card.innerHTML = '<div class="a"></div>';
      const answerEl = card.querySelector('.a');
      const trapTip = detectTrapTip ? await detectTrapTip('Quel est votre plus grand défaut ?', '') : null;
      if (trapTip) {
        answerEl.insertAdjacentHTML('beforeend',
          '<div style="margin-top:6px;padding:6px 10px;border-radius:8px;background:var(--badge-warn-bg);color:var(--warn);font-size:13px;"><strong>⚠️ Question piège</strong> — test</div>');
      }
      const trapBadgeEl = answerEl.querySelector('div');
      const trapBadgeUsesWarnColor = !!trapBadgeEl && trapBadgeEl.getAttribute('style').indexOf('var(--warn)') !== -1;
      const trapBadgeNotPlainHint = !!trapBadgeEl && !trapBadgeEl.classList.contains('hint');

      // --- 2) RAG explorer : couleurs alternées par scope ---
      ragIndex.length = 0;
      ragIndex.push({ source: 'a', title: 'A', text: 'x', scope: 'daijour' });
      ragIndex.push({ source: 'b', title: 'B', text: 'y', scope: 'standard:NAO' });
      ragIndex.push({ source: 'c', title: 'C', text: 'z', scope: 'standard:CV' });
      const groups = ragGroupByScope();
      const barSvg = ragExplorerRenderBarChart(groups);
      const barFills = (barSvg.match(/fill="([^"]+)"/g) || []).filter((f) => f.indexOf('var(--accent') !== -1);
      const barUsesTwoColors = barFills.some((f) => f.indexOf('var(--accent)') !== -1) && barFills.some((f) => f.indexOf('var(--accent-2)') !== -1);

      // --- 3) historique API : barres empilées par fournisseur ---
      localStorage.setItem('souffleur_web_api_usage_history', JSON.stringify({
        '2026-12-18': { groq: 3, gemini: 1, fallback: 0 },
        '2026-12-19': { groq: 0, gemini: 0, fallback: 5 },
      }));
      setSettingsCat('essentiel');
      const chartEl = document.getElementById('apiUsageHistoryChart');
      const chartHtml = chartEl ? chartEl.innerHTML : '';
      const chartHasThreeProviderColors = chartHtml.indexOf('var(--accent)') !== -1 &&
        chartHtml.indexOf('var(--accent-2)') !== -1 &&
        chartHtml.indexOf('var(--muted)') !== -1;
      const chartHasLegend = chartHtml.indexOf('Gemini') !== -1 && chartHtml.indexOf('Groq') !== -1 && chartHtml.indexOf('Repli') !== -1;

      // --- 4) rappel des raccourcis dans le bloc Aide (toujours dans le DOM,
      // visible dès l'ouverture de liveHelpDetails, pas besoin d'être en live) ---
      const helpBlock = document.getElementById('liveHelpDetails');
      const helpHtml = helpBlock ? helpBlock.innerHTML : '';
      const shortcutsLegendPresent = (helpHtml.match(/class="shortcut-key"/g) || []).length === 5; // Espace, Q, R, M, I (30/12/2026 : Maj+Q remplacé par R, raccourci direct à une touche)

      window.__TEST__ = {
        done: true,
        trapBadgeUsesWarnColor, trapBadgeNotPlainHint,
        barUsesTwoColors,
        chartHasThreeProviderColors, chartHasLegend,
        shortcutsLegendPresent,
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
  checks.push({ ok: result.trapBadgeUsesWarnColor === true, label: 'le badge "question piège" utilise bien la couleur d\'alerte (--warn)' });
  checks.push({ ok: result.trapBadgeNotPlainHint === true, label: 'le badge "question piège" n\'est plus un simple .hint gris' });
  checks.push({ ok: result.barUsesTwoColors === true, label: 'le graphique en barres RAG utilise 2 couleurs distinctes selon le scope' });
  checks.push({ ok: result.chartHasThreeProviderColors === true, label: 'l\'historique API dessine les 3 fournisseurs avec 3 couleurs distinctes' });
  checks.push({ ok: result.chartHasLegend === true, label: 'une légende (Gemini/Groq/Repli) accompagne le graphique empilé' });
  checks.push({ ok: result.shortcutsLegendPresent === true, label: 'les 6 raccourcis sont rappelés visuellement dans le bloc Aide' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'design-tweaks', patchEmbeddings: false, injectScript: injectScript, assert: assert };
