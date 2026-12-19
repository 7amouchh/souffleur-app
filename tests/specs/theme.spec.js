// Vérifie que le thème (clair/sombre) garde bien 3 niveaux de contraste
// visuellement distincts entre le fond de panneau, le fond des champs de
// texte et le fond des boutons secondaires — la régression corrigée par les
// commits du 19/12/2026 (49d78d0, 9af199e, bd0433b : l'utilisateur avait
// signalé "je ne vois pas de différence" après une première tentative trop
// subtile). On vérifie une distance de couleur minimale, pas une valeur
// exacte, pour ne pas casser le test à chaque réglage fin de palette.

const injectScript = `
  window.__TEST__ = { done: false };
  (function () {
    try {
      function hexToRgb(hex) {
        hex = (hex || '').trim().replace('#', '');
        if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
        const n = parseInt(hex, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      function dist(hexA, hexB) {
        const a = hexToRgb(hexA), b = hexToRgb(hexB);
        return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2));
      }
      function readVars() {
        const cs = getComputedStyle(document.documentElement);
        return {
          panel: cs.getPropertyValue('--panel').trim(),
          inputBg: cs.getPropertyValue('--input-bg').trim(),
          btnSecondaryBg: cs.getPropertyValue('--btn-secondary-bg').trim(),
        };
      }

      applyTheme('dark');
      const dark = readVars();
      applyTheme('light');
      const light = readVars();
      applyTheme('dark'); // remet l'état par défaut

      const MIN_DIST = 18; // distance RGB euclidienne minimale jugée "visiblement différente"
      const darkPanelVsInput = dist(dark.panel, dark.inputBg);
      const darkInputVsButton = dist(dark.inputBg, dark.btnSecondaryBg);
      const lightPanelVsInput = dist(light.panel, light.inputBg);
      const lightInputVsButton = dist(light.inputBg, light.btnSecondaryBg);

      window.__TEST__ = {
        done: true,
        dark: dark, light: light,
        darkPanelVsInput: darkPanelVsInput,
        darkInputVsButton: darkInputVsButton,
        lightPanelVsInput: lightPanelVsInput,
        lightInputVsButton: lightInputVsButton,
        minDist: MIN_DIST,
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
  const min = result.minDist;
  checks.push({ ok: result.darkPanelVsInput >= min, label: 'thème sombre : panneau vs champ texte assez distincts', detail: 'distance=' + result.darkPanelVsInput.toFixed(1) });
  checks.push({ ok: result.darkInputVsButton >= min, label: 'thème sombre : champ texte vs bouton secondaire assez distincts', detail: 'distance=' + result.darkInputVsButton.toFixed(1) });
  checks.push({ ok: result.lightPanelVsInput >= min, label: 'thème clair : panneau vs champ texte assez distincts', detail: 'distance=' + result.lightPanelVsInput.toFixed(1) });
  checks.push({ ok: result.lightInputVsButton >= min, label: 'thème clair : champ texte vs bouton secondaire assez distincts', detail: 'distance=' + result.lightInputVsButton.toFixed(1) });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'theme', patchEmbeddings: false, injectScript: injectScript, assert: assert };
