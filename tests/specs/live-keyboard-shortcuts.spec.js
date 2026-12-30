// Vérifie les raccourcis clavier ajoutés le 20/12/2026 pour l'écran de
// réunion en direct : Espace (pause/reprise), Q (capter une question),
// Maj+Q (répondre au dernier passage), M (couper le micro), I (« au micro :
// c'est moi »). Actifs uniquement pendant la réunion (revealedLive) et
// jamais pendant une saisie de texte (input/textarea focus).
//
// 30/12/2026 : on simule désormais via e.key (le CARACTÈRE produit, qui
// respecte la disposition clavier active), pas via e.code (la position
// PHYSIQUE sur un clavier QWERTY de référence, quelle que soit la
// disposition réelle). Mohamed est sur un clavier AZERTY : la touche
// imprimée "Q" y est physiquement à la position de "A" sur QWERTY, donc
// e.code valait 'KeyA' et jamais 'KeyQ' quand il appuyait dessus — le
// raccourci ne se déclenchait jamais. e.key, lui, vaut bien 'q' quelle que
// soit la disposition, d'où le changement du code applicatif (voir le
// gestionnaire keydown) et de cette simulation.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // Depuis l'ajout du Dashboard (21/12/2026) comme page d'accueil par
      // défaut, l'onglet Réunion (et donc l'écran live qu'il contient) n'est
      // plus visible tant qu'on n'a pas cliqué dessus : sans ce clic, les
      // boutons de l'écran live ont un offsetParent null (ancêtre caché) et
      // les raccourcis clavier, qui vérifient la visibilité réelle du
      // bouton avant de cliquer dessus, resteraient silencieusement inactifs.
      tabMeetingBtn.click();
      revealedLive = true;
      setupView.classList.add('hidden');
      liveView.classList.remove('hidden');

      const calls = { pause: 0, capture: 0, answerLast: 0, mute: 0, micIsMe: 0 };
      souffleurPauseBtn.addEventListener('click', () => calls.pause++);
      captureQuestionBtn.addEventListener('click', () => calls.capture++);
      answerLastBtn.addEventListener('click', () => calls.answerLast++);
      muteMicBtn.addEventListener('click', () => calls.mute++);
      micIsMeBtn.addEventListener('click', () => calls.micIsMe++);

      function setActive(el) { Object.defineProperty(document, 'activeElement', { value: el, configurable: true }); }
      // key = le caractère réellement produit (respecte la disposition active,
      // AZERTY ou QWERTY) ; code = la position physique QWERTY de référence,
      // volontairement DIFFÉRENTE ici pour prouver que seul e.key compte
      // désormais (un clavier AZERTY enverrait par ex. code:'KeyA' pour la
      // touche imprimée "Q", ce que ce 'codeDecoy' simule).
      function press(key, shiftKey, codeDecoy) {
        document.dispatchEvent(new KeyboardEvent('keydown', {
          key, code: codeDecoy || 'KeyA', shiftKey: !!shiftKey, bubbles: true, cancelable: true,
        }));
      }

      // --- les 6 raccourcis déclenchent le bon bouton pendant la réunion ---
      setActive(document.body);
      press(' ', false, 'Space');
      press('q', false);
      press('Q', true); // Maj+Q : toujours actif en secours, Shift fait passer e.key en majuscule
      press('r', false); // 30/12/2026 : raccourci direct à une touche pour "répondre au dernier passage"
      press('m', false);
      press('i', false);
      const allFiredOnce = calls.pause === 1 && calls.capture === 1 && calls.answerLast === 2 && calls.mute === 1 && calls.micIsMe === 1;

      // --- garde-fou : ignoré si le focus est dans un champ texte ---
      const input = document.getElementById('freeChatInput');
      setActive(input);
      press('m', false);
      const ignoredWhileTyping = calls.mute === 1; // pas de 2e appel

      // --- garde-fou : ignoré hors écran de réunion live ---
      setActive(document.body);
      revealedLive = false;
      press('i', false);
      const ignoredWhenNotLive = calls.micIsMe === 1; // pas de 2e appel

      window.__TEST__ = { done: true, allFiredOnce: allFiredOnce, ignoredWhileTyping: ignoredWhileTyping, ignoredWhenNotLive: ignoredWhenNotLive };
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
  checks.push({ ok: result.allFiredOnce === true, label: 'les 6 raccourcis déclenchent chacun leur bouton (Espace/Q/Maj+Q/R/M/I, R et Maj+Q ciblant le même bouton)' });
  checks.push({ ok: result.ignoredWhileTyping === true, label: 'un raccourci est ignoré quand le focus est dans un champ texte' });
  checks.push({ ok: result.ignoredWhenNotLive === true, label: 'un raccourci est ignoré hors de l\'écran de réunion live' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'live-keyboard-shortcuts', patchEmbeddings: false, injectScript: injectScript, assert: assert };
