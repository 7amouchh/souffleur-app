// Vérifie layoutLiveScreenForMeetingType (31/12/2026) : la Transcription
// (#rightColPanel) doit passer en 2 colonnes (épinglée à GAUCHE du
// .live-top-row, Souffleur+Q&R à droite, dépliée et non repliable) quand la
// réunion est en anglais — ou en "Auto" si le contenu récent est
// majoritairement anglais (via detectReplyLanguage, comptage de mots-outils
// FR/EN) — et repasser en bas (position d'origine, après le Souffleur+Q&R)
// en français, dans tous les autres cas, y compris en Entretien quelle que
// soit la langue (le pitch/souffleur priment sur la transcription). Dans
// tous les cas elle doit rester DÉPLIÉE (31/12/2026 : elle ne doit plus
// jamais démarrer repliée). Vérifie aussi que l'état n'est pas retouché
// quand rien n'a changé (pas de reflow/refermeture d'un panneau replié à la
// main par l'utilisateur).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      tabMeetingBtn.click();
      revealedLive = true;
      setupView.classList.add('hidden');
      liveView.classList.remove('hidden');

      const isPinned = () => rightColPanelEl.classList.contains('live-transcript-pinned');
      const isFirstChildOfTopRow = () => rightColPanelEl.parentElement === liveTopRowEl && liveTopRowEl.firstElementChild === rightColPanelEl;
      const originalParent = rightColDefaultParentEl;
      const originalNextSibling = rightColDefaultNextSiblingEl;
      const isAtOriginalPosition = () => rightColPanelEl.parentElement === originalParent
        && rightColPanelEl.nextElementSibling === originalNextSibling;

      // --- Français forcé : jamais épinglé, mais toujours dépliée ---
      meetingType = 'standard';
      meetingLanguage = 'fr';
      recentText = 'this is all english content just in case, never mind the language setting';
      layoutLiveScreenForMeetingType();
      const frNotPinned = !isPinned() && rightColPanelEl.open && isAtOriginalPosition();

      // --- Anglais forcé : toujours épinglé à gauche, dépliée ---
      meetingType = 'standard';
      meetingLanguage = 'en';
      recentText = 'le contenu est entierement en francais ici, peu importe';
      layoutLiveScreenForMeetingType();
      const enPinned = isPinned() && rightColPanelEl.open && isFirstChildOfTopRow();

      // --- Retour au français : redevient non épinglée, à sa position d'origine, toujours dépliée ---
      meetingLanguage = 'fr';
      layoutLiveScreenForMeetingType();
      const backToFrUnpinsAgain = !isPinned() && rightColPanelEl.open && isAtOriginalPosition();

      // --- Auto + contenu majoritairement anglais : bascule en 2 colonnes ---
      meetingType = 'standard';
      meetingLanguage = 'multi';
      recentText = 'the project timeline and the budget review for this quarter and the next quarter as well';
      layoutLiveScreenForMeetingType();
      const autoEnglishPins = isPinned() && rightColPanelEl.open && isFirstChildOfTopRow();

      // --- Auto + contenu majoritairement français : repasse en bas, toujours dépliée ---
      meetingType = 'standard';
      meetingLanguage = 'multi';
      recentText = 'le planning du projet et la revue du budget pour ce trimestre ainsi que le prochain trimestre';
      layoutLiveScreenForMeetingType();
      const autoFrenchUnpins = !isPinned() && rightColPanelEl.open && isAtOriginalPosition();

      // --- Entretien : jamais épinglé, même en anglais, toujours dépliée ---
      meetingType = 'entretien';
      meetingLanguage = 'en';
      recentText = '';
      layoutLiveScreenForMeetingType();
      const entretienNeverPins = !isPinned() && rightColPanelEl.open && isAtOriginalPosition();

      // --- Idempotence : un appel sans changement d'état ne retouche pas le DOM ---
      meetingType = 'standard';
      meetingLanguage = 'en';
      layoutLiveScreenForMeetingType();
      const marker = rightColPanelEl.parentElement;
      rightColPanelEl.open = false; // l'utilisateur referme manuellement...
      layoutLiveScreenForMeetingType(); // ... un appel qui ne change pas l'état voulu (toujours 'en') ne doit pas le rouvrir
      const noReopenWhenUnchanged = rightColPanelEl.open === false && rightColPanelEl.parentElement === marker;

      // --- Souffleur et Questions & Réponses attachés dans la même carte ---
      const souffleurEl = document.getElementById('souffleurPanel');
      const qaEl = document.querySelector('[data-live-pane="qa"]');
      const qaAttachedToSouffleur = !!souffleurEl && !!qaEl && souffleurEl.contains(qaEl);

      // --- Dashboard tout en haut, avant le Souffleur ---
      const dashboardEl = document.getElementById('liveDashboard');
      const dashboardFirst = !!dashboardEl && !!liveTopRowEl
        && !!(dashboardEl.compareDocumentPosition(liveTopRowEl) & Node.DOCUMENT_POSITION_FOLLOWING);

      window.__TEST__ = {
        done: true,
        frNotPinned: frNotPinned,
        enPinned: enPinned,
        backToFrUnpinsAgain: backToFrUnpinsAgain,
        autoEnglishPins: autoEnglishPins,
        autoFrenchUnpins: autoFrenchUnpins,
        entretienNeverPins: entretienNeverPins,
        noReopenWhenUnchanged: noReopenWhenUnchanged,
        qaAttachedToSouffleur: qaAttachedToSouffleur,
        dashboardFirst: dashboardFirst,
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
  checks.push({ ok: result.frNotPinned === true, label: 'Français : Transcription en bas, toujours dépliée, à sa position d\'origine' });
  checks.push({ ok: result.enPinned === true, label: 'English only : Transcription épinglée à gauche du Souffleur, dépliée' });
  checks.push({ ok: result.backToFrUnpinsAgain === true, label: 'repasser en français repasse bien en bas, toujours dépliée' });
  checks.push({ ok: result.autoEnglishPins === true, label: 'Auto + contenu récent majoritairement anglais : bascule en 2 colonnes, dépliée' });
  checks.push({ ok: result.autoFrenchUnpins === true, label: 'Auto + contenu récent majoritairement français : repasse en bas, toujours dépliée' });
  checks.push({ ok: result.entretienNeverPins === true, label: 'Entretien : jamais en 2 colonnes, même en anglais (pitch/souffleur priment), toujours dépliée' });
  checks.push({ ok: result.noReopenWhenUnchanged === true, label: 'un appel sans changement d\'état ne retouche pas le panneau (pas de refermeture forcée intempestive)' });
  checks.push({ ok: result.qaAttachedToSouffleur === true, label: 'Questions & Réponses est attaché à l\'intérieur de la carte Souffleur' });
  checks.push({ ok: result.dashboardFirst === true, label: 'le Dashboard est placé tout en haut, avant le Souffleur' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'live-transcript-split-layout', patchEmbeddings: false, injectScript: injectScript, assert: assert };
