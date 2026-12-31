(function () {
  const $ = (id) => document.getElementById(id);
  const deepgramKeyEl = $('deepgramKey');
  const groqKeyEl = $('groqKey');
  const geminiKeyEl = $('geminiKey');
  const cohereKeyEl = $('cohereKey');
  const sambanovaKeyEl = $('sambanovaKey');
  const museKeyEl = $('museKey');
  const startChecklistEl = $('startChecklist');
  const fallbackKeyEl = $('fallbackKey');
  const fallbackBaseUrlEl = $('fallbackBaseUrl');
  const fallbackModelEl = $('fallbackModel');
  const contextEl = $('context');
  const notesDetailsEl = $('notesDetails');
  const myNameInput = $('myNameInput');
  const topicInput = $('topicInput');
  const topicListWrap = $('topicListWrap');
  const subjectHistoryWrap = $('subjectHistoryWrap');
  const subjectHistoryListEl = $('subjectHistoryList');
  const subjectPickWrap = $('subjectPickWrap');
  const subjectPickCardsEl = $('subjectPickCards');
  const discussionCardsEl = $('discussionCards');
  const newDiscussionInput = $('newDiscussionInput');
  const newDiscussionSubjectEl = $('newDiscussionSubject');
  const addDiscussionBtn = $('addDiscussionBtn');
  const resetDiscussionsBtn = $('resetDiscussionsBtn');
  const standardListWrap = $('standardListWrap');
  const entretienCvEl = $('entretienCv');
  const entretienCvFileInput = $('entretienCvFileInput');
  const entretienJobDescEl = $('entretienJobDesc');
  const entretienGoalsEl = $('entretienGoals');
  const entretienPitchEl = $('entretienPitch');
  const stepEntretienEl = $('stepEntretien');
  const genPracticeQuestionsBtn = $('genPracticeQuestionsBtn');
  const practiceQuestionsListEl = $('practiceQuestionsList');
  const pitchDetailsEl = $('pitchDetails');
  const livePitchColHeadingEl = $('livePitchColHeading');
  const entretienPhaseStepsEl = $('entretienPhaseSteps');
  const entretienPhaseBtn = $('entretienPhaseBtn');
  const pitchTextEl = $('pitchText');
  const entretienToolsDetailsEl = $('entretienToolsDetails');
  const rightColPanelEl = $('rightColPanel');
  const liveTopRowEl = document.querySelector('.live-top-row');
  // Position d'origine de la Transcription dans le HTML (après le panneau
  // Q&R), capturée une fois avant toute manipulation — sert de point de
  // retour fixe quand on la "dépingle" du live-top-row (31/12/2026, voir
  // layoutLiveScreenForMeetingType), plutôt que de recalculer une position
  // relative au Dashboard qui a pu bouger entre-temps.
  const rightColDefaultParentEl = rightColPanelEl ? rightColPanelEl.parentElement : null;
  const rightColDefaultNextSiblingEl = rightColPanelEl ? rightColPanelEl.nextElementSibling : null;
  const liveRecruiterQuestionsBtn = $('liveRecruiterQuestionsBtn');
  const liveRecruiterQuestionsListEl = $('liveRecruiterQuestionsList');
  const recruiterQuestionsPanelEl = $('recruiterQuestionsPanel');
  const genRecruiterQuestionsBtn = $('genRecruiterQuestionsBtn');
  const recruiterQuestionsListEl = $('recruiterQuestionsList');
  const standardDiscussionCardsEl = $('standardDiscussionCards');
  const newStandardDiscussionInput = $('newStandardDiscussionInput');
  const addStandardDiscussionBtn = $('addStandardDiscussionBtn');
  const standardDeleteWrap = $('standardDeleteWrap');
  const deleteStandardDiscussionBtn = $('deleteStandardDiscussionBtn');
  const standardKbWrap = $('standardKbWrap');
  const standardKbFileInput = $('standardKbFileInput');
  const standardKbStatusEl = $('standardKbStatus');
  const clearStandardKbBtn = $('clearStandardKbBtn');
  const standardHistoryWrap = $('standardHistoryWrap');
  const standardHistoryListEl = $('standardHistoryList');
  const cardDaijour = $('cardDaijour');
  const cardStandard = $('cardStandard');
  const cardEntretien = $('cardEntretien');
  const startBtn = $('startBtn');
  const startMicOnlyBtn = $('startMicOnlyBtn');
  const stopBtn = $('stopBtn');
  const finishBtn = $('finishBtn');
  const statusEl = $('status');
  const liveStatusEl = $('liveStatus');
  const transcriptEl = $('transcript');
  const speakersLegendEl = $('speakersLegend');
  const suggestionsEl = $('suggestions');
  const captureQuestionBtn = $('captureQuestionBtn');
  const answerLastBtn = $('answerLastBtn');
  const freeChatInput = $('freeChatInput');
  const freeChatBtn = $('freeChatBtn');
  const briefingDetailsEl = $('briefingDetails');
  const briefingTextEl = $('briefingText');
  const meetingClockEl = $('meetingClock');
  const listeningIndicatorEl = $('listeningIndicator');
  // Reflète l'état réel des sockets Deepgram (pas une simple supposition) :
  // vert/pulsant dès qu'au moins un des deux (micro ou système) est
  // connecté — les deux pouvant désormais se mettre en pause indépendamment
  // sur silence prolongé (voir micSilenceTick/sysSilenceTick plus bas).
  function updateListeningIndicator() {
    if (!listeningIndicatorEl) return;
    const micOpen = !!(wsMic && wsMic.readyState === WebSocket.OPEN);
    const sysOpen = !!(wsSys && wsSys.readyState === WebSocket.OPEN);
    const txtEl = listeningIndicatorEl.querySelector('.txt');
    listeningIndicatorEl.classList.toggle('on', micOpen || sysOpen);
    let label;
    if (micOpen && sysOpen) {
      label = 'À l\'écoute (micro + son système)';
    } else if (micOpen && !sysOpen) {
      label = sysReconnecting ? 'À l\'écoute (micro) — reconnexion son système en cours...'
        : sysPausedForSilence ? 'À l\'écoute (micro) — son système en pause (silence)' : 'À l\'écoute (micro)';
    } else if (!micOpen && sysOpen) {
      label = micReconnecting ? 'À l\'écoute (son système) — reconnexion micro en cours...'
        : micPausedForSilence ? 'À l\'écoute (son système) — micro en pause (silence)' : 'À l\'écoute (son système)';
    } else if (micReconnecting || sysReconnecting) {
      label = 'Reconnexion Deepgram en cours...';
    } else if (micPausedForSilence || sysPausedForSilence) {
      label = 'En pause (silence) — reprend dès que quelqu\'un parle';
    } else {
      label = 'Connexion en pause';
    }
    txtEl.textContent = label;
  }
  const dashboardGlossaryListEl = $('dashboardGlossaryList');
  const dashboardGlossaryTitleEl = $('dashboardGlossaryTitle');
  const viewTranscriptBtn = $('viewTranscriptBtn');
  const viewGlossaryBtn = $('viewGlossaryBtn');
  const transcriptViewEl = $('transcriptView');
  const glossaryViewEl = $('glossaryView');
  const meetingPulseEl = $('meetingPulse');
  const recentFeedDetailsEl = $('recentFeedDetails');
  const recentFeedEl = $('recentFeed');
  const dashAmbianceEmojiEl = $('dashAmbianceEmoji');
  const dashAmbianceLabelEl = $('dashAmbianceLabel');
  const dashMPointsEl = $('dashMPoints');
  const dashMUnansweredEl = $('dashMUnanswered');
  const dashMFactsEl = $('dashMFacts');
  const dashMQuestionsEl = $('dashMQuestions');
  // KPI ajoutés le 29/12/2026 (voir index.html) : Durée/Participants
  // reflètent des compteurs déjà suivis ailleurs, Décisions est le nouveau
  // signal IA du pulse (PULSE_DECISIONS_SEP).
  const dashMDurationEl = $('dashMDuration');
  const dashMParticipantsEl = $('dashMParticipants');
  const dashMDecisionsEl = $('dashMDecisions');
  const dashRhythmBarEl = $('dashRhythmBar');
  const dashRhythmLabelEl = $('dashRhythmLabel');
  const dashSpeakerBarsEl = $('dashSpeakerBars');
  const dashSpeakerDonutEl = $('dashSpeakerDonut');
  // Onglet Analytics (29/12/2026) : 2e jeu d'éléments, même données (voir
  // fillSpeakerViz dans updateDashLiveStats).
  const dashRhythmBarEl2 = $('dashRhythmBar2');
  const dashRhythmLabelEl2 = $('dashRhythmLabel2');
  const dashSpeakerBarsEl2 = $('dashSpeakerBars2');
  const dashSpeakerDonutEl2 = $('dashSpeakerDonut2');
  const dashTimelineEl = $('dashTimeline');
  const dashTimelineDetailEl = $('dashTimelineDetail');
  const dashTimelineListEl = $('dashTimelineList');
  const dashAlertsEl = $('dashAlerts');
  const setupView = $('setupView');
  const liveView = $('liveView');
  const finalizeView = $('finalizeView');
  const finalizeTranscriptEl = $('finalizeTranscript');
  const autoCorrectBtn = $('autoCorrectBtn');
  const reTranscribeBtn = $('reTranscribeBtn');
  const correctedTextEl = $('correctedText');
  const summaryTextEl = $('summaryText');
  const genSummaryBtn = $('genSummaryBtn');
  const actionsListEl = $('actionsList');
  const newActionInput = $('newActionInput');
  const addActionBtn = $('addActionBtn');
  // Onglet "Actions" en direct (29/12/2026) : même tableau `actions` que
  // ci-dessus, voir renderActionsInto/renderActions plus bas.
  const liveActionsListEl = $('liveActionsList');
  const liveActionInputEl = $('liveActionInput');
  const liveActionAddBtn = $('liveActionAddBtn');
  const tabDashboardBtn = $('tabDashboardBtn');
  const tabMeetingBtn = $('tabMeetingBtn');
  const tabHistoryBtn = $('tabHistoryBtn');
  const tabSettingsBtn = $('tabSettingsBtn');
  const tabDashboard = $('tabDashboard');
  const tabMeeting = $('tabMeeting');
  const tabHistory = $('tabHistory');
  const tabSettings = $('tabSettings');
  const dashboardStatsRowEl = $('dashboardStatsRow');
  const dashboardRecentActivityEl = $('dashboardRecentActivity');
  const dashQuickNewMeetingBtn = $('dashQuickNewMeetingBtn');
  const dashQuickHistoryBtn = $('dashQuickHistoryBtn');
  const dashQuickGlossaryBtn = $('dashQuickGlossaryBtn');
  const historyListEl = $('historyList');
  const historyStatsEl = $('historyStats');
  const historyFilterDiscussionEl = $('historyFilterDiscussion');
  const historySortOrderEl = $('historySortOrder');
  const cleanOrphanHistoryBtn = $('cleanOrphanHistoryBtn');
  const historySmartSearchInputEl = $('historySmartSearchInput');
  const historySmartSearchBtn = $('historySmartSearchBtn');
  const historySmartSearchAnswerEl = $('historySmartSearchAnswer');
  const keywordChipsEl = $('keywordChips');
  const newKeywordInput = $('newKeywordInput');
  const addKeywordBtn = $('addKeywordBtn');
  const downloadAudioLink = $('downloadAudioLink');
  const noAudioHint = $('noAudioHint');
  const themeToggleBtn = $('themeToggleBtn');
  const globalSearchInput = $('globalSearchInput');
  const globalSearchResultsEl = $('globalSearchResults');
  const globalStatusBarEl = $('globalStatusBar');
  const exportAllBtn = $('exportAllBtn');
  const changelogBtn = $('changelogBtn');
  const changelogPopoverEl = $('changelogPopover');
  const audioPlayerEl = $('audioPlayer');
  const playbackRateBtn = $('playbackRateBtn');
  const lowConfOnlyBtn = $('lowConfOnlyBtn');
  const bulkFindInput = $('bulkFindInput');
  const bulkReplaceInput = $('bulkReplaceInput');
  const bulkReplaceBtn = $('bulkReplaceBtn');
  const glossaryCandidatesWrap = $('glossaryCandidatesWrap');
  const glossaryCandidatesEl = $('glossaryCandidates');
  const copyForClaudeBtn = $('copyForClaudeBtn');
  const glossaryListEl = $('glossaryList');
  const glossaryFilterEl = $('glossaryFilter');
  const glossaryCountEl = $('glossaryCount');
  const newGlossaryTerm = $('newGlossaryTerm');
  const newGlossaryDef = $('newGlossaryDef');
  const addGlossaryBtn = $('addGlossaryBtn');
  const translateEnabledEl = $('translateEnabled');
  const translateEnabledLiveEl = $('translateEnabledLive');
  const muteMicBtn = $('muteMicBtn');
  const micIsMeBtn = $('micIsMeBtn');
  const souffleurPanelEl = $('souffleurPanel');
  const pipHudBtn = $('pipHudBtn');
  const souffleurPauseBtn = $('souffleurPauseBtn');
  // Pause manuelle du souffleur : coupe TOUTE génération IA (suggestions
  // auto, question libre, capture, dernier passage, résumé en direct) sans
  // toucher à la transcription Deepgram — utile quand on sait qu'on n'a pas
  // besoin d'aide IA pendant un moment et qu'on veut économiser le quota
  // gratuit Groq/Gemini pour le reste de la réunion.
  let souffleurPaused = false;
  function updateSouffleurPauseUI() {
    souffleurPauseBtn.textContent = souffleurPaused ? '▶️ Reprendre le souffleur' : '⏸️ Mettre en pause';
    souffleurPauseBtn.classList.toggle('danger-active', souffleurPaused);
  }
  souffleurPauseBtn.addEventListener('click', () => {
    souffleurPaused = !souffleurPaused;
    updateSouffleurPauseUI();
    setStatus(
      souffleurPaused
        ? 'Souffleur en pause : transcription toujours active, plus aucune génération IA (quota économisé).'
        : 'Souffleur réactivé.',
      souffleurPaused ? 'warn' : 'ok'
    );
  });
  const souffleurBadgeEl = $('souffleurBadge');
  const souffleurFloatBtn = $('souffleurFloatBtn');
  const toastStackEl = $('toastStack');
  const toastsEnabledCheckbox = $('toastsEnabledCheckbox');
  const resumeSysAudioBtn = $('resumeSysAudioBtn');
  const meetingLanguageEl = $('meetingLanguage');
  const advancedSetupSummaryEl = $('advancedSetupSummary');
  const meetingLanguageLiveEl = $('meetingLanguageLive');
  const driveUrlEl = $('driveUrl');
  const driveTokenEl = $('driveToken');
  const deepgramBalanceThresholdEl = $('deepgramBalanceThreshold');
  const checkDeepgramBalanceBtn = $('checkDeepgramBalanceBtn');
  const deepgramBalanceResultEl = $('deepgramBalanceResult');
  const deepgramThresholdToggleBtn = $('deepgramThresholdToggleBtn');
  const deepgramThresholdEditEl = $('deepgramThresholdEdit');
  const driveSyncBtn = $('driveSyncBtn');
  const driveSyncStatusEl = $('driveSyncStatus');
  const ragStatusEl = $('ragStatus');
  const ragFsStatusEl = $('ragFsStatus');
  const ragFsActionsNoneEl = $('ragFsActionsNone');
  const ragFsActionsConnectedEl = $('ragFsActionsConnected');
  const ragFsActionsPermissionEl = $('ragFsActionsPermission');
  const ragFsCreateBtn = $('ragFsCreateBtn');
  const ragFsOpenBtn = $('ragFsOpenBtn');
  const ragFsReloadBtn = $('ragFsReloadBtn');
  const ragFsForgetBtn = $('ragFsForgetBtn');
  const ragFsReconnectBtn = $('ragFsReconnectBtn');
  const ragExplorerToggleBtn = $('ragExplorerToggleBtn');
  const ragExplorerPanel = $('ragExplorerPanel');
  const ragExplorerChartsEl = $('ragExplorerCharts');
  const ragExplorerListEl = $('ragExplorerList');
  const pickAudioFolderBtn = $('pickAudioFolderBtn');
  const changeAudioFolderBtn = $('changeAudioFolderBtn');
  const audioFolderStatusEl = $('audioFolderStatus');

  // ---------------- Thème clair / sombre ----------------
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    // Ne touche que l'icône + le libellé (spans), jamais tout le bouton :
    // depuis le menu repliable (22/12/2026), le bouton contient aussi un
    // <span class="sidebar-label"> que le CSS masque/affiche selon l'état
    // replié/survolé — un textContent sur tout le bouton écraserait ce span.
    const icon = themeToggleBtn.querySelector('.sidebar-icon');
    const label = themeToggleBtn.querySelector('.sidebar-label');
    if (icon && label) {
      icon.innerHTML = theme === 'light'
        ? '<i class="ti ti-moon" aria-hidden="true"></i>'
        : '<i class="ti ti-sun" aria-hidden="true"></i>';
      label.textContent = theme === 'light' ? 'Sombre' : 'Clair';
    } else {
      themeToggleBtn.innerHTML = theme === 'light'
        ? '<i class="ti ti-moon" aria-hidden="true"></i> Sombre'
        : '<i class="ti ti-sun" aria-hidden="true"></i> Clair';
    }
  }
  (function initTheme() {
    let theme = 'dark';
    try { theme = localStorage.getItem('souffleur_web_theme') || 'dark'; } catch (e) {}
    applyTheme(theme);
  })();
  themeToggleBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem('souffleur_web_theme', next); } catch (e) {}
  });


  let meetingType = 'standard';
  // Déroulé d'un entretien, décomposé en phases explicites (boutons dans le
  // bloc "Outils Entretien") : avant le pitch, le souffleur ne réagit qu'aux
  // vraies questions/mots-clés (présentation du poste par le recruteur =
  // beaucoup de phrases, pas toutes pertinentes) ; une fois le pitch terminé
  // ("qa"), il devient réactif à toute phrase substantielle du recruteur.
  let entretienPhase = 'presentation';
  const ENTRETIEN_PHASES = ['presentation', 'pitch', 'qa', 'mesquestions'];
  const ENTRETIEN_PHASE_LABELS = {
    presentation: 'Présentation du poste',
    pitch: 'Mon pitch',
    qa: 'Questions / réponses',
    mesquestions: 'Mes questions au recruteur',
  };
  const ENTRETIEN_PHASE_NEXT_LABEL = {
    presentation: '🎤 Je commence mon pitch',
    pitch: '✅ Pitch terminé',
    qa: '❓ Je pose mes questions',
    mesquestions: null,
  };
  // Bascule automatique de "Au micro : c'est moi / pas moi" selon la phase,
  // pour éviter d'avoir à cliquer ce bouton à chaque transition : le
  // recruteur parle pendant la présentation du poste et les questions-
  // réponses, l'utilisateur parle pendant son pitch et quand il pose ses
  // propres questions. Reste un simple point de départ : le bouton reste
  // cliquable à tout moment si quelqu'un d'autre prend la parole entre-temps.
  const ENTRETIEN_PHASE_MIC_IS_ME = {
    presentation: false,
    pitch: true,
    qa: false,
    mesquestions: true,
  };
  function renderEntretienPhase() {
    if (!entretienPhaseStepsEl) return;
    entretienPhaseStepsEl.innerHTML = ENTRETIEN_PHASES.map((p) =>
      '<span class="phase-pill' + (p === entretienPhase ? ' active' : '') + '">' + escapeHtml(ENTRETIEN_PHASE_LABELS[p]) + '</span>'
    ).join('');
    const nextLabel = ENTRETIEN_PHASE_NEXT_LABEL[entretienPhase];
    if (nextLabel) {
      entretienPhaseBtn.textContent = nextLabel;
      entretienPhaseBtn.classList.remove('hidden');
    } else {
      entretienPhaseBtn.classList.add('hidden');
    }
    if (meetingType === 'entretien' && ENTRETIEN_PHASE_MIC_IS_ME.hasOwnProperty(entretienPhase)) {
      setMicIsMe(ENTRETIEN_PHASE_MIC_IS_ME[entretienPhase]);
    }
    // En phase "Mes questions au recruteur", les questions à poser passent
    // en avant (déjà placées avant le pitch dans le HTML) et bien visibles
    // sans avoir à cliquer sur le bouton ; le pitch reste consultable juste
    // après, au cas où.
    if (meetingType === 'entretien' && livePitchColHeadingEl) {
      const isMesQuestions = entretienPhase === 'mesquestions';
      livePitchColHeadingEl.textContent = isMesQuestions ? '❓ Mes questions au recruteur' : '🗣️ Mon pitch';
      pitchDetailsEl.classList.toggle('hidden', !entretienPitchEl.value.trim());
      if (isMesQuestions) {
        liveRecruiterQuestionsListEl.classList.remove('hidden');
      }
    }
  }
  let daijourDiscussions = []; // {id, name, subject} — gérées par l'utilisateur, persistées en localStorage
  let selectedDaijourSubjects = []; // sujet(s) de la discussion choisie (déduits automatiquement, une discussion peut toucher plusieurs sujets)
  let selectedDaijourDiscussion = '';
  // Discussions "hors Daijour" (entretiens, points ponctuels...) : même
  // principe de sélection que Daijour (+Ajouter), mais sans notion de
  // sujet. Chacune a sa propre base de connaissance (standardKb) et son
  // propre historique, complètement isolés du contexte Daijour.
  let standardDiscussions = []; // {id, name}
  let selectedStandardDiscussion = '';
  let standardKb = {}; // { [discussionName]: texte concaténé des fichiers déposés pour cette discussion }
  let triggerKeywords = [];
  let actions = [];
  let glossary = []; // [{term, def}]
  let qaHistory = []; // [{question, answer, date}] mémoire inter-réunions du souffleur
  // Mémoire des intervenants par discussion : { [discussionName]: { speakerKey: nom } }.
  // Approximation (pas de vraie empreinte vocale) : préremplit les noms déjà
  // vus pour cette discussion, à confirmer/corriger si l'ordre de parole
  // diffère d'une réunion à l'autre.
  let speakerMemory = {};
  function currentDiscussionKey() {
    return (meetingType === 'daijour' ? selectedDaijourDiscussion : selectedStandardDiscussion) || topicInput.value.trim();
  }
  // ---------------- Notes de préparation / contexte, PAR discussion ----------------
  // Avant : un seul champ de notes partagé par toutes les réunions (les
  // notes d'une discussion restaient affichées, sans rapport, sur la
  // suivante). Maintenant : mémorisées séparément pour chaque discussion et
  // rechargées automatiquement à la sélection.
  let discussionNotes = {}; // { [discussionKey]: texte }
  function loadDiscussionNotes() {
    try { discussionNotes = JSON.parse(localStorage.getItem('souffleur_web_discussion_notes') || '{}'); }
    catch (e) { discussionNotes = {}; }
  }
  function saveDiscussionNotes() {
    try { localStorage.setItem('souffleur_web_discussion_notes', JSON.stringify(discussionNotes)); } catch (e) {}
  }
  function applyNotesForCurrentDiscussion() {
    const key = currentDiscussionKey();
    contextEl.value = (key && discussionNotes[key]) || '';
    notesDetailsEl.open = true; // toujours visible, plutôt que repliée quand il n'y a pas encore de notes
    renderStartChecklist();
  }
  function saveSpeakerMemory() {
    try { localStorage.setItem('souffleur_web_speaker_memory', JSON.stringify(speakerMemory)); } catch (e) {}
  }

  // Liste de repli des sujets suivis par le projet Daijour (portée de
  // l'app mobile : se corrige à la main ici si la liste change côté
  // base de connaissances ; pas de sync Drive sur le web pour l'instant).
  const DAIJOUR_TOPICS = [
    "Audit d'architecture du train",
    'Fabric (programme, calendrier, onboarding)',
    'Power BI Cloud ↔ Bleu (blocage DMZ / gateway)',
    'DB on Blue (Black Panther, GPS/CSU Workforce)',
    'TTM / Enterprise Agreement Lifecycle',
    'BIDA / Sales Analytics (PSTGR-662)',
    "Train review et vision d'architecture 2027",
    'Usages BI et catalogue Data & AI',
    'IA appliquée à la BI et cohérence des chatbots',
    'Automatisation et IA du processus PO',
    'Internal Performance dashboard',
    'NewCo / Mosaïque',
  ];

  // Pré-liste des discussions déjà identifiées pour chaque sujet, reprise
  // de la cartographie faite précédemment (fiches de Daijour/Discussions
  // classées par sujet dans etat-projet-daijour.md sur Drive). Une même
  // discussion récurrente (ex. un hebdo) peut toucher plusieurs sujets à la
  // fois, elle apparaît alors sous chacun d'eux. Chargée automatiquement au
  // démarrage ; les ajouts manuels ou détectés via Drive viennent s'y
  // ajouter sans jamais l'écraser.
  const SEED_DAIJOUR_DISCUSSIONS = [
    { subject: "Audit d'architecture du train", name: 'Audit et vision 2027' },
    { subject: "Audit d'architecture du train", name: 'Rapport train DAIJOUR v2' },
    { subject: "Audit d'architecture du train", name: 'Hebdo Mohssine / Mohamed' },
    { subject: "Audit d'architecture du train", name: "Réunion d'équipe architecture" },
    { subject: 'Fabric (programme, calendrier, onboarding)', name: 'Webinar Microsoft Fabric' },
    { subject: 'Fabric (programme, calendrier, onboarding)', name: 'Fabric et migration Power BI Cloud' },
    { subject: 'Fabric (programme, calendrier, onboarding)', name: 'PIP Slide' },
    { subject: 'Fabric (programme, calendrier, onboarding)', name: 'Hebdo Mohssine / Mohamed' },
    { subject: 'Fabric (programme, calendrier, onboarding)', name: "Réunion d'équipe architecture" },
    { subject: 'Fabric (programme, calendrier, onboarding)', name: "Documentation d'architecture Fabric" },
    { subject: 'Power BI Cloud ↔ Bleu (blocage DMZ / gateway)', name: "Réunion d'équipe architecture" },
    { subject: 'Power BI Cloud ↔ Bleu (blocage DMZ / gateway)', name: 'Fabric et migration Power BI Cloud' },
    { subject: 'Power BI Cloud ↔ Bleu (blocage DMZ / gateway)', name: 'Feasibility check DB on Blue' },
    { subject: 'DB on Blue (Black Panther, GPS/CSU Workforce)', name: 'Feasibility check DB on Blue' },
    { subject: 'DB on Blue (Black Panther, GPS/CSU Workforce)', name: 'Hebdo Mohssine / Mohamed' },
    { subject: 'TTM / Enterprise Agreement Lifecycle', name: 'TTM design strategy' },
    { subject: 'BIDA / Sales Analytics (PSTGR-662)', name: 'Train review préparation' },
    { subject: 'BIDA / Sales Analytics (PSTGR-662)', name: 'Architecture review Sales Analytics' },
    { subject: "Train review et vision d'architecture 2027", name: 'Train review préparation' },
    { subject: "Train review et vision d'architecture 2027", name: 'DAIJOUR functional view and WoW' },
    { subject: "Train review et vision d'architecture 2027", name: "Réunion d'équipe architecture" },
    { subject: "Train review et vision d'architecture 2027", name: 'Audit et vision 2027' },
    { subject: "Train review et vision d'architecture 2027", name: 'Réunion hebdomadaire avec Frédéric' },
    { subject: 'Usages BI et catalogue Data & AI', name: 'Data & AI Catalog usage metrics' },
    { subject: 'Usages BI et catalogue Data & AI', name: 'Hebdo Mohssine / Mohamed' },
    { subject: 'Usages BI et catalogue Data & AI', name: 'Réunion hebdomadaire avec Frédéric' },
    { subject: 'IA appliquée à la BI et cohérence des chatbots', name: 'Réunion hebdomadaire avec Frédéric' },
    { subject: 'Automatisation et IA du processus PO', name: 'Automatisation & IA du processus PO' },
    { subject: 'Automatisation et IA du processus PO', name: 'Réunion hebdomadaire avec Frédéric' },
    { subject: 'Internal Performance dashboard', name: 'Internal Performance dashboard' },
    { subject: 'NewCo / Mosaïque', name: 'Intégration de Fabric pour NewCo' },
    { subject: 'NewCo / Mosaïque', name: 'Train review préparation' },
  ];

  // Correspondance souple entre le sujet d'une réunion passée et le sujet
  // choisi : ignore la casse/les espaces, et accepte une inclusion partielle
  // (utile si le texte a été légèrement modifié après le choix de la carte,
  // ou si la réunion a été enregistrée avant l'ajout de cette fonctionnalité
  // et n'a donc pas forcément type === 'daijour').
  // Titre auto par récurrence : si une réunion précédente sur cette même
  // discussion a déjà eu lieu le même jour de semaine, à une heure proche
  // (±2h), on considère que c'est un rendez-vous récurrent et on ajoute la
  // date du jour au titre pour le distinguer des précédentes occurrences.
  function suggestRecurringTitle(name) {
    if (!name) return name;
    const now = new Date();
    const hist = loadHistory().filter((m) => subjectMatchesTopic(m.topic, name));
    const recurring = hist.some((m) => {
      const d = new Date(m.date);
      if (isNaN(d)) return false;
      if (d.getDay() !== now.getDay()) return false;
      return Math.abs(d.getHours() - now.getHours()) <= 2;
    });
    if (!recurring) return name;
    const dateStr = now.toLocaleDateString('fr-FR');
    return name.includes(dateStr) ? name : name + ' – ' + dateStr;
  }
  function subjectMatchesTopic(mTopic, subject) {
    if (!mTopic || !subject) return false;
    const a = mTopic.trim().toLowerCase();
    const b = subject.trim().toLowerCase();
    return a === b || a.includes(b) || b.includes(a);
  }

  // Regroupe daijourDiscussions (une ligne par couple sujet/discussion) en
  // une liste plate et dédupliquée de discussions, chacune avec l'ensemble
  // de ses sujets liés (une discussion comme un hebdo peut toucher
  // plusieurs sujets à la fois).
  function allDaijourDiscussions() {
    const map = new Map();
    daijourDiscussions.forEach((d) => {
      const key = d.name.toLowerCase();
      if (!map.has(key)) map.set(key, { name: d.name, subjects: new Set() });
      if (d.subject) map.get(key).subjects.add(d.subject);
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  function populateNewDiscussionSubjectOptions() {
    newDiscussionSubjectEl.innerHTML = '<option value="">(sans sujet particulier)</option>' +
      DAIJOUR_TOPICS.map((t) => '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>').join('');
  }

  // Liste à plat TOUTES les discussions (tous sujets confondus) : on choisit
  // directement la discussion, le ou les sujets liés sont juste affichés en
  // sous-titre de la carte et déduits automatiquement, pas une étape en plus.
  // Quand une discussion touche plusieurs sujets à la fois (ex. un hebdo),
  // on laisse l'utilisateur choisir lequel concerne CETTE réunion précise,
  // au lieu de tous les garder en vrac.
  function renderSubjectPickCards(subjects) {
    subjectPickWrap.classList.remove('hidden');
    subjectPickCardsEl.innerHTML = '';
    subjects.forEach((s, i) => {
      const card = document.createElement('div');
      card.className = 'card card-rot-' + ((i % 5) + 1);
      card.innerHTML = '<h4>' + escapeHtml(s) + '</h4>';
      card.addEventListener('click', () => {
        selectedDaijourSubjects = [s];
        subjectPickCardsEl.querySelectorAll('.card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
      });
      subjectPickCardsEl.appendChild(card);
    });
  }
  function hideSubjectPick() {
    subjectPickWrap.classList.add('hidden');
    subjectPickCardsEl.innerHTML = '';
  }
  function renderDiscussionCards() {
    discussionCardsEl.innerHTML = '';
    hideSubjectPick();
    const list = allDaijourDiscussions();
    if (!list.length) {
      discussionCardsEl.innerHTML = '<div class="hint">Aucune discussion pour l\'instant — ajoute-la ci-dessous, ou synchronise ton Drive.</div>';
      return;
    }
    list.forEach((item, i) => {
      const card = document.createElement('div');
      card.className = 'card card-rot-' + ((i % 5) + 1);
      const subjects = Array.from(item.subjects);
      const subjectsText = subjects.join(' · ') || 'Sans sujet particulier';
      card.innerHTML = '<h4>' + escapeHtml(item.name) + '</h4><p>' + escapeHtml(subjectsText) + '</p>';
      card.addEventListener('click', () => {
        selectedDaijourDiscussion = item.name;
        topicInput.value = suggestRecurringTitle(item.name);
        applyNotesForCurrentDiscussion();
        discussionCardsEl.querySelectorAll('.card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        if (subjects.length > 1) {
          // Plusieurs sujets possibles : on demande lequel s'applique ici,
          // rien n'est choisi tant qu'il n'a pas cliqué.
          selectedDaijourSubjects = [];
          renderSubjectPickCards(subjects);
        } else {
          selectedDaijourSubjects = subjects;
          hideSubjectPick();
        }
        renderSubjectHistory(item.name);
      });
      discussionCardsEl.appendChild(card);
    });
  }
  addDiscussionBtn.addEventListener('click', () => {
    const name = newDiscussionInput.value.trim();
    const subject = newDiscussionSubjectEl.value;
    if (!name) return;
    daijourDiscussions.push({ id: 'disc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), name, subject });
    saveDaijourDiscussions();
    newDiscussionInput.value = '';
    renderDiscussionCards();
    // Sélectionne directement la discussion qu'on vient d'ajouter.
    selectedDaijourDiscussion = name;
    selectedDaijourSubjects = subject ? [subject] : [];
    topicInput.value = name;
    applyNotesForCurrentDiscussion();
    discussionCardsEl.querySelectorAll('.card').forEach((c) => {
      if (c.querySelector('h4').textContent === name) c.classList.add('selected');
    });
    renderSubjectHistory(name);
  });
  resetDiscussionsBtn.addEventListener('click', () => {
    if (!confirm('Réinitialiser toutes les discussions Daijour ? Ça retire les ajouts manuels et ceux détectés via Drive, et ne garde que la cartographie de base (19 discussions / 12 sujets).')) return;
    daijourDiscussions = [];
    saveDaijourDiscussions();
    mergeDaijourDiscussions(SEED_DAIJOUR_DISCUSSIONS);
    renderDiscussionCards();
    subjectHistoryWrap.classList.add('hidden');
  });

  // Liste, sous les cartes de discussion, toutes les réunions précédentes
  // déjà tenues sur exactement cette même discussion, pour voir d'un coup
  // d'œil ce qui existe déjà avant de démarrer.
  // Brief pré-réunion : au lieu de ne montrer que la liste brute des
  // réunions passées sur cette discussion, on fait remonter en premier ce
  // qui est directement actionnable — la date de la dernière réunion et les
  // actions encore en attente — pour ne pas avoir à tout relire à chaque
  // fois qu'on rouvre une discussion récurrente. Purement extractif (pas
  // d'appel IA) : instantané et sans coût de token.
  function pendingActionsFromHist(hist) {
    const out = [];
    hist.forEach((m) => {
      (m.actions || []).forEach((a) => { if (!a.done) out.push({ text: a.text, date: m.date }); });
    });
    return out;
  }
  function preMeetingBriefHtml(hist, discussionName) {
    if (!hist.length) return '';
    const d = new Date(hist[0].date).toLocaleDateString('fr-FR');
    const pending = pendingActionsFromHist(hist);
    let html = '<div class="hint" style="margin-bottom:8px;">📋 Dernière réunion sur "' + escapeHtml(discussionName) + '" : ' + escapeHtml(d) + '.</div>';
    if (pending.length) {
      html += '<div class="item" style="margin-bottom:8px;"><div class="q">⚠️ Actions en attente (' + pending.length + ')</div>' +
        pending.slice(0, 6).map((p) => '<div class="hint">• ' + escapeHtml(p.text) + '</div>').join('') +
        (pending.length > 6 ? '<div class="hint">… et ' + (pending.length - 6) + ' autre(s).</div>' : '') +
        '</div>';
    }
    return html;
  }
  function renderSubjectHistory(discussionName) {
    const hist = loadHistory().filter((m) => subjectMatchesTopic(m.topic, discussionName));
    subjectHistoryWrap.classList.remove('hidden'); // toujours visible, pour confirmer que ça fonctionne
    subjectHistoryListEl.innerHTML = '';
    if (!hist.length) {
      subjectHistoryListEl.innerHTML = '<div class="hint">Aucune réunion précédente pour l\'instant sur "' + escapeHtml(discussionName) + '".</div>';
      return;
    }
    subjectHistoryListEl.innerHTML = preMeetingBriefHtml(hist, discussionName);
    hist.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'history-item';
      const d = new Date(m.date).toLocaleDateString('fr-FR');
      const snippet = (m.summary && m.summary.trim())
        || (m.correctedText && m.correctedText.trim())
        || (m.lines || []).map((l) => l.text).join(' ');
      row.innerHTML =
        '<div class="title">' + escapeHtml(d) + '</div>' +
        '<div class="meta">' + escapeHtml((snippet || '').slice(0, 160)) + ((snippet || '').length > 160 ? '…' : '') + '</div>';
      subjectHistoryListEl.appendChild(row);
    });
  }
  populateNewDiscussionSubjectOptions();
  renderDiscussionCards();

  // ---------------- Discussions "standard" (hors Daijour) ----------------
  // Même principe que Daijour (cartes + "+Ajouter"), mais sans sujet, et
  // avec sa propre base de connaissance par discussion (standardKb), pour
  // que rien ne se mélange avec le contexte Daijour (glossaire, base Drive).
  // Rend les cartes à partir de standardDiscussions (liste locale, servant
  // de cache/secours). refreshStandardDiscussionsFromDrive() la met à jour
  // depuis le dossier Drive "Standard" quand la synchro est configurée.
  function renderStandardDiscussionCards() {
    standardDiscussionCardsEl.innerHTML = '';
    if (!standardDiscussions.length) {
      standardDiscussionCardsEl.innerHTML = '<div class="hint">Aucune discussion pour l\'instant — ajoute-la ci-dessous' +
        (driveConfig() ? ' (elle sera créée comme dossier dans Drive &gt; Standard)' : '') + '.</div>';
      standardDeleteWrap.hidden = true;
      return;
    }
    standardDiscussions.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'card' + (item.name === selectedStandardDiscussion ? ' selected' : '');
      card.innerHTML = '<h4>' + escapeHtml(item.name) + '</h4>';
      card.addEventListener('click', () => selectStandardDiscussion(item.name));
      standardDiscussionCardsEl.appendChild(card);
    });
  }
  // Sélectionne une discussion standard : affiche tout de suite ce qu'on a
  // en local, puis, si Drive est configuré, relit le dossier
  // Standard/<nom> sur Drive pour être sûr d'avoir la dernière version de
  // ce qui y a été déposé — "avant la réunion, il lit tout le répertoire".
  async function selectStandardDiscussion(name) {
    selectedStandardDiscussion = name;
    topicInput.value = suggestRecurringTitle(name);
    applyNotesForCurrentDiscussion();
    standardDiscussionCardsEl.querySelectorAll('.card').forEach((c) => {
      c.classList.toggle('selected', c.querySelector('h4').textContent === name);
    });
    renderStandardKbStatus();
    renderStandardHistory(name);
    standardKbWrap.classList.remove('hidden');
    standardHistoryWrap.classList.remove('hidden');
    standardDeleteWrap.hidden = false;
    if (driveConfig()) {
      standardKbStatusEl.textContent = 'Lecture du dossier Drive "Standard/' + name + '"...';
      try {
        await readStandardFolderFromDrive(name);
      } catch (e) {
        standardKbStatusEl.textContent = 'Erreur de lecture Drive : ' + e.message;
        return;
      }
      renderStandardKbStatus();
    }
  }
  // Récupère la liste réelle des dossiers sous Drive > Standard (si la
  // synchro est configurée) et la fusionne avec la liste locale, sans
  // perdre les discussions ajoutées hors-ligne.
  async function refreshStandardDiscussionsFromDrive() {
    if (!driveConfig()) return;
    let names;
    try {
      names = await fetchStandardFoldersFromDrive();
    } catch (e) {
      driveSyncStatusEl.textContent = 'Erreur de lecture des discussions standard : ' + e.message;
      return;
    }
    const known = new Set(standardDiscussions.map((d) => d.name.toLowerCase()));
    let added = 0;
    names.forEach((name) => {
      if (known.has(name.toLowerCase())) return;
      standardDiscussions.push({ id: 'std_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), name });
      known.add(name.toLowerCase());
      added++;
    });
    if (added) saveStandardDiscussions();
    renderStandardDiscussionCards();
  }
  addStandardDiscussionBtn.addEventListener('click', async () => {
    const name = newStandardDiscussionInput.value.trim();
    if (!name) return;
    addStandardDiscussionBtn.disabled = true;
    try {
      if (driveConfig()) {
        await createStandardFolderInDrive(name); // crée le dossier Drive s'il n'existe pas
      }
      if (!standardDiscussions.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
        standardDiscussions.push({ id: 'std_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), name });
        saveStandardDiscussions();
      }
      newStandardDiscussionInput.value = '';
      renderStandardDiscussionCards();
      await selectStandardDiscussion(name);
    } catch (e) {
      standardKbStatusEl.textContent = 'Erreur de création du dossier Drive : ' + e.message;
    }
    addStandardDiscussionBtn.disabled = false;
  });
  deleteStandardDiscussionBtn.addEventListener('click', async () => {
    const name = selectedStandardDiscussion;
    if (!name) return;
    if (!confirm('Supprimer définitivement le répertoire "' + name + '" (son contenu dans Drive, et les réunions correspondantes dans l\'historique) ?')) return;
    deleteStandardDiscussionBtn.disabled = true;
    try {
      if (driveConfig()) {
        await deleteStandardFolderInDrive(name); // met le dossier Drive à la corbeille
      }
      standardDiscussions = standardDiscussions.filter((d) => d.name.toLowerCase() !== name.toLowerCase());
      saveStandardDiscussions();
      delete standardKb[name];
      saveStandardKb();
      delete discussionNotes[name];
      saveDiscussionNotes();
      deleteHistoryByTopic(name);
      // Retire aussi les passages RAG déjà indexés pour cette discussion :
      // sans ça, le texte brut et les embeddings de la discussion restaient
      // indéfiniment dans le cache (IndexedDB + fichier de sauvegarde locale
      // si configuré), alors que l'utilisateur vient de demander une
      // suppression définitive.
      const deletedScope = 'standard:' + name;
      if (ragIndex.some((c) => (c.scope || 'daijour') === deletedScope)) {
        ragIndex = ragIndex.filter((c) => (c.scope || 'daijour') !== deletedScope);
        ragCacheSave({ builtAt: ragIndexBuiltAt, chunks: ragIndex });
        if (ragFileHandle) ragFsWriteNow();
        updateRagStatus();
      }
      selectedStandardDiscussion = '';
      topicInput.value = '';
      applyNotesForCurrentDiscussion();
      standardKbWrap.classList.add('hidden');
      standardHistoryWrap.classList.add('hidden');
      standardDeleteWrap.hidden = true;
      renderStandardDiscussionCards();
    } catch (e) {
      standardKbStatusEl.textContent = 'Erreur de suppression du dossier Drive : ' + e.message;
    }
    deleteStandardDiscussionBtn.disabled = false;
  });
  function renderStandardKbStatus() {
    const text = standardKb[selectedStandardDiscussion] || '';
    standardKbStatusEl.textContent = text.trim()
      ? 'Base de "' + selectedStandardDiscussion + '" : ' + Math.round(text.length / 1000) + ' k caractères.'
      : 'Aucune base déposée pour cette discussion.';
  }
  standardKbFileInput.addEventListener('change', async () => {
    const files = Array.from(standardKbFileInput.files || []);
    if (files.length === 0 || !selectedStandardDiscussion) return;
    const texts = await Promise.all(files.map((f) => f.text()));
    const existing = standardKb[selectedStandardDiscussion] || '';
    const added = texts.join('\n\n---\n\n');
    standardKb[selectedStandardDiscussion] = existing ? (existing + '\n\n---\n\n' + added) : added;
    try {
      saveStandardKb();
    } catch (e) {
      standardKbStatusEl.textContent = 'Erreur : fichier(s) trop volumineux pour le stockage local.';
      return;
    }
    renderStandardKbStatus();
    // Si Drive est configuré, dépose aussi chaque fichier tel quel dans
    // Standard/<discussion>, pour que ce soit visible/conservé sur Drive
    // et pas seulement dans ce navigateur.
    if (driveConfig()) {
      const discussion = selectedStandardDiscussion;
      Promise.all(files.map((f, i) =>
        uploadTextToDrive(f.name, texts[i], { folder: 'standard', discussion: discussion })
      )).then(async () => {
        standardKbStatusEl.textContent += ' (déposé aussi sur Drive)';
        // Relit tout de suite le dossier Drive (donc réindexe aussi le RAG
        // de cette discussion) au lieu d'attendre une resélection de la
        // discussion — sans ça le fichier venait d'être déposé sur Drive
        // mais restait invisible du RAG jusqu'au prochain clic sur la carte.
        if (selectedStandardDiscussion === discussion) {
          try {
            await readStandardFolderFromDrive(discussion);
            renderStandardKbStatus();
          } catch (e) {
            standardKbStatusEl.textContent += ' — échec de la relecture après dépôt : ' + e.message;
          }
        }
      }).catch((e) => {
        standardKbStatusEl.textContent += ' — échec dépôt Drive : ' + e.message;
      });
    }
    standardKbFileInput.value = '';
  });
  clearStandardKbBtn.addEventListener('click', () => {
    if (!selectedStandardDiscussion) return;
    delete standardKb[selectedStandardDiscussion];
    saveStandardKb();
    renderStandardKbStatus();
  });
  function renderStandardHistory(discussionName) {
    const hist = loadHistory().filter((m) => m.type === 'standard' && subjectMatchesTopic(m.topic, discussionName));
    standardHistoryListEl.innerHTML = '';
    if (!hist.length) {
      standardHistoryListEl.innerHTML = '<div class="hint">Aucune réunion précédente pour l\'instant sur "' + escapeHtml(discussionName) + '".</div>';
      return;
    }
    standardHistoryListEl.innerHTML = preMeetingBriefHtml(hist, discussionName);
    hist.forEach((m) => {
      const row = document.createElement('div');
      row.className = 'history-item';
      const d = new Date(m.date).toLocaleDateString('fr-FR');
      const snippet = (m.summary && m.summary.trim())
        || (m.correctedText && m.correctedText.trim())
        || (m.lines || []).map((l) => l.text).join(' ');
      row.innerHTML =
        '<div class="title">' + escapeHtml(d) + '</div>' +
        '<div class="meta">' + escapeHtml((snippet || '').slice(0, 160)) + ((snippet || '').length > 160 ? '…' : '') + '</div>';
      standardHistoryListEl.appendChild(row);
    });
  }
  // Contexte IA pour une discussion standard : historique local de CETTE
  // discussion uniquement (pas d'élargissement par "sujet" — ça n'existe
  // pas hors Daijour).
  function getStandardDiscussionContext(topic) {
    if (!topic) return '';
    const hist = loadHistory().filter((m) => m.type === 'standard' && subjectMatchesTopic(m.topic, topic));
    if (!hist.length) return '';
    return historyToContextText(hist, CTX_PART_BUDGET);
  }
  renderStandardDiscussionCards();

  // ---------------- Config / persistence ----------------
  function loadConfig() {
    try {
      const raw = localStorage.getItem('souffleur_web_config');
      if (raw) {
        const cfg = JSON.parse(raw);
        deepgramKeyEl.value = cfg.deepgram || '';
        groqKeyEl.value = cfg.groq || '';
        geminiKeyEl.value = cfg.gemini || '';
        cohereKeyEl.value = cfg.cohere || '';
        sambanovaKeyEl.value = cfg.sambanova || '';
        museKeyEl.value = cfg.muse || '';
        fallbackKeyEl.value = cfg.fallbackKey || '';
        fallbackBaseUrlEl.value = cfg.fallbackBaseUrl || '';
        fallbackModelEl.value = cfg.fallbackModel || '';
        // Les notes de préparation sont maintenant mémorisées PAR discussion
        // (voir discussionNotes / applyNotesForCurrentDiscussion) et non plus
        // comme un champ global partagé par toutes les réunions : on ne
        // restaure donc plus ici cfg.context, pour éviter d'afficher les
        // notes d'une ancienne discussion au démarrage, avant toute sélection.
        myNameInput.value = cfg.myName || '';
        entretienCvEl.value = cfg.entretienCv || '';
        entretienJobDescEl.value = cfg.entretienJobDesc || '';
        entretienGoalsEl.value = cfg.entretienGoals || '';
        entretienPitchEl.value = cfg.entretienPitch || '';
        translateEnabledEl.checked = !!cfg.translateEnabled;
        translateEnabledLiveEl.checked = !!cfg.translateEnabled;
        driveUrlEl.value = cfg.driveUrl || '';
        deepgramBalanceThresholdEl.value = cfg.deepgramBalanceThreshold || '50';
        driveTokenEl.value = cfg.driveToken || '';
      }
    } catch (e) { /* ignore */ }
    try {
      triggerKeywords = JSON.parse(localStorage.getItem('souffleur_web_keywords') || '[]');
    } catch (e) { triggerKeywords = []; }
    try {
      glossary = JSON.parse(localStorage.getItem('souffleur_web_glossary') || '[]');
    } catch (e) { glossary = []; }
    try {
      qaHistory = JSON.parse(localStorage.getItem('souffleur_web_qa_history') || '[]');
    } catch (e) { qaHistory = []; }
    try {
      speakerMemory = JSON.parse(localStorage.getItem('souffleur_web_speaker_memory') || '{}');
    } catch (e) { speakerMemory = {}; }
    try {
      daijourDiscussions = JSON.parse(localStorage.getItem('souffleur_web_daijour_discussions') || '[]');
    } catch (e) { daijourDiscussions = []; }
    try {
      standardDiscussions = JSON.parse(localStorage.getItem('souffleur_web_standard_discussions') || '[]');
    } catch (e) { standardDiscussions = []; }
    try {
      standardKb = JSON.parse(localStorage.getItem('souffleur_web_standard_kb') || '{}');
    } catch (e) { standardKb = {}; }
    renderKeywordChips();
    renderGlossary();
  }
  function saveDaijourDiscussions() {
    try { localStorage.setItem('souffleur_web_daijour_discussions', JSON.stringify(daijourDiscussions)); } catch (e) {}
  }
  function saveStandardDiscussions() {
    try { localStorage.setItem('souffleur_web_standard_discussions', JSON.stringify(standardDiscussions)); } catch (e) {}
  }
  function saveStandardKb() {
    try { localStorage.setItem('souffleur_web_standard_kb', JSON.stringify(standardKb)); } catch (e) {}
  }
  function saveConfig() {
    try {
      localStorage.setItem('souffleur_web_config', JSON.stringify({
        deepgram: deepgramKeyEl.value,
        groq: groqKeyEl.value,
        gemini: geminiKeyEl.value,
        cohere: cohereKeyEl.value,
        sambanova: sambanovaKeyEl.value,
        muse: museKeyEl.value,
        fallbackKey: fallbackKeyEl.value,
        fallbackBaseUrl: fallbackBaseUrlEl.value,
        fallbackModel: fallbackModelEl.value,
        context: contextEl.value,
        myName: myNameInput.value,
        entretienCv: entretienCvEl.value,
        entretienJobDesc: entretienJobDescEl.value,
        entretienGoals: entretienGoalsEl.value,
        entretienPitch: entretienPitchEl.value,
        translateEnabled: translateEnabledEl.checked,
        driveUrl: driveUrlEl.value,
        driveToken: driveTokenEl.value,
        deepgramBalanceThreshold: deepgramBalanceThresholdEl.value,
      }));
    } catch (e) { /* ignore */ }
    renderGlobalStatusBar();
    renderStartChecklist();
  }
  // Petite checklist juste au-dessus des boutons "Démarrer", pour voir d'un
  // coup d'œil si l'essentiel est en place avant de lancer la réunion
  // (n'empêche jamais de démarrer, c'est juste informatif).
  function renderStartChecklist() {
    if (!startChecklistEl) return;
    const items = [
      { ok: !!deepgramKeyEl.value.trim(), label: 'Clé Deepgram renseignée' },
      { ok: !!(groqKeyEl.value.trim() || geminiKeyEl.value.trim()), label: 'Clé IA (Groq/Gemini) active' },
      { ok: !!topicInput.value.trim(), label: 'Discussion sélectionnée' },
    ];
    startChecklistEl.innerHTML = items
      .map((it) => '<div class="start-checklist-item' + (it.ok ? ' ok' : '') + '">' + (it.ok ? '✅' : '⚠️') + ' ' + escapeHtml(it.label) + '</div>')
      .join('');
  }
  [deepgramKeyEl, groqKeyEl, geminiKeyEl].forEach((el) => el.addEventListener('input', renderStartChecklist));
  [deepgramKeyEl, groqKeyEl, geminiKeyEl, cohereKeyEl, sambanovaKeyEl, museKeyEl, fallbackKeyEl, fallbackBaseUrlEl, fallbackModelEl, contextEl, myNameInput, entretienCvEl, entretienJobDescEl, entretienGoalsEl, entretienPitchEl, translateEnabledEl, driveUrlEl, driveTokenEl]
    .forEach((el) => el.addEventListener('change', saveConfig));
  contextEl.addEventListener('change', () => {
    const key = currentDiscussionKey();
    if (!key) return;
    const val = contextEl.value.trim();
    if (val) discussionNotes[key] = contextEl.value; else delete discussionNotes[key];
    saveDiscussionNotes();
  });
  // Les deux cases "traduire en direct" (Réglages + vue live) pilotent le même réglage.
  translateEnabledEl.addEventListener('change', () => { translateEnabledLiveEl.checked = translateEnabledEl.checked; });
  translateEnabledLiveEl.addEventListener('change', () => {
    translateEnabledEl.checked = translateEnabledLiveEl.checked;
    saveConfig();
  });

  meetingLanguageEl.addEventListener('change', updateAdvancedSetupSummary);

  // ---------------- Changer la langue en cours de réunion ----------------
  meetingLanguageLiveEl.addEventListener('change', () => {
    meetingLanguage = meetingLanguageLiveEl.value;
    meetingLanguageEl.value = meetingLanguage;
    setStatus('Changement de langue en cours...', 'warn');
    connectDeepgramSockets();
    if (revealedLive) layoutLiveScreenForMeetingType();
  });

  // ---------------- Couper le micro (en direct) ----------------
  let micMuted = false;
  muteMicBtn.addEventListener('click', () => {
    if (!micStream) return;
    micMuted = !micMuted;
    micStream.getAudioTracks().forEach((t) => { t.enabled = !micMuted; });
    muteMicBtn.textContent = micMuted ? '🔇 Micro coupé (cliquer pour réactiver)' : '🎙️ Couper le micro';
    muteMicBtn.classList.toggle('danger-active', micMuted);
  });

  // ---------------- "Au micro : c'est moi / pas moi" ----------------
  // Sans casque (ex. téléphone posé en réunion), le micro peut capter
  // quelqu'un d'autre que l'utilisateur. Par défaut tout ce qui vient du
  // micro est attribué à "Moi" (micIsMe = true). Ce bouton permet de dire
  // "ce n'est pas moi qui parle au micro en ce moment" — les phrases captées
  // sont alors attribuées à un intervenant distinct ("Intervenant micro"),
  // renommable comme les autres. Un nouveau clic repasse sur "c'est moi".
  let micIsMe = true;
  function setMicIsMe(value) {
    micIsMe = value;
    micIsMeBtn.textContent = micIsMe ? '🙋 Au micro : c\'est moi' : '🙅 Au micro : pas moi';
    micIsMeBtn.classList.toggle('danger-active', !micIsMe);
  }
  micIsMeBtn.addEventListener('click', () => setMicIsMe(!micIsMe));

  // ---------------- Navigation par "onglets" écran live (vrais onglets) ----------------
  // 29/12/2026, 2e passe : 6 onglets (data-live-pane="dashboard" /
  // "transcript" / "qa" / "summary" / "actions-live" / "analytics"), pour
  // correspondre à la maquette "sidebar + onglets Dashboard/Transcription/
  // Questions & Réponses/Résumé/Actions/Analytics". "Souffleur IA"
  // (#souffleurPanel) partage data-live-pane="dashboard" avec le Dashboard,
  // comme sur la maquette. Point sensible : les raccourcis clavier Espace /
  // Q / Maj+Q cliquent souffleurPauseBtn/captureQuestionBtn/answerLastBtn en
  // vérifiant offsetParent !== null — si l'onglet Dashboard n'est pas actif,
  // ces boutons sont masqués et le raccourci resterait silencieusement
  // inactif (voir live-keyboard-shortcuts.spec.js). On règle ça en appelant
  // showLiveTab('dashboard') AVANT ces clics dans le handler clavier plus
  // bas, donc l'onglet Dashboard est déjà actif au moment du clic.
  const liveQuickNavEl = $('liveQuickNav');
  function showLiveTab(name) {
    // 30/12/2026 : Dashboard/Transcription/Questions & Réponses ont fusionné
    // en un seul écran toujours affiché (plus d'onglets Résumé/Actions/
    // Analytics en direct, voir index.html) — on ne masque donc plus rien
    // ici. `name` sert seulement à déplier le panneau Transcription (replié
    // par défaut) quand on veut le mettre en avant (traduction live), et à
    // marquer le bouton actif dans la nav (qui n'a plus qu'un seul bouton).
    document.querySelectorAll('[data-live-pane]').forEach((el) => {
      el.classList.remove('live-pane-hidden');
    });
    if (liveQuickNavEl) {
      liveQuickNavEl.querySelectorAll('.live-quicknav-btn').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-live-scroll') === name);
      });
    }
    if (name === 'transcript') {
      const paneEl = document.querySelector('[data-live-pane="transcript"]');
      if (paneEl && paneEl.tagName === 'DETAILS') paneEl.open = true;
    }
  }
  if (liveQuickNavEl) {
    liveQuickNavEl.querySelectorAll('.live-quicknav-btn').forEach((btn) => {
      btn.addEventListener('click', () => showLiveTab(btn.getAttribute('data-live-scroll')));
    });
  }

  // ---------------- Onglets Transcription / Infos clés (colonne droite) ----------------
  function setRightColView(view) {
    transcriptViewEl.classList.toggle('hidden', view !== 'transcript');
    glossaryViewEl.classList.toggle('hidden', view !== 'glossary');
    viewTranscriptBtn.classList.toggle('active-view', view === 'transcript');
    viewGlossaryBtn.classList.toggle('active-view', view === 'glossary');
  }
  viewTranscriptBtn.addEventListener('click', () => setRightColView('transcript'));
  viewGlossaryBtn.addEventListener('click', () => setRightColView('glossary'));
  setRightColView('transcript');

  // ---------------- Mise en évidence du souffleur (badge + flash + bouton flottant) ----------------
  let unseenSuggestionCount = 0;
  function updateSouffleurBadge() {
    const has = unseenSuggestionCount > 0;
    souffleurBadgeEl.classList.toggle('hidden', !has);
    souffleurBadgeEl.textContent = String(unseenSuggestionCount);
    souffleurFloatBtn.classList.toggle('hidden', !has);
    souffleurFloatBtn.textContent = '🗣️ ' + unseenSuggestionCount + ' nouvelle' + (unseenSuggestionCount > 1 ? 's' : '') + ' suggestion' + (unseenSuggestionCount > 1 ? 's' : '');
  }
  function notifyNewSuggestion() {
    unseenSuggestionCount++;
    updateSouffleurBadge();
    souffleurPanelEl.classList.remove('flash');
    void souffleurPanelEl.offsetWidth; // relance l'animation même si déjà en cours
    souffleurPanelEl.classList.add('flash');
  }
  function markSuggestionsSeen() {
    if (unseenSuggestionCount === 0) return;
    unseenSuggestionCount = 0;
    updateSouffleurBadge();
  }
  souffleurPanelEl.addEventListener('mouseenter', markSuggestionsSeen);
  souffleurFloatBtn.addEventListener('click', () => {
    souffleurPanelEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    markSuggestionsSeen();
  });

  // ---------------- Notification flottante (toast) à chaque suggestion ----------------
  let toastsEnabled = true;
  try { toastsEnabled = localStorage.getItem('souffleur_web_toasts_enabled') !== 'off'; } catch (e) {}
  toastsEnabledCheckbox.checked = toastsEnabled;
  toastsEnabledCheckbox.addEventListener('change', () => {
    toastsEnabled = toastsEnabledCheckbox.checked;
    try { localStorage.setItem('souffleur_web_toasts_enabled', toastsEnabled ? 'on' : 'off'); } catch (e) {}
  });

  // ---------------- Notification du système (onglet pas au premier plan) ----------------
  // La notification flottante (toast ci-dessus) et le badge ne se voient que
  // si l'onglet Souffleur est affiché. Pendant un entretien ou une réunion
  // Teams/Zoom en plein écran sur un autre onglet, aucun signal ne passe.
  // La Notification API du navigateur comble ce trou : elle s'affiche au
  // niveau du système (même fenêtre réduite), mais UNIQUEMENT si cet onglet
  // n'a pas le focus (document.hidden) — jamais en double de ce qu'on voit
  // déjà à l'écran.
  const desktopNotifEnabledCheckbox = $('desktopNotifEnabledCheckbox');
  const desktopNotifStatusEl = $('desktopNotifStatus');
  let desktopNotifEnabled = false;
  try { desktopNotifEnabled = localStorage.getItem('souffleur_web_desktop_notif') === 'on'; } catch (e) {}
  function renderDesktopNotifStatus() {
    if (!desktopNotifStatusEl) return;
    if (!('Notification' in window)) {
      desktopNotifStatusEl.textContent = 'Non disponible dans ce navigateur.';
    } else if (!desktopNotifEnabled) {
      desktopNotifStatusEl.textContent = '';
    } else if (Notification.permission === 'granted') {
      desktopNotifStatusEl.textContent = '✅ Autorisées.';
    } else if (Notification.permission === 'denied') {
      desktopNotifStatusEl.textContent = '❌ Refusées au niveau du navigateur — à réautoriser dans les réglages du site.';
    } else {
      desktopNotifStatusEl.textContent = 'En attente d\'autorisation…';
    }
  }
  if (desktopNotifEnabledCheckbox) {
    desktopNotifEnabledCheckbox.checked = desktopNotifEnabled;
    renderDesktopNotifStatus();
    desktopNotifEnabledCheckbox.addEventListener('change', async () => {
      desktopNotifEnabled = desktopNotifEnabledCheckbox.checked;
      try { localStorage.setItem('souffleur_web_desktop_notif', desktopNotifEnabled ? 'on' : 'off'); } catch (e) {}
      if (desktopNotifEnabled && 'Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (e) {}
      }
      renderDesktopNotifStatus();
    });
  }
  function notifyDesktopIfHidden(label, trigger) {
    if (!desktopNotifEnabled) return;
    if (!document.hidden) return; // l'onglet est déjà visible : le toast/badge suffit
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const n = new Notification('🗣️ Souffleur : ' + label, {
        body: trigger.length > 140 ? trigger.slice(0, 140) + '…' : trigger,
        tag: 'souffleur-suggestion', // remplace la précédente au lieu d'empiler les notifs
      });
      n.onclick = () => { window.focus(); n.close(); };
    } catch (e) { /* navigateur qui refuse silencieusement, pas bloquant */ }
  }
  function showSouffleurToast(label, trigger, addressed, card) {
    if (!toastsEnabled) return;
    const toast = document.createElement('div');
    toast.className = 'toast-card';
    toast.innerHTML =
      '<div class="q">' + (addressed ? '👉 On vous parle — ' : '') + escapeHtml(label) + '</div>' +
      '<div>' + escapeHtml(trigger.slice(0, 90)) + (trigger.length > 90 ? '…' : '') + '</div>' +
      '<div class="controls">' +
        '<button class="secondary small" data-act="view">👀 Voir</button>' +
        '<button class="secondary small" data-act="close">✕ Fermer</button>' +
      '</div>';
    toastStackEl.appendChild(toast);
    const remove = () => { if (toast.parentNode) toast.remove(); };
    toast.querySelector('[data-act="view"]').addEventListener('click', () => {
      souffleurPanelEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      markSuggestionsSeen();
      remove();
    });
    toast.querySelector('[data-act="close"]').addEventListener('click', remove);
    setTimeout(remove, 8000);
  }

  // ---------------- Mode flottant (HUD par-dessus l'appel) ----------------
  // Utilise l'API navigateur "Document Picture-in-Picture" (Chrome/Edge
  // récents) : une vraie petite fenêtre toujours au-dessus des autres
  // applications (Teams, Zoom...), pas juste au-dessus de l'onglet. On n'y
  // montre qu'une barre compacte avec la dernière suggestion, qui s'agrandit
  // pour lire la réponse complète — pas tout le tableau de bord.
  const pipSupported = 'documentPictureInPicture' in window;
  let pipWin = null;
  let pipDot = null, pipTxt = null, pipExpandBtn = null, pipExpandedEl = null;
  let pipExpanded = false;
  let pipAnswerObserver = null;

  function setPipExpanded(expanded) {
    pipExpanded = expanded;
    if (!pipWin) return;
    pipExpandedEl.style.display = expanded ? 'block' : 'none';
    pipExpandBtn.textContent = expanded ? '▴' : '▾';
    pipWin.resizeTo(420, expanded ? 220 : 64);
  }

  async function openPipHud() {
    if (!pipSupported) {
      setStatus('Mode flottant non disponible sur ce navigateur (utilise Chrome ou Edge récent).', 'warn');
      return;
    }
    // Ouvre directement à la taille "dépliée" : comme la réponse s'affiche
    // désormais toujours en entier, autant éviter le petit saut de taille
    // de la fenêtre à l'arrivée de la première suggestion.
    pipWin = await documentPictureInPicture.requestWindow({ width: 420, height: 220 });
    const style = pipWin.document.createElement('style');
    style.textContent =
      'body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#0d0f16;color:#e8eaf0;overflow:hidden;}' +
      '.bar{display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:default;}' +
      '.dot{width:8px;height:8px;border-radius:50%;background:#22d3ee;flex:none;animation:blink 1.4s infinite;}' +
      '@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}' +
      '.txt{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;}' +
      '.exp{flex:none;width:28px;height:28px;border-radius:50%;background:#1f2430;border:none;color:#e8eaf0;font-size:13px;cursor:pointer;}' +
      '.expanded{display:none;padding:0 14px 12px;font-size:12.5px;line-height:1.5;max-height:150px;overflow-y:auto;border-top:1px solid #1f2430;padding-top:10px;}' +
      '.expanded .q{color:#9aa2b4;font-size:11px;margin-bottom:6px;}';
    pipWin.document.head.appendChild(style);
    pipWin.document.body.innerHTML =
      '<div class="bar"><span class="dot" id="pipDot"></span><span class="txt" id="pipTxt">En attente de suggestion…</span><button class="exp" id="pipExp">▾</button></div>' +
      '<div class="expanded" id="pipExpanded"></div>';
    pipDot = pipWin.document.getElementById('pipDot');
    pipTxt = pipWin.document.getElementById('pipTxt');
    pipExpandBtn = pipWin.document.getElementById('pipExp');
    pipExpandedEl = pipWin.document.getElementById('pipExpanded');
    pipExpandBtn.addEventListener('click', () => setPipExpanded(!pipExpanded));
    setPipExpanded(true); // cohérent avec la taille d'ouverture, déjà "dépliée"
    pipWin.addEventListener('pagehide', () => {
      pipWin = null;
      pipExpanded = false;
      if (pipAnswerObserver) { pipAnswerObserver.disconnect(); pipAnswerObserver = null; }
      pipHudBtn.textContent = '🪟 Mode flottant';
      pipHudBtn.classList.remove('danger-active');
    }, { once: true });
    pipHudBtn.textContent = '🗙 Fermer le mode flottant';
    pipHudBtn.classList.add('danger-active');
  }

  function closePipHud() {
    if (pipWin) pipWin.close(); // déclenche 'pagehide' ci-dessus, qui remet tout à zéro
  }

  pipHudBtn.addEventListener('click', () => {
    if (pipWin) closePipHud(); else openPipHud();
  });

  // "Mode digest" : version 3-6 mots d'un texte, calculée sans appel IA
  // (gratuit, instantané) pour un coup d'œil ultra-rapide dans la barre
  // repliée du PiP, pendant que la réponse complète reste dans la partie
  // dépliée en dessous.
  function digestText(text, maxWords) {
    const words = (text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    const n = maxWords || 6;
    return words.slice(0, n).join(' ') + (words.length > n ? '…' : '');
  }
  // Appelé à chaque nouvelle suggestion (voir maybeSuggest) pour alimenter
  // la barre flottante avec la question captée, puis la réponse complète
  // dès qu'elle arrive (observée en direct, sans dupliquer la génération).
  function feedPipHud(label, trigger, card) {
    if (!pipWin) return;
    pipTxt.textContent = '💡 ' + label + ' — ' + trigger.slice(0, 70) + (trigger.length > 70 ? '…' : '');
    pipExpandedEl.innerHTML = '<div class="q">' + escapeHtml(label) + '</div><div id="pipAnswerTxt">…</div>';
    const pipAnswerTxt = pipWin.document.getElementById('pipAnswerTxt');
    if (pipAnswerObserver) pipAnswerObserver.disconnect();
    const answerEl = card.querySelector('.a');
    const sync = () => {
      const full = answerEl.innerText || answerEl.textContent || '';
      pipAnswerTxt.textContent = full || '…';
      // Dès que la réponse commence à arriver, la barre repliée bascule du
      // rappel de la question captée vers un digest de la réponse elle-même
      // (plus utile pour un coup d'œil rapide quand le PiP est replié).
      if (full.trim()) pipTxt.textContent = '💡 ' + digestText(full, 6);
    };
    sync();
    pipAnswerObserver = new MutationObserver(sync);
    pipAnswerObserver.observe(answerEl, { childList: true, subtree: true, characterData: true });
    // La réponse complète s'affiche directement, sans clic sur ▾ : c'est
    // tout l'intérêt du mode flottant pendant une réunion.
    setPipExpanded(true);
  }

  // ---------------- Boutons manuels du souffleur ----------------
  captureQuestionBtn.addEventListener('click', () => {
    if (captureQuestionArmed) { disarmCaptureQuestion(); return; } // re-clic = annuler
    armCaptureQuestion();
  });
  answerLastBtn.addEventListener('click', () => {
    const last = getLastSpokenParagraph();
    if (!last) {
      setStatus('Aucune transcription pour l\'instant.', 'err');
      return;
    }
    maybeSuggest(last, 'Dernier passage', false, true);
  });

  // ---------------- Raccourcis clavier pendant la réunion ----------------
  // Mains prises (clavier pour prendre des notes, souris loin pendant un
  // entretien stressant) : évite d'avoir à viser un bouton précis pour les
  // actions manuelles les plus utilisées en direct. Actifs uniquement sur
  // l'écran de réunion (revealedLive) et jamais pendant une saisie de texte
  // (input/textarea/select ou champ éditable), pour ne jamais voler une
  // touche tapée dans les notes, le chat libre ou un champ de réglage.
  document.addEventListener('keydown', (e) => {
    if (!revealedLive) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement;
    const tag = el && el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el && el.isContentEditable)) return;
    const click = (btn) => { if (btn && !btn.disabled && btn.offsetParent !== null) btn.click(); };
    // 30/12/2026 : on se basait sur e.code ('KeyQ'/'KeyM'/'KeyI'), qui reflète
    // la position PHYSIQUE de la touche sur un clavier QWERTY de référence,
    // quelle que soit la disposition active. Sur un clavier AZERTY (Mohamed),
    // la touche physiquement imprimée "Q" est ailleurs : elle envoie
    // e.code === 'KeyA', pas 'KeyQ' — donc appuyer sur la touche "Q" du
    // clavier ne déclenchait jamais rien. e.key, lui, respecte la disposition
    // active (il vaut bien 'q' quand on appuie sur la touche imprimée "Q",
    // AZERTY ou QWERTY), donc c'est lui qu'il faut lire pour un raccourci
    // mnémotechnique basé sur une lettre.
    const key = (e.key || '').toLowerCase();
    if (e.code === 'Space' || key === ' ') {
      e.preventDefault(); // sinon la page défile
      // souffleurPauseBtn partage l'onglet "dashboard" avec le Dashboard
      // (voir index.html) : il peut être masqué par un autre onglet actif.
      if (typeof showLiveTab === 'function') showLiveTab('dashboard');
      click(souffleurPauseBtn);
    } else if (key === 'q') {
      e.preventDefault();
      // Bascule d'abord sur l'onglet Dashboard (où vit la carte Souffleur
      // IA) : sinon, avec les vrais onglets (29/12/2026), ce bouton peut
      // être masqué par un autre onglet actif et le clic ci-dessous ne
      // ferait rien (voir showLiveTab plus haut et
      // live-keyboard-shortcuts.spec.js).
      if (typeof showLiveTab === 'function') showLiveTab('dashboard');
      if (e.shiftKey) click(answerLastBtn); // Maj+Q : répondre au dernier passage déjà dit
      else click(captureQuestionBtn); // Q : capter la prochaine phrase comme question
    } else if (key === 'r') {
      // 30/12/2026 : Mohamed trouve Maj+Q peu pratique à déclencher en pleine
      // réunion (deux touches à viser en même temps) — raccourci direct à une
      // seule touche, en plus de Maj+Q (qui reste disponible).
      e.preventDefault();
      if (typeof showLiveTab === 'function') showLiveTab('dashboard');
      click(answerLastBtn);
    } else if (key === 'm') {
      e.preventDefault();
      click(muteMicBtn);
    } else if (key === 'i') {
      e.preventDefault();
      click(micIsMeBtn);
    }
  });
  async function askFreeQuestion() {
    const q = freeChatInput.value.trim();
    if (!q) return;
    freeChatInput.value = '';
    freeChatBtn.disabled = true;
    freeChatBtn.classList.add('ai-progress');
    try {
      // Une question posée à la main peut porter sur une réunion passée, pas
      // seulement sur la discussion en cours : on cherche aussi dans tout
      // l'historique (toutes discussions confondues) et on glisse ce qu'on
      // trouve dans le contexte, en plus du contexte habituel de la discussion.
      await maybeSuggest(q, 'Question libre', false, true, false, historySearchContext(q));
    } finally {
      freeChatBtn.disabled = false;
      freeChatBtn.classList.remove('ai-progress');
    }
  }
  freeChatBtn.addEventListener('click', askFreeQuestion);
  freeChatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') askFreeQuestion(); });

  // ---------------- Chrono de la réunion ----------------
  function formatClock(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }
  function startMeetingClock() {
    clearInterval(meetingClockIntervalId);
    meetingClockIntervalId = setInterval(() => {
      meetingClockEl.textContent = formatClock(Date.now() - meetingStartedAt);
      // KPI "Durée écoulée" (29/12/2026) : simple miroir du même chrono, en
      // minutes arrondies, pour l'avoir aussi dans la rangée de KPI.
      if (dashMDurationEl) dashMDurationEl.textContent = Math.max(0, Math.round((Date.now() - meetingStartedAt) / 60000)) + ' min';
      renderRecentFeed(); // fait glisser la fenêtre des "5 dernières minutes" même sans nouvelle ligne
      updateDashLiveStats(); // rythme + équilibre de parole, recalculés en continu
      checkLinkedDiscussionMentions(); // détecte la mention d'une autre discussion connue
    }, 1000);
  }
  function stopMeetingClock() {
    clearInterval(meetingClockIntervalId);
    meetingClockIntervalId = null;
  }

  // ---------------- Panneau "infos clés" du tableau de bord ----------------
  // S'adapte au type de réunion : en Daijour, le glossaire (filtré sur ce
  // qui a été mentionné récemment, sinon tout) ; en Standard, les infos
  // clés de la discussion en cours (titres des documents déposés, sinon un
  // extrait de leur contenu) — pas le glossaire Daijour, qui n'a rien à
  // faire là.
  function renderDashboardGlossary() {
    if (meetingType === 'standard' || meetingType === 'entretien') {
      dashboardGlossaryTitleEl.textContent = meetingType === 'entretien'
        ? '📌 Infos clés — Entretien'
        : '📌 Infos clés — ' + (selectedStandardDiscussion || 'discussion');
      const kbText = sourceKbText();
      if (meetingType === 'standard' && !selectedStandardDiscussion) {
        dashboardGlossaryListEl.innerHTML = '<div class="hint">Aucune discussion sélectionnée.</div>';
        return;
      }
      if (!kbText) {
        dashboardGlossaryListEl.innerHTML = '<div class="hint">Aucune base déposée (CV / fiche de poste / discussion).</div>';
        return;
      }
      // readStandardFolderFromDrive() préfixe chaque fichier déposé par
      // "## <nom du fichier>" : ça donne directement une liste de documents
      // clés à afficher, plus utile qu'un mur de texte brut.
      const headers = kbText.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.replace(/^##\s*/, ''));
      dashboardGlossaryListEl.innerHTML = headers.length
        ? '<div class="hint" style="margin-bottom:6px;">Documents déposés pour cette discussion :</div>' +
          headers.map((h) => '<div class="glossary-term">' + escapeHtml(h) + '</div>').join('')
        : '<div class="hint">' + escapeHtml(kbText.slice(0, 600)) + (kbText.length > 600 ? '…' : '') + '</div>';
      return;
    }

    dashboardGlossaryTitleEl.textContent = '📖 Infos clés de la réunion';
    // Liste cumulative (mentionnedGlossaryTerms) : vide au départ, se
    // remplit au fur et à mesure que ces termes sont dits pendant CETTE
    // réunion — jamais le glossaire complet d'un coup.
    if (!mentionedGlossaryTerms.length) {
      dashboardGlossaryListEl.innerHTML = '<div class="hint">Rien mentionné pour l\'instant.</div>';
      return;
    }
    dashboardGlossaryListEl.innerHTML = mentionedGlossaryTerms.map((g) =>
      '<div class="glossary-term">' + escapeHtml(g.term) + '</div>' +
      (g.def ? '<div class="hint" style="margin:0 0 8px;">' + escapeHtml(g.def) + '</div>' : '<div style="margin-bottom:8px;"></div>')
    ).join('');
  }

  // Surligne dans la transcription live les termes du glossaire personnel
  // mentionnés, avec leur définition en infobulle native (title) — en plus
  // du panneau "Infos clés" existant qui les liste à part, pour les voir
  // directement au fil du texte sans changer d'onglet.
  function highlightGlossaryHtml(text) {
    const escaped = escapeHtml(text);
    if (!glossary.length) return escaped;
    let html = escaped;
    glossary
      .filter((g) => g.term && g.term.trim())
      .sort((a, b) => b.term.length - a.term.length)
      .forEach((g) => {
        const term = g.term.trim();
        const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('(^|[^\\p{L}])(' + esc + ')(?=[^\\p{L}]|$)', 'giu');
        html = html.replace(re, (m, pre, match) => {
          const title = g.def ? ' title="' + escapeHtml(g.def).replace(/"/g, '&quot;') + '"' : '';
          return pre + '<mark class="glossary-hit"' + title + '>' + match + '</mark>';
        });
      });
    return html;
  }
  // ---------------- Glossaire personnel ----------------
  // Format texte compatible avec le glossaire de l'appli mobile :
  // "- **terme** : définition" (pour une éventuelle synchro Drive).
  function glossaryToText(g) {
    return g.map((e) => '- **' + e.term + '** : ' + (e.def || '')).join('\n');
  }
  function glossaryFromText(text) {
    const out = [];
    const re = /^-\s*\*\*(.+?)\*\*\s*:\s*(.*)$/gm;
    let m;
    while ((m = re.exec(text))) {
      const term = m[1].trim();
      if (term) out.push({ term, def: (m[2] || '').trim() });
    }
    return out;
  }
  function saveGlossary() {
    try { localStorage.setItem('souffleur_web_glossary', JSON.stringify(glossary)); } catch (e) {}
  }
  // Noms propres du contexte Daijour, pré-ajoutés au glossaire au démarrage
  // (jamais d'écrasement d'une entrée déjà présente ou modifiée par l'utilisateur).
  const SEED_GLOSSARY = [
    { term: 'Frédéric Treussard', def: "manager de mission de Mohamed, demandeur de la préconisation IA/chatbots" },
    { term: 'Mohssine Amhachi', def: "collègue de Mohamed, hebdo régulier (discussion « Hebdo Mohssine / Mohamed »)" },
  ];
  function mergeGlossary(entries) {
    const known = new Set(glossary.map((g) => g.term.toLowerCase()));
    let added = 0;
    entries.forEach((e) => {
      if (known.has(e.term.toLowerCase())) return;
      glossary.push({ term: e.term, def: e.def || '' });
      known.add(e.term.toLowerCase());
      added++;
    });
    if (added) { saveGlossary(); renderGlossary(); }
    return added;
  }
  function renderGlossary() {
    glossaryListEl.innerHTML = '';
    const filter = (glossaryFilterEl ? glossaryFilterEl.value : '').trim().toLowerCase();
    let shown = 0;
    glossary.forEach((g, i) => {
      if (filter && !(g.term.toLowerCase().includes(filter) || (g.def || '').toLowerCase().includes(filter))) return;
      shown++;
      const row = document.createElement('div');
      row.className = 'action-row';
      const label = document.createElement('div');
      label.style.flex = '1';
      label.innerHTML = '<b>' + escapeHtml(g.term) + '</b>' + (g.def ? ' : ' + escapeHtml(g.def) : '');
      const del = document.createElement('button');
      del.className = 'secondary small';
      del.textContent = '✕';
      del.addEventListener('click', () => { glossary.splice(i, 1); saveGlossary(); renderGlossary(); syncGlossaryToDrive(); });
      row.appendChild(label); row.appendChild(del);
      glossaryListEl.appendChild(row);
    });
    if (glossaryCountEl) {
      glossaryCountEl.textContent = filter
        ? shown + ' / ' + glossary.length + ' termes (filtré)'
        : glossary.length + ' terme' + (glossary.length > 1 ? 's' : '');
    }
    renderDashboardGlossary();
  }
  if (glossaryFilterEl) glossaryFilterEl.addEventListener('input', renderGlossary);
  addGlossaryBtn.addEventListener('click', () => {
    const term = newGlossaryTerm.value.trim();
    if (!term) return;
    glossary.push({ term, def: newGlossaryDef.value.trim() });
    saveGlossary();
    newGlossaryTerm.value = ''; newGlossaryDef.value = '';
    renderGlossary();
    syncGlossaryToDrive();
  });
  function syncGlossaryToDrive() {
    if (!driveConfig()) return;
    uploadTextToDrive(GLOSSARY_DRIVE_FILE, glossaryToText(glossary)).catch(() => {});
  }

  // Contexte complet envoyé à l'IA : notes de préparation + glossaire + base Drive.
  // Chaque morceau est plafonné pour éviter un prompt trop gros pour l'IA
  // (ex. erreur Groq "Request too large" / 413 si la base de connaissance
  // ou les notes sont trop longues).
  let driveKbText = ''; // récupéré en mémoire seulement (pas persisté dans localStorage)
  const CTX_PART_BUDGET = 4000; // par morceau
  const RAG_CTX_BUDGET = 16000; // bloc RAG : déjà une sélection de passages pertinents (pas un texte brut), inutile de le retronquer à 4000
  const GLOSSARY_CTX_BUDGET = 40000; // glossaire personnel : toujours inclus en entier (demande de Mohamed du 21/12), jamais tronqué à 4000 en pratique
  function capText(text, max) {
    return text.length > max ? text.slice(0, max) + '\n[...tronqué, trop long...]' : text;
  }
  // Pour une réunion "Daijour" : va chercher dans l'historique local les
  // réunions précédentes sur EXACTEMENT le même sujet (parmi les 12 de
  // DAIJOUR_TOPICS), pour que le souffleur connaisse la suite du fil de
  // discussion et réponde en priorité à partir de ça, pas seulement à
  // partir du glossaire/base générale.
  function historyToContextText(hist, budget) {
    let text = '';
    for (const m of hist.slice(0, 3)) { // les 3 réunions les plus récentes
      const d = new Date(m.date).toLocaleDateString('fr-FR');
      const body = (m.summary && m.summary.trim())
        ? m.summary.trim()
        : (m.correctedText && m.correctedText.trim())
          ? m.correctedText.trim()
          : (m.lines || []).map((l) => l.text).join(' ');
      const block = '### Réunion du ' + d + '\n' + body + '\n\n';
      if (text.length + block.length > budget) break;
      text += block;
    }
    return text.trim();
  }
  // Pour une réunion "Daijour" : cherche d'abord l'historique sur
  // EXACTEMENT cette discussion précise (le plus précis). Si rien n'existe
  // encore pour cette discussion (ex. première fois), élargit à tout
  // l'historique du/des sujet(s) global(aux) auquel elle est rattachée — y
  // compris les autres discussions de ces mêmes sujets — plutôt que de
  // repartir de zéro. `subjects` est un tableau (une discussion peut être
  // liée à plusieurs sujets, ex. un hebdo).
  function getDaijourSubjectContext(topic, subjects) {
    if (!topic) return { text: '', broadened: false };
    const hist = loadHistory().filter((m) => subjectMatchesTopic(m.topic, topic));
    if (hist.length) return { text: historyToContextText(hist, CTX_PART_BUDGET), broadened: false };
    if (!subjects || !subjects.length) return { text: '', broadened: false };
    const relatedNames = daijourDiscussions.filter((d) => subjects.includes(d.subject)).map((d) => d.name);
    const broadHist = loadHistory().filter((m) =>
      subjects.some((s) => subjectMatchesTopic(m.topic, s)) || relatedNames.some((n) => subjectMatchesTopic(m.topic, n))
    );
    if (!broadHist.length) return { text: '', broadened: false };
    return { text: historyToContextText(broadHist, CTX_PART_BUDGET), broadened: true };
  }

  // Contexte IA : isolé par type de réunion. "Daijour" garde le glossaire
  // DAIJOUR + la base de connaissance Daijour (importée/Drive). "Standard"
  // n'utilise QUE la discussion standard sélectionnée (sa base déposée +
  // son propre historique) — jamais le glossaire ni la base Daijour, pour
  // ne plus faire remonter de noms/sujets Daijour hors contexte.
  // ragQueryText (optionnel) : texte à utiliser comme requête pour la
  // recherche sémantique RAG (ex. la question/le "trigger" détecté, ou la
  // fin de la transcription en cours) — voir ragRetrieveContext() plus bas.
  // Fonction rendue async UNIQUEMENT pour ça ; sans ragQueryText (ou sans
  // index RAG actif), elle se comporte exactement comme avant, de façon
  // synchrone en pratique (aucun "await" n'est réellement en attente).
  async function fullAiContext(ragQueryText) {
    const parts = [];
    if (meetingType === 'daijour' && topicInput.value.trim()) {
      const { text: subjectCtx, broadened } = getDaijourSubjectContext(topicInput.value.trim(), selectedDaijourSubjects);
      if (subjectCtx) {
        const label = broadened
          ? 'Pas d\'historique sur cette discussion précise ("' + topicInput.value.trim() + '") pour l\'instant — historique plus large du sujet global, à prendre avec un peu plus de recul :'
          : 'Historique des réunions précédentes sur EXACTEMENT cette même discussion ("' + topicInput.value.trim() + '") — à utiliser EN PRIORITÉ pour être précis sur ce qui a déjà été dit/décidé :';
        parts.push(label + '\n' + capText(subjectCtx, CTX_PART_BUDGET));
      }
    }
    if ((meetingType === 'standard' || meetingType === 'entretien') && topicInput.value.trim()) {
      const stdHist = getStandardDiscussionContext(topicInput.value.trim());
      if (stdHist) {
        parts.push('Historique des réunions précédentes sur cette même discussion ("' + topicInput.value.trim() + '") :\n' + capText(stdHist, CTX_PART_BUDGET));
      }
      // RAG scopé à cette discussion : même logique que Daijour (passages
      // les plus pertinents trouvés par recherche sémantique sur TOUT ce
      // qui est déposé dans Standard/<discussion>) ; sinon on retombe sur
      // standardKb, la base tronquée à 4000 caractères — jamais rien de cassé.
      const stdScope = 'standard:' + selectedStandardDiscussion;
      const stdRagPool = ragIndex.some((c) => (c.scope || 'daijour') === stdScope);
      const stdRagCtx = (selectedStandardDiscussion && stdRagPool) ? await ragRetrieveContext(ragQueryText, stdScope) : '';
      if (stdRagCtx) {
        parts.push('Base de connaissance de cette discussion ("' + topicInput.value.trim() + '" — passages les plus pertinents trouvés) :\n' + capText(stdRagCtx, RAG_CTX_BUDGET));
      } else {
        const stdKbText = (standardKb[selectedStandardDiscussion] || '').trim();
        if (stdKbText) {
          parts.push('Base de connaissance de cette discussion ("' + topicInput.value.trim() + '") :\n' + capText(stdKbText, CTX_PART_BUDGET));
        }
      }
    }
    if (meetingType === 'entretien') {
      const cv = entretienCvEl.value.trim();
      const jobDesc = entretienJobDescEl.value.trim();
      if (cv) parts.push('CV de Mohamed Ayadi (base PRIORITAIRE pour répondre à sa place) :\n' + capText(cv, CTX_PART_BUDGET));
      if (jobDesc) parts.push('Fiche de poste visée :\n' + capText(jobDesc, CTX_PART_BUDGET));
      const goals = entretienGoalsEl.value.trim();
      if (goals) parts.push('Points à mettre en avant discrètement pendant cet entretien (à glisser naturellement quand c\'est pertinent, sans forcer) :\n' + capText(goals, CTX_PART_BUDGET));
    }
    const ctx = contextEl.value.trim();
    if (ctx) parts.push(capText(ctx, CTX_PART_BUDGET));
    if (meetingType === 'daijour') {
      // Glossaire perso : toujours inclus EN ENTIER (budget large dédié,
      // pas le budget générique de 4000) — demande de Mohamed du 21/12 pour
      // faciliter la réponse du souffleur, même avec un gros glossaire.
      if (glossary.length) parts.push('Glossaire / termes à connaître :\n' + capText(glossaryToText(glossary), GLOSSARY_CTX_BUDGET));
      // RAG : si un index sémantique existe, on ne garde que les passages
      // les plus pertinents pour ragQueryText (toute la base Drive, sans
      // coupe) ; sinon (pas d'index, pas de requête, ou échec de la
      // recherche) on retombe sur driveKbText, la base tronquée à 4000
      // caractères calculée dans performDriveSync() — jamais rien de cassé.
      const ragCtx = ragIndex.length ? await ragRetrieveContext(ragQueryText, 'daijour') : '';
      if (ragCtx) {
        parts.push('Base de connaissance (Drive — passages les plus pertinents trouvés) :\n' + capText(ragCtx, RAG_CTX_BUDGET));
      } else if (driveKbText.trim()) {
        parts.push('Base de connaissance (Drive) :\n' + capText(driveKbText.trim(), CTX_PART_BUDGET));
      }
    }
    return parts.join('\n\n');
  }

  // Base de connaissances « sourçable » : uniquement les parties qui
  // ressemblent à une vraie base (glossaire + base Drive en Daijour, base de
  // la discussion en Standard) — pas l'historique ni les notes de
  // préparation, qui ne sont pas découpés en sections « ## Titre ».
  function sourceKbText() {
    if (meetingType === 'daijour') {
      const parts = [];
      if (driveKbText.trim()) parts.push(driveKbText.trim());
      if (glossary.length) parts.push('## Glossaire personnel\n\n' + glossaryToText(glossary));
      return parts.join('\n\n');
    }
    if (meetingType === 'standard') {
      return (standardKb[selectedStandardDiscussion] || '').trim();
    }
    if (meetingType === 'entretien') {
      const parts = [];
      const stdKbText = (standardKb[selectedStandardDiscussion] || '').trim();
      if (stdKbText) parts.push(stdKbText);
      const cv = entretienCvEl.value.trim();
      const jobDesc = entretienJobDescEl.value.trim();
      if (cv) parts.push('## Mon CV\n\n' + cv);
      if (jobDesc) parts.push('## Fiche de poste\n\n' + jobDesc);
      return parts.join('\n\n');
    }
    return '';
  }
  // Reprend exactement la logique de l'app mobile (relevantSectionTitles /
  // sectionFullText) : découpe la base par titres « ## » et ne garde que les
  // sections qui ont des mots en commun avec la question — affichées comme
  // "sources" sous la réponse du souffleur, pour pouvoir dire d'où vient
  // l'info (et voir le texte complet de la section d'un clic).
  const SECTION_SPLIT_RE = /\n(?=## |\\#\\# )/;
  function cleanSectionTitle(line) {
    return line.replace(/^(?:\\#|#)+\s*/, '').trim();
  }
  function relevantSectionTitles(kb, question, max) {
    max = max || 3;
    const words = Array.from(new Set((question.toLowerCase().match(/[a-zà-ÿ0-9]+/g) || []).filter((w) => w.length > 3)));
    if (!words.length) return [];
    const sections = kb.split(SECTION_SPLIT_RE);
    const scored = [];
    sections.forEach((sec) => {
      const l = sec.toLowerCase();
      const score = words.filter((w) => l.includes(w)).length;
      if (score <= 0) return;
      const titleLine = sec.replace(/^\s+/, '').split('\n')[0];
      const title = cleanSectionTitle(titleLine);
      if (!title) return;
      scored.push([title, score]);
    });
    scored.sort((a, b) => b[1] - a[1]);
    const out = [];
    for (const [title] of scored) {
      if (out.includes(title)) continue;
      out.push(title);
      if (out.length >= max) break;
    }
    return out;
  }
  function sectionFullText(kb, title) {
    const sections = kb.split(SECTION_SPLIT_RE);
    for (const sec of sections) {
      const titleLine = sec.replace(/^\s+/, '').split('\n')[0];
      if (cleanSectionTitle(titleLine) === title) return sec.trim();
    }
    return null;
  }

  // ---------------- Synchronisation Google Drive ----------------
  // Réutilise exactement le même protocole (passerelle Apps Script GET,
  // chunks, token) que l'appli mobile, pour pouvoir pointer vers le même
  // déploiement et partager glossaire/historique entre les deux.
  function driveConfig() {
    const url = driveUrlEl.value.trim();
    const token = driveTokenEl.value.trim();
    return (url && token) ? { url, token } : null;
  }

  // ---- Crédit Deepgram restant ----
  // Deepgram bloque les appels CORS depuis un navigateur sur son API
  // Management/Balances (vérifié : une requête OPTIONS renvoie "Origin is
  // not allowed to make this request") — impossible à interroger directement
  // depuis cette app 100% statique. On passe donc par le même Apps Script
  // que la synchro Drive (mode=deepgram_balance), qui lui tourne côté
  // serveur et n'est pas soumis à cette restriction.
  function formatDeepgramBalanceResult(data) {
    if (!data) return '';
    if (data.error) return '⚠️ ' + data.error;
    const isUsd = String(data.units || '').toLowerCase() === 'usd';
    const amountTxt = isUsd ? ('$' + Number(data.totalBalance).toFixed(2)) : (data.totalBalance + ' ' + (data.units || ''));
    const when = data.checkedAt ? new Date(data.checkedAt).toLocaleString('fr-FR') : '';
    return 'Solde Deepgram : ' + amountTxt + (when ? ' (vérifié ' + when + ')' : '');
  }

  // Couleur du bloc selon le statut : 'muted' (pas encore vérifié / config
  // manquante), 'warn' (erreur, ou solde USD sous le seuil), 'ok' (solde
  // correct). Remplace toute la classe plutôt que toggle pour ne jamais
  // cumuler plusieurs statuts à la fois.
  function setDeepgramBalanceStatusClass(status) {
    if (deepgramBalanceResultEl) deepgramBalanceResultEl.className = 'deepgram-credit-balance ' + status;
  }

  if (deepgramThresholdToggleBtn && deepgramThresholdEditEl) {
    deepgramThresholdToggleBtn.addEventListener('click', () => {
      const nowHidden = deepgramThresholdEditEl.classList.toggle('hidden');
      deepgramThresholdToggleBtn.classList.toggle('active', !nowHidden);
    });
  }

  // auto=true : appel silencieux au démarrage d'une réunion (pas d'erreur
  // affichée si rien n'est configuré, juste pas de vérification) ; auto=false
  // (bouton manuel) : affiche aussi les erreurs de configuration.
  async function checkDeepgramBalance(auto) {
    const cfg = driveConfig();
    const dgKey = deepgramKeyEl.value.trim();
    if (!cfg || !dgKey) {
      if (!auto && deepgramBalanceResultEl) {
        deepgramBalanceResultEl.textContent = !cfg
          ? '⚠️ Configure d\'abord la synchro Google Drive (onglet 💾 Sauvegarde) pour pouvoir vérifier ton crédit Deepgram.'
          : '⚠️ Renseigne ta clé API Deepgram ci-dessus.';
        setDeepgramBalanceStatusClass('muted');
      }
      return null;
    }
    const sep = cfg.url.includes('?') ? '&' : '?';
    const q = sep + 'token=' + encodeURIComponent(cfg.token) + '&mode=deepgram_balance&dgKey=' + encodeURIComponent(dgKey);
    let data;
    try {
      const res = await fetch(cfg.url + q);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      data = await res.json();
    } catch (e) {
      data = { error: e.message };
    }
    if (deepgramBalanceResultEl) deepgramBalanceResultEl.textContent = formatDeepgramBalanceResult(data);
    let belowThreshold = false;
    if (!data.error) {
      const threshold = parseFloat(deepgramBalanceThresholdEl.value);
      const isUsd = String(data.units || '').toLowerCase() === 'usd';
      belowThreshold = isUsd && !isNaN(threshold) && Number(data.totalBalance) < threshold;
      if (belowThreshold) {
        setStatus('⚠️ Crédit Deepgram faible : $' + Number(data.totalBalance).toFixed(2) + ' restant (seuil : $' + threshold + ').', 'warn');
      }
    }
    setDeepgramBalanceStatusClass(data.error ? 'warn' : (belowThreshold ? 'warn' : 'ok'));
    return data;
  }
  if (checkDeepgramBalanceBtn) {
    checkDeepgramBalanceBtn.addEventListener('click', () => {
      deepgramBalanceResultEl.textContent = 'Vérification en cours...';
      setDeepgramBalanceStatusClass('muted');
      checkDeepgramBalance(false);
    });
  }

  // Un WebSocket qui échoue à la connexion ne donne jamais de détail côté
  // navigateur (ni code HTTP, ni message du serveur) : impossible de
  // distinguer "clé invalide" de "crédit épuisé" rien qu'avec l'event
  // onerror. On affiche d'abord le message générique, puis on vérifie le
  // solde Deepgram en tâche de fond (déjà possible hors CORS via Apps
  // Script, voir checkDeepgramBalance) pour préciser la vraie cause dès
  // qu'on la connaît, sans bloquer l'affichage de l'erreur initiale.
  async function reportDeepgramConnError(label) {
    setStatus('Erreur de connexion Deepgram, ' + label + ' (vérifie la clé API).', 'err');
    let data;
    try { data = await checkDeepgramBalance(true); } catch (e) { return; }
    if (!data || data.error) return;
    const isUsd = String(data.units || '').toLowerCase() === 'usd';
    if (isUsd && Number(data.totalBalance) <= 0) {
      setStatus('Erreur de connexion Deepgram, ' + label + ' : crédit épuisé (solde $' + Number(data.totalBalance).toFixed(2) + ').', 'err');
    } else {
      const threshold = parseFloat(deepgramBalanceThresholdEl.value);
      const belowThreshold = isUsd && !isNaN(threshold) && Number(data.totalBalance) < threshold;
      if (!belowThreshold) {
        setStatus('Erreur de connexion Deepgram, ' + label + ' — clé et crédit OK, probablement un souci réseau/Deepgram passager (réessaie).', 'err');
      }
    }
  }

  const DRIVE_CHUNK_SIZE = 1800;
  // extraParams (optionnel) : paramètres supplémentaires pour choisir la
  // destination côté script, ex. { folder: 'standard', discussion: 'NAO / CV' }
  // pour écrire dans Standard/<discussion> au lieu de Daijour/Réunions.
  async function uploadTextToDrive(name, text, extraParams) {
    const cfg = driveConfig();
    if (!cfg) return;
    const chunks = [];
    for (let i = 0; i < text.length; i += DRIVE_CHUNK_SIZE) {
      chunks.push(text.slice(i, i + DRIVE_CHUNK_SIZE));
    }
    if (chunks.length === 0) chunks.push('');
    const sep = cfg.url.includes('?') ? '&' : '?';
    let extra = '';
    if (extraParams) {
      Object.keys(extraParams).forEach((k) => { extra += '&' + k + '=' + encodeURIComponent(extraParams[k]); });
    }
    for (let i = 0; i < chunks.length; i++) {
      const q = sep + 'token=' + encodeURIComponent(cfg.token) +
        '&mode=write&name=' + encodeURIComponent(name) +
        '&part=' + i + '&total=' + chunks.length +
        '&text=' + encodeURIComponent(chunks[i]) + extra;
      // Config.json a grossi (CV, lettres de motivation, transcriptions...) :
      // ~60 Ko = une trentaine de tranches envoyées l'une après l'autre. Sur
      // une connexion mobile, un seul raté sur 30+ suffisait à faire échouer
      // toute la synchro. Plus de tentatives + attente plus longue (28/12/2026).
      let ok = false, lastErr = null;
      for (let attempt = 0; attempt < 5 && !ok; attempt++) {
        if (attempt > 0) await new Promise((r) => setTimeout(r, attempt * 2500));
        try {
          const res = await fetch(cfg.url + q);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          if (data.ok !== true) throw new Error(data.error || 'erreur inconnue');
          ok = true;
        } catch (e) { lastErr = e; }
      }
      if (!ok) throw new Error('tranche ' + (i + 1) + '/' + chunks.length + ' : ' + lastErr.message);
    }
  }

  // Envoi "en un seul bloc" (un seul POST, pas de découpage en tranches),
  // pour config.json : réservé au backend car il nécessite le mode=write
  // en POST + verrou (voir doPost côté Apps Script). Si deux appareils
  // synchronisent en même temps, chaque écriture reste un bloc entier et
  // valide (au pire la plus récente écrase l'autre) au lieu de s'entrelacer
  // avec l'ancien envoi par petites tranches (28/12/2026).
  async function uploadWholeToDrive(name, text, extraParams) {
    const cfg = driveConfig();
    if (!cfg) return;
    const body = Object.assign(
      { token: cfg.token, mode: 'write', name: name, part: 0, total: 1, text: text },
      extraParams || {}
    );
    let ok = false, lastErr = null;
    for (let attempt = 0; attempt < 5 && !ok; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, attempt * 2500));
      try {
        const res = await fetch(cfg.url, { method: 'POST', body: JSON.stringify(body) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data.ok !== true) throw new Error(data.error || 'erreur inconnue');
        ok = true;
      } catch (e) { lastErr = e; }
    }
    if (!ok) throw new Error(lastErr.message);
  }

  // ---- Audio des réunions : envoi du fichier (binaire) vers le dossier
  // Drive "Souffleur - Configuration/Audio", en plus de la copie locale PC. ----
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(reader.error || new Error('lecture du fichier audio impossible'));
      reader.readAsDataURL(blob);
    });
  }
  async function uploadAudioToDrive(name, blob) {
    const cfg = driveConfig();
    if (!cfg) return { ok: false, error: 'Drive non configuré' };
    try {
      const dataBase64 = await blobToBase64(blob);
      const res = await fetch(cfg.url, {
        method: 'POST',
        body: JSON.stringify({
          token: cfg.token, mode: 'audio_upload', name: name,
          mimeType: blob.type || 'audio/webm', dataBase64: dataBase64,
        }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.ok !== true) throw new Error(data.error || 'erreur inconnue');
      return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
  }

  // ---- Discussions "Standard" : lire/lister/créer les dossiers Drive ----
  // Le script Apps Script encore déployé peut être une ancienne version qui
  // ne connaît pas les modes "standard" (list_standard/create_standard/...) :
  // dans ce cas il répond quand même, sans "error", mais avec la réponse
  // générique Daijour habituelle (reconnaissable à son champ "baseUpdated").
  // Sans cette vérification, l'appli croirait à tort que l'action a réussi.
  function assertStandardModeSupported_(data) {
    if (data && Object.prototype.hasOwnProperty.call(data, 'baseUpdated')) {
      throw new Error('Le script Apps Script déployé n\'est pas à jour pour "Standard" — colle la dernière version du script et redéploie une nouvelle version (Déployer > Gérer les déploiements > crayon > Nouvelle version).');
    }
  }
  async function fetchStandardFoldersFromDrive() {
    const cfg = driveConfig();
    if (!cfg) return [];
    const sep = cfg.url.includes('?') ? '&' : '?';
    const res = await fetch(cfg.url + sep + 'token=' + encodeURIComponent(cfg.token) + '&mode=list_standard');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    assertStandardModeSupported_(data);
    if (!Array.isArray(data.folders)) throw new Error('Réponse inattendue du script Apps Script (pas de champ "folders").');
    return data.folders;
  }
  async function createStandardFolderInDrive(name) {
    const cfg = driveConfig();
    if (!cfg) return null;
    const sep = cfg.url.includes('?') ? '&' : '?';
    const res = await fetch(cfg.url + sep + 'token=' + encodeURIComponent(cfg.token) +
      '&mode=create_standard&name=' + encodeURIComponent(name));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    assertStandardModeSupported_(data);
    if (!data.ok) throw new Error('Réponse inattendue du script Apps Script (création du dossier non confirmée).');
    return data;
  }
  // Lit tout ce qu'il y a dans Standard/<name> sur Drive et le concatène
  // (même logique de budget que la base Daijour) pour nourrir standardKb.
  async function readStandardFolderFromDrive(name) {
    const cfg = driveConfig();
    if (!cfg) return;
    const sep = cfg.url.includes('?') ? '&' : '?';
    const res = await fetch(cfg.url + sep + 'token=' + encodeURIComponent(cfg.token) +
      '&mode=read_standard&name=' + encodeURIComponent(name));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    assertStandardModeSupported_(data);
    if (!Array.isArray(data.files)) throw new Error('Réponse inattendue du script Apps Script (pas de champ "files").');
    const KB_CHAR_BUDGET = 4000;
    let chars = 0;
    const parts = [];
    data.files.forEach((f) => {
      if (!(f.text || '').trim() || chars >= KB_CHAR_BUDGET) return;
      const part = '## ' + f.path + (f.modified ? ' (modifié le ' + f.modified + ')' : '') + '\n' + f.text;
      parts.push(part);
      chars += part.length;
    });
    standardKb[name] = parts.join('\n\n');
    saveStandardKb();
    // Indexation RAG de cette discussion (en tâche de fond, scope dédié —
    // voir buildRagIndex/ragRetrieveContext) : même mécanisme que la base
    // Daijour, pour que les réponses puisent dans TOUT ce qui est déposé
    // ici (pas seulement les 4000 premiers caractères de standardKb).
    const ragGeminiKey = geminiKeyEl.value.trim();
    if (ragGeminiKey) {
      buildRagIndex(data.files, ragGeminiKey, 'standard:' + name).catch((e) => {
        console.warn('Indexation RAG (discussion "' + name + '") échouée, la base tronquée reste utilisée en secours :', e);
      });
    }
  }
  // Supprime (corbeille) le dossier Standard/<name> sur Drive.
  async function deleteStandardFolderInDrive(name) {
    const cfg = driveConfig();
    if (!cfg) return;
    const sep = cfg.url.includes('?') ? '&' : '?';
    const res = await fetch(cfg.url + sep + 'token=' + encodeURIComponent(cfg.token) +
      '&mode=delete_standard&name=' + encodeURIComponent(name));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    assertStandardModeSupported_(data);
    if (!data.ok) throw new Error('Réponse inattendue du script Apps Script (suppression non confirmée).');
    return data;
  }

  // ---------------- Audio des réunions dans un dossier sur le PC ----------------
  // Plus simple que Drive/OAuth : File System Access API (Chrome/Edge sur
  // ordinateur). L'utilisateur choisit un dossier une seule fois ; le
  // handle est gardé dans IndexedDB pour être retrouvé aux sessions
  // suivantes (la permission d'écriture, elle, doit parfois être redonnée
  // par le navigateur — on vérifie silencieusement au chargement, et on ne
  // redemande qu'au clic sur le bouton, qui compte comme un geste utilisateur).
  let audioDirHandle = null;
  const FS_DB_NAME = 'souffleur_web_fsdir';
  const FS_STORE = 'handles';
  const FS_KEY = 'audioDir';
  function openFsDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(FS_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(FS_STORE)) {
          req.result.createObjectStore(FS_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function saveAudioDirHandle(handle) {
    const db = await openFsDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(FS_STORE, 'readwrite');
      tx.objectStore(FS_STORE).put(handle, FS_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }
  async function loadAudioDirHandle() {
    try {
      const db = await openFsDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(FS_STORE, 'readonly');
        const req = tx.objectStore(FS_STORE).get(FS_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (e) { return null; }
  }

  function updateAudioFolderStatus() {
    changeAudioFolderBtn.classList.toggle('hidden', !audioDirHandle);
    if (!audioDirHandle) {
      audioFolderStatusEl.textContent = 'Aucun dossier choisi — l\'audio reste seulement dans le navigateur.';
      return;
    }
    audioDirHandle.queryPermission({ mode: 'readwrite' }).then((perm) => {
      audioFolderStatusEl.textContent = perm === 'granted'
        ? '✅ Dossier connecté : "' + audioDirHandle.name + '" — chaque audio y sera enregistré.'
        : '⚠️ Autorisation à redonner pour "' + audioDirHandle.name + '" — ça se fera automatiquement au prochain clic sur "Démarrer" (ou clique sur le bouton ci-dessus dès maintenant).';
    });
  }

  if (!window.showDirectoryPicker) {
    pickAudioFolderBtn.disabled = true;
    audioFolderStatusEl.textContent = 'Non disponible sur ce navigateur (utilise Chrome ou Edge sur ordinateur).';
  } else {
    loadAudioDirHandle().then((handle) => {
      if (handle) { audioDirHandle = handle; updateAudioFolderStatus(); }
    });
  }

  pickAudioFolderBtn.addEventListener('click', async () => {
    try {
      if (audioDirHandle) {
        // Dossier déjà choisi : ce clic ne sert qu'à redonner la permission
        // (si le dossier a été déplacé/supprimé, utilise "Choisir un autre
        // dossier" à côté pour en reprendre un nouveau).
        const perm = await audioDirHandle.requestPermission({ mode: 'readwrite' });
        if (perm === 'granted') { updateAudioFolderStatus(); return; }
      }
      const handle = await window.showDirectoryPicker({ id: 'souffleur-audio', mode: 'readwrite' });
      audioDirHandle = handle;
      await saveAudioDirHandle(handle);
      updateAudioFolderStatus();
    } catch (e) {
      // L'utilisateur a annulé la sélection : rien à faire.
    }
  });

  // Toujours ouvrir le sélecteur, même si un dossier est déjà connecté : sert
  // à en reprendre un nouveau quand l'ancien a été déplacé, renommé ou
  // supprimé (le bouton principal ci-dessus ne fait alors que redemander la
  // permission sur l'ancien handle, sans jamais rouvrir le sélecteur).
  changeAudioFolderBtn.addEventListener('click', async () => {
    try {
      const handle = await window.showDirectoryPicker({ id: 'souffleur-audio', mode: 'readwrite' });
      audioDirHandle = handle;
      await saveAudioDirHandle(handle);
      updateAudioFolderStatus();
    } catch (e) {
      // Annulé : rien à faire.
    }
  });

  async function saveAudioToLocalFolder(name, blob) {
    if (!audioDirHandle) return { skipped: true };
    const perm = await audioDirHandle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted') return { skipped: true, reason: 'autorisation à redonner dans Réglages' };
    const fileHandle = await audioDirHandle.getFileHandle(name, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return { ok: true };
  }

  async function fetchFromDrive() {
    const cfg = driveConfig();
    if (!cfg) throw new Error('Renseigne l\'URL et le jeton du script Drive.');
    const sep = cfg.url.includes('?') ? '&' : '?';
    const res = await fetch(cfg.url + sep + 'token=' + encodeURIComponent(cfg.token));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
  }
  const GLOSSARY_DRIVE_FILE = 'glossaire-souffleur.md';
  const DICT_DRIVE_FILE = 'dictionnaire-personnel-souffleur.md';

  // Déduit automatiquement les discussions Daijour depuis l'arborescence
  // Drive : un sous-dossier "Discussions/<Sujet>/<fichier>" = une discussion
  // liée à ce sujet. Mohamed n'a pas besoin de les taper lui-même dans
  // l'app : il les range dans Drive, l'app les affiche.
  function extractDaijourDiscussionsFromDrive(files) {
    const found = [];
    files.forEach((f) => {
      const path = f.path || '';
      const idx = path.indexOf('Discussions/');
      if (idx === -1) return;
      const rest = path.slice(idx + 'Discussions/'.length);
      const parts = rest.split('/').filter(Boolean);
      if (parts.length < 2) return; // fichier directement dans Discussions/, sans sous-dossier sujet
      const folderSubject = parts[0].trim();
      let fileName = parts[parts.length - 1].replace(/\.[^.]+$/, '');
      fileName = fileName.replace(/^\d{4}-\d{2}-\d{2}\s*-\s*/, '').trim();
      if (!fileName) return;
      const subject = DAIJOUR_TOPICS.find((t) => t.trim().toLowerCase() === folderSubject.toLowerCase()) || folderSubject;
      found.push({ subject, name: fileName });
    });
    return found;
  }
  // Fusionne une liste de paires {subject, name} dans daijourDiscussions,
  // sans doublon (clé sujet+nom) et sans écraser ce qui existe déjà
  // (ajouts manuels ou précédentes synchros Drive). Utilisé à la fois par
  // la synchro Drive et par la pré-liste ci-dessous.
  function mergeDaijourDiscussions(pairs) {
    const existingKeys = new Set(daijourDiscussions.map((d) => d.subject + '|||' + d.name.toLowerCase()));
    let added = 0;
    pairs.forEach((p) => {
      const key = p.subject + '|||' + p.name.toLowerCase();
      if (existingKeys.has(key)) return;
      daijourDiscussions.push({ id: 'disc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), name: p.name, subject: p.subject });
      existingKeys.add(key);
      added++;
    });
    if (added) saveDaijourDiscussions();
    return added;
  }
  function syncDaijourDiscussionsFromDrive(files) {
    const foundDiscussions = extractDaijourDiscussionsFromDrive(files);
    const added = mergeDaijourDiscussions(foundDiscussions);
    if (added) {
      // Si l'utilisateur est justement sur l'écran de choix de discussion,
      // on rafraîchit la liste affichée tout de suite.
      if (!topicListWrap.classList.contains('hidden')) {
        renderDiscussionCards();
      }
    }
    return added;
  }

  async function performDriveSync() {
    driveSyncBtn.disabled = true;
    driveSyncStatusEl.textContent = 'Synchronisation...';
    try {
      const data = await fetchFromDrive();
      const base = data.base || [];
      const fresh = data.fresh || [];
      const discussionsAdded = syncDaijourDiscussionsFromDrive(fresh.concat(base));
      // Budget de caractères pour la base de connaissance Drive : sans ça,
      // un dossier contenant beaucoup de fichiers (ex. d'anciens comptes-
      // rendus de réunion) peut faire exploser la taille du prompt envoyé à
      // l'IA (erreur Groq "Request too large"/413). On garde en priorité
      // les fichiers les plus récents ("fresh"), et on s'arrête une fois le
      // budget atteint plutôt que de tout inclure.
      const KB_CHAR_BUDGET = 4000;
      const kbParts = [];
      let kbChars = 0;
      let driveGlossary = [];
      let skipped = 0;
      fresh.concat(base).forEach((f) => {
        const path = (f.path || '').split('/').pop();
        if (path === GLOSSARY_DRIVE_FILE) {
          driveGlossary = driveGlossary.concat(glossaryFromText(f.text || ''));
        } else if (path === DICT_DRIVE_FILE) {
          driveGlossary = driveGlossary.concat(
            (f.text || '').split(',').map((t) => t.trim()).filter(Boolean).map((t) => ({ term: t, def: '' }))
          );
        } else if ((f.text || '').trim()) {
          if (kbChars >= KB_CHAR_BUDGET) { skipped++; return; }
          const part = '## ' + f.path + (f.modified ? ' (modifié le ' + f.modified + ')' : '') + '\n' + f.text;
          kbParts.push(part);
          kbChars += part.length;
        }
      });
      // Fusionne : un terme déjà présent localement garde sa définition
      // locale SAUF si elle est vide, auquel cas on la complète avec celle
      // venue de Drive (on n'écrase jamais une définition non vide déjà
      // saisie/modifiée par l'utilisateur).
      const known = new Map(glossary.map((g) => [g.term.toLowerCase(), g]));
      driveGlossary.forEach((g) => {
        const key = g.term.toLowerCase();
        const existing = known.get(key);
        if (!existing) {
          const entry = { term: g.term, def: g.def || '' };
          glossary.push(entry);
          known.set(key, entry);
        } else if (!existing.def && g.def) {
          existing.def = g.def;
        }
      });
      saveGlossary();
      renderGlossary();
      // driveKbText reste la base "tronquée à 4000 caractères" historique :
      // on la garde telle quelle (sert encore aux badges "sources" sous les
      // réponses, via sourceKbText()/relevantSectionTitles, et de filet de
      // sécurité si l'indexation RAG ci-dessous échoue ou n'est pas activée).
      driveKbText = kbParts.join('\n\n');
      saveConfig();
      // Indexation RAG (en tâche de fond, sans bloquer la synchro) : si une
      // clé Gemini est configurée, on ré-indexe TOUTE la base (base + fresh,
      // sans la coupe à 4000 caractères) pour que les réponses du souffleur
      // puissent puiser dans l'ensemble — via buildRagIndex()/ragRetrieveContext()
      // plus bas, branchés dans fullAiContext().
      const ragGeminiKey = geminiKeyEl.value.trim();
      if (ragGeminiKey) {
        buildRagIndex(fresh.concat(base), ragGeminiKey, 'daijour').catch((e) => {
          console.warn('Indexation RAG échouée, on garde la base tronquée en secours :', e);
          updateRagStatus('Erreur d\'indexation : ' + e.message + ' (la base tronquée à 4000 caractères reste utilisée en attendant).');
        });
      }
      driveSyncStatusEl.textContent = 'Synchronisé le ' + new Date().toLocaleString('fr-FR') +
        ' — ' + base.length + ' fichier(s) de base, ' + fresh.length + ' nouveau(x)' +
        (skipped ? ' (' + skipped + ' fichier(s) ignoré(s), base de connaissance déjà pleine)' : '') +
        (discussionsAdded ? ' — ' + discussionsAdded + ' nouvelle(s) discussion(s) Daijour détectée(s) dans Drive' : '') + '.';
    } catch (e) {
      driveSyncStatusEl.textContent = 'Erreur de synchronisation : ' + e.message;
    }
    driveSyncBtn.disabled = false;
  }
  driveSyncBtn.addEventListener('click', performDriveSync);

  // ---------------- RAG : index sémantique de la base Drive ----------------
  // Remplace la troncature brute à 4000 caractères (driveKbText ci-dessus)
  // par une vraie recherche par similarité : chaque fichier Drive est
  // découpé en sections ("## Titre", même règle que SECTION_SPLIT_RE),
  // chaque section est transformée en vecteur (embedding Gemini) une seule
  // fois, mis en cache, et à chaque question on ne renvoie à l'IA que les
  // quelques passages les plus proches sémantiquement — au lieu d'empiler
  // tout dans le prompt et de couper ce qui dépasse.
  //
  // Fallback : si aucune clé Gemini n'est configurée, ou si l'indexation/la
  // recherche échoue pour une raison quelconque, driveKbText (tronqué,
  // calculé juste au-dessus) reste utilisé tel quel — rien n'est cassé.
  const RAG_EMBED_MODEL = 'gemini-embedding-001';
  const RAG_EMBED_DIM = 768;
  const RAG_TOP_K = 5;
  const RAG_MIN_SCORE = 0.3;
  // Les audits complets (parties 2 à 6 de base-souffleur.md) sont de GROS
  // morceaux (plusieurs dizaines de milliers de caractères chacun) : avec un
  // lot de 20 morceaux à 8000 caractères, UN SEUL appel pouvait à lui seul
  // dépasser le quota gratuit Gemini (30000 tokens/minute) — aucune attente
  // n'y change rien si la requête est déjà plus grosse que tout le quota.
  // Lot plus petit + morceaux plus courts pour rester large en dessous.
  const RAG_BATCH_SIZE = 5; // morceaux par appel batchEmbedContents
  const RAG_CHUNK_CHAR_CAP = 3000; // caractères envoyés à l'embedding par morceau
  const RAG_MAX_CHUNK_CHARS = 1500; // au-delà, une section "## " est re-découpée en plusieurs chunks plus précis
  const RAG_CHUNK_OVERLAP_CHARS = 150; // chevauchement entre deux morceaux issus de la même section, pour ne pas perdre une info à cheval sur la coupure
  const RAG_KEYWORD_WEIGHT = 0.25; // poids du score mots-clés dans le score final (voir keywordScore) — le reste (0.75) reste la similarité sémantique
  const RAG_STOPWORDS_FR = new Set(['le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'et', 'ou', 'a', 'en', 'pour', 'sur', 'dans', 'que', 'qui', 'est', 'ce', 'cette', 'ces', 'il', 'elle', 'ils', 'elles', 'je', 'tu', 'nous', 'vous', 'se', 'sa', 'son', 'ses', 'au', 'aux', 'avec', 'par', 'ne', 'pas', 'plus', 'mais', 'donc', 'or', 'ni', 'car', 'été', 'être', 'avoir', 'quoi', 'comment']);

  // Index RAG en mémoire : [{source, modified, title, text, vector}].
  let ragIndex = [];
  let ragIndexBuiltAt = null;
  let lastRagSources = []; // titres des derniers passages RAG utilisés pour une réponse (affichage "sources")
  let lastRagScope = ''; // scope correspondant (voir buildRagIndex) — évite de confondre deux discussions qui auraient un titre de section identique
  // Morceaux vus à la dernière indexation mais pas encore vectorisés (quota
  // dépassé, etc.) — seront retentés à la prochaine synchro, voir buildRagIndex.
  let ragIndexPending = 0;

  function updateRagStatus(extra) {
    if (!ragStatusEl) return;
    if (extra) { ragStatusEl.textContent = extra; return; }
    if (!geminiKeyEl.value.trim()) {
      ragStatusEl.textContent = 'Non activé — ajoute une clé Gemini ci-dessus pour indexer toute la base Drive.';
    } else if (!ragIndex.length && ragIndexPending) {
      ragStatusEl.textContent = 'Quota Gemini atteint pendant l\'indexation (' + ragIndexPending + ' passage(s) en attente) — resynchronise dans une minute ou deux, le temps que le quota gratuit se renouvelle.';
    } else if (!ragIndex.length) {
      ragStatusEl.textContent = 'Clé Gemini présente, indexation pas encore faite — synchronise avec Drive pour lancer la première indexation.';
    } else {
      ragStatusEl.textContent = ragIndex.length + ' passage(s) indexé(s)' +
        (ragIndexBuiltAt ? ' — dernière indexation le ' + new Date(ragIndexBuiltAt).toLocaleString('fr-FR') : '') + '.' +
        (ragIndexPending ? ' (' + ragIndexPending + ' en attente, quota Gemini atteint — seront indexés à la prochaine synchro)' : '');
    }
  }

  // Une section peut être très volumineuse (ex. un rapport d'audit entier
  // sous un seul titre "## "). Pour que la recherche sémantique retrouve la
  // bonne info précisément (et pas tout le rapport noyé autour), on
  // re-découpe au-delà de RAG_MAX_CHUNK_CHARS, en coupant sur des sauts de
  // paragraphe quand c'est possible plutôt qu'en plein milieu d'une phrase.
  function splitLargeChunk(sec, maxChars) {
    if (sec.length <= maxChars) return [sec];
    const paras = sec.split(/\n\s*\n/).filter((p) => p.trim());
    const parts = [];
    let current = '';
    paras.forEach((p) => {
      if (current && (current.length + p.length + 2) > maxChars) {
        parts.push(current);
        current = p;
      } else {
        current = current ? (current + '\n\n' + p) : p;
      }
      while (current.length > maxChars * 1.5) {
        parts.push(current.slice(0, maxChars));
        current = current.slice(maxChars);
      }
    });
    if (current) parts.push(current);
    if (!parts.length) return [sec];
    // Chevauchement : chaque morceau (sauf le premier) reprend aussi la fin
    // du morceau précédent, pour qu'une info à cheval sur la coupure (une
    // phrase commencée dans un morceau et terminée dans le suivant) reste
    // retrouvable quel que soit le morceau que la recherche remonte.
    return parts.map((part, i) => {
      if (i === 0) return part;
      const prevTail = parts[i - 1].slice(-RAG_CHUNK_OVERLAP_CHARS);
      return prevTail + '\n[...]\n' + part;
    });
  }

  // Découpe un fichier Drive en morceaux indexables : un morceau par
  // section "## Titre" (même règle que pour les "sources" affichées sous
  // les réponses), re-découpé si trop volumineux, avec le chemin du
  // fichier et sa date de modif gardés pour pouvoir citer la provenance.
  // scope isole les bases entre elles dans l'index RAG commun : 'daijour'
  // pour la base Daijour, 'standard:<discussion>' pour chaque discussion
  // Standard/Entretien — pour qu'une discussion ne voie jamais le contenu
  // d'une autre, ni celui de Daijour.
  function chunkDriveFileForRag(file, scope) {
    const text = (file.text || '').trim();
    if (!text) return [];
    const sections = text.split(SECTION_SPLIT_RE).map((s) => s.trim()).filter(Boolean);
    const list = sections.length ? sections : [text];
    const chunks = [];
    list.forEach((sec, i) => {
      const baseTitle = cleanSectionTitle(sec.split('\n')[0]) || ((file.path || 'section') + ' #' + (i + 1));
      const subParts = splitLargeChunk(sec, RAG_MAX_CHUNK_CHARS);
      subParts.forEach((part, j) => {
        chunks.push({
          source: file.path || '',
          modified: file.modified || '',
          title: subParts.length > 1 ? (baseTitle + ' (partie ' + (j + 1) + '/' + subParts.length + ')') : baseTitle,
          text: part,
          scope: scope || 'daijour',
        });
      });
    });
    return chunks;
  }

  function cosineSim(a, b) {
    let dot = 0, na = 0, nb = 0;
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
    if (!na || !nb) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  // Minuscules, accents enlevés, ponctuation remplacée par des espaces —
  // pour comparer des mots sans se faire piéger par la casse/les accents.
  function normalizeForKeywordMatch(s) {
    return (s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ');
  }

  // Tokenise la question UNE SEULE FOIS par recherche (voir
  // ragRetrieveContext) : qTokens est le même pour tous les passages d'un
  // scope, inutile de le recalculer à chaque passage comme le faisait
  // l'ancienne keywordScore(queryText, chunkText).
  function tokenizeQueryForKeywordMatch(queryText) {
    return Array.from(new Set(
      normalizeForKeywordMatch(queryText).split(/\s+/).filter((t) => t.length > 2 && !RAG_STOPWORDS_FR.has(t))
    ));
  }

  // Score mots-clés (0 à 1) : proportion de qTokens (déjà tokenisés, voir
  // tokenizeQueryForKeywordMatch) qu'on retrouve tels quels dans
  // chunkSearchText (déjà normalisé à l'indexation, voir buildRagIndex — pas
  // recalculé ici à chaque recherche). Complète la similarité sémantique,
  // qui rate parfois un nom propre, une date ou un chiffre exact si la
  // question ne reformule pas le texte source à l'identique.
  function keywordScoreFast(qTokens, chunkSearchText) {
    if (!qTokens.length || !chunkSearchText) return 0;
    let hits = 0;
    qTokens.forEach((t) => { if (chunkSearchText.indexOf(t) !== -1) hits++; });
    return hits / qTokens.length;
  }

  // Top-K adapté à la taille du scope interrogé : une base volumineuse
  // (Daijour, qui accumule l'historique de nombreuses réunions) a besoin de
  // plus de passages remontés pour ne pas sous-exploiter tout cet
  // historique ; une petite base (une seule discussion Standard/Entretien)
  // est déjà bien couverte par le top-K par défaut.
  function adaptiveTopK(poolSize) {
    if (poolSize > 80) return 10;
    if (poolSize > 30) return 7;
    return RAG_TOP_K;
  }

  // Un seul texte à embedder (la question/le contexte courant côté requête).
  async function ragEmbedOne(key, text, taskType) {
    return withRetry(async () => {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + RAG_EMBED_MODEL + ':embedContent?key=' + encodeURIComponent(key),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: { parts: [{ text: text.slice(0, RAG_CHUNK_CHAR_CAP) }] },
            taskType: taskType,
            outputDimensionality: RAG_EMBED_DIM,
          }),
        }
      );
      if (!res.ok) throw new Error('Gemini embed HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      return (data.embedding && data.embedding.values) || null;
    });
  }

  // Plusieurs morceaux à embedder, par lots (une requête batchEmbedContents
  // par lot de RAG_BATCH_SIZE) — pour limiter le nombre d'appels réseau
  // quand la base Drive contient beaucoup de sections.
  async function ragEmbedBatch(key, texts, taskType) {
    const out = [];
    for (let i = 0; i < texts.length; i += RAG_BATCH_SIZE) {
      const slice = texts.slice(i, i + RAG_BATCH_SIZE);
      try {
        // 4 tentatives (au lieu de 3) : le quota gratuit Gemini se renouvelle
        // par minute, donc une vraie attente (voir le "retry in Xs" renvoyé
        // par l'API, lu par withRetry) suffit généralement à passer ensuite.
        const result = await withRetry(async () => {
          const res = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/' + RAG_EMBED_MODEL + ':batchEmbedContents?key=' + encodeURIComponent(key),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                requests: slice.map((t) => ({
                  model: 'models/' + RAG_EMBED_MODEL,
                  content: { parts: [{ text: t.slice(0, RAG_CHUNK_CHAR_CAP) }] },
                  taskType: taskType,
                  outputDimensionality: RAG_EMBED_DIM,
                })),
              }),
            }
          );
          if (!res.ok) throw new Error('Gemini embed HTTP ' + res.status + ' : ' + (await safeErrText(res)));
          const data = await res.json();
          return data.embeddings || [];
        }, 4);
        result.forEach((e) => out.push((e && e.values) || null));
      } catch (e) {
        // Un lot qui échoue définitivement (quota toujours dépassé après les
        // tentatives, etc.) ne doit pas faire perdre le travail déjà fait sur
        // les lots précédents : on marque ces morceaux comme "pas encore
        // vectorisés" (null) — ils seront retentés à la prochaine synchro —
        // et on continue avec la suite au lieu de tout arrêter.
        console.warn('Lot d\'embeddings RAG ignoré (sera retenté à la prochaine synchro) :', e.message);
        slice.forEach(() => out.push(null));
      }
      // Petite pause entre les lots pour étaler les appels dans le temps et
      // éviter de dépasser le quota "par minute" du plan gratuit quand la
      // base contient beaucoup de sections (plusieurs lots d'un coup).
      if (i + RAG_BATCH_SIZE < texts.length) await sleep(1200);
    }
    return out;
  }

  // Cache IndexedDB de l'index RAG (clé→valeur simple) : sert uniquement de
  // cache rapide entre deux rechargements de page, jamais de source de
  // vérité (la source de vérité reste Drive, ré-indexé à chaque synchro).
  const RAG_CACHE_DB = 'souffleur_rag_cache', RAG_CACHE_STORE = 'index', RAG_CACHE_KEY = 'current';
  function ragCacheOpenDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(RAG_CACHE_DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(RAG_CACHE_STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function ragCacheSave(data) {
    try {
      const db = await ragCacheOpenDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(RAG_CACHE_STORE, 'readwrite');
        tx.objectStore(RAG_CACHE_STORE).put(data, RAG_CACHE_KEY);
        tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
      });
    } catch (e) { /* cache best-effort, jamais bloquant */ }
  }
  async function ragCacheLoad() {
    try {
      const db = await ragCacheOpenDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(RAG_CACHE_STORE, 'readonly');
        const req = tx.objectStore(RAG_CACHE_STORE).get(RAG_CACHE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (e) { return null; }
  }

  // Construit/rafraîchit l'index RAG à partir des fichiers Drive (base +
  // fresh). Ne ré-embedde QUE les morceaux nouveaux ou modifiés depuis la
  // dernière synchro (comparaison par contenu exact, clé = fichier+titre) :
  // sans ça, chaque synchro (y compris celle automatique au chargement de
  // la page) redemanderait un embedding Gemini pour TOUTE la base à chaque
  // fois — coûteux et lent pour rien, alors que la plupart des fichiers
  // n'ont pas changé d'une semaine à l'autre.
  // scope (par défaut 'daijour') : ne remplace QUE les chunks de ce scope
  // dans ragIndex, pour que les autres bases (Daijour + chaque discussion
  // Standard/Entretien) déjà indexées restent intactes — un seul index
  // partagé, cloisonné par scope plutôt qu'un index par discussion.
  async function buildRagIndex(files, geminiKey, scope) {
    scope = scope || 'daijour';
    const chunks = [];
    files.forEach((f) => { chunkDriveFileForRag(f, scope).forEach((c) => chunks.push(c)); });
    const others = ragIndex.filter((c) => (c.scope || 'daijour') !== scope);
    if (!chunks.length) { ragIndex = others; updateRagStatus(); return; }
    const prevByKey = new Map();
    ragIndex.forEach((c) => { if ((c.scope || 'daijour') === scope) prevByKey.set(c.source + '|||' + c.title, c); });
    const toEmbed = [];
    chunks.forEach((c) => {
      const prev = prevByKey.get(c.source + '|||' + c.title);
      if (prev && prev.text === c.text && prev.vector) {
        c.vector = prev.vector;
      } else {
        toEmbed.push(c);
      }
    });
    if (toEmbed.length) {
      const vectors = await ragEmbedBatch(geminiKey, toEmbed.map((c) => c.text), 'RETRIEVAL_DOCUMENT');
      toEmbed.forEach((c, i) => { c.vector = vectors[i] || null; });
    }
    // Précalculé UNE SEULE FOIS ici (à l'indexation), plutôt qu'à chaque
    // recherche dans ragRetrieveContext : la recherche mots-clés n'a alors
    // plus qu'à lire ce champ, sans renormaliser le texte du passage à
    // chaque question posée dans l'app.
    chunks.forEach((c) => { c.searchText = normalizeForKeywordMatch(c.title + ' ' + c.text); });
    const embedded = chunks.filter((c) => c.vector);
    ragIndexPending = chunks.length - embedded.length;
    ragIndex = others.concat(embedded);
    ragIndexBuiltAt = new Date().toISOString();
    ragCacheSave({ builtAt: ragIndexBuiltAt, chunks: ragIndex });
    // Si un fichier est connecté (voir plus bas), on y réécrit automatiquement
    // le nouvel index — aucune action manuelle requise.
    if (ragFileHandle) ragFsWriteNow();
    updateRagStatus();
    ragAutoHealthCheck().catch(() => {}); // ne bloque pas l'indexation ; n'alerte que si ça semble cassé
  }

  // Recherche par similarité : embedde la question/le contexte courant,
  // puis renvoie les RAG_TOP_K passages les plus proches de l'index (sous
  // le même format "## titre\ntexte" que l'ancienne base tronquée, pour
  // s'intégrer sans changement dans fullAiContext()). Chaîne vide si
  // l'index est vide, si la clé manque, ou en cas d'échec réseau — pour
  // que l'appelant retombe alors sur driveKbText (fallback).
  // scope : ne cherche que dans les chunks de ce scope (voir buildRagIndex).
  async function ragRetrieveContext(queryText, scope) {
    lastRagSources = [];
    scope = scope || 'daijour';
    lastRagScope = scope;
    const pool = ragIndex.filter((c) => (c.scope || 'daijour') === scope);
    if (!pool.length || !queryText || !queryText.trim()) return '';
    const geminiKey = geminiKeyEl.value.trim();
    if (!geminiKey) return '';
    try {
      const qVec = await ragEmbedOne(geminiKey, queryText.slice(0, 2000), 'RETRIEVAL_QUERY');
      if (!qVec) return '';
      // Score hybride : similarité sémantique (cosinus) + recouvrement de
      // mots-clés, pour ne pas rater un nom propre/une date/un chiffre
      // exact que l'embedding seul pourrait sous-noter. qTokens est calculé
      // UNE SEULE FOIS pour toute la recherche (pas par passage) — voir
      // tokenizeQueryForKeywordMatch.
      const qTokens = tokenizeQueryForKeywordMatch(queryText);
      const scored = pool
        .map((c) => {
          const semScore = cosineSim(qVec, c.vector);
          // Repli pour un passage venu du cache d'avant ce calcul précalculé
          // (searchText absent) : on le calcule une fois ici et on le garde
          // sur l'objet, pour ne pas le refaire à la prochaine recherche.
          if (c.searchText === undefined) c.searchText = normalizeForKeywordMatch(c.title + ' ' + c.text);
          const kwScore = keywordScoreFast(qTokens, c.searchText);
          return { c, score: (1 - RAG_KEYWORD_WEIGHT) * semScore + RAG_KEYWORD_WEIGHT * kwScore };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, adaptiveTopK(pool.length))
        .filter((s) => s.score > RAG_MIN_SCORE);
      if (!scored.length) return '';
      lastRagSources = scored.map((s) => s.c.title);
      return scored.map((s) => '## ' + s.c.title + (s.c.modified ? ' (modifié le ' + s.c.modified + ')' : '') + '\n' + s.c.text).join('\n\n');
    } catch (e) {
      return '';
    }
  }

  // Recherche utilisée par la vérification automatique (ragAutoHealthCheck
  // ci-dessous) : même recherche que ragRetrieveContext, mais garde tous
  // les scores (même sous le seuil) pour pouvoir juger la qualité de
  // l'index sans attendre une vraie réunion.
  async function ragTestQuery(queryText) {
    if (!ragIndex.length) return { error: 'Index RAG vide — synchronise d\'abord avec Drive.' };
    const geminiKey = geminiKeyEl.value.trim();
    if (!geminiKey) return { error: 'Renseigne une clé Gemini ci-dessus.' };
    if (!queryText || !queryText.trim()) return { error: 'Question de test vide.' };
    try {
      const qVec = await ragEmbedOne(geminiKey, queryText.slice(0, 2000), 'RETRIEVAL_QUERY');
      if (!qVec) return { error: 'Échec de la vectorisation de la question.' };
      const scored = ragIndex
        .map((c) => ({ title: c.title, source: c.source, score: cosineSim(qVec, c.vector) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
      return { results: scored };
    } catch (e) {
      return { error: e.message };
    }
  }

  // Recharge l'index depuis le cache IndexedDB au démarrage, pour que la
  // recherche sémantique soit utilisable tout de suite (avant même la fin
  // de la synchro Drive automatique) si une indexation précédente existe.
  ragCacheLoad().then((cached) => {
    if (cached && Array.isArray(cached.chunks) && cached.chunks.length) {
      ragIndex = cached.chunks;
      ragIndexBuiltAt = cached.builtAt || null;
    }
    updateRagStatus();
  });
  geminiKeyEl.addEventListener('input', () => updateRagStatus());

  // Vérification automatique de la qualité de l'index, lancée toute seule
  // après chaque (ré-)indexation — pas de question à taper, rien à faire :
  // on reprend quelques passages déjà indexés au hasard, on les recherche
  // avec leur propre titre comme question, et on vérifie qu'on les
  // retrouve bien en tête avec un bon score. Si la recherche sémantique
  // est cassée (mauvaise clé, index corrompu, etc.), ça se voit ici sans
  // attendre une vraie réunion ; si tout va bien, on ne touche à rien et
  // le statut normal (nombre de passages indexés) reste affiché.
  async function ragAutoHealthCheck() {
    if (!ragIndex.length) return;
    const sampleSize = Math.min(3, ragIndex.length);
    const step = Math.max(1, Math.floor(ragIndex.length / sampleSize));
    const samples = [];
    for (let i = 0; i < sampleSize; i++) samples.push(ragIndex[i * step]);
    let failures = 0;
    let worstPct = 100;
    for (const c of samples) {
      const { error, results } = await ragTestQuery(c.title);
      if (error || !results || !results.length) { failures++; continue; }
      const self = results.find((r) => r.title === c.title);
      const pct = Math.round((self ? self.score : 0) * 100);
      if (pct < worstPct) worstPct = pct;
      if (!self || self.score < 0.5) failures++;
    }
    if (failures > 0) {
      updateRagStatus('⚠️ Vérification auto après synchro : ' + failures + '/' + samples.length +
        ' passage(s) test non retrouvés correctement (score le plus bas : ' + worstPct + '%) — ' +
        'la recherche sémantique RAG semble défaillante, resynchronise ou vérifie la clé Gemini.');
    }
  }

  // Synchronisation AUTOMATIQUE de l'index RAG sur un fichier du PC — même
  // principe que "Sauvegarde sur un fichier" (lfs* plus haut) mais pour
  // l'index (passages + vecteurs) au lieu de la config : dès qu'un nouvel
  // index est construit (buildRagIndex), il est automatiquement réécrit
  // sur le fichier connecté, sans action manuelle. Fichier distinct de
  // celui de "Sauvegarde" pour ne pas alourdir ce dernier (l'index peut
  // être nettement plus gros que la config).
  const RAGFS_DB = 'souffleur_rag_fs_handles', RAGFS_STORE = 'handles', RAGFS_KEY = 'ragIndexFile';
  let ragFileHandle = null;
  function ragFsOpenDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(RAGFS_DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(RAGFS_STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function ragFsSaveHandle(handle) {
    const db = await ragFsOpenDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RAGFS_STORE, 'readwrite');
      tx.objectStore(RAGFS_STORE).put(handle, RAGFS_KEY);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  async function ragFsLoadHandle() {
    const db = await ragFsOpenDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RAGFS_STORE, 'readonly');
      const req = tx.objectStore(RAGFS_STORE).get(RAGFS_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function ragFsClearHandle() {
    const db = await ragFsOpenDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RAGFS_STORE, 'readwrite');
      tx.objectStore(RAGFS_STORE).delete(RAGFS_KEY);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  function ragFsSetUi(state, extra) {
    if (!ragFsStatusEl) return;
    ragFsActionsNoneEl.classList.toggle('hidden', state !== 'none');
    ragFsActionsConnectedEl.classList.toggle('hidden', state !== 'connected' && state !== 'error');
    ragFsActionsPermissionEl.classList.toggle('hidden', state !== 'needs-permission');
    const name = ragFileHandle ? ragFileHandle.name : '';
    if (state === 'none') ragFsStatusEl.textContent = 'Non connecté — l\'index reste seulement en cache local (ce navigateur).';
    if (state === 'connected') ragFsStatusEl.textContent = '✅ Connecté à "' + name + '" — dernière écriture : ' + (extra || new Date()).toLocaleTimeString('fr-FR');
    if (state === 'needs-permission') ragFsStatusEl.textContent = '🔒 Fichier "' + name + '" connu mais l\'accès doit être reconfirmé (une fois par session).';
    if (state === 'error') ragFsStatusEl.textContent = '⚠️ Erreur d\'écriture sur "' + name + '" : ' + (extra || '');
  }
  async function ragFsWriteNow() {
    if (!ragFileHandle) return;
    try {
      const perm = await ragFileHandle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') { ragFsSetUi('needs-permission'); return; }
      const writable = await ragFileHandle.createWritable();
      await writable.write(JSON.stringify({ builtAt: ragIndexBuiltAt, chunks: ragIndex }));
      await writable.close();
      ragFsSetUi('connected');
    } catch (e) { ragFsSetUi('error', e.message); }
  }
  async function ragFsReadAndApply() {
    if (!ragFileHandle) return;
    try {
      const perm = await ragFileHandle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') { ragFsSetUi('needs-permission'); return; }
      const file = await ragFileHandle.getFile();
      const text = await file.text();
      if (text && text.trim()) {
        const data = JSON.parse(text);
        if (Array.isArray(data.chunks)) {
          ragIndex = data.chunks;
          ragIndexBuiltAt = data.builtAt || null;
          await ragCacheSave({ builtAt: ragIndexBuiltAt, chunks: ragIndex });
          updateRagStatus();
        }
      }
      ragFsSetUi('connected');
    } catch (e) { ragFsSetUi('error', e.message); }
  }
  async function ragFsConnect(handle) {
    ragFileHandle = handle;
    try { await ragFsSaveHandle(handle); } catch (e) {}
    // Si le fichier choisi contient déjà un index (ex. copié depuis un
    // autre PC), on le reprend tel quel plutôt que d'écraser avec l'index
    // courant (souvent vide juste après avoir connecté le fichier).
    try {
      const file = await handle.getFile();
      const text = await file.text();
      if (text && text.trim()) await ragFsReadAndApply();
      else await ragFsWriteNow();
    } catch (e) { ragFsSetUi('error', e.message); }
  }
  if (ragFsStatusEl) {
    if (!window.showSaveFilePicker || !window.showOpenFilePicker) {
      ragFsActionsNoneEl.innerHTML = '';
      ragFsStatusEl.textContent = 'Non disponible dans ce navigateur (nécessite Chrome ou Edge).';
    } else {
      ragFsCreateBtn.addEventListener('click', async () => {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: 'souffleur-rag-index.json',
            types: [{ description: 'Index RAG Souffleur', accept: { 'application/json': ['.json'] } }],
          });
          await ragFsConnect(handle);
        } catch (e) { /* annulé par l'utilisateur */ }
      });
      ragFsOpenBtn.addEventListener('click', async () => {
        try {
          const [handle] = await window.showOpenFilePicker({
            types: [{ description: 'Index RAG Souffleur', accept: { 'application/json': ['.json'] } }],
          });
          await ragFsConnect(handle);
        } catch (e) { /* annulé par l'utilisateur */ }
      });
      ragFsReloadBtn.addEventListener('click', () => ragFsReadAndApply());
      ragFsForgetBtn.addEventListener('click', async () => {
        ragFileHandle = null;
        try { await ragFsClearHandle(); } catch (e) {}
        ragFsSetUi('none');
      });
      ragFsReconnectBtn.addEventListener('click', async () => {
        if (!ragFileHandle) return;
        try {
          const perm = await ragFileHandle.requestPermission({ mode: 'readwrite' });
          if (perm === 'granted') await ragFsReadAndApply();
          else ragFsSetUi('needs-permission');
        } catch (e) { ragFsSetUi('error', e.message); }
      });
    }
  }
  async function ragFsInit() {
    if (!window.showSaveFilePicker) return;
    try {
      const handle = await ragFsLoadHandle();
      if (handle) { ragFileHandle = handle; await ragFsReadAndApply(); }
    } catch (e) { /* pas de fichier connecté précédemment */ }
  }
  ragFsInit();

  // ---------------- Explorateur d'index RAG (liste + barres + radar) ----------------
  // Tout est recalculé depuis ragIndex (le tableau vivant, déjà en mémoire) à
  // chaque ouverture du panneau : aucune donnée mise en cache séparément,
  // donc toujours à jour avec la dernière synchro, sans bouton "rafraîchir".
  function ragScopeLabel(scope) {
    scope = scope || 'daijour';
    if (scope === 'daijour') return 'Daijour';
    if (scope.indexOf('standard:') === 0) return scope.slice('standard:'.length);
    return scope;
  }
  function ragGroupByScope() {
    const groups = new Map();
    ragIndex.forEach((c) => {
      const scope = c.scope || 'daijour';
      if (!groups.has(scope)) groups.set(scope, []);
      groups.get(scope).push(c);
    });
    return groups;
  }
  function ragExplorerRenderBarChart(groups) {
    const entries = Array.from(groups.entries());
    if (!entries.length) return '';
    const maxCount = Math.max(...entries.map(([, chunks]) => chunks.length));
    const barW = 36, gap = 18, chartH = 120;
    const w = entries.length * (barW + gap) + gap;
    // Couleurs alternées par scope (accent / accent-2) : sans ça, toutes les
    // barres de couleur identique ne se distinguaient que par leur libellé en
    // dessous — l'oeil ne voit alors pas tout de suite qui est qui.
    const RAG_BAR_COLORS = ['var(--accent)', 'var(--accent-2)'];
    let bars = '';
    entries.forEach(([scope, chunks], i) => {
      const h = maxCount ? Math.round((chunks.length / maxCount) * (chartH - 20)) : 0;
      const x = gap + i * (barW + gap);
      const y = chartH - h;
      const color = RAG_BAR_COLORS[i % RAG_BAR_COLORS.length];
      bars += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="3" fill="' + color + '"></rect>' +
        '<text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="11" fill="var(--text)">' + chunks.length + '</text>' +
        '<text x="' + (x + barW / 2) + '" y="' + (chartH + 16) + '" text-anchor="middle" font-size="11" fill="var(--muted)">' + escapeHtml(ragScopeLabel(scope)) + '</text>';
    });
    return '<svg viewBox="0 0 ' + w + ' ' + (chartH + 30) + '" width="100%" style="max-width:420px;height:auto;">' + bars + '</svg>';
  }
  function ragExplorerRenderRadarChart(groups) {
    const entries = Array.from(groups.entries());
    if (entries.length < 3) return ''; // un radar a besoin d'au moins 3 axes pour avoir un sens
    const maxCount = Math.max(...entries.map(([, chunks]) => chunks.length));
    const cx = 110, cy = 110, radius = 80;
    const n = entries.length;
    const axisPoint = (i, frac) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + Math.cos(angle) * radius * frac, cy + Math.sin(angle) * radius * frac];
    };
    let axes = '', ticks = '', labels = '';
    [0.25, 0.5, 0.75, 1].forEach((frac) => {
      const pts = entries.map((_, i) => axisPoint(i, frac).join(',')).join(' ');
      ticks += '<polygon points="' + pts + '" fill="none" stroke="var(--border)" stroke-width="1"></polygon>';
    });
    entries.forEach((_, i) => {
      const [x, y] = axisPoint(i, 1);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" stroke="var(--border)" stroke-width="1"></line>';
    });
    const dataPts = entries.map(([, chunks], i) => axisPoint(i, maxCount ? chunks.length / maxCount : 0).join(',')).join(' ');
    entries.forEach(([scope], i) => {
      const [x, y] = axisPoint(i, 1.18);
      labels += '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="var(--muted)">' + escapeHtml(ragScopeLabel(scope)) + '</text>';
    });
    return '<svg viewBox="0 0 220 230" width="100%" style="max-width:260px;height:auto;">' +
      ticks + axes +
      '<polygon points="' + dataPts + '" fill="var(--accent)" fill-opacity="0.25" stroke="var(--accent)" stroke-width="2"></polygon>' +
      labels + '</svg>';
  }
  function ragExplorerRenderList(groups) {
    let html = '';
    Array.from(groups.entries()).forEach(([scope, chunks]) => {
      html += '<div style="margin-top:14px;"><div class="th" style="font-weight:600;">' + escapeHtml(ragScopeLabel(scope)) + ' <span style="color:var(--muted);font-weight:400;">(' + chunks.length + ' passage' + (chunks.length > 1 ? 's' : '') + ')</span></div>';
      chunks.forEach((c) => {
        const preview = (c.text || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        html += '<div style="padding:6px 0;border-bottom:1px solid var(--border);">' +
          '<div style="font-size:13px;font-weight:600;">' + escapeHtml(c.title || '(sans titre)') + '</div>' +
          '<div style="font-size:12px;color:var(--muted);">' + escapeHtml(preview) + (c.text && c.text.length > 160 ? '…' : '') + '</div></div>';
      });
      html += '</div>';
    });
    return html || '<div class="hint">Index vide pour l\'instant — synchronise avec Drive pour l\'alimenter.</div>';
  }
  function renderRagExplorer() {
    const groups = ragGroupByScope();
    const bar = ragExplorerRenderBarChart(groups);
    const radar = ragExplorerRenderRadarChart(groups);
    ragExplorerChartsEl.innerHTML = (bar || radar)
      ? '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;">' + bar + radar + '</div>'
      : '';
    ragExplorerListEl.innerHTML = ragExplorerRenderList(groups);
  }
  if (ragExplorerToggleBtn) {
    ragExplorerToggleBtn.addEventListener('click', () => {
      const show = ragExplorerPanel.classList.contains('hidden');
      ragExplorerPanel.classList.toggle('hidden', !show);
      if (show) renderRagExplorer(); // toujours recalculé à l'ouverture, jamais une vue périmée
    });
  }

  function renderKeywordChips() {
    keywordChipsEl.innerHTML = '';
    triggerKeywords.forEach((kw, i) => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.innerHTML = '<span></span><button>✕</button>';
      chip.querySelector('span').textContent = kw;
      chip.querySelector('button').addEventListener('click', () => {
        triggerKeywords.splice(i, 1);
        localStorage.setItem('souffleur_web_keywords', JSON.stringify(triggerKeywords));
        renderKeywordChips();
        updateAdvancedSetupSummary();
      });
      keywordChipsEl.appendChild(chip);
    });
    updateAdvancedSetupSummary();
  }
  // Résumé compact affiché à côté de l'engrenage "Options avancées" (repliées
  // par défaut), pour voir d'un coup d'œil ce qui est configuré sans avoir à
  // dérouler la section.
  function updateAdvancedSetupSummary() {
    const n = triggerKeywords.length;
    const langLabel = { multi: 'Auto FR/EN', fr: 'Français', en: 'English' }[meetingLanguageEl.value] || 'Auto FR/EN';
    advancedSetupSummaryEl.textContent = '⚙️ ' + n + (n === 1 ? ' mot-clé' : ' mots-clés') + ' · ' + langLabel;
  }
  addKeywordBtn.addEventListener('click', () => {
    const v = newKeywordInput.value.trim();
    if (!v) return;
    triggerKeywords.push(v);
    localStorage.setItem('souffleur_web_keywords', JSON.stringify(triggerKeywords));
    newKeywordInput.value = '';
    renderKeywordChips();
  });
  newKeywordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addKeywordBtn.click(); });

  cardDaijour.addEventListener('click', () => {
    meetingType = 'daijour';
    cardDaijour.classList.add('selected');
    cardStandard.classList.remove('selected');
    cardEntretien.classList.remove('selected');
    showStep();
  });
  cardStandard.addEventListener('click', () => {
    meetingType = 'standard';
    cardStandard.classList.add('selected');
    cardDaijour.classList.remove('selected');
    cardEntretien.classList.remove('selected');
    showStep();
  });
  // Import du CV en .md/.txt : remplace le contenu du textarea (un seul
  // CV à la fois a du sens ici) et sauvegarde directement.
  entretienCvFileInput.addEventListener('change', async () => {
    const file = entretienCvFileInput.files[0];
    if (!file) return;
    try {
      entretienCvEl.value = await file.text();
      saveConfig();
    } catch (e) {
      alert('Impossible de lire ce fichier.');
    }
    entretienCvFileInput.value = '';
  });

  // Mode entraînement : questions probables générées à partir du CV + de la
  // fiche de poste, pour s'entraîner à voix haute AVANT le vrai entretien
  // (un seul appel IA, pas de streaming — c'est de la préparation, pas du
  // temps réel).
  genPracticeQuestionsBtn.addEventListener('click', async () => {
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    const cv = entretienCvEl.value.trim();
    const jobDesc = entretienJobDescEl.value.trim();
    if (!cv && !jobDesc) {
      practiceQuestionsListEl.classList.remove('hidden');
      practiceQuestionsListEl.innerHTML = '<div class="hint">Renseigne au moins ton CV ou la fiche de poste.</div>';
      return;
    }
    const prompt = 'Voici le CV d\'un candidat et la fiche de poste visée. Propose 6 à 8 questions probables ' +
      'pour cet entretien (mélange de comportemental et de technique/métier selon le poste), une par ligne, ' +
      'sans numérotation ni introduction, en français.\n\n' +
      (cv ? 'CV :\n' + cv + '\n\n' : '') +
      (jobDesc ? 'Fiche de poste :\n' + jobDesc : '');
    genPracticeQuestionsBtn.disabled = true;
    genPracticeQuestionsBtn.textContent = 'Génération...';
    practiceQuestionsListEl.classList.remove('hidden');
    practiceQuestionsListEl.innerHTML = '<span class="spinner"></span>';
    try {
      const answer = await askAI(groqKey, geminiKey, prompt);
      const lines = (answer || '').split('\n').map((l) => l.replace(/^[\s*\d.\-]+/, '').trim()).filter(Boolean);
      // Chaque question peut être "répondue" à l'oral (en tapant ce qu'on
      // dirait) puis évaluée par l'IA — pas juste une liste à lire, un
      // vrai entraînement avec retour, comme demandé.
      practiceQuestionsListEl.innerHTML = lines.length
        ? '<div class="hint" style="margin-bottom:6px;">Entraîne-toi à voix haute sur ces questions, puis fais-toi évaluer :</div>' +
          lines.map((q) =>
            '<div class="item practice-q" data-q="' + encodeURIComponent(q) + '">' +
              '<div class="q">' + escapeHtml(q) + '</div>' +
              '<div class="controls" style="margin-top:6px;">' +
                '<button class="secondary small" data-act="practice-answer" type="button">✍️ Répondre</button>' +
              '</div>' +
              '<div class="practice-answer-wrap hidden" style="margin-top:8px;">' +
                '<textarea class="practice-answer-input" placeholder="Tape ou colle ta réponse telle que tu la dirais à voix haute..." style="min-height:70px;"></textarea>' +
                '<div class="controls" style="margin-top:6px;">' +
                  '<button class="secondary small" data-act="practice-eval" type="button">🧭 Évaluer ma réponse (IA)</button>' +
                '</div>' +
                '<div class="practice-feedback hint" style="margin-top:6px;"></div>' +
              '</div>' +
            '</div>'
          ).join('')
        : '<div class="hint">Pas de clé Groq/Gemini renseignée.</div>';
    } catch (e) {
      practiceQuestionsListEl.innerHTML = '<div class="hint">Erreur : ' + escapeHtml(e.message) + '</div>';
    }
    genPracticeQuestionsBtn.disabled = false;
    genPracticeQuestionsBtn.textContent = '🎯 Générer des questions probables (IA)';
  });
  practiceQuestionsListEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const item = btn.closest('.practice-q');
    if (!item) return;
    if (btn.dataset.act === 'practice-answer') {
      item.querySelector('.practice-answer-wrap').classList.toggle('hidden');
      return;
    }
    if (btn.dataset.act === 'practice-eval') {
      const question = decodeURIComponent(item.dataset.q);
      const answerText = item.querySelector('.practice-answer-input').value.trim();
      const fbEl = item.querySelector('.practice-feedback');
      if (!answerText) { fbEl.textContent = 'Tape ta réponse avant de l\'évaluer.'; return; }
      const groqKey = groqKeyEl.value.trim();
      const geminiKey = geminiKeyEl.value.trim();
      const jobDesc = entretienJobDescEl.value.trim();
      btn.disabled = true;
      fbEl.innerHTML = '<span class="spinner"></span>';
      const prompt = 'Tu es coach d\'entretien d\'embauche. Voici une question d\'entretien, la fiche de poste visée, ' +
        'et la réponse d\'un candidat (telle qu\'il la dirait à voix haute).\n' +
        (jobDesc ? 'Fiche de poste :\n' + jobDesc + '\n\n' : '') +
        'Question : ' + question + '\n' +
        'Réponse du candidat : ' + answerText + '\n\n' +
        'Donne un retour court et concret, en français, sans markdown, en EXACTEMENT 3 lignes :\n' +
        '1) Si la question est comportementale : ce qui manque dans le format STAR (Situation/Tâche/Action/Résultat), ou "Structure correcte" si rien ne manque.\n' +
        '2) Un conseil concret sur la clarté/concision.\n' +
        '3) Un point fort de la réponse à garder.';
      try {
        const fb = await askAI(groqKey, geminiKey, prompt);
        fbEl.textContent = (fb || '').trim() || 'Pas de retour généré.';
      } catch (err) {
        fbEl.textContent = 'Erreur : ' + err.message;
      }
      btn.disabled = false;
    }
  });

  cardEntretien.addEventListener('click', () => {
    meetingType = 'entretien';
    cardEntretien.classList.add('selected');
    cardDaijour.classList.remove('selected');
    cardStandard.classList.remove('selected');
    showStep();
  });

  // ---------------- Wizard steps ----------------
  // Écran de configuration condensé (plus de 3 étapes séquentielles) :
  // les 3 sections (type / sujet / checklist) sont visibles d'un coup,
  // repliables via <details>. showStep() rafraîchit juste le contenu de
  // la section "sujet" selon le type choisi.
  function showStep() {
    topicListWrap.classList.toggle('hidden', meetingType !== 'daijour');
    // L'écran "Entretien" réutilise le même mécanisme de discussions que
    // Standard (liste + base de connaissance par discussion), avec en plus
    // les champs CV / fiche de poste dédiés.
    standardListWrap.classList.toggle('hidden', meetingType !== 'standard' && meetingType !== 'entretien');
    stepEntretienEl.classList.toggle('hidden', meetingType !== 'entretien');
    if (meetingType === 'daijour') renderDiscussionCards();
    if (meetingType === 'standard' || meetingType === 'entretien') { renderStandardDiscussionCards(); refreshStandardDiscussionsFromDrive(); }
  }

  // ---------------- Tabs ----------------
  const TAB_BUTTONS = [tabDashboardBtn, tabMeetingBtn, tabHistoryBtn, tabSettingsBtn];
  const TAB_PANELS = [tabDashboard, tabMeeting, tabHistory, tabSettings];
  function showTab(activeBtn, activePanel) {
    TAB_BUTTONS.forEach((b) => b.classList.toggle('active', b === activeBtn));
    TAB_PANELS.forEach((p) => p.classList.toggle('hidden', p !== activePanel));
  }
  tabDashboardBtn.addEventListener('click', () => { showTab(tabDashboardBtn, tabDashboard); renderDashboardHome(); });
  tabMeetingBtn.addEventListener('click', () => showTab(tabMeetingBtn, tabMeeting));
  tabHistoryBtn.addEventListener('click', () => { showTab(tabHistoryBtn, tabHistory); renderHistory(); });
  tabSettingsBtn.addEventListener('click', () => showTab(tabSettingsBtn, tabSettings));

  // ---------------- Dashboard (page d'accueil) ----------------
  // Vue d'ensemble : mêmes stats que l'historique (réunions, actions en
  // attente) + glossaire + usage IA du jour + le graphique d'usage (14
  // derniers jours, déjà utilisé dans Réglages > Essentiel) + les 5
  // dernières réunions avec un accès direct à leur détail dans l'historique.
  function renderDashboardHome() {
    const hist = loadHistory();
    const now = Date.now();
    const weekMs = 7 * 24 * 3600 * 1000;
    const thisWeek = hist.filter((m) => now - new Date(m.date).getTime() < weekMs).length;
    const pendingActions = hist.reduce((acc, m) => acc + (m.actions || []).filter((a) => !a.done).length, 0);
    const todayUsage = loadApiUsage();
    const todayTotal = (todayUsage.groq || 0) + (todayUsage.gemini || 0) + (todayUsage.cohere || 0) + (todayUsage.sambanova || 0) + (todayUsage.fallback || 0);
    const tiles = [
      [hist.length, 'réunions au total', '📅', 'var(--accent)'],
      [thisWeek, 'cette semaine', '🗓️', 'var(--accent-2)'],
      [pendingActions, 'actions en attente', '✅', 'var(--warn)'],
      [glossary.length, 'termes au glossaire', '📚', 'var(--ok)'],
      [todayTotal, "appels IA aujourd'hui", '⚡', '#c77dff'],
    ];
    dashboardStatsRowEl.innerHTML = tiles.map(([n, l, icon, color]) =>
      '<div class="stat-tile" style="--tile-c:' + color + ';">' +
        '<div class="stat-tile-icon">' + icon + '</div>' +
        '<div><div class="n">' + n + '</div><div class="l">' + l + '</div></div>' +
      '</div>'
    ).join('');
    renderApiUsageHistoryChart('dashboardApiUsageChart');
    renderMeetingsPerWeekChart('dashboardMeetingsPerWeekChart');
    renderActionsBreakdownChart('dashboardActionsChart');
    renderMeetingsByTypeChart('dashboardMeetingsByTypeChart');
    const MEETING_TYPE_LABELS = { daijour: 'Daijour', standard: 'Standard', entretien: 'Entretien' };
    const recent = hist.slice(0, 5);
    if (!recent.length) {
      dashboardRecentActivityEl.innerHTML = '<div class="hint">Aucune réunion enregistrée pour l\'instant.</div>';
      return;
    }
    dashboardRecentActivityEl.innerHTML = '';
    recent.forEach((m) => {
      const d = new Date(m.date);
      const row = document.createElement('div');
      row.className = 'action-row';
      const label = document.createElement('div');
      label.style.flex = '1';
      label.innerHTML = '<b>' + escapeHtml(m.topic) + '</b> <span class="hint">(' + (MEETING_TYPE_LABELS[m.type] || m.type) + ')</span>' +
        '<div class="meta">' + d.toLocaleString('fr-FR') + '</div>';
      const viewBtn = document.createElement('button');
      viewBtn.className = 'secondary small';
      viewBtn.textContent = 'Voir';
      viewBtn.addEventListener('click', () => {
        tabHistoryBtn.click(); // bascule sur Historique + déclenche renderHistory()
        setTimeout(() => {
          const match = historyListEl.querySelector('[data-meeting-id="' + CSS.escape(m.id) + '"]');
          if (!match) return;
          match.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const detailEl = match.querySelector('.hist-detail');
          if (detailEl) detailEl.classList.remove('hidden');
        }, 50);
      });
      row.appendChild(label); row.appendChild(viewBtn);
      dashboardRecentActivityEl.appendChild(row);
    });
  }
  dashQuickNewMeetingBtn.addEventListener('click', () => tabMeetingBtn.click());
  dashQuickHistoryBtn.addEventListener('click', () => tabHistoryBtn.click());
  dashQuickGlossaryBtn.addEventListener('click', () => {
    tabSettingsBtn.click();
    setSettingsCat('connaissances');
  });

  function setStatus(msg, kind) {
    statusEl.textContent = msg;
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
    liveStatusEl.textContent = msg;
    liveStatusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  // ---------------- Capture state ----------------
  // Diarisation (mobile) et canaux mélangés ont tous les deux échoué pareil,
  // même au casque (donc ce n'est pas une fuite acoustique micro<->
  // haut-parleurs) : la détection automatique par IA (timbre, débit) n'est
  // tout simplement pas fiable à 100%, qu'on la fasse ici ou côté Deepgram.
  // Solution retenue : la SOURCE du son est une certitude matérielle, pas
  // une estimation — tout ce qui vient du micro est TOI, tout ce qui vient
  // du son système, ce sont les autres. 2 connexions Deepgram séparées,
  // diarize=true seulement côté son système pour distinguer plusieurs
  // intervenants entre eux (et pouvoir les renommer). Zéro IA pour "Moi" :
  // zéro erreur possible sur ce point tant que le casque est utilisé — et
  // comme aucune détection n'est fiable à 100% de toute façon, un clic sur
  // le nom d'un intervenant permet de le renommer (ou de corriger), en
  // direct comme après coup, exactement comme sur mobile.
  let mediaStream = null;
  let mediaRecorder = null; // flux mixé : seulement pour le fichier audio téléchargeable
  let wsMic = null;
  let wsSys = null;
  let micRecorder = null;
  let sysRecorder = null;
  let audioCtx = null;
  let micStream = null;
  let sysStream = null;
  let displayStream = null;
  let micConnected = false;
  let audioDestination = null; // noeud de sortie du mixage micro+système (fichier téléchargeable)
  let micSourceNode = null; // noeud d'entrée du micro courant dans ce mixage, pour pouvoir le remplacer
  let sysSourceNode = null; // idem côté son système

  // Pause/reprise auto des sockets Deepgram (micro ET système) sur silence
  // prolongé : chaque socket n'a besoin d'être connecté que quand il y a
  // vraiment quelque chose à transcrire sur ce canal. Fermer le socket
  // pendant les longs silences réduit le temps de connexion facturé, sans
  // changer de fournisseur ni toucher au pipeline audio existant. Risque
  // (assumé, demandé tel quel) : côté système, un seuil court veut dire une
  // reprise plus rapide mais un peu plus de chances de perdre le tout début
  // d'une phrase si quelqu'un reparle juste après la fermeture.
  const SILENCE_PAUSE_MS = 15000; // silence continu avant fermeture du socket (micro et système)
  const SILENCE_CHECK_MS = 300; // fréquence d'échantillonnage du niveau audio
  const SILENCE_THRESHOLD = 0.015; // niveau RMS (0-1) en dessous duquel on considère "silence"
  const SPEECH_CONFIRM_SAMPLES = 2; // échantillons consécutifs au-dessus du seuil avant réouverture (évite de rouvrir sur un bruit bref)
  let micAnalyser = null; // AnalyserNode dédié, branché sur le flux micro brut (indépendant du socket Deepgram)
  let sysAnalyser = null; // idem côté son système
  let silenceWatchTimer = null; // un seul timer surveille les 2 canaux
  let micPausedForSilence = false; // true si wsMic est fermé volontairement (silence), pas en erreur
  let micSilentSamples = 0;
  let micActiveSamples = 0;
  let sysPausedForSilence = false; // true si wsSys est fermé volontairement (silence), pas en erreur
  let sysSilentSamples = 0;
  let sysActiveSamples = 0;
  // Reconnexion auto des sockets Deepgram sur échec (28/12/2026) : un échec
  // de connexion WebSocket ne dit jamais pourquoi côté navigateur (voir
  // reportDeepgramConnError) — souvent un simple accroc réseau/Deepgram
  // passager. Plutôt que de laisser l'utilisateur relancer la réunion à la
  // main, on retente seul quelques fois (backoff croissant) avant d'afficher
  // l'erreur définitive. Compteurs remis à zéro dès qu'une connexion s'ouvre.
  let DG_RECONNECT_DELAYS_MS = [1500, 3000, 6000]; // 3 tentatives, backoff croissant (let : raccourci dans les tests)
  let micReconnectAttempts = 0;
  let sysReconnectAttempts = 0;
  let micReconnecting = false; // suppr. l'avertissement "connexion fermée" pendant une retentative
  let sysReconnecting = false;
  let meetingLanguage = 'multi'; // 'multi' (auto FR/EN), 'fr' ou 'en'
  let revealedLive = false;
  let interimDivs = {}; // par speakerKey
  let recentText = '';
  let lastSuggestionAt = 0;
  let lastTriggerAt = 0;
  let finalizedLines = []; // {text, speakerKey, confidence}
  // Journal des questions-réponses du souffleur PENDANT la réunion en cours
  // (distinct de qaHistory, qui est une mémoire glissante inter-réunions
  // plafonnée à 200 entrées et sans lien avec une réunion précise). Sert
  // uniquement à inclure une section dédiée dans l'export de fin de
  // réunion, pour que Mohamed puisse relire/analyser après coup ce que
  // l'IA a répondu et comment elle a géré la réunion.
  let meetingQaLog = []; // {trigger, answer, date}
  // Tableau de bord vivant : état purement dérivé des vraies données
  // (finalizedLines + dernier "pulse" IA) — réinitialisé à chaque nouvelle
  // réunion dans revealLiveOnce().
  let dashTimelineEvents = []; // {tSec, label, detail, type}
  let dashPrevUnanswered = [];
  let dashPrevFacts = [];
  let dashPrevNextStep = '';
  // Bouton "🎤 Capter une question" : une fois armé, la prochaine phrase
  // finalisée dite au micro (speakerKey === 'me') est traitée comme la
  // question à faire souffler, même si elle ne ressemble pas à une question.
  let captureQuestionArmed = false;
  let captureQuestionTimeoutId = null;
  let meetingStartedAt = 0;
  let recordingStartedAt = 0;
  let lastNetworkErrorAt = 0;
  let lastNetworkErrorProvider = '';
  function markNetworkIssue(provider) {
    lastNetworkErrorAt = Date.now();
    lastNetworkErrorProvider = provider || '';
    renderGlobalStatusBar();
  }
  // Fournisseur IA qui a VRAIMENT répondu à la dernière question (distinct de
  // "IA active" ci-dessous, qui ne reflétait que l'ordre de priorité des clés
  // configurées) — mis à jour uniquement sur un succès confirmé (texte reçu),
  // jamais sur une simple tentative (voir bumpApiUsage, appelé avant chaque
  // tentative, lui). Permet d'afficher en direct "qui répond en ce moment" et
  // de notifier Mohamed quand ça bascule d'un fournisseur à un autre (ex.
  // Groq à court de quota en pleine réunion → bascule silencieuse sur
  // Gemini : sans ça, invisible).
  const PROVIDER_LABELS = { groq: 'Groq', gemini: 'Gemini', cohere: 'Cohere', sambanova: 'SambaNova', muse: 'OpenRouter', fallback: '6ᵉ fournisseur (perso)' };
  let lastUsedProvider = null;
  function markProviderUsed(provider) {
    if (provider === lastUsedProvider) return;
    const prev = lastUsedProvider;
    lastUsedProvider = provider;
    renderGlobalStatusBar();
    if (prev) showProviderChangeToast(prev, provider); // pas de notif au tout premier appel (rien à comparer)
  }
  function showProviderChangeToast(prevProvider, newProvider) {
    const toast = document.createElement('div');
    toast.className = 'toast-card';
    toast.innerHTML =
      '<div class="q">🔀 Changement de fournisseur IA</div>' +
      '<div>' + escapeHtml(PROVIDER_LABELS[prevProvider] || prevProvider) + ' → ' + escapeHtml(PROVIDER_LABELS[newProvider] || newProvider) + '</div>';
    toastStackEl.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 6000);
  }
  function todayKey() { return new Date().toISOString().slice(0, 10); }
  function loadApiUsage() {
    try {
      const raw = JSON.parse(localStorage.getItem('souffleur_web_api_usage') || '{}');
      return raw.date === todayKey() ? raw : { date: todayKey(), groq: 0, gemini: 0, cohere: 0, sambanova: 0, muse: 0, fallback: 0 };
    } catch (e) { return { date: todayKey(), groq: 0, gemini: 0, cohere: 0, sambanova: 0, muse: 0, fallback: 0 }; }
  }
  function bumpApiUsage(provider) {
    const u = loadApiUsage();
    u[provider] = (u[provider] || 0) + 1;
    try { localStorage.setItem('souffleur_web_api_usage', JSON.stringify(u)); } catch (e) {}
    // Historique par jour (30 derniers jours gardés), mis à jour à chaque
    // appel plutôt qu'en fin de journée : le compteur "aujourd'hui" se
    // remet à zéro tout seul à minuit (voir loadApiUsage), donc sans ça
    // l'historique perdrait le dernier jour si l'app n'est jamais rechargée
    // juste avant minuit. Permet de repérer un jour où le quota gratuit a
    // été atteint plus tôt que d'habitude (ex. pic lié à l'indexation RAG
    // quotidienne), plutôt que de le découvrir en pleine réunion.
    const hist = loadApiUsageHistory();
    hist[u.date] = { groq: u.groq, gemini: u.gemini, cohere: u.cohere, sambanova: u.sambanova, muse: u.muse, fallback: u.fallback };
    const dates = Object.keys(hist).sort();
    while (dates.length > 30) { delete hist[dates.shift()]; }
    saveApiUsageHistory(hist);
    renderGlobalStatusBar();
  }
  function loadApiUsageHistory() {
    try { return JSON.parse(localStorage.getItem('souffleur_web_api_usage_history') || '{}'); } catch (e) { return {}; }
  }
  function saveApiUsageHistory(hist) {
    try { localStorage.setItem('souffleur_web_api_usage_history', JSON.stringify(hist)); } catch (e) {}
  }
  function renderApiUsageHistoryChart(elId) {
    const el = $(elId || 'apiUsageHistoryChart');
    if (!el) return;
    const hist = loadApiUsageHistory();
    const today = loadApiUsage();
    hist[today.date] = { groq: today.groq, gemini: today.gemini, cohere: today.cohere, sambanova: today.sambanova, fallback: today.fallback }; // toujours inclure aujourd'hui, même sans écriture préalable
    const dates = Object.keys(hist).sort().slice(-14);
    if (!dates.length) { el.innerHTML = '<div class="hint">Aucune requête IA enregistrée pour l\'instant.</div>'; return; }
    const totals = dates.map((d) => {
      const e = hist[d] || {};
      return (e.groq || 0) + (e.gemini || 0) + (e.cohere || 0) + (e.sambanova || 0) + (e.muse || 0) + (e.fallback || 0);
    });
    const maxTotal = Math.max(1, Math.max(...totals));
    const barW = 20, gap = 6, chartH = 90;
    // Au moins 7 emplacements de large même s'il y a peu de jours de données
    // (ex. le tout premier jour d'usage) : sans ce plancher, un unique jour
    // donnait un viewBox minuscule (~32px) qu'un <svg width="100%"
    // style="height:auto"> étirait alors à une hauteur démesurée (le ratio du
    // viewBox est préservé, donc un viewBox très étroit + une largeur forcée
    // à 100% du conteneur = une hauteur qui explose, illisible).
    const slots = Math.max(dates.length, 7);
    const w = slots * (barW + gap) + gap;
    // Barres empilées par fournisseur plutôt qu'un total unique : la donnée
    // (groq/gemini/fallback par jour) était déjà là mais invisible dans le
    // graphique — un empilement montre d'un coup d'œil, par exemple, une
    // journée surtout en "repli" (clé Gemini absente ou quota épuisé).
    const PROVIDER_COLORS = { gemini: 'var(--accent)', groq: 'var(--accent-2)', cohere: 'var(--warn)', sambanova: '#c77dff', muse: '#0866ff', fallback: 'var(--muted)' };
    let bars = '';
    dates.forEach((d, i) => {
      const e = hist[d] || {};
      const x = gap + i * (barW + gap);
      let yCursor = chartH;
      ['fallback', 'muse', 'sambanova', 'cohere', 'groq', 'gemini'].forEach((provider) => {
        const count = e[provider] || 0;
        if (!count) return;
        const h = Math.round((count / maxTotal) * (chartH - 16));
        const y = yCursor - h;
        bars += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + Math.max(h, 1) + '" fill="' + PROVIDER_COLORS[provider] + '"></rect>';
        yCursor = y;
      });
      const dLabel = d.slice(8, 10) + '/' + d.slice(5, 7);
      bars += (totals[i] ? '<text x="' + (x + barW / 2) + '" y="' + (yCursor - 4) + '" text-anchor="middle" font-size="9" fill="var(--text)">' + totals[i] + '</text>' : '') +
        '<text x="' + (x + barW / 2) + '" y="' + (chartH + 12) + '" text-anchor="middle" font-size="9" fill="var(--muted)">' + dLabel + '</text>';
    });
    const legend = '<div style="display:flex;gap:12px;margin-top:4px;font-size:11px;color:var(--muted);">' +
      '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--accent);margin-right:4px;"></span>Gemini</span>' +
      '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--accent-2);margin-right:4px;"></span>Groq</span>' +
      '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--warn);margin-right:4px;"></span>Cohere</span>' +
      '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#c77dff;margin-right:4px;"></span>SambaNova</span>' +
      '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#0866ff;margin-right:4px;"></span>OpenRouter</span>' +
      '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--muted);margin-right:4px;"></span>Repli</span>' +
      '</div>';
    // width/height correspondent exactement au viewBox (plus de "100%" qui
    // forçait un étirement disproportionné) : la taille réelle à l'écran est
    // gérée par le CSS (max-width + height:auto), qui ne fait alors que
    // réduire proportionnellement si le conteneur est trop étroit, jamais
    // agrandir n'importe comment.
    el.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + (chartH + 24) + '" width="' + w + '" height="' + (chartH + 24) + '" style="max-width:100%;width:auto;height:auto;display:block;">' + bars + '</svg>' + legend;
  }
  // Dashboard "dense / data-driven" (22/12/2026) : 3 mini-graphiques dérivés
  // uniquement de données déjà présentes dans l'historique (pas de donnée
  // inventée) — nombre de réunions par semaine, répartition des actions
  // faites/en attente, répartition par type de réunion. Même esprit visuel
  // (SVG léger, couleurs des variables CSS) que renderApiUsageHistoryChart.
  function renderMeetingsPerWeekChart(elId) {
    const el = $(elId);
    if (!el) return;
    const hist = loadHistory();
    if (!hist.length) { el.innerHTML = '<div class="hint">Aucune réunion enregistrée pour l\'instant.</div>'; return; }
    const dayMs = 24 * 3600 * 1000, weekMs = 7 * dayMs;
    const now = Date.now();
    const WEEKS = 8;
    const counts = new Array(WEEKS).fill(0);
    hist.forEach((m) => {
      const t = new Date(m.date).getTime();
      const diff = now - t;
      if (diff < 0) return;
      const idx = Math.floor(diff / weekMs); // 0 = cette semaine, 1 = la précédente, ...
      if (idx >= 0 && idx < WEEKS) counts[WEEKS - 1 - idx]++;
    });
    const maxCount = Math.max(1, Math.max(...counts));
    const barW = 24, gap = 10, chartH = 70;
    const w = WEEKS * (barW + gap) + gap;
    let bars = '';
    counts.forEach((c, i) => {
      const x = gap + i * (barW + gap);
      const h = Math.max(Math.round((c / maxCount) * (chartH - 14)), c ? 2 : 0);
      const y = chartH - h;
      const weekStart = new Date(now - (WEEKS - 1 - i) * weekMs - 6 * dayMs);
      const label = String(weekStart.getDate()).padStart(2, '0') + '/' + String(weekStart.getMonth() + 1).padStart(2, '0');
      bars += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="3" fill="var(--accent)"></rect>' +
        (c ? '<text x="' + (x + barW / 2) + '" y="' + (y - 4) + '" text-anchor="middle" font-size="10" fill="var(--text)">' + c + '</text>' : '') +
        '<text x="' + (x + barW / 2) + '" y="' + (chartH + 12) + '" text-anchor="middle" font-size="9" fill="var(--muted)">' + label + '</text>';
    });
    el.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + (chartH + 22) + '" width="' + w + '" height="' + (chartH + 22) + '" style="max-width:100%;width:auto;height:auto;display:block;">' + bars + '</svg>';
  }
  function renderActionsBreakdownChart(elId) {
    const el = $(elId);
    if (!el) return;
    const hist = loadHistory();
    let done = 0, pending = 0;
    hist.forEach((m) => (m.actions || []).forEach((a) => { if (a.done) done++; else pending++; }));
    const total = done + pending;
    if (!total) { el.innerHTML = '<div class="hint">Aucune action enregistrée pour l\'instant.</div>'; return; }
    const donePct = Math.round((done / total) * 100);
    el.innerHTML =
      '<div style="height:16px;border-radius:999px;overflow:hidden;display:flex;background:var(--input-bg);">' +
        '<div style="width:' + donePct + '%;background:var(--ok);"></div>' +
        '<div style="width:' + (100 - donePct) + '%;background:var(--warn);"></div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px;color:var(--muted);">' +
        '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--ok);margin-right:4px;"></span>' + done + ' terminées</span>' +
        '<span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--warn);margin-right:4px;"></span>' + pending + ' en attente</span>' +
      '</div>';
  }
  function renderMeetingsByTypeChart(elId) {
    const el = $(elId);
    if (!el) return;
    const hist = loadHistory();
    if (!hist.length) { el.innerHTML = '<div class="hint">Aucune réunion enregistrée pour l\'instant.</div>'; return; }
    const TYPES = [
      ['daijour', 'Daijour', 'var(--accent)'],
      ['standard', 'Standard', 'var(--accent-2)'],
      ['entretien', 'Entretien', 'var(--warn)'],
    ];
    const counts = TYPES.map(([key]) => hist.filter((m) => m.type === key).length);
    const maxCount = Math.max(1, Math.max(...counts));
    el.innerHTML = TYPES.map(([key, label, color], i) => {
      const c = counts[i];
      const pct = Math.max(Math.round((c / maxCount) * 100), c ? 4 : 0);
      return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12px;">' +
        '<div style="width:62px;flex-shrink:0;color:var(--muted);">' + label + '</div>' +
        '<div style="flex:1;height:12px;border-radius:999px;background:var(--input-bg);overflow:hidden;">' +
          '<div style="width:' + pct + '%;height:100%;background:' + color + ';"></div>' +
        '</div>' +
        '<div style="width:18px;text-align:right;color:var(--text);">' + c + '</div>' +
      '</div>';
    }).join('');
  }
  // "Points abordés" / "Questions à poser" : résumé régénéré périodiquement
  // (pas à chaque phrase, pour ne pas multiplier les appels IA) pendant la
  // réunion, à partir de toute la transcription depuis le début.
  let lastPulseAt = 0;
  let lastPulseLineCount = 0;
  const PULSE_MIN_INTERVAL_MS = 45000; // 45s minimum entre deux résumés
  const PULSE_MIN_NEW_LINES = 4; // au moins 4 nouvelles phrases depuis le dernier résumé
  let meetingClockIntervalId = null;
  // Panneau "infos clés" (Daijour) : liste cumulative des termes du
  // glossaire mentionnés depuis le début de LA réunion en cours — vide au
  // départ, se remplit au fur et à mesure (jamais de retour en arrière).
  let mentionedGlossaryTerms = [];
  let recordedChunks = [];
  let audioBlobUrl = null;
  let currentAudioBlob = null;
  let correctionOk = false;
  let speakerNames = {}; // speakerKey -> nom choisi par l'utilisateur
  let seenSpeakers = new Set(); // speakerKey déjà affiché dans la légende
  let lowConfOnlyMode = false;
  // Deepgram réutilise parfois le même indice de diarisation pour deux
  // personnes différentes (son système) : speakerSplitOverride permet de
  // dire "à partir de maintenant, cet indice désigne quelqu'un d'autre",
  // sans toucher aux lignes déjà affichées (qui gardent l'ancienne clé).
  let speakerSplitOverride = {}; // idx brut -> speakerKey virtuel actif
  let speakerSplitCounters = {}; // idx brut -> nombre de scissions déjà faites

  function defaultLabel(speakerKey) {
    if (speakerKey === 'me') return 'Moi';
    if (speakerKey === 'micOther') return 'Intervenant (micro)';
    const rest = (speakerKey.split(':')[1] || '0').split('~');
    const n = Number(rest[0]) || 0;
    return 'Intervenant ' + (n + 1) + (rest[1] ? ' (bis ' + rest[1] + ')' : '');
  }
  // Clé à utiliser pour un indice de diarisation brut donné, en tenant
  // compte d'une éventuelle scission demandée par l'utilisateur en cours de
  // réunion (voir splitSpeaker ci-dessous).
  function resolveSpeakerKey(idx) {
    return speakerSplitOverride[idx] || ('other:' + idx);
  }
  // "C'est une autre personne à partir de maintenant" : redirige les
  // PROCHAINS passages de cet indice de diarisation vers un nouvel
  // intervenant (nouvelle clé), sans rien changer à la transcription déjà
  // affichée. Réservé aux voix "système" diarisées (other:N) — "Moi" est
  // garanti par le micro, et "Intervenant (micro)" n'a pas d'indice brut.
  function splitSpeaker(speakerKey) {
    if (speakerKey.indexOf('other:') !== 0) return;
    const idx = Number(speakerKey.split(':')[1].split('~')[0]) || 0;
    speakerSplitCounters[idx] = (speakerSplitCounters[idx] || 0) + 1;
    const newKey = 'other:' + idx + '~' + speakerSplitCounters[idx];
    speakerSplitOverride[idx] = newKey;
    ensureLegendChip(newKey);
    setStatus('À partir de maintenant, ce qui est dit sous "' + labelFor(speakerKey) + '" sera attribué à un nouvel intervenant — renomme-le dans la légende.', 'ok');
  }
  function labelFor(speakerKey, names) {
    const map = names || speakerNames;
    return (map && map[speakerKey]) || defaultLabel(speakerKey);
  }
  // Renomme un intervenant partout où son nom apparaît déjà à l'écran
  // (transcription en direct + relecture), sans attendre un nouveau message.
  function renameSpeaker(speakerKey) {
    if (speakerKey === 'me') return; // "Moi" est garanti par le micro, pas besoin de le renommer
    const current = labelFor(speakerKey);
    const next = window.prompt('Renommer cet intervenant :', current === defaultLabel(speakerKey) ? '' : current);
    if (next === null) return;
    const name = next.trim();
    speakerNames[speakerKey] = name || undefined;
    if (!name) delete speakerNames[speakerKey];
    document.querySelectorAll('[data-spk-key="' + CSS.escape(speakerKey) + '"]').forEach((el) => {
      el.textContent = labelFor(speakerKey) + (el.classList.contains('spk-chip') ? ' ✎' : '');
    });
    const memKey = currentDiscussionKey();
    if (memKey) {
      speakerMemory[memKey] = Object.assign({}, speakerMemory[memKey], speakerNames);
      saveSpeakerMemory();
    }
  }
  // Légende toujours visible des intervenants détectés : ne dépend pas du
  // minutage interim/final de la transcription, donc toujours cliquable
  // même si aucune ligne finale n'est encore affichée.
  function ensureLegendChip(speakerKey) {
    if (seenSpeakers.has(speakerKey)) return;
    seenSpeakers.add(speakerKey);
    const chip = document.createElement('span');
    chip.className = 'spk-chip' + (speakerKey === 'me' ? ' me' : ' clickable');
    chip.dataset.spkKey = speakerKey;
    chip.textContent = labelFor(speakerKey) + (speakerKey === 'me' ? '' : ' ✎');
    if (speakerKey !== 'me') {
      chip.title = 'Cliquer pour renommer';
      chip.addEventListener('click', () => renameSpeaker(speakerKey));
    }
    speakersLegendEl.appendChild(chip);
    // Bouton de scission, uniquement pour les voix "système" diarisées :
    // permet de dire "en fait c'est quelqu'un d'autre qui parle maintenant"
    // quand Deepgram confond deux personnes sous le même indice.
    if (speakerKey.indexOf('other:') === 0) {
      const splitBtn = document.createElement('button');
      splitBtn.type = 'button';
      splitBtn.className = 'secondary small';
      splitBtn.textContent = '🔀';
      splitBtn.title = 'À partir de maintenant, ce qui est dit ici est une autre personne';
      splitBtn.addEventListener('click', (e) => { e.stopPropagation(); splitSpeaker(speakerKey); });
      speakersLegendEl.appendChild(splitBtn);
    }
  }

  startBtn.addEventListener('click', () => startMeeting(true));
  startMicOnlyBtn.addEventListener('click', () => startMeeting(false));
  stopBtn.addEventListener('click', endMeeting);

  // withSystemAudio=false : mode "micro seul", sans partage d'écran — le
  // navigateur ne peut capter le son d'une autre appli (Teams, etc.) QUE via
  // le partage d'écran (limitation du navigateur, pas un choix de l'app),
  // donc ce mode ne transcrit que la voix captée par le micro.
  // 31/12/2026 : réintroduit la vraie disposition 2 colonnes (Transcription
  // à GAUCHE, Souffleur à DROITE, toutes les deux ouvertes en permanence)
  // pour une réunion en anglais — utile pour suivre une traduction en
  // direct. En français (ou en entretien, quelle que soit la langue),
  // Transcription repasse en bas, mais reste toujours dépliée elle aussi
  // (31/12/2026 : elle ne doit plus jamais démarrer repliée). En "Auto"
  // (meetingLanguage === 'multi'), on ne tranche pas une fois pour toutes à
  // l'ouverture : on réutilise detectReplyLanguage() (déjà utilisé pour
  // répondre dans la bonne langue, gratuit — comptage de mots-outils FR/EN
  // sur le texte récent) à chaque nouvelle ligne de transcription (voir
  // l'appel ajouté juste après renderDashboardGlossary), pour basculer
  // automatiquement en 2 colonnes si la réunion bascule en anglais, et
  // repasser en bas si elle revient au français. isPinned/wantPinned évite
  // de retoucher le DOM (et de refermer un panneau que l'utilisateur a
  // replié lui-même à la main) quand rien n'a changé — sauf au tout premier
  // appel (meetingTranscriptLayoutApplied), qui doit toujours forcer la
  // position ET l'ouverture, sans quoi le panneau démarrerait replié par
  // défaut (aucun attribut "open" dans le HTML) avant la première bascule
  // de disposition.
  let meetingTranscriptLayoutApplied = false;
  function layoutLiveScreenForMeetingType() {
    if (!rightColPanelEl || !liveTopRowEl) return;
    const wantPinned = meetingType !== 'entretien' && meetingLanguage !== 'fr'
      && (meetingLanguage === 'en' || detectReplyLanguage() === 'en');
    const isPinned = rightColPanelEl.classList.contains('live-transcript-pinned');
    const firstRun = !meetingTranscriptLayoutApplied;
    meetingTranscriptLayoutApplied = true;
    if (wantPinned === isPinned && !firstRun) return;
    if (wantPinned) {
      if (rightColPanelEl.parentElement !== liveTopRowEl) {
        liveTopRowEl.insertBefore(rightColPanelEl, liveTopRowEl.firstChild);
      }
      rightColPanelEl.classList.add('live-transcript-pinned');
    } else {
      if (rightColDefaultNextSiblingEl) {
        rightColDefaultParentEl.insertBefore(rightColPanelEl, rightColDefaultNextSiblingEl);
      } else if (rightColDefaultParentEl) {
        rightColDefaultParentEl.appendChild(rightColPanelEl);
      }
      rightColPanelEl.classList.remove('live-transcript-pinned');
    }
    // Toujours dépliée, qu'elle soit épinglée (colonne gauche, anglais) ou
    // non (bas de page, français) — plus aucun cas ne la replie par défaut.
    rightColPanelEl.open = true;
  }

  function revealLiveOnce() {
    if (revealedLive) return;
    revealedLive = true;
    setupView.classList.add('hidden');
    liveView.classList.remove('hidden');
    liveView.classList.add('fade-in');
    setStatus('Connecté à Deepgram. Transcription en cours...', 'ok');
    meetingStartedAt = Date.now();
    recordingStartedAt = 0;
    lastPulseAt = 0;
    lastPulseLineCount = 0;
    lastUsedProvider = null; // nouvelle réunion : on ne garde pas le "répond via" de la précédente
    renderGlobalStatusBar();
    mentionedGlossaryTerms = [];
    startMeetingClock();
    renderDashboardGlossary();
    recentFeedDetailsEl.classList.add('hidden');
    recentFeedEl.innerHTML = '';
    resetLiveDashboard();
    // Nouvelle réunion : on repart avec une liste d'actions vide (celles
    // d'une réunion précédente, si l'utilisateur a enchaîné sans fermer
    // l'onglet, ne doivent pas se mélanger avec celle-ci).
    actions = [];
    renderActions();
    // Bloc "Outils Entretien" : un seul show/hide pour tout le groupe (pitch
    // + questions à poser), pour une interface homogène avec Standard/
    // Daijour qui n'ont simplement pas ce bloc du tout.
    entretienToolsDetailsEl.classList.toggle('hidden', meetingType !== 'entretien');
    showLiveTab('dashboard'); // retire live-pane-hidden (qa/transcript) dès l'ouverture, une seule fois
    layoutLiveScreenForMeetingType(); // dispose Transcription (2 colonnes si EN/Auto-EN) dès l'ouverture
    entretienPhase = 'presentation';
    renderEntretienPhase();
    // Pitch affiché en grand (pour le lire directement à l'écran sans le
    // retenir par cœur, "les yeux que devant l'écran") seulement s'il y en
    // a un ; sinon on ne montre même pas ce sous-bloc.
    const pitch = entretienPitchEl.value.trim();
    if (meetingType === 'entretien' && pitch) {
      pitchTextEl.textContent = pitch;
      pitchDetailsEl.classList.remove('hidden');
    } else {
      pitchDetailsEl.classList.add('hidden');
    }
    // Bouton "questions à poser" disponible pendant tout l'entretien (pas
    // besoin d'arrêter l'enregistrement pour les voir) : c'est Mohamed qui
    // décide du bon moment en cliquant, pas une détection automatique.
    liveRecruiterQuestionsListEl.classList.add('hidden');
    const briefingNotes = contextEl.value.trim();
    if (briefingNotes) {
      briefingTextEl.textContent = briefingNotes;
      briefingDetailsEl.classList.remove('hidden');
    } else {
      briefingDetailsEl.classList.add('hidden');
    }
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm'];
    const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    mediaRecorder = new MediaRecorder(mediaStream, mime ? { mimeType: mime } : undefined);
    mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recordedChunks.push(e.data); };
    recordingStartedAt = Date.now();
    mediaRecorder.start(250);
  }

  function startSourceRecorder(stream, socket) {
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm'];
    const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = async (e) => {
      if (e.data && e.data.size > 0 && socket.readyState === WebSocket.OPEN) {
        socket.send(await e.data.arrayBuffer());
      }
    };
    rec.start(250);
    return rec;
  }

  function dominantSpeakerIndex(words) {
    if (!words || !words.length) return 0;
    const counts = {};
    words.forEach((w) => { const sp = w.speaker ?? 0; counts[sp] = (counts[sp] || 0) + 1; });
    let best = 0, bestCount = -1;
    Object.keys(counts).forEach((k) => { if (counts[k] > bestCount) { bestCount = counts[k]; best = Number(k); } });
    return best;
  }

  // Ouvre (ou ré-ouvre, si on change la langue en cours de réunion) les deux
  // sockets Deepgram, sur les flux micro/système déjà capturés. Ne touche
  // jamais à getUserMedia/getDisplayMedia : juste la connexion Deepgram.
  function connectDeepgramSockets() {
    const dgKey = deepgramKeyEl.value.trim();
    if (!dgKey) return;
    if (wsSys) { try { wsSys.onclose = null; wsSys.close(); } catch (e) {} wsSys = null; }
    if (wsMic) { try { wsMic.onclose = null; wsMic.close(); } catch (e) {} wsMic = null; }
    if (sysRecorder) { try { sysRecorder.stop(); } catch (e) {} sysRecorder = null; }
    if (micRecorder) { try { micRecorder.stop(); } catch (e) {} micRecorder = null; }

    // Côté son système : diarize=true pour distinguer plusieurs
    // intervenants distants entre eux (renommables). Côté micro : pas
    // besoin, il n'y a toujours que toi. La langue est soit "multi" (auto
    // FR/EN, gère un changement de langue en cours de phrase), soit forcée
    // en fr/en si le choix automatique se trompe trop souvent.
    const langParam = 'language=' + meetingLanguage;
    // utterance_end_ms : demande à Deepgram d'envoyer un vrai événement de
    // "fin de tour de parole" (UtteranceEnd) après ce délai de silence,
    // distinct des multiples "final" envoyés en cours de phrase — c'est ce
    // signal, et non plus une estimation côté client, qui dit au souffleur
    // que la question est complète (voir queueAutoTrigger plus bas).
    //
    // Pas de boost "keyterm" Deepgram ici (retiré le 28/12/2026) : ça
    // demandait d'envoyer un sous-ensemble du glossaire à chaque connexion,
    // avec un budget de 500 tokens Deepgram au total — fragile (voir
    // l'historique : un glossaire DAIJOUR dense en tirets/chiffres/accents
    // dépassait vite cette limite et cassait TOUTES les connexions, micro
    // et son système, avec l'erreur "Keyterm limit exceeded"). Le glossaire
    // complet (sans aucune limite de taille) est de toute façon déjà utilisé
    // ailleurs pour la reconnaissance des noms propres/sigles : dans le
    // prompt de réponse IA pendant la réunion, et dans la passe de
    // correction du texte après coup (voir glossaryToText(glossary) plus
    // bas dans ce fichier). Le gain du keyterm en temps réel était marginal
    // par rapport à ce risque de panne totale.
    const sysParams = 'model=nova-3&' + langParam + '&punctuate=true&smart_format=true&interim_results=true&diarize=true&utterance_end_ms=1300';
    const micParams = 'model=nova-3&' + langParam + '&punctuate=true&smart_format=true&interim_results=true&utterance_end_ms=1300';

    if (sysStream) openSysSocket(sysParams, dgKey);
    if (micConnected) openMicSocket(micParams, dgKey);
  }

  // Ouvre uniquement le socket Deepgram côté son système, sur le sysStream
  // courant. Séparé pour pouvoir le relancer seul (repartage en cours de
  // réunion) sans toucher au micro.
  function openSysSocket(sysParams, dgKey) {
    if (wsSys) { try { wsSys.onclose = null; wsSys.close(); } catch (e) {} wsSys = null; }
    if (sysRecorder) { try { sysRecorder.stop(); } catch (e) {} sysRecorder = null; }
    sysParams = sysParams || ('model=nova-3&language=' + meetingLanguage + '&punctuate=true&smart_format=true&interim_results=true&diarize=true&utterance_end_ms=1300');
    dgKey = dgKey || deepgramKeyEl.value.trim();
    if (!dgKey || !sysStream) return;
    wsSys = new WebSocket('wss://api.deepgram.com/v1/listen?' + sysParams, ['token', dgKey]);
    wsSys.binaryType = 'arraybuffer';
    let sysSocketErrored = false;
    wsSys.onopen = () => {
      sysReconnectAttempts = 0; sysReconnecting = false;
      revealLiveOnce(); sysRecorder = startSourceRecorder(sysStream, wsSys); updateListeningIndicator();
    };
    wsSys.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        // Deepgram signale ici que l'interlocuteur (son système = les
        // autres participants) s'est vraiment tu — par opposition aux
        // multiples "final" reçus en cours de phrase. C'est ce signal qui
        // doit déclencher la réponse du souffleur, pas une estimation.
        if (msg.type === 'UtteranceEnd') {
          Object.keys(pendingAutoTrigger).filter((k) => k.indexOf('other:') === 0).forEach(forceEvaluateAutoTrigger);
          return;
        }
        const alt = msg.channel && msg.channel.alternatives && msg.channel.alternatives[0];
        if (!alt) return;
        const text = alt.transcript || '';
        if (!text) return;
        const idx = dominantSpeakerIndex(alt.words);
        handleTranscript(text, !!msg.is_final, alt.confidence, resolveSpeakerKey(idx));
      } catch (e) { /* ignore non-JSON frames */ }
    };
    wsSys.onerror = () => { sysSocketErrored = true; updateListeningIndicator(); };
    wsSys.onclose = () => {
      // Un échec (pas une fermeture volontaire pour silence) : on retente
      // seul quelques fois avant d'afficher l'erreur définitive — voir
      // DG_RECONNECT_DELAYS_MS plus haut.
      if (sysSocketErrored && sysReconnectAttempts < DG_RECONNECT_DELAYS_MS.length) {
        const attemptNo = sysReconnectAttempts + 1;
        const delay = DG_RECONNECT_DELAYS_MS[sysReconnectAttempts];
        sysReconnectAttempts = attemptNo;
        sysReconnecting = true;
        setStatus('Erreur de connexion Deepgram, son système — nouvelle tentative (' + attemptNo + '/' + DG_RECONNECT_DELAYS_MS.length + ')...', 'warn');
        updateListeningIndicator();
        setTimeout(() => { if (sysStream) openSysSocket(sysParams, dgKey); }, delay);
        return;
      }
      sysReconnecting = false;
      if (sysSocketErrored) {
        reportDeepgramConnError('son système');
        // Les tentatives rapides (DG_RECONNECT_DELAYS_MS) sont épuisées, mais
        // on n'abandonne pas pour le reste de la réunion : on repasse en état
        // "en pause silence", ce qui fait que le prochain son détecté par
        // sysSilenceTick() rouvrira le socket via resumeSysSocketFromSilence()
        // (sans ça, le canal restait mort en silence jusqu'à la fin).
        sysPausedForSilence = true;
        sysActiveSamples = 0;
        updateListeningIndicator();
        return;
      }
      // Pas d'avertissement si c'est nous qui avons fermé volontairement le
      // socket pour cause de silence prolongé (voir pauseSysSocketForSilence).
      if (!liveView.classList.contains('hidden') && !sysPausedForSilence) {
        setStatus('Connexion Deepgram (son système) fermée.', 'warn');
      }
      updateListeningIndicator();
    };
  }

  // Ouvre uniquement le socket Deepgram côté micro, sur le micStream courant.
  // Séparé de connectDeepgramSockets() pour pouvoir le relancer seul quand on
  // bascule sur un autre micro (casque débranché en cours de réunion), sans
  // toucher au flux système ni mettre fin à la réunion.
  function openMicSocket(micParams, dgKey) {
    if (wsMic) { try { wsMic.onclose = null; wsMic.close(); } catch (e) {} wsMic = null; }
    if (micRecorder) { try { micRecorder.stop(); } catch (e) {} micRecorder = null; }
    micParams = micParams || ('model=nova-3&language=' + meetingLanguage + '&punctuate=true&smart_format=true&interim_results=true&utterance_end_ms=1300');
    dgKey = dgKey || deepgramKeyEl.value.trim();
    if (!dgKey) return;
    wsMic = new WebSocket('wss://api.deepgram.com/v1/listen?' + micParams, ['token', dgKey]);
    wsMic.binaryType = 'arraybuffer';
    let micSocketErrored = false;
    wsMic.onopen = () => {
      micReconnectAttempts = 0; micReconnecting = false;
      revealLiveOnce();
      micRecorder = startSourceRecorder(new MediaStream(micStream.getAudioTracks()), wsMic);
      updateListeningIndicator();
    };
    wsMic.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'UtteranceEnd') {
          forceEvaluateAutoTrigger('me');
          forceEvaluateAutoTrigger('micOther');
          return;
        }
        const alt = msg.channel && msg.channel.alternatives && msg.channel.alternatives[0];
        if (!alt) return;
        const text = alt.transcript || '';
        if (!text) return;
        handleTranscript(text, !!msg.is_final, alt.confidence, micIsMe ? 'me' : 'micOther');
      } catch (e) { /* ignore non-JSON frames */ }
    };
    wsMic.onerror = () => { micSocketErrored = true; updateListeningIndicator(); };
    wsMic.onclose = () => {
      // Un échec (pas une fermeture volontaire pour silence) : on retente
      // seul quelques fois avant d'afficher l'erreur définitive — voir
      // DG_RECONNECT_DELAYS_MS plus haut.
      if (micSocketErrored && micReconnectAttempts < DG_RECONNECT_DELAYS_MS.length) {
        const attemptNo = micReconnectAttempts + 1;
        const delay = DG_RECONNECT_DELAYS_MS[micReconnectAttempts];
        micReconnectAttempts = attemptNo;
        micReconnecting = true;
        setStatus('Erreur de connexion Deepgram, micro — nouvelle tentative (' + attemptNo + '/' + DG_RECONNECT_DELAYS_MS.length + ')...', 'warn');
        updateListeningIndicator();
        setTimeout(() => { if (micConnected) openMicSocket(micParams, dgKey); }, delay);
        return;
      }
      micReconnecting = false;
      if (micSocketErrored) {
        reportDeepgramConnError('micro');
        // Les tentatives rapides (DG_RECONNECT_DELAYS_MS) sont épuisées, mais
        // on n'abandonne pas pour le reste de la réunion : on repasse en état
        // "en pause silence", ce qui fait que la prochaine parole détectée par
        // micSilenceTick() rouvrira le socket via resumeMicSocketFromSilence()
        // (sans ça, le canal restait mort en silence jusqu'à la fin — c'est ce
        // qui a probablement causé "capté au début puis plus rien").
        micPausedForSilence = true;
        micActiveSamples = 0;
        updateListeningIndicator();
        return;
      }
      // Pas d'avertissement si c'est nous qui avons fermé volontairement le
      // socket pour cause de silence prolongé (voir pauseMicSocketForSilence) :
      // ce n'est pas une erreur, juste une pause pour économiser du crédit.
      if (!liveView.classList.contains('hidden') && !micPausedForSilence) {
        setStatus('Connexion Deepgram (micro) fermée.', 'warn');
      }
      updateListeningIndicator();
    };
  }

  // Crée (une seule fois par réunion) les AnalyserNode qui surveillent en
  // continu le niveau du micro et du son système bruts, indépendamment des
  // sockets Deepgram — c'est ce qui permet de savoir si ça parle même
  // pendant qu'un socket est en pause.
  function ensureMicAnalyser() {
    if (!audioCtx || micAnalyser) return;
    micAnalyser = audioCtx.createAnalyser();
    micAnalyser.fftSize = 512;
  }
  function ensureSysAnalyser() {
    if (!audioCtx || sysAnalyser) return;
    sysAnalyser = audioCtx.createAnalyser();
    sysAnalyser.fftSize = 512;
  }

  // Niveau RMS (0 à ~1) à l'instant présent, à partir d'un AnalyserNode. 0 si
  // pas encore disponible.
  function analyserLevel(analyser) {
    if (!analyser) return 0;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    let sumSquares = 0;
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128;
      sumSquares += v * v;
    }
    return Math.sqrt(sumSquares / data.length);
  }
  function currentMicLevel() { return analyserLevel(micAnalyser); }
  function currentSysLevel() { return analyserLevel(sysAnalyser); }

  // Ferme le socket Deepgram du micro après un silence prolongé (économise
  // le temps de connexion facturé par Deepgram) sans jamais couper la
  // réunion. Le flux micro brut (micStream) continue d'être capté et
  // surveillé par l'analyser pendant la pause — seule la connexion Deepgram
  // est coupée.
  function pauseMicSocketForSilence() {
    if (!wsMic || wsMic.readyState !== WebSocket.OPEN) return;
    micPausedForSilence = true;
    try { wsMic.onclose = null; wsMic.close(); } catch (e) {}
    wsMic = null;
    if (micRecorder) { try { micRecorder.stop(); } catch (e) {} micRecorder = null; }
    updateListeningIndicator();
  }

  // Rouvre le socket micro dès que la parole reprend après une pause silence.
  function resumeMicSocketFromSilence() {
    if (!micPausedForSilence) return;
    micPausedForSilence = false;
    micActiveSamples = 0;
    openMicSocket();
  }

  // Même logique côté son système (les autres participants).
  function pauseSysSocketForSilence() {
    if (!wsSys || wsSys.readyState !== WebSocket.OPEN) return;
    sysPausedForSilence = true;
    try { wsSys.onclose = null; wsSys.close(); } catch (e) {}
    wsSys = null;
    if (sysRecorder) { try { sysRecorder.stop(); } catch (e) {} sysRecorder = null; }
    updateListeningIndicator();
  }
  function resumeSysSocketFromSilence() {
    if (!sysPausedForSilence) return;
    sysPausedForSilence = false;
    sysActiveSamples = 0;
    openSysSocket();
  }

  // Boucles de surveillance (une par canal) : échantillonnent le niveau
  // audio toutes les SILENCE_CHECK_MS. Ferment le socket après
  // SILENCE_PAUSE_MS de silence continu ; le rouvrent dès que
  // SPEECH_CONFIRM_SAMPLES échantillons consécutifs dépassent le seuil
  // (évite de rouvrir sur un simple bruit bref). Logique d'un seul
  // échantillon, extraite de startSilenceWatch pour être testable sans
  // attendre SILENCE_PAUSE_MS de vrai temps réel
  // (tests/specs/mic-silence-pause.spec.js l'appelle directement en boucle).
  function micSilenceTick() {
    if (!micConnected || !micStream || liveView.classList.contains('hidden')) return;
    const level = currentMicLevel();
    if (level >= SILENCE_THRESHOLD) {
      micSilentSamples = 0;
      micActiveSamples++;
      if (micPausedForSilence && micActiveSamples >= SPEECH_CONFIRM_SAMPLES) {
        resumeMicSocketFromSilence();
      }
    } else {
      micActiveSamples = 0;
      if (!micPausedForSilence) {
        micSilentSamples++;
        if (micSilentSamples * SILENCE_CHECK_MS >= SILENCE_PAUSE_MS) {
          pauseMicSocketForSilence();
        }
      }
    }
  }
  function sysSilenceTick() {
    if (!sysStream || liveView.classList.contains('hidden')) return;
    const level = currentSysLevel();
    if (level >= SILENCE_THRESHOLD) {
      sysSilentSamples = 0;
      sysActiveSamples++;
      if (sysPausedForSilence && sysActiveSamples >= SPEECH_CONFIRM_SAMPLES) {
        resumeSysSocketFromSilence();
      }
    } else {
      sysActiveSamples = 0;
      if (!sysPausedForSilence) {
        sysSilentSamples++;
        if (sysSilentSamples * SILENCE_CHECK_MS >= SILENCE_PAUSE_MS) {
          pauseSysSocketForSilence();
        }
      }
    }
  }

  function startSilenceWatch() {
    stopSilenceWatch();
    silenceWatchTimer = setInterval(() => { micSilenceTick(); sysSilenceTick(); }, SILENCE_CHECK_MS);
  }

  function stopSilenceWatch() {
    if (silenceWatchTimer) { clearInterval(silenceWatchTimer); silenceWatchTimer = null; }
    micSilentSamples = 0;
    micActiveSamples = 0;
    micPausedForSilence = false;
    sysSilentSamples = 0;
    sysActiveSamples = 0;
    sysPausedForSilence = false;
  }

  // Surveille la fin (physique) des pistes du micro courant — ex. casque
  // Bluetooth/USB débranché en cours de réunion — pour basculer automatiquement
  // sur le micro par défaut de l'appareil, sans jamais couper la réunion.
  function watchMicTracks() {
    if (!micStream) return;
    micStream.getAudioTracks().forEach((t) => {
      t.addEventListener('ended', () => reacquireMic('Micro déconnecté'), { once: true });
    });
  }

  let micReacquiring = false;
  let micReacquireRetryTimer = null;
  let micReacquireAttempts = 0;
  // Si la récupération auto du micro échoue (OS n'a pas encore relâché le
  // périphérique, tab en arrière-plan, etc.), on ne doit JAMAIS abandonner
  // en silence pour le reste de la réunion : on retente avec un backoff,
  // indéfiniment tant que la réunion est en cours. Avant ce correctif,
  // un seul échec de reacquireMic() laissait le micro mort jusqu'à la fin
  // (le son système, lui, continuait normalement — d'où l'impression que
  // "ça capte au début puis plus rien").
  const MIC_REACQUIRE_RETRY_DELAYS_MS = [2000, 5000, 10000, 20000];
  function clearMicReacquireRetry() {
    if (micReacquireRetryTimer) { clearTimeout(micReacquireRetryTimer); micReacquireRetryTimer = null; }
    micReacquireAttempts = 0;
  }
  function scheduleMicReacquireRetry(reason) {
    if (liveView.classList.contains('hidden')) return; // réunion déjà terminée, rien à faire
    if (micReacquireRetryTimer) return; // une tentative est déjà programmée
    const idx = Math.min(micReacquireAttempts, MIC_REACQUIRE_RETRY_DELAYS_MS.length - 1);
    const delay = MIC_REACQUIRE_RETRY_DELAYS_MS[idx];
    micReacquireAttempts++;
    micReacquireRetryTimer = setTimeout(() => {
      micReacquireRetryTimer = null;
      if (!micConnected) reacquireMic(reason);
    }, delay);
  }
  async function reacquireMic(reason) {
    if (micReacquiring) return;
    if (liveView.classList.contains('hidden')) return; // réunion déjà terminée, rien à faire
    micReacquiring = true;
    setStatus(reason + ' — bascule automatique sur le micro par défaut de l\'appareil...', 'warn');
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: true },
          echoCancellationType: { ideal: 'system' },
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      try { micStream && micStream.getAudioTracks().forEach((t) => t.stop()); } catch (e) {}
      micStream = newStream;
      micConnected = true;
      try { micSourceNode && micSourceNode.disconnect(); } catch (e) {}
      if (audioCtx && audioDestination) {
        micSourceNode = audioCtx.createMediaStreamSource(micStream);
        micSourceNode.connect(audioDestination);
        ensureMicAnalyser();
        try { micSourceNode.connect(micAnalyser); } catch (e) {}
      }
      micPausedForSilence = false; // nouveau matériel micro : on repart sur un état "actif", pas "en pause silence"
      micSilentSamples = 0;
      micActiveSamples = 0;
      watchMicTracks();
      openMicSocket();
      setStatus('Micro basculé sur l\'appareil par défaut — transcription "Moi" toujours active.', 'ok');
      clearMicReacquireRetry();
    } catch (e) {
      micConnected = false;
      micStream = null;
      setStatus('Micro indisponible (' + e.message + '), nouvelle tentative automatique...', 'err');
      scheduleMicReacquireRetry(reason);
    }
    micReacquiring = false;
  }

  // Filet de sécurité : si l'événement 'ended' de la piste n'arrive pas
  // (comportement variable selon navigateur/OS), un changement de périphérique
  // détecté pendant que le micro est censé être connecté déclenche aussi
  // une vérification.
  navigator.mediaDevices.addEventListener('devicechange', () => {
    if (liveView.classList.contains('hidden')) return;
    if (micConnected && micStream && micStream.getAudioTracks().every((t) => t.readyState === 'ended')) {
      reacquireMic('Changement de périphérique audio détecté');
    }
  });

  // Surveille la fin de la piste de son système (partage d'écran/audio) : un
  // vrai clic sur "Arrêter le partage" ET un simple glitch matériel (ex. un
  // casque Bluetooth qui se déconnecte pendant qu'on partage l'audio système)
  // déclenchent le même événement 'ended', impossible à distinguer de façon
  // fiable. On ne termine donc plus jamais la réunion automatiquement dans ce
  // cas : on bascule sur le micro seul et on propose de repartager.
  function watchDisplayAudioTracks() {
    if (!sysStream) return;
    sysStream.getAudioTracks().forEach((t) => {
      t.addEventListener('ended', handleDisplayAudioEnded, { once: true });
    });
  }

  function handleDisplayAudioEnded() {
    if (liveView.classList.contains('hidden')) return; // réunion déjà terminée
    if (!sysStream) return; // déjà géré
    if (wsSys) { try { wsSys.onclose = null; wsSys.close(); } catch (e) {} wsSys = null; }
    if (sysRecorder) { try { sysRecorder.stop(); } catch (e) {} sysRecorder = null; }
    try { sysSourceNode && sysSourceNode.disconnect(); } catch (e) {}
    sysSourceNode = null;
    sysStream = null;
    resumeSysAudioBtn.classList.remove('hidden');
    setStatus(
      'Partage d\'écran/son système interrompu (casque débranché ou partage arrêté) — ' +
      'la réunion continue avec le micro seul. Clique sur "🔁 Repartager le son système" pour le relancer.',
      'warn'
    );
  }

  // Relance le partage d'écran/audio système en cours de réunion, sans rien
  // couper : nécessite un geste utilisateur (clic), getDisplayMedia l'exige.
  resumeSysAudioBtn.addEventListener('click', async () => {
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const audioTracks = display.getAudioTracks();
      if (audioTracks.length === 0) {
        display.getTracks().forEach((t) => t.stop());
        setStatus('Aucun son partagé — relance et coche "Partager l\'audio système" (Tout l\'écran).', 'err');
        return;
      }
      display.getVideoTracks().forEach((t) => t.stop());
      if (displayStream) { try { displayStream.getTracks().forEach((t) => t.stop()); } catch (e) {} }
      displayStream = display;
      sysStream = new MediaStream(audioTracks);
      if (audioCtx && audioDestination) {
        sysSourceNode = audioCtx.createMediaStreamSource(sysStream);
        sysSourceNode.connect(audioDestination);
        ensureSysAnalyser();
        try { sysSourceNode.connect(sysAnalyser); } catch (e) {}
      }
      sysPausedForSilence = false; // nouveau partage : on repart sur un état "actif", pas "en pause silence"
      sysSilentSamples = 0;
      sysActiveSamples = 0;
      watchDisplayAudioTracks();
      openSysSocket();
      resumeSysAudioBtn.classList.add('hidden');
      setStatus('Son système repartagé — transcription des autres intervenants relancée.', 'ok');
    } catch (e) {
      setStatus('Repartage annulé ou refusé : ' + e.message, 'err');
    }
  });

  async function startMeeting(withSystemAudio) {
    // Redemande silencieusement la permission d'écriture sur le dossier audio
    // déjà choisi (une seule fois, dans Réglages) : ce clic sur "Démarrer" est
    // lui-même un geste utilisateur, donc le navigateur peut réautoriser sans
    // repasser par le bouton dédié des Réglages à chaque session.
    if (audioDirHandle) {
      try { await audioDirHandle.requestPermission({ mode: 'readwrite' }); } catch (e) { /* ignore */ }
      updateAudioFolderStatus();
    }
    const dgKey = deepgramKeyEl.value.trim();
    if (!dgKey) {
      setStatus('Renseigne au moins la clé Deepgram avant de démarrer.', 'err');
      return;
    }
    const memKey = currentDiscussionKey();
    speakerNames = (memKey && speakerMemory[memKey]) ? Object.assign({}, speakerMemory[memKey]) : {};
    seenSpeakers = new Set();
    speakersLegendEl.innerHTML = '';
    speakerSplitOverride = {};
    speakerSplitCounters = {};
    micMuted = false;
    muteMicBtn.textContent = '🎙️ Couper le micro';
    muteMicBtn.classList.remove('danger-active');
    micIsMe = true;
    micIsMeBtn.textContent = '🙋 Au micro : c\'est moi';
    micIsMeBtn.classList.remove('danger-active');
    unseenSuggestionCount = 0;
    updateSouffleurBadge();
    souffleurPanelEl.classList.remove('flash');
    souffleurPaused = false;
    updateSouffleurPauseUI();
    resumeSysAudioBtn.classList.add('hidden');
    meetingLanguage = meetingLanguageEl.value || 'multi';
    meetingLanguageLiveEl.value = meetingLanguage;
    revealedLive = false;
    sysStream = null;
    try {
      if (withSystemAudio) {
        const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        displayStream = display;
        const audioTracks = display.getAudioTracks();
        if (audioTracks.length === 0) {
          display.getTracks().forEach((t) => t.stop());
          setStatus('Aucun son partagé. Relance et coche bien "Partager l\'audio système" (choisis "Tout l\'écran").', 'err');
          return;
        }
        display.getVideoTracks().forEach((t) => t.stop());
        sysStream = new MediaStream(audioTracks);
      }

      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: { ideal: true },
            echoCancellationType: { ideal: 'system' },
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micConnected = true;
      } catch (e) {
        micStream = null;
        micConnected = false;
        if (!withSystemAudio) {
          setStatus('Micro indisponible (' + e.message + ') : impossible de démarrer en mode micro seul.', 'err');
          return;
        }
        setStatus('Micro non disponible (' + e.message + '), seul le son système sera transcrit.', 'warn');
      }

      // Flux mixé, uniquement pour le fichier audio téléchargeable en fin de
      // réunion — jamais envoyé à Deepgram.
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const destination = audioCtx.createMediaStreamDestination();
      audioDestination = destination;
      micSourceNode = null;
      sysSourceNode = null;
      if (sysStream) {
        sysSourceNode = audioCtx.createMediaStreamSource(sysStream);
        sysSourceNode.connect(destination);
        ensureSysAnalyser();
        try { sysSourceNode.connect(sysAnalyser); } catch (e) {}
      }
      if (micConnected) {
        micSourceNode = audioCtx.createMediaStreamSource(micStream);
        micSourceNode.connect(destination);
        ensureMicAnalyser();
        try { micSourceNode.connect(micAnalyser); } catch (e) {}
      }
      mediaStream = destination.stream;

      recordedChunks = [];
      connectDeepgramSockets();
      if (micConnected) watchMicTracks();
      if (sysStream) watchDisplayAudioTracks();
      if (micConnected || sysStream) startSilenceWatch();
      checkDeepgramBalance(true).catch(() => {}); // vérif crédit Deepgram en tâche de fond, ne bloque jamais le démarrage
    } catch (e) {
      setStatus('Capture annulée ou refusée : ' + e.message, 'err');
    }
  }

  function handleTranscript(text, isFinal, confidence, speakerKey) {
    ensureLegendChip(speakerKey);
    if (!isFinal) {
      if (!interimDivs[speakerKey]) {
        interimDivs[speakerKey] = document.createElement('div');
        interimDivs[speakerKey].className = 'interim';
        transcriptEl.insertBefore(interimDivs[speakerKey], transcriptEl.firstChild);
      }
      interimDivs[speakerKey].textContent = labelFor(speakerKey) + ' : ' + text;
      transcriptEl.scrollTop = 0;
      return;
    }
    if (interimDivs[speakerKey]) { interimDivs[speakerKey].remove(); interimDivs[speakerKey] = null; }

    const conf = typeof confidence === 'number' ? confidence : 1;
    const tSec = recordingStartedAt ? Math.max(0, Math.round((Date.now() - recordingStartedAt) / 1000)) : null;
    const lineData = { text, speakerKey, confidence: conf, tSec };
    const lineIdx = finalizedLines.push(lineData) - 1;

    const line = document.createElement('div');
    line.className = 'tline' + (conf < 0.6 ? ' lowconf' : '');
    const spk = document.createElement('span');
    spk.className = 'spk' + (speakerKey === 'me' ? ' me' : '');
    spk.dataset.spkKey = speakerKey;
    spk.title = speakerKey === 'me' ? '' : 'Cliquer pour renommer';
    spk.style.cursor = speakerKey === 'me' ? 'default' : 'pointer';
    spk.textContent = labelFor(speakerKey);
    if (speakerKey !== 'me') spk.addEventListener('click', () => renameSpeaker(speakerKey));
    line.appendChild(spk);
    const textSpan = document.createElement('span');
    textSpan.innerHTML = ' : ' + highlightGlossaryHtml(text);
    line.appendChild(textSpan);
    transcriptEl.insertBefore(line, transcriptEl.firstChild);

    if (translateEnabledEl.checked) {
      const trDiv = document.createElement('div');
      trDiv.className = 'tr-line';
      trDiv.textContent = 'Traduction...';
      transcriptEl.insertBefore(trDiv, line.nextSibling);
      translateText(text).then((t) => {
        trDiv.textContent = t;
        lineData.tr = t;
      }).catch(() => { trDiv.textContent = 'Traduction indisponible.'; });
    }
    transcriptEl.scrollTop = 0;

    recentText = (recentText + ' ' + text).slice(-1200);
    // Ajoute à la liste cumulative tout terme du glossaire qui vient d'être
    // dit et qui n'y était pas déjà (une fois dedans, il y reste pour toute
    // la réunion — le panneau se remplit, il ne revient pas en arrière).
    const lowerText = text.toLowerCase();
    glossary.forEach((g) => {
      if (!g.term) return;
      if (mentionedGlossaryTerms.some((m) => m.term === g.term)) return;
      if (lowerText.includes(g.term.toLowerCase())) mentionedGlossaryTerms.push(g);
    });
    renderDashboardGlossary(); // suit les termes mentionnés en direct (Daijour) / reste stable (Standard)
    // 31/12/2026 : réévalue la disposition 2 colonnes à chaque ligne finale
    // (gratuit, voir layoutLiveScreenForMeetingType) — c'est ce qui permet
    // au mode "Auto" de basculer tout seul en 2 colonnes si la réunion
    // passe du français à l'anglais, et de revenir en bas si elle repasse
    // au français (la fonction ne touche au DOM que si l'état voulu change
    // réellement, donc pas de reflow inutile à chaque ligne).
    layoutLiveScreenForMeetingType();
    // 30/12/2026 : maybeUpdateMeetingPulse() ne tourne plus en direct —
    // c'était un appel IA (Groq/Gemini) toutes les ~45s pendant TOUTE la
    // réunion, pour alimenter un onglet Résumé + des KPI Dashboard qui
    // dupliquaient exactement ce que generateRecap() calcule déjà en UN
    // seul appel à la clôture (voir openFinalize/endMeeting). Gros coût API
    // en direct pour un résultat déjà obtenu gratuitement après coup.
    renderRecentFeed();

    // Bouton "Capter une question" : la prochaine phrase dite au micro
    // devient la question, qu'elle ressemble ou non à une question.
    if (captureQuestionArmed && speakerKey === 'me' && text.trim()) {
      disarmCaptureQuestion();
      maybeSuggest(text.trim(), 'Question captée', false, true);
      return;
    }

    // Mot-clé explicite : déclenchement immédiat (l'utilisateur l'a configuré
    // pour être réactif tout de suite), pas d'attente.
    const matched = triggerKeywords.find((kw) => kw && text.toLowerCase().includes(kw.toLowerCase()));
    if (matched) {
      maybeSuggest(text.trim(), 'Mot-clé "' + matched + '"', true);
      return;
    }
    // Pour une question/un propos "naturel", Deepgram envoie souvent la
    // phrase en plusieurs morceaux "final" successifs (une micro-pause =
    // un "final"), donc réagir au tout premier morceau ne capte qu'un bout
    // de la phrase. On accumule donc les morceaux du même intervenant et on
    // n'évalue/ne répond qu'une fois qu'il s'est tu un court instant —
    // c'est-à-dire qu'il a fini sa phrase/question.
    queueAutoTrigger(speakerKey, text.trim());
  }

  // Un simple délai de silence estimé côté client ne peut pas distinguer de
  // façon fiable "l'interlocuteur a fini sa question" de "il marque juste
  // une pause de réflexion au milieu" — d'où les questions coupées en plein
  // milieu malgré les réglages précédents. La bonne source de vérité est
  // Deepgram lui-même : avec utterance_end_ms configuré sur le flux (voir
  // connectDeepgramSockets), Deepgram envoie un événement "UtteranceEnd"
  // quand l'interlocuteur s'est VRAIMENT tu — par opposition aux multiples
  // "final" reçus en cours de phrase, qui ne marquent que la fin d'un
  // segment stabilisé, pas la fin du tour de parole. On accumule donc tous
  // les segments d'un même intervenant, et on ne répond qu'à la réception
  // de ce signal (forceEvaluateAutoTrigger, appelé depuis les onmessage des
  // deux sockets) — avec un filet de sécurité si jamais cet événement
  // n'arrivait pas, pour ne jamais rester bloqué.
  const AUTO_TRIGGER_SAFETY_MS = 4500;
  let pendingAutoTrigger = {}; // par speakerKey : { text, timer }
  function queueAutoTrigger(speakerKey, text) {
    if (!text) return;
    if (!pendingAutoTrigger[speakerKey]) pendingAutoTrigger[speakerKey] = { text: '', timer: null };
    const buf = pendingAutoTrigger[speakerKey];
    buf.text = (buf.text ? buf.text + ' ' : '') + text;
    clearTimeout(buf.timer);
    buf.timer = setTimeout(() => forceEvaluateAutoTrigger(speakerKey), AUTO_TRIGGER_SAFETY_MS);
  }
  function forceEvaluateAutoTrigger(speakerKey) {
    const buf = pendingAutoTrigger[speakerKey];
    if (!buf) return;
    clearTimeout(buf.timer);
    pendingAutoTrigger[speakerKey] = null;
    const full = (buf.text || '').trim();
    if (!full) return;
    const namedMe = speakerKey !== 'me' && mentionsMyName(full);
    // En entretien, le recruteur ne formule pas toujours une vraie question
    // ("Parlez-moi de votre parcours.", "Présentez-vous.") : on répond donc à
    // toute phrase un peu substantielle venant de lui, pas seulement à celles
    // qui ressemblent grammaticalement à une question.
    const isEntretienAutre = meetingType === 'entretien' && entretienPhase === 'qa' && speakerKey !== 'me' && full.length >= 12;
    if (looksLikeQuestion(full) || namedMe) {
      const addressed = namedMe || looksAddressedToMe(full, speakerKey);
      maybeSuggest(full, 'Question détectée', false, false, addressed);
    } else if (isEntretienAutre) {
      maybeSuggest(full, 'Propos du recruteur', false, false, false);
    }
  }
  function clearPendingAutoTriggers() {
    Object.values(pendingAutoTrigger).forEach((buf) => buf && clearTimeout(buf.timer));
    pendingAutoTrigger = {};
  }
  function armCaptureQuestion() {
    captureQuestionArmed = true;
    captureQuestionBtn.classList.add('active');
    captureQuestionBtn.textContent = '🎤 Parle maintenant...';
    captureQuestionBtn.disabled = true;
    clearTimeout(captureQuestionTimeoutId);
    captureQuestionTimeoutId = setTimeout(() => {
      if (captureQuestionArmed) {
        disarmCaptureQuestion();
        setStatus('Aucune question captée (rien entendu au micro).', 'err');
      }
    }, 12000);
  }
  function disarmCaptureQuestion() {
    captureQuestionArmed = false;
    clearTimeout(captureQuestionTimeoutId);
    captureQuestionBtn.classList.remove('active');
    captureQuestionBtn.textContent = '🎤 Capter une question';
    captureQuestionBtn.disabled = false;
  }
  // "Dernier passage" = le dernier tour de parole (lignes consécutives du
  // même intervenant en fin de transcription), pour répondre même si ce
  // n'était pas une question formulée comme telle.
  function getLastSpokenParagraph() {
    if (!finalizedLines.length) return '';
    const lastSpeaker = finalizedLines[finalizedLines.length - 1].speakerKey;
    let i = finalizedLines.length - 1;
    while (i > 0 && finalizedLines[i - 1].speakerKey === lastSpeaker) i--;
    return finalizedLines.slice(i).map((l) => l.text).join(' ').trim();
  }

  // Reprend exactement la logique de l'app mobile (lib/main.dart) : des
  // mots interrogatifs/phrases d'adressage en "contains" (n'importe où dans
  // la phrase), pas ancrés en tout début de phrase comme avant ici — sinon
  // "Mohamed, qu'est-ce que tu en penses ?" ne matchait pas puisque le
  // prénom précède le mot interrogatif.
  const QUESTION_WORDS = ['what', 'why', 'how', 'when', 'where', 'who', 'which', 'is it', 'is there', 'are there', 'do we', 'does', 'can we', 'should we', 'quoi', 'pourquoi', 'comment', 'quand', 'où', 'qui', 'quel', 'quelle', 'combien', 'est-ce', "c'est quoi", 'on peut', 'faut-il'];
  function looksLikeQuestion(text) {
    const x = text.trim().toLowerCase();
    if (!x) return false;
    if (x.includes('?')) return true;
    return QUESTION_WORDS.some((w) => x.startsWith(w) || x.includes(' ' + w + ' '));
  }
  // Phrases qui montrent qu'on s'adresse à toi (même liste que l'app
  // mobile : _toMe), + tes prénoms (même liste que l'app mobile : _myNames,
  // complétée par le champ "Mon prénom" des Réglages si rempli). Contrairement
  // à l'ancienne version ici, pas de restriction sur le nombre d'autres
  // intervenants connus : l'app mobile ne l'a pas non plus.
  const TO_ME_PHRASES = ['what do you think', 'do you know', 'do you have', 'can you', 'could you', 'would you', 'are you', 'did you', 'have you', 'will you', 'your view', 'your opinion', 'your team', 'tell us', 'any idea', "qu'en penses-tu", "qu'en pensez-vous", 'tu peux', 'peux-tu', 'pouvez-vous', 'vous pouvez', 'est-ce que tu', 'est-ce que vous', 'tu as', 'vous avez', 'tu sais', 'vous savez', 'ton avis', 'votre avis', 'tu en penses'];
  const DEFAULT_MY_NAMES = ['mohamed', 'mohammed', 'mohamad', 'mohammad', 'muhammad', 'mouhammad', 'momo', 'محمد'];
  function myNameVariants() {
    const custom = (myNameInput.value || '').trim().toLowerCase();
    return custom ? [custom, ...DEFAULT_MY_NAMES] : DEFAULT_MY_NAMES;
  }
  function mentionsMyName(text) {
    const x = ' ' + text.toLowerCase() + ' ';
    return myNameVariants().some((n) => x.includes(n));
  }
  function looksAddressedToMe(text, speakerKey) {
    if (speakerKey === 'me') return false;
    const x = ' ' + text.toLowerCase() + ' ';
    if (mentionsMyName(text)) return true;
    return TO_ME_PHRASES.some((p) => x.includes(p));
  }

  // ---------------- Mémoire inter-réunions du souffleur ----------------
  function normalizeQ(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3);
  }
  // Repli par mots-clés (indice de Jaccard) : utilisé sans clé Gemini, ou si
  // l'appel d'embedding échoue — deux questions au même sens mais formulées
  // différemment ("quelle est ta dispo ?" / "à partir de quand peux-tu
  // commencer ?") n'ont presque aucun mot commun et ne matchent pas ici ;
  // c'est justement ce que findSimilarPast (sémantique) corrige ci-dessous.
  function findSimilarPastKeyword(question) {
    const words = new Set(normalizeQ(question));
    if (words.size === 0 || qaHistory.length === 0) return null;
    let best = null, bestScore = 0;
    qaHistory.forEach((qa) => {
      const qWords = new Set(normalizeQ(qa.question));
      if (qWords.size === 0) return;
      const inter = [...words].filter((w) => qWords.has(w)).length;
      const union = new Set([...words, ...qWords]).size;
      const score = union ? inter / union : 0;
      if (score > bestScore) { bestScore = score; best = qa; }
    });
    return bestScore >= 0.5 ? best : null;
  }
  // Vecteurs de qaHistory, construits une seule fois par session (un seul
  // appel batch, comme l'index RAG), puis étendus au fil de l'eau par
  // appendQaHistoryVector — jamais persistés en localStorage avec qaHistory
  // elle-même : ~200 questions × 768 nombres alourdirait chaque sauvegarde
  // de plusieurs Mo pour rien, le recalcul en mémoire au premier besoin de
  // la session suffit largement (coût : un seul appel réseau).
  let qaHistoryVectorsCache = null;
  let qaHistoryVectorsBuilding = null;
  async function getQaHistoryVectors(geminiKey) {
    if (qaHistoryVectorsCache) return qaHistoryVectorsCache;
    if (!qaHistoryVectorsBuilding) {
      qaHistoryVectorsBuilding = (async () => {
        if (!qaHistory.length) return [];
        const vectors = await ragEmbedBatch(geminiKey, qaHistory.map((qa) => qa.question), 'RETRIEVAL_DOCUMENT');
        return qaHistory.map((qa, i) => ({ qa, vector: vectors[i] || null }));
      })();
    }
    try {
      qaHistoryVectorsCache = await qaHistoryVectorsBuilding;
      return qaHistoryVectorsCache;
    } finally {
      qaHistoryVectorsBuilding = null;
    }
  }
  // Ajoute une seule nouvelle entrée au cache déjà construit, sans tout
  // ré-embedder (voir pushQaHistory) ; ignoré si le cache n'a pas encore été
  // construit cette session — il se construira de toute façon avec cette
  // entrée incluse au premier appel de getQaHistoryVectors.
  async function appendQaHistoryVector(entry, geminiKey) {
    if (!qaHistoryVectorsCache) return;
    try {
      const vector = await ragEmbedOne(geminiKey, entry.question.slice(0, 2000), 'RETRIEVAL_DOCUMENT');
      qaHistoryVectorsCache.unshift({ qa: entry, vector: vector || null });
      if (qaHistoryVectorsCache.length > 200) qaHistoryVectorsCache.length = 200;
    } catch (e) { /* tant pis, cette question retombera sur le repli par mots-clés */ }
  }
  const QA_SEMANTIC_MIN_SCORE = 0.82; // plus strict qu'en RAG : on cherche la MÊME question, pas juste un passage apparenté
  // Borne la latence ajoutée par l'appel d'embedding (sinon la carte de
  // suggestion attendrait inutilement longtemps juste pour cette info
  // annexe) : au-delà du délai, on affiche la carte sans l'indication
  // "question similaire" plutôt que de faire patienter l'utilisateur.
  function withTimeout(promise, ms, fallbackValue) {
    let timeoutId;
    const timeout = new Promise((resolve) => { timeoutId = setTimeout(() => resolve(fallbackValue), ms); });
    return Promise.race([promise, timeout]).then((v) => { clearTimeout(timeoutId); return v; });
  }
  async function findSimilarPastSemantic(question, geminiKey) {
    if (!geminiKey || !qaHistory.length) return findSimilarPastKeyword(question);
    try {
      const qVec = await ragEmbedOne(geminiKey, question.slice(0, 2000), 'RETRIEVAL_QUERY');
      if (!qVec) return findSimilarPastKeyword(question);
      const entries = await getQaHistoryVectors(geminiKey);
      let best = null, bestScore = 0;
      entries.forEach(({ qa, vector }) => {
        if (!vector) return;
        const score = cosineSim(qVec, vector);
        if (score > bestScore) { bestScore = score; best = qa; }
      });
      return bestScore >= QA_SEMANTIC_MIN_SCORE ? best : null;
    } catch (e) {
      return findSimilarPastKeyword(question); // panne réseau/quota : ne jamais bloquer la suggestion pour ça
    }
  }
  async function findSimilarPast(question, geminiKey) {
    return withTimeout(findSimilarPastSemantic(question, geminiKey), 1200, findSimilarPastKeyword(question));
  }
  // Repère qu'un point resté sans réponse (du pulse en direct) a déjà été
  // évoqué dans une réunion PRÉCÉDENTE de la MÊME discussion/sujet (contrairement
  // à findSimilarPast ci-dessus, qui compare aux questions posées au souffleur,
  // toutes discussions confondues) — signal : "déjà soulevé, toujours pas réglé",
  // sans attendre que l'utilisateur pense à demander lui-même au souffleur.
  function findPastMentionInSameDiscussion(text) {
    const topicName = (topicInput && topicInput.value || '').trim();
    if (!topicName) return null;
    const words = normalizeQ(text);
    if (words.length < 2) return null;
    const candidates = loadHistory().filter((m) => subjectMatchesTopic(m.topic, topicName));
    if (!candidates.length) return null;
    let best = null, bestScore = 0;
    candidates.forEach((m) => {
      const haystack = new Set(normalizeQ((m.summary || '') + ' ' + (m.correctedText || '')));
      if (!haystack.size) return;
      const hit = words.filter((w) => haystack.has(w)).length;
      const score = hit / words.length;
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return bestScore >= 0.55 ? best : null;
  }
  // Recherche libre dans TOUT l'historique (toutes discussions/sujets
  // confondus), pas seulement celui de la discussion en cours (déjà couvert
  // par fullAiContext/getDaijourSubjectContext/getStandardDiscussionContext,
  // qui restent scopés à la discussion sélectionnée). Sert de petit "index"
  // cherchable sur les résumés de réunions passées : pas une vraie base
  // vectorielle, mais un score par mots en commun, suffisant pour une
  // question du type "qu'est-ce qu'on avait dit à ce sujet la dernière
  // fois ?" posée via la question libre. Volontairement basé sur
  // loadHistory() directement (pas d'index séparé à maintenir en plus).
  function searchHistoryByKeywords(query, limit) {
    const words = normalizeQ(query);
    if (!words.length) return [];
    const scored = [];
    loadHistory().forEach((m) => {
      const haystack = new Set(normalizeQ((m.topic || '') + ' ' + (m.summary || '')));
      if (!haystack.size) return;
      const score = words.filter((w) => haystack.has(w)).length;
      if (score > 0) scored.push({ m, score });
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit || 3).map((s) => s.m);
  }
  function historySearchContext(query) {
    const matches = searchHistoryByKeywords(query, 3);
    if (!matches.length) return '';
    const text = matches.map((m) => {
      const d = new Date(m.date).toLocaleDateString('fr-FR');
      const body = (m.summary && m.summary.trim()) || (m.correctedText && m.correctedText.trim()) || '';
      return '### ' + (m.topic || '(sans titre)') + ' — ' + d + '\n' + capText(body, 800);
    }).join('\n\n');
    return 'Recherche dans l\'historique de TOUTES les réunions passées (pas seulement celle-ci), ' +
      'car la question posée semble s\'y rapporter — utilise ces éléments s\'ils sont pertinents :\n' +
      capText(text, 2000);
  }
  function pushQaHistory(question, answer, geminiKey) {
    const entry = { question, answer, date: new Date().toISOString() };
    qaHistory.unshift(entry);
    if (qaHistory.length > 200) qaHistory.length = 200;
    try { localStorage.setItem('souffleur_web_qa_history', JSON.stringify(qaHistory)); } catch (e) {}
    // Pas attendu par l'appelant (fire-and-forget) : la sauvegarde ci-dessus
    // est déjà faite, cet embedding supplémentaire ne doit jamais retarder
    // l'affichage des boutons d'action de la carte de suggestion.
    if (geminiKey) appendQaHistoryVector(entry, geminiKey);
  }
  const UNCERTAIN_RE = /\bje ne sais pas\b|\bincertain\b|\bpas s[uû]r\b|\bdifficile à dire\b|\bje n'ai pas assez d'information\b/i;

  // force=true : déclenchement manuel (bouton) — ignore les anti-rebonds,
  // mais met quand même à jour lastTriggerAt/lastSuggestionAt pour éviter
  // qu'une détection automatique ne reparte juste après dans la foulée.
  async function maybeSuggest(trigger, label, isKeyword, force, addressed, extraContext) {
    if (souffleurPaused) {
      // Déclenchement manuel (bouton) pendant la pause : on prévient plutôt
      // que de laisser l'utilisateur croire que ça n'a rien fait.
      if (force) setStatus('Souffleur en pause — clique "▶️ Reprendre le souffleur" pour avoir une réponse.', 'warn');
      return;
    }
    const now = Date.now();
    if (isKeyword) {
      if (!force && now - lastTriggerAt < 15000) return;
      lastTriggerAt = now;
    } else {
      if (!force && now - lastSuggestionAt < 8000) return;
      lastSuggestionAt = now;
    }

    const similar = await findSimilarPast(trigger, geminiKeyEl.value.trim());
    const card = document.createElement('div');
    card.className = 'item card-in';
    card.innerHTML =
      '<div class="q">' + escapeHtml(label) + ' : "' + escapeHtml(trigger) + '"' +
      (addressed ? ' <span class="badge addressed">👉 On vous parle</span>' : '') + '</div>' +
      (similar
        ? '<div class="hint">Question similaire posée le ' + new Date(similar.date).toLocaleDateString('fr-FR') +
          ' — réponse donnée alors : « ' + escapeHtml(similar.answer.slice(0, 140)) + (similar.answer.length > 140 ? '…' : '') + ' »</div>'
        : '') +
      '<div class="a"><span class="spinner"></span>Génération en cours...</div>' +
      '<div class="controls item-actions hidden">' +
        '<button class="secondary small" data-act="copy">📋 Copier</button>' +
        '<button class="secondary small" data-act="retry">🔄 Relancer</button>' +
        '<button class="secondary small" data-act="reformulate">✏️ Reformuler</button>' +
      '</div>';
    const prevLatest = suggestionsEl.querySelector('.item.is-latest');
    if (prevLatest) prevLatest.classList.remove('is-latest');
    card.classList.add('is-latest');
    suggestionsEl.prepend(card);
    notifyNewSuggestion();
    showSouffleurToast(label, trigger, addressed, card);
    notifyDesktopIfHidden(label, trigger);
    feedPipHud(label, trigger, card);
    const answerEl = card.querySelector('.a');
    const actionsEl = card.querySelector('.item-actions');

    async function generate(extraInstruction) {
      answerEl.innerHTML = '<div class="a-short"><span class="spinner"></span></div>';
      actionsEl.classList.add('hidden');
      card.classList.remove('conf-high', 'conf-low');
      const shortElRef = answerEl.querySelector('.a-short');
      const context = (await fullAiContext(trigger)) + (extraContext ? ('\n\n' + extraContext) : '');
      const groqKey = groqKeyEl.value.trim();
      const geminiKey = geminiKeyEl.value.trim();
      const lang = detectReplyLanguage();
      const shortPrompt = buildShortPrompt(context, recentText, trigger, lang, meetingType) + (extraInstruction || '');
      let shortText = '';
      let started = false;
      try {
        await raceStreamWithRetry(groqKey, geminiKey, shortPrompt, GROQ_MODEL_FAST, (delta) => {
          if (!started) { started = true; shortElRef.textContent = ''; }
          shortText += delta;
          shortElRef.textContent = shortText;
        });
      } catch (e) {
        answerEl.textContent = 'Erreur lors de la génération : ' + e.message;
        actionsEl.classList.remove('hidden');
        return;
      }
      shortText = shortText.trim();
      if (!shortText) {
        answerEl.textContent = 'Aucune suggestion (renseigne une clé Groq ou Gemini).';
        actionsEl.classList.remove('hidden');
        return;
      }
      const uncertain = shortText.length < 20 || UNCERTAIN_RE.test(shortText);
      // Si le RAG a servi pour cette réponse (Daijour ou une discussion
      // Standard/Entretien indexée), les vraies sources utilisées sont
      // celles retrouvées par la recherche sémantique (lastRagSources) —
      // plus fiable que le recoupement par mots-clés, qui reste le filet
      // de secours sinon.
      const kbText = sourceKbText();
      const usingRagSources = ragIndex.length && lastRagSources.length;
      const sources = usingRagSources ? lastRagSources.slice() : (kbText ? relevantSectionTitles(kbText, trigger) : []);
      // Carte colorée selon le niveau de confiance : verte si on a trouvé
      // des sources dans la base ET que la réponse ne se dit pas elle-même
      // incertaine, orange sinon — un repère visuel instantané, avant même
      // de lire la réponse, sur la fiabilité de ce que dit le souffleur.
      card.classList.add((sources.length && !uncertain) ? 'conf-high' : 'conf-low');
      shortElRef.innerHTML = escapeHtml(shortText) + (uncertain ? ' <span class="badge warn">incertain</span>' : '') +
        (lastUsedProvider ? ' <span class="badge" title="Fournisseur IA qui a généré cette réponse">🤖 ' + escapeHtml(PROVIDER_LABELS[lastUsedProvider] || lastUsedProvider) + '</span>' : '');
      // Réunion en anglais : la réponse à dire reste en anglais (c'est la
      // langue de la réunion), mais on affiche en plus une traduction FR en
      // dessous pour vérifier qu'on a bien compris avant de la dire à l'oral.
      // Non bloquant : n'empêche pas d'afficher la suite pendant la traduction.
      if (lang === 'en') {
        const frLineEl = document.createElement('div');
        frLineEl.className = 'hint a-short-fr';
        frLineEl.style.marginTop = '4px';
        frLineEl.textContent = '🇫🇷 …';
        shortElRef.insertAdjacentElement('afterend', frLineEl);
        translateText(shortText).then((fr) => {
          frLineEl.textContent = fr && fr.trim() ? ('🇫🇷 ' + fr.trim()) : '';
          if (!fr || !fr.trim()) frLineEl.remove();
        }).catch(() => { frLineEl.remove(); });
      }
      if (meetingType === 'entretien') {
        const trapTip = await detectTrapTip(trigger, geminiKey);
        if (trapTip) {
          // Style "badge.warn" (fond + couleur d'alerte déjà utilisés ailleurs
          // dans l'app) plutôt qu'un simple .hint gris : c'est le signal le
          // plus critique de l'écran d'entretien, il doit se voir au premier
          // coup d'œil et pas se fondre avec les autres textes d'aide.
          answerEl.insertAdjacentHTML('beforeend',
            '<div style="margin-top:6px;padding:6px 10px;border-radius:8px;background:var(--badge-warn-bg);color:var(--warn);font-size:13px;">' +
            '<strong>⚠️ Question piège</strong> — ' + escapeHtml(trapTip) + '</div>');
        }
      }

      // Réponse détaillée affichée directement, sans clic : l'utilisateur
      // veut tout de suite une réponse complète pendant l'entretien, pas une
      // version courte qu'il faudrait développer manuellement. Le bouton ne
      // sert plus qu'à réduire/ré-ouvrir une fois que le détail est chargé.
      let longLoaded = false;
      answerEl.insertAdjacentHTML('beforeend',
        '<div class="a-long"></div>' +
        '<button class="secondary small" data-act="toggle-detail" type="button" style="margin-top:6px;">Réduire les détails</button>' +
        (sources.length
          ? '<div class="sources-row">' + sources.map((s, i) => '<button class="secondary small source-chip" type="button" data-src-i="' + i + '">📄 ' + escapeHtml(s) + '</button>').join('') + '</div>' +
            '<div class="source-text hidden"></div>'
          : ''));
      const toggleBtn = answerEl.querySelector('[data-act="toggle-detail"]');
      const longEl = answerEl.querySelector('.a-long');
      async function loadLongAnswer() {
        longLoaded = true;
        longEl.innerHTML = '<span class="spinner"></span>';
        const longPrompt = buildLongPrompt(context, recentText, trigger, shortText, lang, meetingType);
        let acc = '';
        let longStarted = false;
        try {
          await raceStreamWithRetry(groqKey, geminiKey, longPrompt, GROQ_MODEL_DETAIL, (delta) => {
            if (!longStarted) { longStarted = true; longEl.textContent = ''; }
            acc += delta;
            longEl.textContent = acc;
          });
          if (!acc.trim()) {
            longEl.textContent = '(pas de détail supplémentaire)';
          } else if (lang === 'en') {
            // Même principe que pour la réponse courte : le détail reste en
            // anglais (langue de la réunion), avec sa traduction FR dessous.
            const frLongEl = document.createElement('div');
            frLongEl.className = 'hint a-long-fr';
            frLongEl.style.marginTop = '4px';
            frLongEl.textContent = '🇫🇷 …';
            // À l'intérieur de longEl (pas juste après) pour qu'elle se
            // cache/réaffiche avec lui via "Réduire/Voir les détails".
            longEl.appendChild(frLongEl);
            translateText(acc.trim()).then((fr) => {
              frLongEl.textContent = fr && fr.trim() ? ('🇫🇷 ' + fr.trim()) : '';
              if (!fr || !fr.trim()) frLongEl.remove();
            }).catch(() => { frLongEl.remove(); });
          }
        } catch (e) {
          longEl.textContent = 'Erreur : ' + e.message;
        }
      }
      toggleBtn.addEventListener('click', () => {
        const nowHidden = longEl.classList.toggle('hidden');
        toggleBtn.textContent = nowHidden ? 'Voir les détails' : 'Réduire les détails';
        if (!nowHidden && !longLoaded) loadLongAnswer();
      });
      loadLongAnswer();
      if (sources.length) {
        const sourceTextEl = answerEl.querySelector('.source-text');
        answerEl.querySelectorAll('.source-chip').forEach((btn, i) => {
          btn.addEventListener('click', () => {
            const title = sources[i];
            if (sourceTextEl.dataset.open === title) {
              sourceTextEl.classList.add('hidden');
              sourceTextEl.dataset.open = '';
              return;
            }
            const ragChunk = usingRagSources ? ragIndex.find((c) => c.title === title && (c.scope || 'daijour') === lastRagScope) : null;
            sourceTextEl.textContent = (ragChunk ? ragChunk.text : sectionFullText(kbText, title)) || 'Source introuvable.';
            sourceTextEl.classList.remove('hidden');
            sourceTextEl.dataset.open = title;
          });
        });
      }
      pushQaHistory(trigger, shortText, geminiKey);
      meetingQaLog.push({ trigger, answer: shortText, date: new Date().toISOString() });
      actionsEl.classList.remove('hidden');
    }

    card.querySelector('[data-act="copy"]').addEventListener('click', async () => {
      const shortEl = answerEl.querySelector('.a-short');
      const longEl = answerEl.querySelector('.a-long');
      const text = shortEl ? (shortEl.textContent + (longEl ? '\n\n' + longEl.textContent : '')) : answerEl.textContent;
      try { await navigator.clipboard.writeText(text); } catch (e) {}
    });
    card.querySelector('[data-act="retry"]').addEventListener('click', () => generate());
    card.querySelector('[data-act="reformulate"]').addEventListener('click', () =>
      generate('\n\nReformule différemment ta réponse précédente, toujours courte et concrète.'));

    await generate();
  }

  // Détecte si la réunion se déroule plutôt en français ou en anglais, pour
  // que le souffleur réponde dans la bonne langue. Si une langue a été
  // forcée (réglage "Langue de la réunion"), on s'y tient ; sinon on compte
  // des mots-outils fréquents dans la transcription récente.
  const FR_STOPWORDS = /\b(le|la|les|de|des|et|est|une|un|dans|pour|avec|que|qui|pas|vous|nous|je|tu|il|elle|ça|donc|mais|alors|aussi|être|avoir)\b/gi;
  const EN_STOPWORDS = /\b(the|is|and|of|to|in|for|with|that|you|we|are|this|was|have|be|on|it|not|but|so|will|would)\b/gi;
  function detectReplyLanguage() {
    if (meetingLanguage === 'fr') return 'fr';
    if (meetingLanguage === 'en') return 'en';
    const sample = recentText.slice(-800);
    const frCount = (sample.match(FR_STOPWORDS) || []).length;
    const enCount = (sample.match(EN_STOPWORDS) || []).length;
    return enCount > frCount ? 'en' : 'fr';
  }

  // Daijour : réunion de travail interne, factuelle — mieux vaut dire
  // "je ne sais pas" que raconter n'importe quoi avec assurance.
  // Standard : il ne faut JAMAIS laisser l'utilisateur silencieux/bloqué —
  // s'il n'y a rien de solide dans le contexte, autant proposer une réponse
  // plausible et utile en extrapolant, plutôt que de se dérober.
  // Entretien : même logique que Standard (jamais silencieux), mais la base
  // de vérité à privilégier est le CV + la fiche de poste.
  function groundingInstruction(meetingKind) {
    if (meetingKind === 'standard') {
      return '- Même si l\'information exacte n\'est pas dans ce qui précède, propose quand même une réponse plausible et utile (quitte à extrapoler intelligemment à partir du contexte) : il ne doit JAMAIS rester silencieux ou bloqué faute de réponse.\n';
    }
    if (meetingKind === 'entretien') {
      return '- Base-toi EN PRIORITÉ sur le CV et la fiche de poste fournis pour rendre la réponse personnelle et crédible (expériences, compétences, projets réels). S\'il manque un détail précis, extrapole intelligemment à partir du profil plutôt que de rester silencieux : en entretien, il ne doit JAMAIS rester bloqué sans réponse.\n' +
        '- Si des "points à mettre en avant" figurent dans le contexte et sont pertinents pour cette question précise, glisse-les naturellement dans la réponse, sans forcer ni les citer tous à chaque fois.\n';
    }
    return '- Si l\'information nécessaire n\'est PAS dans ce qui précède, dis-le clairement ("je ne sais pas" / "je vérifie et je reviens vers vous") plutôt que d\'inventer une réponse qui a l\'air sûre d\'elle.\n';
  }

  // Détecte une question comportementale ("parlez-moi d'une fois où...")
  // pour structurer la réponse au format STAR en entretien, plutôt qu'en
  // texte libre — c'est le format attendu par les recruteurs pour ce type
  // de question, et celui que suivent les copilotes d'entretien concurrents.
  const BEHAVIORAL_RE = /\b(parlez-moi d'une fois|racontez-moi une fois|donnez-moi un exemple|un exemple o[uù]|d[ée]crivez une situation|comment avez-vous g[ée]r[ée]|comment as-tu g[ée]r[ée]|tell me about a time|give me an example|describe a situation|how did you handle)\b/i;
  function isBehavioralQuestion(text) {
    return BEHAVIORAL_RE.test(text);
  }

  // Détection de questions "pièges" classiques en entretien, avec un
  // conseil de formulation statique (pas d'appel IA en plus — juste une
  // table de correspondance) affiché en plus de la réponse générée.
  // "example" : formulation canonique du piège, utilisée UNIQUEMENT comme
  // ancre sémantique (voir detectTrapTip ci-dessous) quand la regex ne
  // matche pas une reformulation différente du recruteur — jamais affichée.
  const TRAP_QUESTIONS = [
    { re: /plus grand(e)? (d[ée]faut|faiblesse)|biggest weakness/i, tip: 'Reste honnête mais tourne-la vers une amélioration déjà en cours ("je travaillais sur X, j\'ai mis en place Y pour progresser").', example: 'Quel est votre plus grand défaut ?' },
    { re: /pourquoi (devrions-nous|devrais-je|on devrait) vous (embaucher|recruter)|why should we hire you/i, tip: 'Relie 2-3 points précis du CV aux besoins de la fiche de poste, évite les généralités.', example: 'Pourquoi devrions-nous vous embaucher plutôt qu\'un autre candidat ?' },
    { re: /pourquoi (avez-vous|as-tu) quitt[ée]|why did you leave/i, tip: 'Reste factuel et positif sur l\'ancien poste, pas de critique de l\'ex-employeur.', example: 'Pourquoi avez-vous quitté votre précédent poste ?' },
    { re: /o[uù] (vous |te )?voyez-vous dans \d+ ans|where do you see yourself/i, tip: 'Montre une progression cohérente avec CE poste précis, pas un projet totalement différent.', example: 'Où vous voyez-vous dans cinq ans ?' },
    { re: /pr[ée]tentions? salariale|salaire souhait|expected salary|salary expectations/i, tip: 'Donne une fourchette réaliste, sans te braquer, en laissant la porte ouverte à la négociation.', example: 'Quelles sont vos prétentions salariales ?' },
    { re: /parlez-moi d'un [ée]chec|tell me about a failure|describe a failure/i, tip: 'Choisis un vrai échec mais mets l\'accent sur ce que tu as appris et changé depuis.', example: 'Parlez-moi d\'un échec que vous avez vécu professionnellement.' },
    { re: /pourquoi (ce trou|ce gap|cette p[ée]riode) (dans votre|dans ton) (cv|parcours)|gap in your (cv|resume)/i, tip: 'Explique brièvement et factuellement, puis enchaîne vite sur ce que ça t\'a apporté.', example: 'Pourquoi y a-t-il un trou dans votre CV ?' },
  ];
  // Vecteurs des 7 exemples canoniques, calculés une seule fois par session
  // (un seul appel batch, comme pour l'index RAG) — pas persistés en
  // localStorage, juste gardés en mémoire pour la durée de l'onglet.
  let trapVectorsPromise = null;
  function getTrapVectors(geminiKey) {
    if (!trapVectorsPromise) {
      trapVectorsPromise = ragEmbedBatch(geminiKey, TRAP_QUESTIONS.map((t) => t.example), 'RETRIEVAL_DOCUMENT')
        .then((vectors) => TRAP_QUESTIONS.map((t, i) => ({ tip: t.tip, vector: vectors[i] || null })))
        .catch((e) => { trapVectorsPromise = null; throw e; }); // échec : laisser une prochaine tentative réessayer plutôt que rester bloqué sur une promesse cassée
    }
    return trapVectorsPromise;
  }
  const TRAP_SEMANTIC_MIN_SCORE = 0.78;
  // Repli en cascade : 1) regex exacte (gratuite, instantanée, marche sans
  // clé) ; 2) sinon, avec une clé Gemini, similarité sémantique contre les 7
  // exemples canoniques (même mécanisme que le RAG) pour attraper une
  // reformulation du recruteur qu'aucune regex ne couvre ; 3) sinon, aucun
  // piège détecté — jamais d'erreur bloquante pour l'utilisateur.
  async function detectTrapTip(text, geminiKey) {
    const regexHit = TRAP_QUESTIONS.find((t) => t.re.test(text));
    if (regexHit) return regexHit.tip; // match exact : pas besoin d'appeler l'API pour ça
    if (!geminiKey) return null;
    try {
      const qVec = await ragEmbedOne(geminiKey, text.slice(0, 2000), 'RETRIEVAL_QUERY');
      if (!qVec) return null;
      const vectors = await getTrapVectors(geminiKey);
      let best = null, bestScore = 0;
      vectors.forEach(({ tip, vector }) => {
        if (!vector) return;
        const score = cosineSim(qVec, vector);
        if (score > bestScore) { bestScore = score; best = tip; }
      });
      return bestScore >= TRAP_SEMANTIC_MIN_SCORE ? best : null;
    } catch (e) {
      return null; // panne réseau/quota : pas de piège détecté plutôt que de bloquer l'affichage de la réponse
    }
  }

  // Prompt pour la réponse COURTE, streamée en direct par le modèle le plus
  // rapide (course Groq/Gemini) : la seule chose à dire à l'oral tout de
  // suite. Séparé du prompt "détail" pour ne générer la version longue que
  // si l'utilisateur la demande (clic "Voir plus de détails"), et pour
  // pouvoir streamer un texte simple sans séparateur à parser.
  function buildShortPrompt(context, recent, question, replyLang, meetingKind) {
    const lang = replyLang || 'fr';
    const langInstruction = lang === 'en'
      ? 'The meeting is in English: reply entirely in English.\n'
      : 'Réponds entièrement en français.\n';
    // En entretien, une question comportementale ("parlez-moi d'une fois
    // où...") attend une réponse structurée en STAR (Situation / Tâche /
    // Action / Résultat), même condensée — c'est le format attendu par les
    // recruteurs, pas un texte libre.
    const starInstruction = (meetingKind === 'entretien' && isBehavioralQuestion(question))
      ? '- Question comportementale : structure la réponse en enchaînant naturellement Situation (contexte en une courte phrase) → Tâche (l\'objectif) → Action (ce que j\'ai fait concrètement) → Résultat (l\'impact, si possible chiffré). Pas de titres "Situation:"/"Tâche:" affichés, juste l\'enchaînement.\n'
      : '';
    return 'Tu es le souffleur de Mohamed Ayadi, qui est en réunion en direct et a besoin d\'une réponse IMMÉDIATE à dire à l\'oral tout de suite.\n' +
      langInstruction +
      (context ? ('Base de connaissances et notes de préparation (appuie-toi EN PRIORITÉ dessus — faits, chiffres, dates, noms) :\n' + context + '\n\n') : '') +
      'Extrait récent de la discussion (pour comprendre le contexte immédiat) :\n' + recent + '\n\n' +
      'Ce qui vient d\'être dit, à traiter : ' + question + '\n\n' +
      'Consignes :\n' +
      groundingInstruction(meetingKind) +
      starInstruction +
      '- Reste collé à ce qui vient d\'être dit ("Ce qui vient d\'être dit") : ne réponds pas à une autre question que celle-là.\n' +
      '- Pas de markdown, pas d\'introduction, à la première personne.\n' +
      '- UNE SEULE réponse courte (1-2 phrases max, 3-4 si format STAR), concrète, que l\'utilisateur peut dire telle quelle. Rien d\'autre, pas de deuxième partie.';
  }

  // Prompt pour la version DÉTAILLÉE, chargée paresseusement (seulement si
  // l'utilisateur clique "Voir plus de détails"), par le modèle le plus fin.
  function buildLongPrompt(context, recent, question, shortAnswer, replyLang, meetingKind) {
    const lang = replyLang || 'fr';
    const langInstruction = lang === 'en'
      ? 'Reply entirely in English.\n'
      : 'Réponds entièrement en français.\n';
    const starInstruction = (meetingKind === 'entretien' && isBehavioralQuestion(question))
      ? '- Question comportementale : développe chaque étape du format STAR (Situation, Tâche, Action, Résultat) avec plus de détails concrets, toujours sans afficher les titres.\n'
      : '';
    return 'Tu viens de souffler cette réponse courte à Mohamed Ayadi, en réunion en direct : "' + shortAnswer + '"\n' +
      langInstruction +
      (context ? ('Base de connaissances et notes de préparation :\n' + context + '\n\n') : '') +
      'Ce qui vient d\'être dit : ' + question + '\n\n' +
      'Développe maintenant une version plus détaillée (4-6 phrases), avec plus de contexte/nuances, cohérente avec la réponse courte ci-dessus (ne te contredis pas).\n' +
      groundingInstruction(meetingKind) +
      starInstruction +
      '- Pas de markdown, pas d\'introduction, à la première personne.';
  }

  // ---------------- "Points abordés" / "Questions à poser" (résumé en direct) ----------------
  function maybeUpdateMeetingPulse() {
    if (souffleurPaused) return;
    const newLines = finalizedLines.length - lastPulseLineCount;
    if (newLines < PULSE_MIN_NEW_LINES) return;
    if (Date.now() - lastPulseAt < PULSE_MIN_INTERVAL_MS) return;
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    if (!groqKey && !geminiKey) return; // pas de clé IA configurée : on ne tente rien
    lastPulseAt = Date.now();
    lastPulseLineCount = finalizedLines.length;
    updateMeetingPulse(groqKey, geminiKey);
  }
  // Un seul appel IA par "pulse" (pas de coût supplémentaire) qui renvoie
  // maintenant 7 sections au lieu de 3 : les 3 historiques (points abordés /
  // questions à poser / coaching) + 4 nouvelles (questions restées sans
  // réponse, chiffres/infos pertinentes, rappel du contexte précédent,
  // prochaine étape suggérée).
  const PULSE_SEP = '---QUESTIONS---';
  const PULSE_COACH_SEP = '---COACHING---';
  const PULSE_UNANSWERED_SEP = '---UNANSWERED---';
  const PULSE_FACTS_SEP = '---FACTS---';
  const PULSE_CALLBACK_SEP = '---CALLBACK---';
  const PULSE_NEXTSTEP_SEP = '---NEXTSTEP---';
  // Décisions (29/12/2026) : nouveau signal demandé pour le KPI "Décisions"
  // du tableau de bord (voir maquette). Ajoutée en 8e partie (après
  // NEXTSTEP) plutôt qu'insérée au milieu, pour ne pas décaler les 6
  // séparateurs existants et casser un parsing qui marche déjà.
  const PULSE_DECISIONS_SEP = '---DECISIONS---';
  function buildPulsePrompt(context, transcript, lang) {
    const langInstruction = lang === 'en'
      ? 'Reply in English.\n'
      : 'Réponds en français.\n';
    return 'Tu observes une réunion en direct et tu aides la personne qui te lit à suivre la discussion et à y contribuer.\n' +
      langInstruction +
      (context ? ('Contexte disponible (historique des réunions précédentes, notes de préparation, bases de connaissance) :\n' + context + '\n\n') : '') +
      'Transcription de la réunion depuis le début :\n' + transcript + '\n\n' +
      'Réponds en HUIT parties, séparées EXACTEMENT par les lignes "' + PULSE_SEP + '", "' + PULSE_COACH_SEP + '", "' +
      PULSE_UNANSWERED_SEP + '", "' + PULSE_FACTS_SEP + '", "' + PULSE_CALLBACK_SEP + '", "' + PULSE_NEXTSTEP_SEP +
      '" puis "' + PULSE_DECISIONS_SEP + '" :\n' +
      '1) 3 à 5 points abordés jusqu\'ici, en puces courtes (quelques mots chacune, pas de phrases longues).\n' +
      '2) Après le premier séparateur, 2 à 3 questions pertinentes que l\'utilisateur pourrait poser maintenant pour faire avancer la discussion, en puces courtes.\n' +
      '3) Après le second séparateur, UN seul conseil de coaching court (1 phrase) sur la façon dont se déroule la réunion pour l\'utilisateur (ex : équilibre de parole, ton, rythme, point resté sans réponse) — rien si tout va bien.\n' +
      '4) Après le troisième séparateur, les questions posées par n\'importe qui pendant la réunion et restées SANS réponse claire jusqu\'ici, en puces courtes — rien si aucune ou si doute.\n' +
      '5) Après le quatrième séparateur, les chiffres/dates/montants précis mentionnés, chacun suivi d\'une courte info pertinente sur ce dont il s\'agit, en puces courtes — rien si aucun chiffre notable.\n' +
      '6) Après le cinquième séparateur, UNIQUEMENT si le contexte fourni ci-dessus (historique des réunions précédentes) contient quelque chose de directement utile à rappeler MAINTENANT par rapport à ce qui vient de se dire, un rappel bref (1-2 phrases) de ce qui avait déjà été dit/décidé avant sur ce point précis — sinon laisse cette partie complètement vide.\n' +
      '7) Après le sixième séparateur, UNE seule suggestion concrète et actionnable de prochaine étape à dire/faire maintenant dans la réunion (1 phrase) — rien si c\'est prématuré ou pas assez de matière.\n' +
      '8) Après le septième séparateur, les DÉCISIONS explicitement actées/tranchées pendant la réunion (pas de simples idées ou pistes évoquées), en puces courtes (sujet de la décision en quelques mots) — rien si aucune décision claire n\'a été prise jusqu\'ici.';
  }
  async function updateMeetingPulse(groqKey, geminiKey) {
    const transcript = finalizedLines.map((l) => l.text).join(' ').slice(-6000);
    // Pas de "question" unique ici : on utilise la fin de la transcription
    // (ce qui se dit en ce moment) comme requête pour la recherche RAG.
    const context = await fullAiContext(transcript.slice(-1500));
    const prompt = buildPulsePrompt(context, transcript, detectReplyLanguage());
    try {
      const answer = await askAI(groqKey, geminiKey, prompt);
      if (answer) renderMeetingPulse(answer);
    } catch (e) {
      // Échec silencieux : on garde l'ancien résumé affiché plutôt que d'écraser avec une erreur.
    }
  }
  // "Les 5 dernières minutes" : rappel brut (sans IA, donc gratuit et
  // instantané) de ce qui vient de se dire, pour quelqu'un qui rejoint la
  // réunion en retard ou qui décroche un instant — complète le résumé
  // global (meetingPulse), qui lui couvre toute la réunion depuis le début.
  const RECENT_FEED_WINDOW_SEC = 300;
  function renderRecentFeed() {
    if (!recentFeedEl) return;
    if (!recordingStartedAt || !finalizedLines.length) {
      recentFeedDetailsEl.classList.add('hidden');
      return;
    }
    const elapsedSec = (Date.now() - recordingStartedAt) / 1000;
    const recent = finalizedLines.filter((l) => l.tSec != null && elapsedSec - l.tSec <= RECENT_FEED_WINDOW_SEC);
    if (!recent.length) {
      recentFeedDetailsEl.classList.add('hidden');
      return;
    }
    recentFeedDetailsEl.classList.remove('hidden');
    recentFeedEl.innerHTML = recent
      .map((l) => '<div>' + escapeHtml(labelFor(l.speakerKey)) + ' : ' + escapeHtml(l.text) + '</div>')
      .join('');
  }
  // Découpe la réponse en 7 morceaux dans l'ordre des séparateurs attendus
  // (chaîne vide si un séparateur manque — réponse IA imparfaite, on affiche
  // juste ce qu'on a au lieu de planter).
  function splitPulseAnswer(answer) {
    const seps = [PULSE_SEP, PULSE_COACH_SEP, PULSE_UNANSWERED_SEP, PULSE_FACTS_SEP, PULSE_CALLBACK_SEP, PULSE_NEXTSTEP_SEP, PULSE_DECISIONS_SEP];
    const parts = [];
    let rest = answer;
    seps.forEach((sep) => {
      const idx = rest.indexOf(sep);
      if (idx === -1) {
        parts.push(rest.trim());
        rest = '';
      } else {
        parts.push(rest.slice(0, idx).trim());
        rest = rest.slice(idx + sep.length);
      }
    });
    parts.push(rest.trim());
    return parts; // [topics, questions, coach, unanswered, facts, callback, nextStep, decisions]
  }
  function renderMeetingPulse(answer) {
    const [topicsText, questionsText, coachText, unansweredText, factsText, callbackText, nextStepText, decisionsText] = splitPulseAnswer(answer);
    const toBullets = (t) => t.split('\n').map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim()).filter(Boolean);
    const topics = toBullets(topicsText);
    const questions = toBullets(questionsText);
    const unanswered = toBullets(unansweredText);
    const facts = toBullets(factsText);
    const decisions = toBullets(decisionsText);
    const block = (title, bullets) => bullets.length
      ? '<div class="pulse-title" style="margin-top:6px;">' + title + '</div><ul class="pulse-list">' +
        bullets.map((b) => '<li>' + escapeHtml(b) + '</li>').join('') + '</ul>'
      : '';
    const textBlock = (title, text) => text
      ? '<div class="pulse-title" style="margin-top:6px;">' + title + '</div><div class="hint" style="margin:0;">' + escapeHtml(text) + '</div>'
      : '';
    meetingPulseEl.innerHTML =
      '<div class="pulse-title">📝 Points abordés</div>' +
      (topics.length
        ? '<ul class="pulse-list">' + topics.map((t) => '<li>' + escapeHtml(t) + '</li>').join('') + '</ul>'
        : '<div class="hint" style="margin-bottom:6px;">Rien à résumer pour l\'instant.</div>') +
      block('❓ Questions à poser', questions) +
      textBlock('🧭 Coaching', coachText) +
      block('🕳️ Questions restées sans réponse', unanswered) +
      block('🔢 Chiffres &amp; infos clés', facts) +
      block('⚖️ Décisions actées', decisions) +
      textBlock('⏮️ Rappel du contexte précédent', callbackText) +
      textBlock('➡️ Prochaine étape suggérée', nextStepText);
    updateLiveDashboardFromPulse(topics, unanswered, facts, questions, coachText, nextStepText, decisions);
  }

  // ---------------- Tableau de bord vivant ----------------
  // Alimenté uniquement par des données réelles : les compteurs et la frise
  // viennent du "pulse" IA (déjà calculé pour le panneau Souffleur, donc pas
  // de coût supplémentaire), le rythme et l'équilibre de parole viennent de
  // finalizedLines. Rien n'est simulé ni inventé.
  function bumpDashMetric(el, value) {
    if (!el) return;
    el.textContent = value;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }
  function resetLiveDashboard() {
    dashTimelineEvents = [];
    dashPrevUnanswered = [];
    dashPrevFacts = [];
    dashPrevNextStep = '';
    dashLinkedDiscCheckedIdx = 0;
    dashAlertedLinkedDiscussions = new Set();
    [dashMPointsEl, dashMUnansweredEl, dashMFactsEl, dashMQuestionsEl, dashMDecisionsEl, dashMParticipantsEl].forEach((el) => { if (el) el.textContent = '0'; });
    if (dashMDurationEl) dashMDurationEl.textContent = '0 min';
    if (dashRhythmBarEl) dashRhythmBarEl.style.width = '0%';
    if (dashRhythmLabelEl) dashRhythmLabelEl.textContent = 'Posé';
    if (dashRhythmBarEl2) dashRhythmBarEl2.style.width = '0%';
    if (dashRhythmLabelEl2) dashRhythmLabelEl2.textContent = 'Posé';
    if (dashAmbianceEmojiEl) dashAmbianceEmojiEl.textContent = '🙂';
    if (dashAmbianceLabelEl) dashAmbianceLabelEl.textContent = 'Calme';
    if (dashSpeakerBarsEl) dashSpeakerBarsEl.innerHTML = '';
    if (dashSpeakerDonutEl) dashSpeakerDonutEl.style.background = '';
    if (dashSpeakerBarsEl2) dashSpeakerBarsEl2.innerHTML = '';
    if (dashSpeakerDonutEl2) dashSpeakerDonutEl2.style.background = '';
    if (dashTimelineEl) dashTimelineEl.querySelectorAll('.dash-timeline-dot').forEach((d) => d.remove());
    if (dashTimelineDetailEl) dashTimelineDetailEl.textContent = "Pas encore d'évènement détecté.";
    if (dashTimelineListEl) dashTimelineListEl.innerHTML = '';
    if (dashAlertsEl) dashAlertsEl.innerHTML = '<div class="hint">Rien à signaler pour l\'instant.</div>';
  }
  // linkTopic (optionnel) : nom d'une AUTRE discussion — rend l'alerte
  // cliquable pour sauter directement sur son historique filtré, au lieu de
  // juste la mentionner en passant.
  function pushDashAlert(text, cls, linkTopic) {
    if (!dashAlertsEl) return;
    const empty = dashAlertsEl.querySelector('.hint');
    if (empty) empty.remove();
    const item = document.createElement('div');
    item.className = 'dash-alert-item' + (cls ? ' ' + cls : '') + (linkTopic ? ' linked' : '');
    item.textContent = text;
    if (linkTopic) {
      item.title = 'Ouvrir l\'historique de « ' + linkTopic + ' »';
      item.addEventListener('click', () => {
        tabHistoryBtn.click();
        setTimeout(() => {
          historyFilterDiscussionEl.value = linkTopic;
          renderHistory();
        }, 0);
      });
    }
    dashAlertsEl.appendChild(item);
    while (dashAlertsEl.children.length > 8) dashAlertsEl.removeChild(dashAlertsEl.firstChild);
  }
  // Repère qu'une AUTRE discussion/sujet connu (pas celle en cours) a été
  // évoqué en passant pendant la réunion — ex. on parle d'un autre client/
  // projet au détour d'une phrase — et propose un lien rapide vers son
  // historique plutôt que d'avoir à le rechercher soi-même plus tard.
  let dashLinkedDiscCheckedIdx = 0;
  let dashAlertedLinkedDiscussions = new Set();
  function checkLinkedDiscussionMentions() {
    if (!finalizedLines.length || dashLinkedDiscCheckedIdx >= finalizedLines.length) return;
    const currentTopic = (topicInput && topicInput.value || '').trim().toLowerCase();
    const names = new Set();
    allDaijourDiscussions().forEach((d) => { if (d.name) names.add(d.name); });
    standardDiscussions.forEach((d) => { if (d.name) names.add(d.name); });
    const newLines = finalizedLines.slice(dashLinkedDiscCheckedIdx);
    dashLinkedDiscCheckedIdx = finalizedLines.length;
    if (!names.size || !newLines.length) return;
    const text = newLines.map((l) => l.text || '').join(' ').toLowerCase();
    names.forEach((name) => {
      const nameLower = name.trim().toLowerCase();
      if (!nameLower || nameLower === currentTopic || dashAlertedLinkedDiscussions.has(nameLower)) return;
      const escaped = nameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('(^|[^a-zà-ö0-9])' + escaped + '([^a-zà-ö0-9]|$)', 'i');
      if (re.test(text)) {
        dashAlertedLinkedDiscussions.add(nameLower);
        pushDashAlert('🔗 Discussion liée mentionnée : ' + name, '', name);
      }
    });
  }
  function pushDashTimelineEvent(label, detail, type) {
    if (!dashTimelineEl || !recordingStartedAt) return;
    const tSec = Math.max(0, Math.round((Date.now() - recordingStartedAt) / 1000));
    dashTimelineEvents.push({ tSec, label, detail, type });
    if (dashTimelineEvents.length > 20) dashTimelineEvents.shift();
    renderDashTimeline();
  }
  function renderDashTimeline() {
    if (dashTimelineEl) {
      dashTimelineEl.querySelectorAll('.dash-timeline-dot').forEach((d) => d.remove());
      if (dashTimelineEvents.length) {
        const maxT = Math.max(1, dashTimelineEvents[dashTimelineEvents.length - 1].tSec);
        dashTimelineEvents.forEach((ev) => {
          const dot = document.createElement('div');
          dot.className = 'dash-timeline-dot' + (ev.type ? ' ' + ev.type : '');
          const pct = Math.min(96, Math.max(4, (ev.tSec / maxT) * 100));
          dot.style.left = pct + '%';
          dot.title = ev.label;
          dot.addEventListener('click', () => {
            dashTimelineDetailEl.textContent = formatClock(ev.tSec * 1000) + ' — ' + ev.detail;
          });
          dashTimelineEl.appendChild(dot);
        });
      }
    }
    // Rendu additionnel (29/12/2026) : la même liste dashTimelineEvents,
    // en liste verticale chronologique (le plus récent en haut), façon
    // "Chronologie des événements" de la maquette — rien de recalculé.
    if (dashTimelineListEl) {
      if (!dashTimelineEvents.length) {
        dashTimelineListEl.innerHTML = '';
      } else {
        dashTimelineListEl.innerHTML = dashTimelineEvents.slice().reverse().map((ev) =>
          '<div class="dash-timeline-item' + (ev.type ? ' ' + ev.type : '') + '">' +
          '<span class="dash-timeline-item-dot"></span>' +
          '<span class="dash-timeline-item-t">' + formatClock(ev.tSec * 1000) + '</span>' +
          '<span>' + escapeHtml(ev.label) + '</span>' +
          '</div>'
        ).join('');
      }
    }
  }
  function updateLiveDashboardFromPulse(topics, unanswered, facts, questions, coachText, nextStepText, decisions) {
    bumpDashMetric(dashMPointsEl, topics.length);
    bumpDashMetric(dashMUnansweredEl, unanswered.length);
    bumpDashMetric(dashMFactsEl, facts.length);
    bumpDashMetric(dashMQuestionsEl, questions.length);
    // "Décisions" ne décroît jamais au fil des pulses : chaque pulse ne
    // revoit que la fin de la transcription, donc une décision annoncée
    // tôt peut ne plus apparaître dans une réponse ultérieure. On garde le
    // décompte le plus haut vu jusqu'ici plutôt que la valeur brute du
    // dernier pulse (qui ferait "redescendre" le chiffre à l'écran).
    if (dashMDecisionsEl && decisions) {
      const seenMax = Math.max(parseInt(dashMDecisionsEl.textContent, 10) || 0, decisions.length);
      bumpDashMetric(dashMDecisionsEl, seenMax);
    }
    // Baromètre d'ambiance : reflète directement le conseil de coaching de
    // l'IA (seul signal qu'on a sur "comment ça se passe") — pas de
    // sentiment inventé.
    if (coachText) {
      dashAmbianceEmojiEl.textContent = '🤔';
      dashAmbianceLabelEl.textContent = coachText;
    } else {
      dashAmbianceEmojiEl.textContent = '🙂';
      dashAmbianceLabelEl.textContent = 'Ça avance bien';
    }
    // Alertes : uniquement ce qui est NOUVEAU depuis le pulse précédent,
    // pour ne pas répéter les mêmes éléments à chaque mise à jour.
    unanswered.filter((u) => !dashPrevUnanswered.includes(u)).forEach((u) => {
      pushDashAlert('🕳️ Sans réponse : ' + u, 'warn');
      const past = findPastMentionInSameDiscussion(u);
      if (past) {
        const d = new Date(past.date).toLocaleDateString('fr-FR');
        pushDashAlert('🔁 Déjà abordé le ' + d + ', toujours sans réponse : ' + u, 'warn');
        pushDashTimelineEvent('🔁 Sujet récurrent', u + ' — déjà vu le ' + d + ', non résolu', 'warn');
      }
    });
    facts.filter((f) => !dashPrevFacts.includes(f)).forEach((f) => pushDashAlert('🔢 ' + f, 'fact'));
    if (nextStepText && nextStepText !== dashPrevNextStep) pushDashAlert('➡️ ' + nextStepText, '');
    // Frise : un repère par pulse, avec le point le plus parlant du moment
    // (prochaine étape sinon le premier point abordé) comme détail cliquable.
    const label = topics[0] || 'Mise à jour';
    const detail = nextStepText || (topics[0] ? topics.join(' · ') : "Rien de notable pour l'instant.");
    const type = unanswered.length ? 'warn' : (facts.length ? 'fact' : '');
    pushDashTimelineEvent(label, detail, type);
    dashPrevUnanswered = unanswered;
    dashPrevFacts = facts;
    dashPrevNextStep = nextStepText;
  }
  function updateDashLiveStats() {
    if (!recordingStartedAt || !finalizedLines.length) return;
    // Rythme : nombre de lignes finalisées dans les 60 dernières secondes.
    const elapsedSec = (Date.now() - recordingStartedAt) / 1000;
    const recentCount = finalizedLines.filter((l) => l.tSec != null && elapsedSec - l.tSec <= 60).length;
    const pct = Math.min(100, Math.round((recentCount / 14) * 100));
    const label = pct < 25 ? 'Posé' : pct < 65 ? 'Soutenu' : 'Intense';
    if (dashRhythmBarEl) dashRhythmBarEl.style.width = pct + '%';
    if (dashRhythmLabelEl) dashRhythmLabelEl.textContent = label;
    // Onglet Analytics (29/12/2026) : mêmes éléments rythme/équilibre de
    // parole, dupliqués (2e jeu d'IDs, "...2") pour être montrés aussi dans
    // l'onglet Analytics — mis à jour EN PARALLÈLE avec les mêmes valeurs
    // calculées ci-dessus, aucune 2e source de données.
    if (dashRhythmBarEl2) dashRhythmBarEl2.style.width = pct + '%';
    if (dashRhythmLabelEl2) dashRhythmLabelEl2.textContent = label;
    // Équilibre de parole : proportion de mots par intervenant.
    const words = {};
    let total = 0;
    finalizedLines.forEach((l) => {
      const n = (l.text || '').split(/\s+/).filter(Boolean).length;
      words[l.speakerKey] = (words[l.speakerKey] || 0) + n;
      total += n;
    });
    const colors = ['var(--accent)', 'var(--accent-2)', 'var(--tr-color)', '#f5a524', '#22c55e'];
    const keys = Object.keys(words).sort((a, b) => words[b] - words[a]);
    // Un seul calcul, rendu vers 1 ou 2 cibles DOM (Dashboard, et Analytics
    // si présent) — factorisé pour ne pas dupliquer la logique de rendu.
    function fillSpeakerViz(barsEl, donutEl) {
      if (barsEl && total > 0) {
        barsEl.innerHTML = '';
        keys.forEach((key, i) => {
          const bar = document.createElement('div');
          bar.style.width = Math.max(2, Math.round((words[key] / total) * 100)) + '%';
          bar.style.background = colors[i % colors.length];
          bar.title = labelFor(key) + ' — ' + Math.round((words[key] / total) * 100) + '%';
          barsEl.appendChild(bar);
        });
      }
      if (donutEl && total > 0) {
        let acc = 0;
        const stops = keys.map((key, i) => {
          const from = acc;
          acc += (words[key] / total) * 360;
          return colors[i % colors.length] + ' ' + from.toFixed(1) + 'deg ' + acc.toFixed(1) + 'deg';
        });
        donutEl.style.background = 'conic-gradient(' + stops.join(', ') + ')';
      }
    }
    fillSpeakerViz(dashSpeakerBarsEl, dashSpeakerDonutEl);
    fillSpeakerViz(dashSpeakerBarsEl2, dashSpeakerDonutEl2);
    // Participants : nombre d'intervenants distincts détectés dans la
    // transcription (pas seulement ceux renommés dans speakerNames).
    if (dashMParticipantsEl) dashMParticipantsEl.textContent = String(keys.length);
  }

  // Deux modèles Groq : un très rapide pour la réponse courte qu'on streame
  // en direct (gagnant de la course avec Gemini), un plus "fin" pour la
  // version détaillée (chargée seulement à la demande, sur clic "Voir plus
  // de détails" — on ne paie ce modèle plus lourd que si Mohamed en a besoin).
  // llama-3.1-8b-instant a été retiré par Groq (16 août 2026) pour les comptes
  // gratuits/développeur ; remplacement recommandé par Groq lui-même.
  const GROQ_MODEL_FAST = 'openai/gpt-oss-20b';
  const GROQ_MODEL_DETAIL = 'openai/gpt-oss-120b';

  async function askGroq(key, prompt) {
    return withRetry(async () => {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: providerTimeoutSignal(),
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: GROQ_MODEL_DETAIL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
          max_tokens: 220,
        }),
      });
      if (!res.ok) throw new Error('Groq HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    });
  }

  // 3ᵉ fournisseur gratuit (après Groq puis Gemini, avant la clé perso) :
  // Cohere, clé "trial" gratuite (dashboard.cohere.com, pas de carte, 1000
  // appels/mois, 20/min, usage non commercial — cf. docs.cohere.com/docs/
  // rate-limits). API v2 Chat, PAS compatible OpenAI (forme de requête et de
  // réponse différentes), d'où une fonction dédiée plutôt qu'un passage par
  // askFallback. Implémenté d'après la documentation officielle de Cohere,
  // jamais testé avec une vraie clé — à vérifier en conditions réelles (voir
  // la console en cas d'échec, comme pour Groq/Gemini).
  const COHERE_MODEL = 'command-a-03-2025';

  async function askCohere(key, prompt) {
    return withRetry(async () => {
      const res = await fetch('https://api.cohere.com/v2/chat', {
        method: 'POST',
        signal: providerTimeoutSignal(),
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: COHERE_MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
        }),
      });
      if (!res.ok) throw new Error('Cohere HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      const content = data.message && data.message.content;
      return Array.isArray(content) ? content.map((c) => c.text || '').join('') : null;
    });
  }

  // 4ᵉ fournisseur gratuit (après Cohere, avant la clé perso) : SambaNova
  // Cloud. Clé gratuite sur cloud.sambanova.ai, sans carte bancaire tant
  // qu'aucun moyen de paiement n'est lié au compte (docs.sambanova.ai/docs/
  // en/models/rate-limits) — mais attention, les infos trouvées en ligne ne
  // sont pas toutes cohérentes sur ce point (certaines pages parlent d'un
  // crédit de départ plutôt que d'un palier gratuit permanent) : à vérifier
  // par Mohamed lui-même avec sa propre clé. Limites assez serrées (de
  // l'ordre de 20-30 requêtes/minute selon le modèle et les sources). API
  // compatible OpenAI (même forme que Groq/le fallback perso), d'où la
  // réutilisation du même schéma de requête/réponse.
  const SAMBANOVA_MODEL = 'DeepSeek-V3.1';

  async function askSambaNova(key, prompt) {
    return withRetry(async () => {
      const res = await fetch('https://api.sambanova.ai/v1/chat/completions', {
        method: 'POST',
        signal: providerTimeoutSignal(),
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: SAMBANOVA_MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
        }),
      });
      if (!res.ok) throw new Error('SambaNova HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    });
  }

  // 5ᵉ fournisseur gratuit — initialement "Muse Spark" (Meta, api.meta.ai),
  // remplacé le 30/12/2026 : ce compte Meta exigeait un moyen de paiement
  // enregistré (HTTP 402 "Billing verification failed") avant même la
  // première requête, donc inutilisable comme secours "100% gratuit, sans
  // carte". Remplacé par OpenRouter (openrouter.ai) : vérifié en direct
  // (curl OPTIONS) que l'API supporte le CORS (Access-Control-Allow-Origin:
  // *), et d'après la doc officielle OpenRouter, les modèles suffixés
  // ":free" ne demandent NI carte bancaire NI facturation pour fonctionner
  // (juste une inscription par email/GitHub). API compatible OpenAI (même
  // forme que Groq/le fallback perso) : base URL
  // https://openrouter.ai/api/v1, auth Bearer. Quota gratuit modeste (environ
  // 20 requêtes/minute, 50/jour sans crédit ajouté — largement de quoi
  // dépanner en dernier recours) ; OpenRouter renouvelle régulièrement sa
  // liste de modèles gratuits, donc si OPENROUTER_MODEL finit par ne plus
  // être proposé gratuitement, Mohamed peut en choisir un autre sur
  // https://openrouter.ai/models?order=free et changer la constante
  // ci-dessous (toujours avec le suffixe ":free").
  //
  // 30/12/2026 (suite) : meta-llama/llama-3.3-70b-instruct:free n'est en
  // fait PLUS gratuit (testé en direct avec la vraie clé de Mohamed → HTTP
  // 404 "This model is unavailable for free"). Vérifié en direct la liste
  // réellement gratuite à cet instant (GET /api/v1/models) : la quasi-
  // totalité des modèles gratuits actuels sont des modèles "à raisonnement"
  // (ils envoient d'abord un long monologue interne dans delta.reasoning,
  // parfois des dizaines de Ko, AVANT le moindre caractère dans
  // delta.content, celui qu'on affiche) — inadapté à un souffleur en direct
  // qui doit répondre vite. google/gemma-4-31b-it:free est le seul testé
  // qui réponde directement, sans raisonnement, en delta.content — retenu
  // pour ça, même s'il peut être temporairement saturé (429 "rate-limited
  // upstream", pool gratuit partagé entre tous les utilisateurs OpenRouter) :
  // dans ce cas raceStreamWithRetry (plus bas) réessaie déjà automatiquement.
  const OPENROUTER_MODEL = 'google/gemma-4-31b-it:free';
  // Clé interne historique conservée : "muse" (usage/historique déjà
  // sauvegardés sous ce nom dans le fichier de sauvegarde local et sur
  // Drive — renommer casserait l'historique existant de Mohamed).

  async function askMuse(key, prompt) {
    return withRetry(async () => {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        signal: providerTimeoutSignal(),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + key,
          'HTTP-Referer': 'https://7amouchh.github.io/souffleur-app/',
          'X-Title': 'Souffleur',
        },
        body: JSON.stringify({
          model: OPENROUTER_MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
        }),
      });
      if (!res.ok) throw new Error('OpenRouter HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    });
  }

  // Remonte le vrai message d'erreur renvoyé par l'API (Groq/Gemini
  // décrivent toujours précisément un 400 : clé invalide, modèle inconnu,
  // prompt trop long...) plutôt que de deviner à l'aveugle.
  async function safeErrText(res) {
    try {
      const j = await res.json();
      return (j.error && (j.error.message || j.error)) || JSON.stringify(j).slice(0, 300);
    } catch (e) {
      try { return (await res.text()).slice(0, 300); } catch (e2) { return '(pas de détail)'; }
    }
  }

  // Petite pause, utilisée pour réessayer après une erreur temporaire (503/429).
  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  // Réessaie automatiquement un appel d'IA en cas de surcharge/limite
  // temporaire du serveur (503 "high demand", 429 rate limit) : 2 tentatives
  // de plus avant de remonter l'erreur telle quelle. Les messages 429 de Groq
  // indiquent souvent un délai précis ("Please try again in 16.02s") : on le
  // respecte au lieu d'un court backoff fixe, sinon inutile de réessayer si
  // vite sur une limite de tokens/minute.
  async function withRetry(fn, attempts) {
    attempts = attempts || 3;
    let lastErr;
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (e) {
        lastErr = e;
        const msg = e.message || '';
        const transient = /HTTP (503|429)/.test(msg);
        if (!transient || i === attempts - 1) throw e;
        const hint = msg.match(/(?:try again|retry) in ([\d.]+)\s*s/i);
        const delayMs = hint ? Math.min(Math.ceil(parseFloat(hint[1]) * 1000) + 300, 20000) : 800 * (i + 1);
        await sleep(delayMs);
      }
    }
    throw lastErr;
  }

  // Essaie Groq puis, en cas d'échec (clé absente ou erreur même après
  // réessais), bascule sur Gemini, puis sur Cohere, puis sur SambaNova —
  // jamais l'inverse d'abandonner sans essayer le fournisseur suivant juste
  // parce que le précédent a renvoyé une erreur. Si les QUATRE gratuits
  // échouent, et seulement dans ce cas, on tente la clé perso (5ᵉ
  // fournisseur, optionnelle) renseignée dans les réglages.
  async function askAI(groqKey, geminiKey, prompt) {
    let answer = null;
    let lastErr = null;
    if (groqKey) {
      try { answer = await askGroq(groqKey, prompt); if (answer) markProviderUsed('groq'); }
      catch (e) { lastErr = e; console.warn('Groq a échoué, on bascule sur le fournisseur suivant :', e.message); }
    }
    if (!answer && geminiKey) {
      try { answer = await askGemini(geminiKey, prompt); if (answer) markProviderUsed('gemini'); }
      catch (e) { lastErr = e; console.warn('Gemini a échoué, on bascule sur le fournisseur suivant :', e.message); }
    }
    if (!answer) {
      const cohereKey = cohereKeyEl.value.trim();
      if (cohereKey) {
        try { answer = await askCohere(cohereKey, prompt); if (answer) markProviderUsed('cohere'); }
        catch (e) { lastErr = e; console.warn('Cohere a échoué, on bascule sur le fournisseur suivant :', e.message); }
      }
    }
    // 30/12/2026 : vérifié en direct (curl OPTIONS + POST vers
    // api.sambanova.ai) que cette API ne renvoie AUCUN en-tête
    // Access-Control-Allow-Origin, ni sur le préflight ni sur la réponse —
    // contrairement à Groq/Gemini/Cohere/Muse qui l'autorisent explicitement.
    // Ça veut dire qu'un appel direct depuis le navigateur est bloqué par le
    // CORS à coup sûr, quelle que soit la validité de la clé : ce n'est pas
    // un problème de réseau ponctuel ("injoignable"), c'est structurel pour
    // une appli 100% navigateur sans serveur relais. On ne tente donc plus
    // cet appel (il ne pouvait que perdre du temps avant d'échouer).
    if (!answer) {
      const museKey = museKeyEl.value.trim();
      if (museKey) {
        try { answer = await askMuse(museKey, prompt); if (answer) markProviderUsed('muse'); }
        catch (e) { lastErr = e; console.warn('OpenRouter a échoué, on bascule sur le fournisseur suivant :', e.message); }
      }
    }
    if (!answer) {
      const fbKey = fallbackKeyEl.value.trim();
      if (fbKey) {
        try { answer = await askFallback(fbKey, fallbackBaseUrlEl.value.trim(), fallbackModelEl.value.trim(), prompt); if (answer) markProviderUsed('fallback'); }
        catch (e) { lastErr = e; }
      }
    }
    if (!answer && lastErr) throw lastErr;
    return answer;
  }

  const FALLBACK_DEFAULT_BASE_URL = 'https://api.openai.com/v1';
  const FALLBACK_DEFAULT_MODEL = 'gpt-4o-mini';
  // Fournisseur de secours "perso" : n'importe quel service exposant une API
  // compatible OpenAI (OpenAI lui-même, ou un autre service compatible) —
  // volontairement appelé en DERNIER recours seulement (voir askAI/raceStream),
  // jamais en priorité, pour ne pas faire dépenser de crédits perso pour rien
  // tant que les quotas gratuits Groq/Gemini suffisent.
  async function askFallback(key, baseUrl, model, prompt) {
    return withRetry(async () => {
      const res = await fetch((baseUrl || FALLBACK_DEFAULT_BASE_URL).replace(/\/$/, '') + '/chat/completions', {
        method: 'POST',
        signal: providerTimeoutSignal(FALLBACK_TIMEOUT_MS),
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: model || FALLBACK_DEFAULT_MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
          max_tokens: 400,
        }),
      });
      if (!res.ok) throw new Error('Fallback HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    });
  }
  // Même logique de streaming SSE que streamGroq (format OpenAI identique).
  async function streamFallback(key, baseUrl, model, prompt, signal, onDelta) {
    const res = await fetch((baseUrl || FALLBACK_DEFAULT_BASE_URL).replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: model || FALLBACK_DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        max_tokens: 400,
        stream: true,
      }),
    });
    if (!res.ok) throw new Error('Fallback HTTP ' + res.status + ' : ' + (await safeErrText(res)));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        const line = chunk.replace(/^data:\s*/, '').trim();
        if (!line || line === '[DONE]') continue;
        try {
          const json = JSON.parse(line);
          const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
          if (delta) onDelta(delta);
        } catch (e) { /* ligne SSE incomplète, ignorée */ }
      }
    }
  }

  async function askGemini(key, prompt) {
    return withRetry(async () => {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(key),
        {
          method: 'POST',
          signal: providerTimeoutSignal(),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (!res.ok) throw new Error('Gemini HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      const cand = data.candidates && data.candidates[0];
      const parts = cand && cand.content && cand.content.parts;
      return parts && parts.map((p) => p.text).join('');
    });
  }

  // ---------------- Streaming Groq (puis Gemini en secours) ----------------
  // Streame la réponse de Groq morceau par morceau (SSE) via onDelta, pour
  // un affichage mot à mot au lieu d'attendre la réponse complète.
  async function streamGroq(key, prompt, model, signal, onDelta) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: model || GROQ_MODEL_FAST,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        max_tokens: 400,
        stream: true,
      }),
    });
    if (!res.ok) throw new Error('Groq HTTP ' + res.status + ' : ' + (await safeErrText(res)));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        const line = chunk.replace(/^data:\s*/, '').trim();
        if (!line || line === '[DONE]') continue;
        try {
          const json = JSON.parse(line);
          const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
          if (delta) onDelta(delta);
        } catch (e) { /* ligne SSE incomplète, ignorée */ }
      }
    }
  }

  // Même principe pour Cohere (API v2 Chat, stream: true). Format SSE propre
  // à Cohere (pas celui d'OpenAI) : chaque événement a un champ "type", et le
  // texte arrive dans les événements "content-delta"
  // (delta.message.content.text). Comme askCohere, implémenté d'après la
  // documentation officielle, jamais vérifié avec une vraie clé.
  async function streamCohere(key, prompt, signal, onDelta) {
    const res = await fetch('https://api.cohere.com/v2/chat', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: COHERE_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        stream: true,
      }),
    });
    if (!res.ok) throw new Error('Cohere HTTP ' + res.status + ' : ' + (await safeErrText(res)));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    // 30/12/2026 : testé en direct (Playground Cohere, même clé/modèle) —
    // la clé et le modèle répondent bien, donc le "réponse vide" venait du
    // parsing ici. L'ancien code attendait une ligne vide ("\n\n") entre
    // chaque événement SSE, comme pour Groq/OpenAI. Mais si le serveur (ou
    // un proxy devant lui) utilise des fins de ligne CRLF ("\r\n\r\n") au
    // lieu de LF ("\n\n"), ou n'envoie pas de ligne vide de séparation du
    // tout (un "data: {...}" par ligne, sans séparateur), la recherche de
    // "\n\n" ne trouve jamais rien : tout s'accumule dans buf sans être
    // jamais traité, et onDelta n'est jamais appelé — exactement le
    // symptôme observé. On traite maintenant chaque ligne complète dès
    // qu'elle arrive (JSON autonome sur une seule ligne, comme chez
    // Cohere/OpenAI), sans dépendre d'une ligne vide de séparation.
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const rawLine = buf.slice(0, idx);
        buf = buf.slice(idx + 1);
        const line = rawLine.replace(/^data:\s*/, '').trim();
        if (!line || line === '[DONE]') continue;
        try {
          const json = JSON.parse(line);
          if (json.type === 'content-delta') {
            const delta = json.delta && json.delta.message && json.delta.message.content && json.delta.message.content.text;
            if (delta) onDelta(delta);
          }
        } catch (e) { /* ligne SSE incomplète (JSON coupé en 2 lectures), ignorée */ }
      }
    }
  }

  // Même logique de streaming SSE que streamGroq (format OpenAI identique) —
  // SambaNova est compatible OpenAI.
  async function streamSambaNova(key, prompt, signal, onDelta) {
    const res = await fetch('https://api.sambanova.ai/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({
        model: SAMBANOVA_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        stream: true,
      }),
    });
    if (!res.ok) throw new Error('SambaNova HTTP ' + res.status + ' : ' + (await safeErrText(res)));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        const line = chunk.replace(/^data:\s*/, '').trim();
        if (!line || line === '[DONE]') continue;
        try {
          const json = JSON.parse(line);
          const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
          if (delta) onDelta(delta);
        } catch (e) { /* ligne SSE incomplète, ignorée */ }
      }
    }
  }

  // Même logique de streaming SSE que streamGroq (format OpenAI identique) —
  // OpenRouter est compatible OpenAI (voir commentaire d'askMuse plus haut :
  // remplace Muse Spark/Meta depuis le 30/12/2026, CORS vérifié en direct).
  async function streamMuse(key, prompt, signal, onDelta) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + key,
        'HTTP-Referer': 'https://7amouchh.github.io/souffleur-app/',
        'X-Title': 'Souffleur',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        stream: true,
      }),
    });
    if (!res.ok) throw new Error('OpenRouter HTTP ' + res.status + ' : ' + (await safeErrText(res)));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        const line = chunk.replace(/^data:\s*/, '').trim();
        if (!line || line === '[DONE]') continue;
        try {
          const json = JSON.parse(line);
          const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
          if (delta) onDelta(delta);
        } catch (e) { /* ligne SSE incomplète, ignorée */ }
      }
    }
  }

  // Même principe pour Gemini, via son endpoint streamGenerateContent en SSE.
  async function streamGemini(key, prompt, signal, onDelta) {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse&key=' + encodeURIComponent(key),
      {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );
    if (!res.ok) throw new Error('Gemini HTTP ' + res.status + ' : ' + (await safeErrText(res)));
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        const line = chunk.replace(/^data:\s*/, '').trim();
        if (!line) continue;
        try {
          const json = JSON.parse(line);
          const cand = json.candidates && json.candidates[0];
          const parts = cand && cand.content && cand.content.parts;
          const delta = parts && parts.map((p) => p.text || '').join('');
          if (delta) onDelta(delta);
        } catch (e) { /* ligne SSE incomplète, ignorée */ }
      }
    }
  }

  // Essaie Groq en premier — son quota gratuit (8000 tokens/minute) est
  // bien plus généreux que celui de Gemini (15 requêtes/minute seulement).
  // Gemini n'est sollicité qu'EN SECOURS, si Groq échoue avant d'avoir
  // produit le moindre morceau de réponse. Avant, les deux étaient lancés
  // en parallèle à chaque question et on gardait juste le plus rapide : ça
  // grillait le quota (très limité) de Gemini en pure perte la plupart du
  // temps, au lieu de le garder pour les moments où Groq est à court.
  // Si Groq a déjà commencé à répondre (au moins un morceau reçu) puis
  // échoue en cours de route, on ne bascule pas sur Gemini pour éviter de
  // mélanger un début de réponse Groq avec une suite Gemini.
  // 30/12/2026 : chaque fournisseur avait un temps d'attente illimité — si un
  // seul était lent/bloqué (réseau capricieux, serveur qui ne répond pas),
  // toute la chaîne de secours (jusqu'à 6 fournisseurs) pouvait traîner
  // longtemps avant d'arriver au bon. PROVIDER_TIMEOUT_MS plafonne chaque
  // tentative individuelle : passé ce délai, on abandonne ce fournisseur et
  // on passe au suivant, au lieu d'attendre indéfiniment.
  const PROVIDER_TIMEOUT_MS = 12000;
  // 30/12/2026 : le 6ᵉ fournisseur (clé perso de Mohamed, modèle/endpoint à
  // sa discrétion) peut être plus lent que les fournisseurs gratuits — un
  // vrai test en réunion a montré "signal timed out" dessus avec le délai de
  // 12s. Comme c'est le DERNIER recours (plus rien après lui), on lui laisse
  // plus de marge plutôt que de l'abandonner trop tôt pour une réponse qui
  // aurait fini par arriver.
  const FALLBACK_TIMEOUT_MS = 25000;
  function providerTimeoutSignal(ms) {
    return (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(ms || PROVIDER_TIMEOUT_MS) : undefined;
  }
  // Décrit l'erreur d'un fournisseur en une ligne courte et lisible, pour le
  // diagnostic final si TOUTE la chaîne échoue (voir plus bas).
  function describeProviderError(e) {
    if (!e) return 'erreur inconnue';
    if (e.name === 'AbortError' || /aborted|timeout/i.test(e.message || '')) return 'pas de réponse (délai dépassé)';
    if (e instanceof TypeError) return 'réseau indisponible';
    return (e.message || String(e)).slice(0, 160);
  }
  async function raceStream(groqKey, geminiKey, prompt, groqModel, onDelta) {
    let gotAnyChunk = false;
    const attempts = []; // { provider, reason } pour CHAQUE fournisseur réellement tenté (clé présente)
    if (groqKey) {
      bumpApiUsage('groq');
      try {
        await streamGroq(groqKey, prompt, groqModel, providerTimeoutSignal(), (delta) => { gotAnyChunk = true; onDelta(delta); });
        if (gotAnyChunk) { markProviderUsed('groq'); return; }
        // Groq a répondu sans erreur mais sans aucun texte (réponse vide,
        // filtrée...) : on tente quand même Gemini au lieu d'abandonner.
        attempts.push({ provider: 'Groq', reason: 'réponse vide' });
      } catch (e) {
        if (e instanceof TypeError) markNetworkIssue('Groq'); // échec réseau (pas une erreur HTTP de l'API)
        if (gotAnyChunk) throw e;
        attempts.push({ provider: 'Groq', reason: describeProviderError(e) });
        // Groq a échoué avant toute réponse : on tente Gemini en secours.
      }
    }
    if (geminiKey) {
      bumpApiUsage('gemini');
      try {
        await streamGemini(geminiKey, prompt, providerTimeoutSignal(), (delta) => { gotAnyChunk = true; onDelta(delta); });
        if (gotAnyChunk) { markProviderUsed('gemini'); return; }
        attempts.push({ provider: 'Gemini', reason: 'réponse vide' });
        // Pareil : Gemini a répondu vide, on tente le dernier recours.
      } catch (e) {
        if (e instanceof TypeError) markNetworkIssue('Gemini');
        if (gotAnyChunk) throw e;
        attempts.push({ provider: 'Gemini', reason: describeProviderError(e) });
        // Gemini a aussi échoué avant toute réponse : on tente Cohere.
      }
    }
    const cohereKey = cohereKeyEl.value.trim();
    if (cohereKey) {
      bumpApiUsage('cohere');
      try {
        await streamCohere(cohereKey, prompt, providerTimeoutSignal(), (delta) => { gotAnyChunk = true; onDelta(delta); });
        if (gotAnyChunk) { markProviderUsed('cohere'); return; }
        attempts.push({ provider: 'Cohere', reason: 'réponse vide' });
        // Pareil : Cohere a répondu vide, on tente le dernier recours.
      } catch (e) {
        if (e instanceof TypeError) markNetworkIssue('Cohere');
        if (gotAnyChunk) throw e;
        attempts.push({ provider: 'Cohere', reason: describeProviderError(e) });
        // Cohere a aussi échoué avant toute réponse : on tente SambaNova.
      }
    }
    // 30/12/2026 : SambaNova retiré de la chaîne — vérifié en direct que son
    // API ne supporte pas CORS (aucun en-tête Access-Control-Allow-Origin,
    // ni au préflight ni à la réponse), donc tout appel direct depuis le
    // navigateur échoue à coup sûr ("réseau indisponible"), quelle que soit
    // la clé. Ce n'était pas un problème ponctuel : ça ne pouvait jamais
    // marcher depuis cette appli (100% navigateur, sans serveur relais). Le
    // retirer accélère aussi la chaîne de secours (un maillon de moins qui
    // ne pouvait qu'échouer).
    const museKey = museKeyEl.value.trim();
    if (museKey) {
      bumpApiUsage('muse');
      try {
        await streamMuse(museKey, prompt, providerTimeoutSignal(), (delta) => { gotAnyChunk = true; onDelta(delta); });
        if (gotAnyChunk) { markProviderUsed('muse'); return; }
        attempts.push({ provider: 'OpenRouter', reason: 'réponse vide' });
        // Pareil : OpenRouter a répondu vide, on tente le dernier recours.
      } catch (e) {
        if (e instanceof TypeError) markNetworkIssue('OpenRouter');
        if (gotAnyChunk) throw e;
        attempts.push({ provider: 'OpenRouter', reason: describeProviderError(e) });
        // OpenRouter a aussi échoué avant toute réponse : dernier recours, la
        // clé perso (6ᵉ fournisseur), si elle est renseignée.
      }
    }
    const fbKey = fallbackKeyEl.value.trim();
    if (fbKey) {
      bumpApiUsage('fallback');
      try {
        await streamFallback(fbKey, fallbackBaseUrlEl.value.trim(), fallbackModelEl.value.trim(), prompt, providerTimeoutSignal(FALLBACK_TIMEOUT_MS), (delta) => { gotAnyChunk = true; onDelta(delta); });
        if (gotAnyChunk) { markProviderUsed('fallback'); return; }
        attempts.push({ provider: '6ᵉ fournisseur (perso)', reason: 'réponse vide' });
      } catch (e) {
        if (e instanceof TypeError) markNetworkIssue('6ᵉ fournisseur (perso)');
        attempts.push({ provider: '6ᵉ fournisseur (perso)', reason: describeProviderError(e) });
      }
    }
    // Tous les fournisseurs CONFIGURÉS ont été tentés sans succès : plutôt que
    // de revenir silencieusement sans rien (l'appelant affichait alors le
    // message générique et trompeur "renseigne une clé Groq ou Gemini" même
    // quand 5-6 clés étaient bien renseignées), on remonte le détail de ce
    // qui a échoué pour chacun, pour un vrai diagnostic affichable.
    if (attempts.length) {
      throw new Error(attempts.map((a) => a.provider + ' (' + a.reason + ')').join(' · '));
    }
    // Vraiment aucune clé configurée nulle part : le message générique reste pertinent.
  }

  // Au-delà d'un certain rythme de questions, Groq peut renvoyer une erreur
  // 429 "Rate limit reached... Please try again in X s" (quota de tokens/
  // minute dépassé pour le modèle utilisé). Plutôt que d'afficher cette
  // erreur technique au milieu d'un entretien, on patiente le délai indiqué
  // par Groq (ou 3s par défaut) et on retente automatiquement, en silence.
  function parseGroqRetryDelayMs(message) {
    // Groq dit "try again in Xs", Gemini dit "retry in Xs" : les deux formulations
    // sont reconnues pour ne pas retomber sur le délai par défaut à chaque fois.
    const m = /(?:try again|retry) in\s*([\d.]+)\s*s/i.exec(message || '');
    return m ? Math.min(Math.ceil(parseFloat(m[1]) * 1000) + 500, 12000) : 3000;
  }
  async function raceStreamWithRetry(groqKey, geminiKey, prompt, groqModel, onDelta, maxRetries) {
    // 429 = quota dépassé, 503 = serveur temporairement surchargé ("high
    // demand") : les deux sont des erreurs passagères qu'on rattrape en
    // silence par une nouvelle tentative, au lieu de les afficher telles
    // quelles en pleine réunion.
    const retries = typeof maxRetries === 'number' ? maxRetries : 3;
    for (let attempt = 0; ; attempt++) {
      try {
        return await raceStream(groqKey, geminiKey, prompt, groqModel, onDelta);
      } catch (e) {
        const isTransient = /HTTP (429|503)/.test((e && e.message) || '');
        if (!isTransient || attempt >= retries) throw e;
        await new Promise((r) => setTimeout(r, parseGroqRetryDelayMs(e.message)));
      }
    }
  }

  // Traduction gratuite (même endpoint non-officiel que l'appli mobile) :
  // le français est traduit en anglais, tout le reste en français.
  async function translateText(text) {
    async function call(target) {
      const uri = 'https://translate.googleapis.com/translate_a/single?' +
        'client=gtx&sl=auto&tl=' + target + '&dt=t&q=' + encodeURIComponent(text);
      const res = await fetch(uri);
      if (!res.ok) throw new Error('Traduction HTTP ' + res.status);
      return res.json();
    }
    function join(data) { return data[0].map((p) => p[0]).join(''); }
    let data = await call('fr');
    const detected = data.length > 2 ? String(data[2]) : '';
    if (detected.startsWith('fr')) data = await call('en');
    return join(data);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function endMeeting() {
    disarmCaptureQuestion();
    stopMeetingClock();
    stopSilenceWatch();
    clearMicReacquireRetry();
    micAnalyser = null;
    sysAnalyser = null;
    try { mediaRecorder && mediaRecorder.state !== 'inactive' && mediaRecorder.stop(); } catch (e) {}
    try { mediaStream && mediaStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    try { displayStream && displayStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    try { micStream && micStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    try { audioCtx && audioCtx.state !== 'closed' && audioCtx.close(); } catch (e) {}
    try { micRecorder && micRecorder.state !== 'inactive' && micRecorder.stop(); } catch (e) {}
    try { sysRecorder && sysRecorder.state !== 'inactive' && sysRecorder.stop(); } catch (e) {}
    displayStream = null; micStream = null; audioCtx = null; audioDestination = null; micSourceNode = null; sysSourceNode = null;
    resumeSysAudioBtn.classList.add('hidden');
    try { wsSys && wsSys.readyState === WebSocket.OPEN && wsSys.close(); } catch (e) {}
    try { wsMic && wsMic.readyState === WebSocket.OPEN && wsMic.close(); } catch (e) {}
    micConnected = false;
    Object.keys(interimDivs).forEach((k) => { if (interimDivs[k]) { interimDivs[k].remove(); } });
    interimDivs = {};
    clearPendingAutoTriggers();

    liveView.classList.add('hidden');
    openFinalize();
  }

  // ---------------- Finalize ----------------
  function renderFinalizeTranscript() {
    finalizeTranscriptEl.innerHTML = '';
    finalizedLines.forEach((line, idx) => {
      const div = document.createElement('div');
      div.className = 'tline' + (line.confidence < 0.6 ? ' lowconf' : '');
      div.dataset.idx = idx;
      if (line.tSec != null && currentAudioBlob) {
        const seekBtn = document.createElement('button');
        seekBtn.type = 'button';
        seekBtn.className = 'secondary small';
        seekBtn.textContent = '▶';
        seekBtn.title = 'Réécouter ce passage dans l\'enregistrement, pour corriger toi-même à l\'oreille';
        seekBtn.style.marginRight = '6px';
        seekBtn.addEventListener('click', () => {
          audioPlayerEl.currentTime = Math.max(0, line.tSec - 1);
          audioPlayerEl.play();
          audioPlayerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        div.appendChild(seekBtn);
      }
      const spk = document.createElement('span');
      spk.className = 'spk' + (line.speakerKey === 'me' ? ' me' : '');
      spk.dataset.spkKey = line.speakerKey;
      spk.textContent = labelFor(line.speakerKey);
      if (line.speakerKey !== 'me') {
        spk.style.cursor = 'pointer';
        spk.title = 'Cliquer pour renommer';
        spk.addEventListener('click', () => renameSpeaker(line.speakerKey));
      }
      div.appendChild(spk);
      div.appendChild(document.createTextNode(' : '));
      const textSpan = document.createElement('span');
      textSpan.contentEditable = 'true';
      textSpan.spellcheck = false;
      textSpan.textContent = line.text;
      textSpan.addEventListener('blur', () => { finalizedLines[idx].text = textSpan.textContent; });
      div.appendChild(textSpan);
      finalizeTranscriptEl.appendChild(div);
      if (line.tr) {
        const trDiv = document.createElement('div');
        trDiv.className = 'tr-line';
        trDiv.textContent = line.tr;
        finalizeTranscriptEl.appendChild(trDiv);
      }
    });
    if (lowConfOnlyMode) {
      finalizeTranscriptEl.querySelectorAll('.tline').forEach((div) => {
        div.classList.toggle('hidden', !div.classList.contains('lowconf'));
      });
    }
  }
  // Remplace un mot/une expression mal transcrite PARTOUT dans la
  // transcription en une seule fois (plutôt que ligne par ligne), pour les
  // corrections répétées (sigle, nom propre récurrent mal compris).
  function bulkReplaceInTranscript(find, replace) {
    if (!find.trim()) return 0;
    const re = new RegExp('(^|\\P{L})(' + find.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=\\P{L}|$)', 'giu');
    let count = 0;
    finalizedLines.forEach((line) => {
      line.text = line.text.replace(re, (m, pre) => { count++; return pre + replace; });
    });
    return count;
  }
  // Détecte des sigles/termes qui reviennent plusieurs fois dans la
  // transcription et ne sont pas déjà dans le glossaire Daijour, pour
  // proposer de les y ajouter en fin de réunion (jamais pour "Standard",
  // qui n'a pas de glossaire).
  function detectGlossaryCandidates() {
    if (meetingType !== 'daijour') return [];
    const fullText = finalizedLines.filter((l) => l.speakerKey !== 'me').map((l) => l.text).join(' ');
    const counts = {};
    (fullText.match(/\b[A-ZÀ-Ý]{2,6}\b/g) || []).forEach((term) => {
      counts[term] = (counts[term] || 0) + 1;
    });
    const known = new Set(glossary.map((g) => (g.term || '').toLowerCase()));
    return Object.keys(counts)
      .filter((term) => counts[term] >= 2 && !known.has(term.toLowerCase()))
      .slice(0, 10);
  }
  // Remplissage automatique du glossaire : au lieu de demander à Mohamed de
  // cliquer chaque terme détecté puis de taper sa définition à la main (ce
  // qui aboutissait en pratique à un glossaire resté vide), on interroge
  // l'IA UNE fois avec les termes candidats + un extrait de la transcription
  // pour obtenir une définition courte et utile, puis on les ajoute
  // directement au glossaire. Les entrées restent modifiables/supprimables
  // ensuite dans Réglages > Connaissances comme n'importe quelle entrée.
  async function renderGlossaryCandidates() {
    const candidates = detectGlossaryCandidates();
    if (!candidates.length) { glossaryCandidatesWrap.classList.add('hidden'); return; }
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    glossaryCandidatesWrap.classList.remove('hidden');
    glossaryCandidatesEl.innerHTML = '<span class="hint">🔎 Recherche de définitions...</span>';
    if (!groqKey && !geminiKey) {
      glossaryCandidatesEl.innerHTML = '<span class="hint">Pas de clé Groq/Gemini renseignée — ajout automatique impossible.</span>';
      return;
    }
    const fullText = finalizedLines.filter((l) => l.speakerKey !== 'me').map((l) => l.text).join(' ');
    const prompt = 'Voici des sigles/termes relevés plusieurs fois dans la transcription d\'une réunion professionnelle ' +
      '(contexte : architecture de données chez Orange Business). Pour CHAQUE terme ci-dessous, donne une définition ' +
      'courte (une phrase, 12 mots maximum), en t\'appuyant sur le contexte de la transcription pour deviner ce que ça ' +
      'désigne ici si possible, sinon une définition générale si c\'est un sigle connu. Si tu ne sais vraiment pas, écris "?".\n' +
      'Réponds UNIQUEMENT avec une ligne par terme, au format exact "TERME: définition", rien avant ni après.\n\n' +
      'Termes : ' + candidates.join(', ') + '\n\n' +
      'Extrait de la transcription :\n' + capText(fullText, 3000);
    let added = [];
    try {
      const answer = await askAI(groqKey, geminiKey, prompt);
      const defs = {};
      (answer || '').split('\n').forEach((line) => {
        const m = /^\s*([^:]{1,40}):\s*(.+)$/.exec(line);
        if (m) defs[m[1].trim().toLowerCase()] = m[2].trim();
      });
      const known = new Set(glossary.map((g) => (g.term || '').toLowerCase()));
      candidates.forEach((term) => {
        if (known.has(term.toLowerCase())) return;
        let def = defs[term.toLowerCase()] || '';
        if (def === '?') def = '';
        glossary.push({ term, def });
        known.add(term.toLowerCase());
        added.push({ term, def });
      });
      if (added.length) {
        saveGlossary();
        renderGlossary();
        syncGlossaryToDrive();
      }
    } catch (e) {
      glossaryCandidatesEl.innerHTML = '<span class="hint">Erreur IA : ' + escapeHtml(e.message) + '</span>';
      return;
    }
    if (!added.length) { glossaryCandidatesWrap.classList.add('hidden'); return; }
    glossaryCandidatesEl.innerHTML = added
      .map((a) => '<span class="glossary-term">' + escapeHtml(a.term) + (a.def ? ' — ' + escapeHtml(a.def) : '') + '</span>')
      .join('');
  }

  function openFinalize() {
    // 29/12/2026 : ne plus vider `actions` ici — depuis l'ajout de l'onglet
    // "Actions" EN DIRECT (voir liveActionAddBtn), ce tableau peut déjà
    // contenir des actions saisies pendant la réunion, qu'on ne doit pas
    // perdre à la clôture. L'extraction IA plus bas (genSummaryBtn) dédoublonne
    // déjà par texte (actions.some(...)), donc rien ne sera dupliqué.
    renderActions();
    summaryTextEl.value = '';
    correctedTextEl.value = '';
    correctedTextEl.classList.add('hidden');
    correctionOk = false;
    lowConfOnlyMode = false;
    lowConfOnlyBtn.textContent = 'Afficher uniquement les lignes incertaines';
    renderFinalizeTranscript();
    renderGlossaryCandidates();

    if (recordedChunks.length > 0) {
      if (audioBlobUrl) URL.revokeObjectURL(audioBlobUrl);
      currentAudioBlob = new Blob(recordedChunks, { type: 'audio/webm' });
      audioBlobUrl = URL.createObjectURL(currentAudioBlob);
      downloadAudioLink.href = audioBlobUrl;
      downloadAudioLink.download = 'souffleur-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.webm';
      downloadAudioLink.classList.remove('hidden');
      noAudioHint.classList.add('hidden');
      audioPlayerEl.src = audioBlobUrl;
      audioPlayerEl.playbackRate = 1;
      audioPlayerEl.classList.remove('hidden');
      playbackRateBtn.textContent = '1x';
      playbackRateBtn.classList.remove('hidden');
      reTranscribeBtn.classList.remove('hidden');
    } else {
      currentAudioBlob = null;
      downloadAudioLink.classList.add('hidden');
      noAudioHint.classList.remove('hidden');
      audioPlayerEl.classList.add('hidden');
      playbackRateBtn.classList.add('hidden');
      reTranscribeBtn.classList.add('hidden');
    }

    finalizeView.classList.remove('hidden');
    finalizeView.classList.add('fade-in');

    // Recap auto : décisions / actions / questions générées tout de suite,
    // sans attendre un clic — on ne bloque pas sur son résultat (await
    // volontairement absent) pour ne pas retarder l'affichage de l'écran.
    generateRecap();

    // Questions à poser au recruteur : panneau visible uniquement pour le
    // type Entretien ; génération sur clic (bouton "Régénérer"), pas
    // automatique ici — le bouton en direct pendant la réunion est le moyen
    // normal de les obtenir, celui-ci sert de rattrapage/régénération.
    recruiterQuestionsPanelEl.classList.toggle('hidden', meetingType !== 'entretien');
    recruiterQuestionsListEl.classList.add('hidden');
    recruiterQuestionsListEl.innerHTML = '';
  }

  autoCorrectBtn.addEventListener('click', async () => {
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    const fullText = finalizedLines.map((l) => labelFor(l.speakerKey) + ': ' + l.text).join('\n');
    const glossaryHint = glossary.length
      ? '\n\nCes termes/sigles/noms propres sont probablement corrects, utilise-les si la transcription s\'en approche :\n' + glossaryToText(glossary) + '\n'
      : '';
    const prompt = 'Voici une transcription automatique de réunion, avec probablement des fautes de frappe, ' +
      'de la ponctuation manquante ou des mots mal transcrits. Corrige-la en gardant le sens et le format ' +
      '"Intervenant: texte" ligne par ligne, sans rien ajouter ni résumer :' + glossaryHint + '\n' + fullText;
    autoCorrectBtn.disabled = true;
    autoCorrectBtn.textContent = 'Correction en cours...';
    let answer = null;
    let lastErr = null;
    try { answer = await askAI(groqKey, geminiKey, prompt); } catch (e) { lastErr = e; }
    if (answer) {
      correctedTextEl.value = answer;
      correctionOk = true;
    } else if (lastErr) {
      correctedTextEl.value = 'Erreur lors de la correction : ' + lastErr.message +
        (groqKey && geminiKey ? ' (Groq et Gemini ont échoué, nouvelle tentative automatique déjà faite)' : '');
      correctionOk = false;
    } else {
      correctedTextEl.value = 'Pas de clé Groq/Gemini renseignée.';
      correctionOk = false;
    }
    correctedTextEl.classList.remove('hidden');
    autoCorrectBtn.disabled = false;
    autoCorrectBtn.textContent = 'Corriger automatiquement (IA)';
  });

  // Retranscription depuis l'audio réel (Whisper via Groq), contrairement à
  // "Corriger automatiquement" qui ne fait que relire le texte déjà transcrit
  // par Deepgram sans jamais réécouter le son — donc incapable de rattraper
  // un mot que Deepgram a mal entendu dès le départ.
  reTranscribeBtn.addEventListener('click', async () => {
    const groqKey = groqKeyEl.value.trim();
    if (!groqKey) {
      correctedTextEl.value = 'Il faut une clé Groq (Réglages) pour retranscrire depuis l\'audio — Whisper n\'est disponible que via Groq ici.';
      correctedTextEl.classList.remove('hidden');
      return;
    }
    if (!currentAudioBlob) return;
    const MAX_BYTES = 24 * 1024 * 1024; // marge sous la limite de 25 Mo de l'API Whisper/Groq
    if (currentAudioBlob.size > MAX_BYTES) {
      correctedTextEl.value = 'Enregistrement trop long pour être envoyé à Whisper en une fois (' +
        Math.round(currentAudioBlob.size / 1024 / 1024) + ' Mo, limite ~24 Mo). ' +
        'Télécharge l\'audio et retranscris-le par morceaux via un autre outil si besoin.';
      correctedTextEl.classList.remove('hidden');
      return;
    }
    reTranscribeBtn.disabled = true;
    reTranscribeBtn.textContent = 'Retranscription en cours (peut prendre 1-2 min)...';
    try {
      const glossaryHint = glossary.length ? glossaryToText(glossary) : '';
      const form = new FormData();
      form.append('file', currentAudioBlob, 'reunion.webm');
      form.append('model', 'whisper-large-v3-turbo');
      form.append('response_format', 'json');
      if (glossaryHint) form.append('prompt', glossaryHint.slice(0, 1000));
      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + groqKey },
        body: form,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error('HTTP ' + res.status +
          (res.status === 413 ? ' (enregistrement trop volumineux pour Whisper)' : '') +
          (errText ? ' — ' + errText.slice(0, 200) : ''));
      }
      const data = await res.json();
      const text = (data.text || '').trim();
      correctedTextEl.value = text || 'Whisper n\'a renvoyé aucun texte.';
      correctionOk = !!text;
    } catch (e) {
      correctedTextEl.value = 'Erreur lors de la retranscription audio : ' + e.message;
      correctionOk = false;
    }
    correctedTextEl.classList.remove('hidden');
    reTranscribeBtn.disabled = false;
    reTranscribeBtn.textContent = '🎙️ Retranscrire depuis l\'audio (IA)';
  });

  lowConfOnlyBtn.addEventListener('click', () => {
    lowConfOnlyMode = !lowConfOnlyMode;
    lowConfOnlyBtn.textContent = lowConfOnlyMode
      ? 'Afficher toutes les lignes'
      : 'Afficher uniquement les lignes incertaines';
    finalizeTranscriptEl.querySelectorAll('.tline').forEach((div) => {
      div.classList.toggle('hidden', lowConfOnlyMode && !div.classList.contains('lowconf'));
    });
  });

  bulkReplaceBtn.addEventListener('click', () => {
    const find = bulkFindInput.value;
    const replace = bulkReplaceInput.value;
    if (!find.trim()) return;
    const count = bulkReplaceInTranscript(find, replace);
    renderFinalizeTranscript();
    renderGlossaryCandidates();
    bulkReplaceBtn.textContent = count > 0 ? ('✓ ' + count + ' remplacement(s)') : 'Aucune occurrence trouvée';
    setTimeout(() => { bulkReplaceBtn.textContent = 'Remplacer partout'; }, 2500);
  });

  // Vitesse de lecture de l'audio : clic pour passer à la vitesse suivante.
  const PLAYBACK_RATES = [1, 1.25, 1.5, 1.75, 2, 0.75];
  playbackRateBtn.addEventListener('click', () => {
    const cur = PLAYBACK_RATES.indexOf(audioPlayerEl.playbackRate);
    const next = PLAYBACK_RATES[(cur + 1) % PLAYBACK_RATES.length];
    audioPlayerEl.playbackRate = next;
    playbackRateBtn.textContent = next + 'x';
  });

  // ---------------- Export "Copier pour Claude" ----------------
  function claudeExportText() {
    const topic = topicInput.value.trim() || '(sans titre)';
    // Transcription brute avec, le cas échéant, la traduction FR/EN sous
    // chaque ligne : la version corrigée par l'IA est un texte à plat
    // (pas de structure par ligne), donc elle ne peut pas porter la
    // traduction — on garde les deux sections plutôt que de perdre l'une
    // des deux.
    const rawTranscript = finalizedLines.map((l) => {
      const base = labelFor(l.speakerKey) + ': ' + l.text;
      return l.tr ? base + '\n   (traduction : ' + l.tr + ')' : base;
    }).join('\n');
    const correctedSection = (correctionOk && correctedTextEl.value.trim())
      ? '\n\n## Transcription corrigée (IA)\n' + correctedTextEl.value.trim()
      : '';
    const actionsSrc = actions.length
      ? actions.map((a) => '- [' + (a.done ? 'x' : ' ') + '] ' + a.text).join('\n')
      : '(aucune)';
    return '# ' + topic + '\n' +
      'Date : ' + new Date().toLocaleString('fr-FR') + '\n\n' +
      '## Résumé\n' + (summaryTextEl.value.trim() || '(pas encore généré)') + '\n\n' +
      '## Actions\n' + actionsSrc + '\n\n' +
      '## Transcription\n' + rawTranscript + correctedSection;
  }

  // Export dédié des questions-réponses du souffleur pendant CETTE réunion,
  // dans un fichier séparé (et un dossier Drive séparé — voir driveExtra au
  // moment de l'envoi) de celui de la réunion elle-même : demande de Mohamed
  // du 29/12, pour pouvoir relire après coup ce que l'IA a répondu et
  // comment elle a géré la réunion, sans se fier à sa seule mémoire.
  function meetingQaExportText() {
    const topic = topicInput.value.trim() || '(sans titre)';
    const qaSrc = meetingQaLog.map((qa, i) => {
      const h = new Date(qa.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      return '### ' + (i + 1) + '. [' + h + '] ' + qa.trigger + '\n' + qa.answer;
    }).join('\n\n');
    return '# Questions-réponses du souffleur — ' + topic + '\n' +
      'Date : ' + new Date().toLocaleString('fr-FR') + '\n\n' + qaSrc;
  }
  copyForClaudeBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(claudeExportText());
      copyForClaudeBtn.textContent = '✓ Copié !';
    } catch (e) {
      copyForClaudeBtn.textContent = 'Erreur de copie';
    }
    setTimeout(() => { copyForClaudeBtn.textContent = '📋 Copier pour Claude'; }, 2000);
  });

  // Extrait les lignes de la section "## Actions" d'un récap généré par
  // l'IA, pour les ajouter automatiquement à la liste "Actions à faire"
  // (sans doublon) au lieu de laisser Mohamed les ressaisir à la main.
  function parseRecapActions(text) {
    const m = text.match(/##\s*Actions\s*\n([\s\S]*?)(?=\n##|$)/i);
    if (!m) return [];
    return m[1].split('\n')
      .map((l) => l.replace(/^[\s*-]+/, '').trim())
      .filter((l) => l && !/^aucune/i.test(l));
  }

  // Recap auto de réunion : décisions / actions / questions ouvertes, en un
  // seul appel IA structuré (remplace le simple "résumé en 4-6 phrases" par
  // quelque chose de directement exploitable). Appelée automatiquement à
  // l'ouverture de l'écran de relecture (openFinalize), et ré-utilisable à
  // la main via le bouton si Mohamed veut régénérer après correction.
  async function generateRecap() {
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    if (!groqKey && !geminiKey) return;
    const source = (correctionOk && correctedTextEl.value.trim()) ||
      finalizedLines.map((l) => labelFor(l.speakerKey) + ': ' + l.text).join('\n');
    if (!source.trim()) return;
    const prompt = 'Voici la transcription d\'une réunion. Fais-en un récapitulatif structuré, en français, ' +
      'au format EXACT suivant (rien avant, rien après, une puce "- " par ligne, "- Aucune." si une section est vide) :\n' +
      '## Décisions\n- ...\n## Actions\n- ...\n## Questions ouvertes\n- ...\n\n' +
      'Transcription :\n' + source;
    genSummaryBtn.disabled = true;
    genSummaryBtn.textContent = 'Génération...';
    try {
      const answer = await askAI(groqKey, geminiKey, prompt);
      if (answer) {
        summaryTextEl.value = answer.trim();
        const extracted = parseRecapActions(answer);
        if (extracted.length) {
          extracted.forEach((t) => { if (!actions.some((a) => a.text === t)) actions.push({ text: t, done: false }); });
          renderActions();
        }
      } else {
        summaryTextEl.value = 'Pas de clé Groq/Gemini renseignée.';
      }
    } catch (e) {
      summaryTextEl.value = 'Erreur : ' + e.message;
    }
    genSummaryBtn.disabled = false;
    genSummaryBtn.textContent = 'Générer le récap (IA)';
  }
  genSummaryBtn.addEventListener('click', generateRecap);

  // Questions à poser au recruteur (type Entretien uniquement) : générées à
  // partir de la fiche de poste, en évitant de reproposer une question déjà
  // couverte pendant l'entretien (on donne la transcription en cours comme
  // repère). Déclenchée par Mohamed lui-même (bouton en direct pendant la
  // réunion, ou bouton sur l'écran de relecture) — jamais automatiquement :
  // c'est lui qui sait quand l'entretien touche à sa fin, pas une détection.
  async function generateRecruiterQuestions(listEl, btnEl) {
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    listEl.classList.remove('hidden');
    if (!groqKey && !geminiKey) {
      listEl.innerHTML = '<div class="hint">Pas de clé Groq/Gemini renseignée.</div>';
      return;
    }
    const jobDesc = entretienJobDescEl.value.trim();
    if (!jobDesc) {
      listEl.innerHTML = '<div class="hint">Renseigne la fiche de poste (écran de setup) pour générer des questions.</div>';
      return;
    }
    const transcript = finalizedLines.map((l) => labelFor(l.speakerKey) + ': ' + l.text).join('\n');
    const prompt = 'Voici la fiche de poste d\'un entretien, et la transcription de l\'entretien en cours (ou qui vient de se terminer).\n' +
      'Propose 3 questions pertinentes et spécifiques que le candidat peut poser au recruteur maintenant, ' +
      'en évitant les sujets déjà abordés dans la transcription. Une question par ligne, sans numérotation ni introduction, en français.\n\n' +
      'Fiche de poste :\n' + jobDesc + '\n\n' +
      'Transcription :\n' + (transcript || '(vide)');
    if (btnEl) btnEl.disabled = true;
    listEl.innerHTML = '<span class="spinner"></span>';
    try {
      const answer = await askAI(groqKey, geminiKey, prompt);
      const lines = (answer || '').split('\n').map((l) => l.replace(/^[\s*\d.\-]+/, '').trim()).filter(Boolean);
      listEl.innerHTML = lines.length
        ? lines.map((q) => '<div class="glossary-term">' + escapeHtml(q) + '</div>').join('')
        : '<div class="hint">Pas de réponse générée.</div>';
    } catch (e) {
      listEl.innerHTML = '<div class="hint">Erreur : ' + escapeHtml(e.message) + '</div>';
    }
    if (btnEl) btnEl.disabled = false;
  }
  genRecruiterQuestionsBtn.addEventListener('click', () => generateRecruiterQuestions(recruiterQuestionsListEl, genRecruiterQuestionsBtn));
  liveRecruiterQuestionsBtn.addEventListener('click', () => generateRecruiterQuestions(liveRecruiterQuestionsListEl, liveRecruiterQuestionsBtn));
  entretienPhaseBtn.addEventListener('click', () => {
    const i = ENTRETIEN_PHASES.indexOf(entretienPhase);
    if (i < 0 || i >= ENTRETIEN_PHASES.length - 1) return;
    entretienPhase = ENTRETIEN_PHASES[i + 1];
    renderEntretienPhase();
    // En passant en "mes questions", on génère tout de suite les questions à
    // poser si ce n'est pas déjà fait, pour ne pas avoir un bouton de plus à cliquer.
    if (entretienPhase === 'mesquestions' && !liveRecruiterQuestionsListEl.innerHTML.trim()) {
      generateRecruiterQuestions(liveRecruiterQuestionsListEl, liveRecruiterQuestionsBtn);
    }
  });

  // 29/12/2026 : renderActions() alimente aussi #liveActionsList (nouvel
  // onglet "Actions" pendant la réunion, pas seulement finalizeView) —
  // même tableau `actions`, même fonction de rendu, juste une 2e cible DOM
  // quand elle existe. Ce qu'on ajoute en direct se retrouve donc bien dans
  // le récap de fin de réunion, et inversement.
  function renderActionsInto(targetEl) {
    if (!targetEl) return;
    targetEl.innerHTML = '';
    if (!actions.length) {
      targetEl.innerHTML = '<div class="hint">Aucune action pour l\'instant — ajoute-en une, ou elles apparaîtront ici après le récap de fin de réunion.</div>';
      return;
    }
    actions.forEach((a, i) => {
      const row = document.createElement('div');
      row.className = 'action-row';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = a.done;
      cb.addEventListener('change', () => {
        actions[i].done = cb.checked;
        // Petit "pop" quand on coche, repère visuel immédiat sans attendre
        // de relire la liste.
        if (cb.checked) { cb.classList.remove('cb-pop'); void cb.offsetWidth; cb.classList.add('cb-pop'); }
      });
      const txt = document.createElement('input');
      txt.type = 'text';
      txt.value = a.text;
      txt.addEventListener('change', () => { actions[i].text = txt.value; });
      const del = document.createElement('button');
      del.className = 'secondary small';
      del.textContent = '✕';
      del.addEventListener('click', () => { actions.splice(i, 1); renderActions(); });
      row.appendChild(cb); row.appendChild(txt); row.appendChild(del);
      targetEl.appendChild(row);
    });
  }
  function renderActions() {
    renderActionsInto(actionsListEl);
    renderActionsInto(liveActionsListEl);
  }
  addActionBtn.addEventListener('click', () => {
    const v = newActionInput.value.trim();
    if (!v) return;
    actions.push({ text: v, done: false });
    newActionInput.value = '';
    renderActions();
  });
  if (liveActionAddBtn) {
    const addLiveAction = () => {
      const v = liveActionInputEl.value.trim();
      if (!v) return;
      actions.push({ text: v, done: false });
      liveActionInputEl.value = '';
      renderActions();
    };
    liveActionAddBtn.addEventListener('click', addLiveAction);
    liveActionInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') addLiveAction(); });
  }

  finishBtn.addEventListener('click', () => {
    const entry = {
      id: 'm_' + Date.now(),
      date: new Date().toISOString(),
      type: meetingType,
      topic: topicInput.value.trim() || '(sans titre)',
      lines: finalizedLines.slice(),
      speakerNames: Object.assign({}, speakerNames),
      correctedText: correctedTextEl.value.trim(),
      summary: summaryTextEl.value,
      actions: actions.slice(),
      corrected: true,
      hasAudio: !!currentAudioBlob,
    };
    saveMeetingToHistory(entry);
    if (currentAudioBlob) saveAudioRecording(entry.id, currentAudioBlob);

    const baseName = 'reunion-' + entry.date.slice(0, 10) + '-' +
      entry.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

    if (driveConfig()) {
      // Réunion "standard" -> Standard/<discussion>. Réunion Daijour (ou
      // standard sans discussion sélectionnée, cas rare) -> Daijour/Réunions
      // comme avant.
      const driveExtra = (meetingType === 'standard' && selectedStandardDiscussion)
        ? { folder: 'standard', discussion: selectedStandardDiscussion }
        : undefined;
      uploadTextToDrive(baseName + '.md', claudeExportText(), driveExtra).then(() => {
        driveSyncStatusEl.textContent = 'Réunion envoyée sur Drive (' + baseName + '.md).';
      }).catch((e) => {
        driveSyncStatusEl.textContent = 'Échec de l\'envoi de la réunion sur Drive : ' + e.message;
      });
      // Journal des questions-réponses du souffleur : fichier et dossier Drive
      // séparés de la réunion elle-même (dossier "Daijour/Souffleur - Questions-
      // réponses", créé automatiquement) — seulement si l'IA a effectivement
      // répondu à au moins une question pendant cette réunion.
      if (meetingQaLog.length) {
        uploadTextToDrive(baseName + '-questions-reponses.md', meetingQaExportText(), { folder: 'souffleur_qa' }).catch(() => {});
      }
    }

    if (currentAudioBlob && audioDirHandle) {
      const audioToSend = currentAudioBlob;
      saveAudioToLocalFolder(baseName + '.webm', audioToSend).then((res) => {
        audioFolderStatusEl.textContent = res.ok
          ? '✅ Audio enregistré dans le dossier (' + baseName + '.webm).'
          : 'Audio non enregistré sur le PC (' + (res.reason || 'dossier indisponible') + ').';
      }).catch((e) => {
        audioFolderStatusEl.textContent = 'Erreur écriture du fichier : ' + e.message;
      });
    }

    // Copie Drive de l'audio (en plus du dossier PC ci-dessus), dans le même
    // dossier unifié "Souffleur - Configuration" que la config/clés API.
    if (currentAudioBlob && driveConfig()) {
      const audioToSendDrive = currentAudioBlob;
      uploadAudioToDrive(baseName + '.webm', audioToSendDrive).then((res) => {
        driveSyncStatusEl.textContent = res.ok
          ? 'Audio envoyé sur Drive (' + baseName + '.webm).'
          : 'Échec de l\'envoi audio sur Drive : ' + (res.error || '');
      });
    }

    finalizedLines = [];
    meetingQaLog = [];
    recentText = '';
    recordedChunks = [];
    currentAudioBlob = null;
    transcriptEl.innerHTML = '';
    suggestionsEl.innerHTML = '<div class="hint">Les questions détectées, et les phrases contenant un mot-clé déclencheur, apparaissent ici.</div>';
    finalizeView.classList.add('hidden');
    showStep();
    setupView.classList.remove('hidden');
    setupView.classList.add('fade-in');
    setStatus('Réunion enregistrée. Prêt pour la suivante.', 'ok');
  });

  // ---------------- History ----------------
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem('souffleur_web_history') || '[]'); }
    catch (e) { return []; }
  }
  function saveHistoryList(hist) {
    try { localStorage.setItem('souffleur_web_history', JSON.stringify(hist)); } catch (e) {}
  }
  function saveMeetingToHistory(entry) {
    const hist = loadHistory();
    hist.unshift(entry);
    saveHistoryList(hist);
    renderGlobalStatusBar();
  }
  function deleteMeetingFromHistory(id) {
    const hist = loadHistory().filter((m) => m.id !== id);
    saveHistoryList(hist);
    deleteAudioRecording(id);
    renderHistory();
  }
  // Appelée quand une discussion Standard ("répertoire") est supprimée : son
  // message de confirmation annonce "et tout son contenu", donc on supprime
  // aussi les réunions d'historique liées à ce nom — sinon elles restent en
  // orphelines et continuent d'apparaître dans le filtre "Discussion" de
  // l'historique, alors que la discussion elle-même n'existe plus.
  function deleteHistoryByTopic(name) {
    const nameLower = name.toLowerCase();
    const toDelete = loadHistory().filter((m) => (m.topic || '').toLowerCase() === nameLower);
    if (!toDelete.length) return;
    const hist = loadHistory().filter((m) => (m.topic || '').toLowerCase() !== nameLower);
    saveHistoryList(hist);
    toDelete.forEach((m) => deleteAudioRecording(m.id));
    renderHistory();
  }
  // Nettoyage des réunions "orphelines" : des entrées d'historique restées
  // d'anciens tests/discussions supprimés AVANT que deleteHistoryByTopic()
  // (ci-dessus) n'existe — à l'époque, supprimer une discussion ne
  // supprimait pas ses réunions dans l'historique. Un seul clic au lieu de
  // devoir les supprimer une par une avec le 🗑 de chaque réunion.
  function cleanOrphanHistory() {
    const validNames = new Set(
      [...daijourDiscussions, ...standardDiscussions].map((d) => (d.name || '').toLowerCase())
    );
    const hist = loadHistory();
    const orphans = hist.filter((m) => !validNames.has((m.topic || '').toLowerCase()));
    if (!orphans.length) {
      setStatus('Aucune réunion orpheline trouvée.', 'ok');
      return;
    }
    const names = [...new Set(orphans.map((m) => m.topic || '(sans titre)'))];
    const ok = confirm(
      'Supprimer définitivement ' + orphans.length + ' réunion(s) de l\'historique dont la discussion n\'existe plus (' +
      names.join(', ') + ') ?'
    );
    if (!ok) return;
    const kept = hist.filter((m) => validNames.has((m.topic || '').toLowerCase()));
    saveHistoryList(kept);
    orphans.forEach((m) => deleteAudioRecording(m.id));
    renderHistory();
    setStatus(orphans.length + ' réunion(s) orpheline(s) supprimée(s).', 'ok');
  }
  cleanOrphanHistoryBtn.addEventListener('click', cleanOrphanHistory);

  // ---------------- Audio des réunions passées (IndexedDB) ----------------
  // Le localStorage ne peut pas stocker de gros fichiers binaires : les
  // enregistrements audio des réunions terminées sont donc gardés dans
  // IndexedDB (bien plus grande capacité), indexés par id de réunion.
  const AUDIO_DB_NAME = 'souffleur_web_audio';
  const AUDIO_STORE = 'recordings';
  function openAudioDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(AUDIO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(AUDIO_STORE)) {
          req.result.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function saveAudioRecording(id, blob) {
    try {
      const db = await openAudioDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE, 'readwrite');
        tx.objectStore(AUDIO_STORE).put({ id, blob });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) { /* best-effort : l'historique texte reste sauvegardé même si l'audio échoue */ }
  }
  async function loadAudioRecording(id) {
    try {
      const db = await openAudioDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).get(id);
        req.onsuccess = () => resolve(req.result ? req.result.blob : null);
        req.onerror = () => reject(req.error);
      });
    } catch (e) { return null; }
  }
  async function deleteAudioRecording(id) {
    try {
      const db = await openAudioDb();
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).delete(id);
    } catch (e) {}
  }
  function renderHistoryStats(hist) {
    const now = Date.now();
    const weekMs = 7 * 24 * 3600 * 1000;
    const thisWeek = hist.filter((m) => now - new Date(m.date).getTime() < weekMs).length;
    const pendingActions = hist.reduce(
      (acc, m) => acc + (m.actions || []).filter((a) => !a.done).length, 0
    );
    const tiles = [
      [hist.length, 'réunions au total'],
      [thisWeek, 'cette semaine'],
      [pendingActions, 'actions en attente'],
    ];
    historyStatsEl.innerHTML = tiles.map(([n, l]) =>
      '<div class="stat-tile"><div class="n">' + n + '</div><div class="l">' + l + '</div></div>'
    ).join('');
  }

  // Filtres/tri de l'historique : discussion et ordre, en plus du
  // regroupement par mois ci-dessous.
  function monthLabelFr(d) {
    const label = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  function populateHistoryDiscussionFilter(hist) {
    const names = Array.from(new Set(hist.map((m) => m.topic).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr'));
    const current = historyFilterDiscussionEl.value;
    historyFilterDiscussionEl.innerHTML = '<option value="">📁 Discussion : Toutes</option>' +
      names.map((n) => '<option value="' + escapeHtml(n) + '">' + escapeHtml(n) + '</option>').join('');
    if (names.includes(current)) historyFilterDiscussionEl.value = current;
  }
  historyFilterDiscussionEl.addEventListener('change', renderHistory);
  historySortOrderEl.addEventListener('change', renderHistory);
  // Recherche intelligente dans l'historique : au lieu du filtre mot-clé
  // ci-dessus (qui ne trouve que les discussions dont le NOM correspond),
  // on pose une question en langage naturel et l'IA répond en se basant sur
  // les réunions passées les plus pertinentes (recherche par mots-clés en
  // interne, comme pour les questions posées en direct — voir
  // historySearchContext), quelle que soit la discussion.
  async function askHistorySmartSearch() {
    const query = historySmartSearchInputEl.value.trim();
    if (!query) return;
    const groqKey = groqKeyEl.value.trim();
    const geminiKey = geminiKeyEl.value.trim();
    historySmartSearchAnswerEl.classList.remove('hidden');
    if (!groqKey && !geminiKey) {
      historySmartSearchAnswerEl.innerHTML = '<div class="hint">Pas de clé Groq/Gemini renseignée.</div>';
      return;
    }
    const ctx = historySearchContext(query);
    if (!ctx) {
      historySmartSearchAnswerEl.innerHTML = '<div class="hint">Rien trouvé dans l\'historique en rapport avec cette question.</div>';
      return;
    }
    historySmartSearchAnswerEl.innerHTML = '<span class="hint">🔎 Recherche...</span>';
    historySmartSearchBtn.disabled = true;
    const prompt = ctx + '\n\nQuestion posée par l\'utilisateur : ' + query + '\n\n' +
      'Réponds à cette question en français, de façon concise (3-5 phrases maximum), en te basant UNIQUEMENT sur les extraits de réunions ci-dessus. ' +
      'Si l\'information n\'y figure pas clairement, dis-le plutôt que de deviner.';
    try {
      const answer = await askAI(groqKey, geminiKey, prompt);
      historySmartSearchAnswerEl.innerHTML = '<div class="hint" style="white-space:pre-wrap; color:var(--text);">' + escapeHtml(answer || 'Pas de réponse générée.') + '</div>';
    } catch (e) {
      historySmartSearchAnswerEl.innerHTML = '<div class="hint">Erreur : ' + escapeHtml(e.message) + '</div>';
    }
    historySmartSearchBtn.disabled = false;
  }
  historySmartSearchBtn.addEventListener('click', askHistorySmartSearch);
  historySmartSearchInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') askHistorySmartSearch(); });
  function renderHistory() {
    const allHist = loadHistory();
    renderHistoryStats(allHist);
    populateHistoryDiscussionFilter(allHist);
    let hist = allHist.slice();
    const discFilter = historyFilterDiscussionEl.value;
    if (discFilter) hist = hist.filter((m) => m.topic === discFilter);
    if (historySortOrderEl.value === 'oldest') hist = hist.slice().reverse();
    if (hist.length === 0) {
      historyListEl.innerHTML = '<div class="hint">' +
        (allHist.length ? 'Aucune réunion ne correspond à ce filtre.' : 'Aucune réunion enregistrée pour l\'instant.') + '</div>';
      renderGlobalStatusBar();
      return;
    }
    historyListEl.innerHTML = '';
    let lastMonthKey = '';
    let staggerIdx = 0;
    hist.forEach((m) => {
      const dMonth = new Date(m.date);
      const monthKey = isNaN(dMonth) ? '' : dMonth.getFullYear() + '-' + dMonth.getMonth();
      if (monthKey && monthKey !== lastMonthKey) {
        lastMonthKey = monthKey;
        const monthHeader = document.createElement('div');
        monthHeader.className = 'history-month-header';
        monthHeader.textContent = monthLabelFr(dMonth);
        historyListEl.appendChild(monthHeader);
      }
      const item = document.createElement('div');
      item.className = 'history-item stagger-in';
      item.style.animationDelay = (Math.min(staggerIdx, 20) * 0.04) + 's';
      staggerIdx++;
      item.dataset.meetingId = m.id;
      const d = new Date(m.date);
      item.innerHTML = '<div class="title" style="display:flex; align-items:center; justify-content:space-between; gap:8px;">' +
        '<span>' + escapeHtml(m.topic) +
        '<span class="badge ' + (m.corrected ? 'ok' : 'warn') + '">' + (m.corrected ? 'Corrigée' : 'Brute') + '</span></span>' +
        '<button class="secondary small" type="button" data-delete-meeting title="Supprimer cette réunion de l\'historique">🗑 Supprimer</button></div>' +
        '<div class="meta">' + d.toLocaleString('fr-FR') + ' · ' + m.lines.length + ' lignes</div>';
      const deleteBtn = item.querySelector('[data-delete-meeting]');
      deleteBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (confirm('Supprimer définitivement cette réunion ("' + m.topic + '") de l\'historique ? Cette action est irréversible.')) {
          deleteMeetingFromHistory(m.id);
        }
      });
      const detail = document.createElement('div');
      detail.className = 'hidden hist-detail';
      detail.style.marginTop = '8px';
      detail.innerHTML =
        '<div class="hint"><b>Résumé</b></div><div style="margin-bottom:8px; white-space:pre-wrap;">' + escapeHtml(m.summary || '(aucun)') + '</div>' +
        '<div class="hint"><b>Actions</b></div><div style="margin-bottom:8px;">' + (m.actions.length ? m.actions.map((a) => '- [' + (a.done ? 'x' : ' ') + '] ' + escapeHtml(a.text)).join('<br>') : '(aucune)') + '</div>' +
        (m.correctedText ? '<div class="hint"><b>Transcription corrigée</b></div><div style="margin-bottom:8px; white-space:pre-wrap;">' + escapeHtml(m.correctedText) + '</div>' : '') +
        '<div class="hint"><b>Transcription brute</b></div><div style="white-space:pre-wrap;">' + m.lines.map((l) =>
          escapeHtml(labelFor(l.speakerKey, m.speakerNames) + ': ' + l.text) +
          (l.tr ? '<br><span style="color:var(--tr-color); font-style:italic;">' + escapeHtml(l.tr) + '</span>' : '')
        ).join('<br>') + '</div>' +
        (m.hasAudio
          ? '<div class="hint" style="margin-top:8px;"><b>Enregistrement audio</b></div>' +
            '<div class="audio-wrap"><button class="secondary small" data-load-audio>Charger l\'audio</button></div>'
          : '');
      let audioLoaded = false;
      item.addEventListener('click', (ev) => {
        if (ev.target && ev.target.dataset && ev.target.dataset.loadAudio !== undefined) return; // géré séparément
        detail.classList.toggle('hidden');
      });
      if (m.hasAudio) {
        const loadBtn = detail.querySelector('[data-load-audio]');
        loadBtn.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          if (audioLoaded) return;
          audioLoaded = true;
          loadBtn.textContent = 'Chargement...';
          const blob = await loadAudioRecording(m.id);
          const wrap = loadBtn.parentElement;
          if (!blob) {
            wrap.innerHTML = '<span class="hint">Audio introuvable (peut-être effacé du navigateur).</span>';
            return;
          }
          const url = URL.createObjectURL(blob);
          wrap.innerHTML = '';
          const audioEl = document.createElement('audio');
          audioEl.controls = true;
          audioEl.src = url;
          audioEl.style.width = '100%';
          const rateBtn = document.createElement('button');
          rateBtn.className = 'secondary small';
          rateBtn.type = 'button';
          rateBtn.textContent = '1x';
          rateBtn.style.marginTop = '6px';
          rateBtn.addEventListener('click', () => {
            const cur = PLAYBACK_RATES.indexOf(audioEl.playbackRate);
            const next = PLAYBACK_RATES[(cur + 1) % PLAYBACK_RATES.length];
            audioEl.playbackRate = next;
            rateBtn.textContent = next + 'x';
          });
          const dl = document.createElement('a');
          dl.href = url;
          dl.download = 'souffleur-' + m.date.slice(0, 10) + '.webm';
          dl.textContent = 'Télécharger';
          dl.style.display = 'inline-block';
          dl.style.marginTop = '6px';
          dl.style.marginLeft = '8px';
          wrap.appendChild(audioEl);
          wrap.appendChild(document.createElement('br'));
          wrap.appendChild(rateBtn);
          wrap.appendChild(dl);
        });
      }
      item.appendChild(detail);
      historyListEl.appendChild(item);
    });
    renderGlobalStatusBar();
  }

  // ---------------- Barre de statut globale (visible sur toutes les pages) ----------------
  function renderGlobalStatusBar() {
    if (!globalStatusBarEl) return;
    const hist = loadHistory();
    const pending = hist.reduce((acc, m) => acc + (m.actions || []).filter((a) => !a.done).length, 0);
    const aiActive = groqKeyEl.value.trim() ? 'Groq' : (geminiKeyEl.value.trim() ? 'Gemini' : (cohereKeyEl.value.trim() ? 'Cohere' : (sambanovaKeyEl.value.trim() ? 'SambaNova' : (museKeyEl.value.trim() ? 'OpenRouter' : (fallbackKeyEl.value.trim() ? '6ᵉ fournisseur' : null)))));
    const chips = [];
    const online = navigator.onLine;
    const recentNetIssue = Date.now() - lastNetworkErrorAt < 60000;
    let connLabel = '🌐 Connexion OK', connClass = 'ok';
    // 30/12/2026 : ce chip ne disait pas CE QUI avait échoué, juste "problème
    // de connexion API" — illisible pour Mohamed. Il ne signale d'ailleurs
    // qu'un échec RÉSEAU (TypeError, ex. DNS/Wi-Fi coupé) sur un des
    // fournisseurs, jamais une erreur HTTP normale (clé invalide, quota
    // dépassé...) : la chaîne de secours (Groq→Gemini→Cohere→SambaNova→
    // Muse→perso, voir raceStream) bascule déjà automatiquement sur le
    // fournisseur suivant dans tous ces cas, donc ce n'est pas bloquant en
    // soi — mais Mohamed doit pouvoir voir lequel a eu un souci réseau.
    let connTitle = 'État de la connexion réseau et des derniers appels IA';
    if (!online) { connLabel = '🔌 Hors ligne'; connClass = 'warn'; }
    else if (recentNetIssue) {
      connLabel = '⚠️ ' + (lastNetworkErrorProvider || 'un fournisseur') + ' injoignable';
      connClass = 'warn';
      connTitle = 'Échec réseau (pas une erreur de clé/quota) sur ' + (lastNetworkErrorProvider || 'un fournisseur') +
        ' il y a moins d\'1 min — l\'appli bascule automatiquement sur le fournisseur suivant, ce n\'est pas bloquant.';
    }
    chips.push('<span class="status-chip ' + connClass + '" title="' + connTitle + '">' + connLabel + '</span>');
    const usage = loadApiUsage();
    chips.push(
      '<span class="status-chip" title="Nombre de requêtes IA envoyées aujourd\'hui (indicatif, pas un quota exact)">' +
      '📊 Groq ' + (usage.groq || 0) + ' · Gemini ' + (usage.gemini || 0) + ' · Cohere ' + (usage.cohere || 0) + ' · SambaNova ' + (usage.sambanova || 0) + ' · Muse ' + (usage.muse || 0) + '</span>'
    );
    chips.push(
      '<span class="status-chip ' + (lfsFileHandle ? 'ok' : '') + '">' +
      (lfsFileHandle ? '💾 Fichier connecté' : '💾 Non connecté') + '</span>'
    );
    const unifiedClass = unifiedSyncState === 'ok' ? 'ok' : (unifiedSyncState === 'checking' ? 'warn' : 'err');
    // Le détail de l'erreur (unifiedSyncLastError) n'était affiché que dans
    // l'attribut title (infobulle au survol) : invisible sur mobile, qui
    // n'a pas de survol. Corrigé (28/12/2026) : on l'affiche directement
    // dans le texte de la pastille (tronqué), visible au tap comme au clic.
    const shortErr = unifiedSyncLastError ? (unifiedSyncLastError.length > 60 ? unifiedSyncLastError.slice(0, 60) + '…' : unifiedSyncLastError) : '';
    const unifiedLabel = unifiedSyncState === 'ok' ? '🟢 Drive synchronisé'
      : unifiedSyncState === 'checking' ? '🟡 Drive : connexion...'
      : unifiedSyncState === 'error' ? '🔴 Drive : erreur de synchro' + (shortErr ? ' (' + shortErr + ')' : '')
      : '🔴 Drive non connecté';
    chips.push(
      '<span class="status-chip ' + unifiedClass + '" title="' +
      escapeHtml(unifiedSyncState === 'error' ? unifiedSyncLastError : 'Synchro unifiée (config, clés API, historique, audio) avec le dossier Drive') +
      '">' + escapeHtml(unifiedLabel) + '</span>'
    );
    const lastUsedLabel = lastUsedProvider ? (PROVIDER_LABELS[lastUsedProvider] || lastUsedProvider) : null;
    chips.push(
      '<span class="status-chip ' + ((lastUsedLabel || aiActive) ? 'ok' : 'warn') + '" title="' +
      (lastUsedLabel ? 'Dernier fournisseur à avoir réellement répondu' : 'Ordre de priorité des clés configurées — aucune réponse reçue pour l\'instant') + '">' +
      (lastUsedLabel ? '🤖 Répond via : ' + lastUsedLabel : (aiActive ? '🤖 IA active : ' + aiActive : '🤖 Aucune clé IA')) + '</span>'
    );
    chips.push(
      '<span class="status-chip clickable' + (pending > 0 ? ' warn' : '') + '" id="statusPendingChip" title="Voir dans l\'historique">' +
      '✅ ' + pending + ' action' + (pending > 1 ? 's' : '') + ' en attente</span>'
    );
    globalStatusBarEl.innerHTML = chips.join('');
    const pendingChip = $('statusPendingChip');
    if (pendingChip) {
      pendingChip.addEventListener('click', () => { tabHistoryBtn.click(); });
    }
  }

  // ---------------- Recherche globale (historique + glossaire + discussions) ----------------
  // Extrait de texte autour du terme recherché (avec "…" si tronqué), pour
  // montrer OÙ exactement le mot a été trouvé plutôt que juste dans quelle
  // réunion/discussion — plus utile qu'un simple nom de discussion.
  function excerptAround(text, q, radius) {
    if (!text) return '';
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return '';
    const start = Math.max(0, idx - radius);
    const end = Math.min(text.length, idx + q.length + radius);
    let snippet = text.slice(start, end).trim();
    if (start > 0) snippet = '…' + snippet;
    if (end < text.length) snippet = snippet + '…';
    return snippet;
  }
  function highlightTerm(escapedText, qRaw) {
    const esc = escapeHtml(qRaw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!esc) return escapedText;
    return escapedText.replace(new RegExp('(' + esc + ')', 'ig'), '<mark class="search-hit">$1</mark>');
  }
  // Surlignage de TOUTES les occurrences du terme dans une réunion ouverte
  // depuis la recherche globale, façon "Rechercher" de Word : on marche sur
  // les nœuds de texte (jamais sur le HTML brut, pour ne pas casser les
  // balises existantes), on enveloppe chaque occurrence dans <mark>, puis on
  // ajoute une petite barre "x / N" avec précédent/suivant pour naviguer.
  function highlightOccurrencesInElement(root, qRaw) {
    const q = (qRaw || '').trim();
    if (!q) return 0;
    const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && node.parentElement.closest('mark.search-hit')) continue;
      textNodes.push(node);
    }
    let count = 0;
    textNodes.forEach((tn) => {
      const text = tn.nodeValue;
      re.lastIndex = 0;
      if (!re.test(text)) return;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (m.index > lastIndex) frag.appendChild(document.createTextNode(text.slice(lastIndex, m.index)));
        const mark = document.createElement('mark');
        mark.className = 'search-hit';
        mark.textContent = m[0];
        frag.appendChild(mark);
        count++;
        lastIndex = m.index + m[0].length;
      }
      if (lastIndex < text.length) frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      tn.parentNode.replaceChild(frag, tn);
    });
    return count;
  }
  function showHistorySearchNav(detailEl, qRaw) {
    const old = detailEl.querySelector('.hist-search-nav');
    if (old) old.remove();
    detailEl.querySelectorAll('mark.search-hit').forEach((mk) => mk.classList.remove('active'));
    highlightOccurrencesInElement(detailEl, qRaw);
    const marks = [...detailEl.querySelectorAll('mark.search-hit')];
    if (!marks.length) return;
    const nav = document.createElement('div');
    nav.className = 'hist-search-nav';
    nav.innerHTML =
      '<span class="hist-search-count"></span>' +
      '<button type="button" class="secondary small" data-nav="prev" title="Occurrence précédente">‹</button>' +
      '<button type="button" class="secondary small" data-nav="next" title="Occurrence suivante">›</button>' +
      '<button type="button" class="secondary small" data-nav="close" title="Fermer la recherche">✕</button>';
    detailEl.insertBefore(nav, detailEl.firstChild);
    let idx = 0;
    const countEl = nav.querySelector('.hist-search-count');
    function goTo(i) {
      marks.forEach((mk) => mk.classList.remove('active'));
      idx = (i + marks.length) % marks.length;
      marks[idx].classList.add('active');
      marks[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
      countEl.textContent = (idx + 1) + ' / ' + marks.length;
    }
    nav.querySelector('[data-nav="prev"]').addEventListener('click', (ev) => { ev.stopPropagation(); goTo(idx - 1); });
    nav.querySelector('[data-nav="next"]').addEventListener('click', (ev) => { ev.stopPropagation(); goTo(idx + 1); });
    nav.querySelector('[data-nav="close"]').addEventListener('click', (ev) => {
      ev.stopPropagation();
      marks.forEach((mk) => mk.replaceWith(document.createTextNode(mk.textContent)));
      nav.remove();
    });
    goTo(0);
  }
  function runGlobalSearch(qRaw) {
    const q = qRaw.trim().toLowerCase();
    if (q.length < 2) { globalSearchResultsEl.classList.add('hidden'); globalSearchResultsEl.innerHTML = ''; return; }
    const hist = loadHistory();
    const histMatches = [];
    hist.forEach((m) => {
      const lineHit = (m.lines || []).find((l) => (l.text || '').toLowerCase().includes(q));
      const summaryHit = !lineHit && (m.summary || '').toLowerCase().includes(q);
      const topicHit = (m.topic || '').toLowerCase().includes(q);
      if (!lineHit && !summaryHit && !topicHit) return;
      let whereLabel = '';
      let excerpt = '';
      if (lineHit) {
        whereLabel = labelFor(lineHit.speakerKey, m.speakerNames) + ' :';
        excerpt = excerptAround(lineHit.text, q, 45);
      } else if (summaryHit) {
        whereLabel = 'Résumé :';
        excerpt = excerptAround(m.summary, q, 45);
      }
      histMatches.push({ m, whereLabel, excerpt });
    });
    histMatches.splice(6);
    const glossMatches = [];
    glossary.forEach((g) => {
      const termHit = g.term.toLowerCase().includes(q);
      const defHit = !termHit && (g.def || '').toLowerCase().includes(q);
      if (!termHit && !defHit) return;
      glossMatches.push({ g, excerpt: defHit ? excerptAround(g.def, q, 45) : (g.def || '') });
    });
    glossMatches.splice(6);
    const discMatches = standardDiscussions.filter((d) => d.name.toLowerCase().includes(q)).slice(0, 6);

    let html = '';
    if (histMatches.length) {
      html += '<div class="res-group">Réunions</div>';
      histMatches.forEach(({ m, whereLabel, excerpt }) => {
        html += '<button type="button" class="res-item" data-kind="hist" data-id="' + escapeHtml(m.id) + '">' +
          '<div class="res-item-title">' + escapeHtml(m.topic || '(sans titre)') + '</div>' +
          (excerpt
            ? '<div class="res-item-excerpt">' +
              (whereLabel ? '<span class="res-item-where">' + escapeHtml(whereLabel) + '</span> ' : '') +
              highlightTerm(escapeHtml(excerpt), q) + '</div>'
            : '') +
          '</button>';
      });
    }
    if (glossMatches.length) {
      html += '<div class="res-group">Glossaire</div>';
      glossMatches.forEach(({ g, excerpt }) => {
        html += '<button type="button" class="res-item" data-kind="gloss" data-term="' + escapeHtml(g.term) + '">' +
          '<div class="res-item-title">' + highlightTerm(escapeHtml(g.term), q) + '</div>' +
          (excerpt ? '<div class="res-item-excerpt">' + highlightTerm(escapeHtml(excerpt), q) + '</div>' : '') +
          '</button>';
      });
    }
    if (discMatches.length) {
      html += '<div class="res-group">Discussions</div>';
      discMatches.forEach((d) => {
        html += '<button type="button" class="res-item" data-kind="disc">' + highlightTerm(escapeHtml(d.name), q) + '</button>';
      });
    }
    if (!html) html = '<div class="res-empty">Aucun résultat pour "' + escapeHtml(qRaw.trim()) + '".</div>';
    globalSearchResultsEl.innerHTML = html;
    globalSearchResultsEl.classList.remove('hidden');
    globalSearchResultsEl.querySelectorAll('[data-kind="hist"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qForHighlight = globalSearchInput.value.trim();
        tabHistoryBtn.click();
        globalSearchResultsEl.classList.add('hidden');
        globalSearchInput.value = '';
        setTimeout(() => {
          const match = historyListEl.querySelector('[data-meeting-id="' + CSS.escape(btn.dataset.id) + '"]');
          if (!match) return;
          match.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const detailEl = match.querySelector('.hist-detail');
          if (detailEl) {
            detailEl.classList.remove('hidden');
            // On attend le prochain tick pour laisser le scroll démarrer
            // avant de recentrer sur la première occurrence surlignée.
            setTimeout(() => showHistorySearchNav(detailEl, qForHighlight), 150);
          }
        }, 50);
      });
    });
    globalSearchResultsEl.querySelectorAll('[data-kind="gloss"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const term = btn.dataset.term || '';
        tabSettingsBtn.click();
        setSettingsCat('connaissances'); // sinon le panneau Glossaire reste caché (mauvaise catégorie active) et le scroll ne montre rien
        globalSearchResultsEl.classList.add('hidden');
        globalSearchInput.value = '';
        if (glossaryFilterEl) {
          glossaryFilterEl.value = term;
          renderGlossary();
        }
        setTimeout(() => glossaryListEl.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      });
    });
    globalSearchResultsEl.querySelectorAll('[data-kind="disc"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tabMeetingBtn.click();
        globalSearchResultsEl.classList.add('hidden');
        globalSearchInput.value = '';
      });
    });
  }
  if (globalSearchInput) {
    globalSearchInput.addEventListener('input', () => runGlobalSearch(globalSearchInput.value));
    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('.sidebar-search')) globalSearchResultsEl.classList.add('hidden');
    });
  }

  // ---------------- Nouveautés (changelog statique) ----------------
  const CHANGELOG = [
    ['Déc. 2026', ['Écran de réglages réorganisé en 2 colonnes', 'Bouton Supprimer dans l\'historique', 'Barre de statut, recherche globale, export complet']],
    ['Déc. 2026', ['Animations d\'interface (cartes, écoute, transitions)', 'Bouton ▶ pour réécouter un passage audio exact', 'Retranscription complète via Whisper (option)']],
    ['Nov. 2026', ['Correction automatique de la transcription par IA', 'Mémoire des intervenants d\'une réunion à l\'autre']],
  ];
  if (changelogBtn) {
    changelogBtn.addEventListener('click', () => {
      const open = !changelogPopoverEl.classList.contains('hidden');
      if (open) { changelogPopoverEl.classList.add('hidden'); return; }
      changelogPopoverEl.innerHTML = CHANGELOG.map(([ver, items]) =>
        '<div class="cl-v">' + escapeHtml(ver) + '</div><ul>' + items.map((i) => '<li>' + escapeHtml(i) + '</li>').join('') + '</ul>'
      ).join('');
      changelogPopoverEl.classList.remove('hidden');
    });
    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('#changelogPopover') && ev.target !== changelogBtn) changelogPopoverEl.classList.add('hidden');
    });
  }

  // ---------------- Export complet (config sans clés + glossaire + discussions + historique) ----------------
  // Version 2 du format (souffleurExportVersion: 2) : ajoute les discussions
  // Daijour, les mots-clés déclencheurs et la mémoire des intervenants, qui
  // manquaient jusqu'ici — une sauvegarde "Tout exporter" ne couvrait pas
  // vraiment "tout". Toujours aucune clé API ni audio dans le fichier.
  const importAllBtn = $('importAllBtn');
  const importAllFile = $('importAllFile');
  const exportImportStatusEl = $('exportImportStatus');
  function buildExportBundle() {
    return {
      souffleurExportVersion: 2,
      exportedAt: new Date().toISOString(),
      note: 'Les clés API ne sont jamais incluses dans cet export, pour ta sécurité. L\'audio des réunions (gardé séparément dans le navigateur) n\'est pas inclus non plus.',
      myName: myNameInput.value,
      glossary,
      standardDiscussions,
      standardKb,
      discussionNotes,
      history: loadHistory(),
      daijourDiscussions: JSON.parse(localStorage.getItem('souffleur_web_daijour_discussions') || 'null'),
      triggerKeywords: JSON.parse(localStorage.getItem('souffleur_web_keywords') || 'null'),
      speakerMemory: JSON.parse(localStorage.getItem('souffleur_web_speaker_memory') || 'null'),
    };
  }
  if (exportAllBtn) {
    exportAllBtn.addEventListener('click', () => {
      const bundle = buildExportBundle();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'souffleur-export-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  }
  // ---------------- Import (restaure un export fait par ce même bouton) ----------------
  async function importAllFromFile(file) {
    try {
      const text = await file.text();
      const bundle = JSON.parse(text);
      if (!bundle || typeof bundle !== 'object') throw new Error('Fichier invalide (format inattendu).');
      if (!confirm('Importer cette sauvegarde va REMPLACER les discussions, l\'historique, le glossaire et la mémoire actuels sur cet appareil (les clés API ne sont pas touchées). Continuer ?')) {
        return;
      }
      let restoredCount = 0;
      if (typeof bundle.myName === 'string') { myNameInput.value = bundle.myName; restoredCount++; }
      if (Array.isArray(bundle.glossary)) { glossary = bundle.glossary; saveGlossary(); restoredCount++; }
      if (bundle.standardDiscussions && typeof bundle.standardDiscussions === 'object') {
        standardDiscussions = bundle.standardDiscussions; saveStandardDiscussions(); restoredCount++;
      }
      if (bundle.standardKb && typeof bundle.standardKb === 'object') {
        standardKb = bundle.standardKb; saveStandardKb(); restoredCount++;
      }
      if (bundle.discussionNotes && typeof bundle.discussionNotes === 'object') {
        discussionNotes = bundle.discussionNotes; saveDiscussionNotes(); restoredCount++;
      }
      if (Array.isArray(bundle.history)) { saveHistoryList(bundle.history); restoredCount++; }
      if (bundle.daijourDiscussions) { localStorage.setItem('souffleur_web_daijour_discussions', JSON.stringify(bundle.daijourDiscussions)); restoredCount++; }
      if (bundle.triggerKeywords) { localStorage.setItem('souffleur_web_keywords', JSON.stringify(bundle.triggerKeywords)); restoredCount++; }
      if (bundle.speakerMemory) { localStorage.setItem('souffleur_web_speaker_memory', JSON.stringify(bundle.speakerMemory)); restoredCount++; }
      if (!restoredCount) throw new Error('Aucune donnée reconnue dans ce fichier.');
      exportImportStatusEl.textContent = '✅ Sauvegarde restaurée. Rechargement...';
      exportImportStatusEl.className = 'status ok';
      setTimeout(() => location.reload(), 1200);
    } catch (e) {
      exportImportStatusEl.textContent = '⚠️ Échec de l\'import : ' + e.message;
      exportImportStatusEl.className = 'status err';
    }
  }
  if (importAllBtn) importAllBtn.addEventListener('click', () => importAllFile.click());
  if (importAllFile) importAllFile.addEventListener('change', () => {
    const file = importAllFile.files && importAllFile.files[0];
    importAllFile.value = '';
    if (file) importAllFromFile(file);
  });

  // ---------------- Catégories de la page Réglages (onglets verticaux) ----------------
  const settingsCatBtns = document.querySelectorAll('.settings-cat-btn');
  const sidebarSettingsSublinks = document.querySelectorAll('.sidebar-sublink');
  function setSettingsCat(cat) {
    document.querySelectorAll('.settings-cat-panel').forEach((p) => {
      p.classList.toggle('hidden', p.dataset.settingsCat !== cat);
    });
    settingsCatBtns.forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
    sidebarSettingsSublinks.forEach((b) => b.classList.toggle('active', b.dataset.settingsCat === cat));
    try { localStorage.setItem('souffleur_web_settings_cat', cat); } catch (e) {}
    if (cat === 'essentiel') renderApiUsageHistoryChart(); // toujours recalculé à l'ouverture, jamais une vue périmée
  }
  settingsCatBtns.forEach((b) => b.addEventListener('click', () => setSettingsCat(b.dataset.cat)));
  // Sous-liens de la sidebar : amènent directement sur la bonne catégorie,
  // depuis n'importe quel onglet (Réunion, Historique...).
  sidebarSettingsSublinks.forEach((b) => b.addEventListener('click', () => {
    showTab(tabSettingsBtn, tabSettings);
    setSettingsCat(b.dataset.settingsCat);
  }));
  let savedSettingsCat = 'essentiel';
  try { savedSettingsCat = localStorage.getItem('souffleur_web_settings_cat') || 'essentiel'; } catch (e) {}
  setSettingsCat(savedSettingsCat);

  // ---------------- Sauvegarde locale sur fichier (File System Access API) ----------------
  // Permet de connecter l'app à un fichier JSON choisi sur le PC (par ex. dans
  // un dossier déjà synchronisé par Google Drive/OneDrive installé sur la
  // machine) : toute la config + historique y est écrite automatiquement à
  // chaque modification, et rechargée à l'ouverture. Aucun compte Google
  // requis ici — contrairement au champ "driveUrl/driveToken" existant qui
  // sert uniquement à la synchro des discussions Daijour via Apps Script.
  const LFS_KEYS = [
    'souffleur_web_theme', 'souffleur_web_speaker_memory', 'souffleur_web_daijour_discussions',
    'souffleur_web_standard_discussions', 'souffleur_web_standard_kb', 'souffleur_web_config',
    'souffleur_web_toasts_enabled', 'souffleur_web_desktop_notif', 'souffleur_web_glossary',
    'souffleur_web_keywords', 'souffleur_web_qa_history', 'souffleur_web_history',
    'souffleur_web_discussion_notes',
    // 30/12/2026 : les compteurs d'usage par fournisseur IA (groq/gemini/...)
    // et leur historique 30 jours manquaient ici — après restauration sur un
    // autre appareil/navigateur, tout le reste revenait mais le graphique
    // d'usage repartait de zéro. Mohamed veut que "tout l'historique" soit
    // dans le fichier de sauvegarde (local ou Drive), donc on les ajoute.
    'souffleur_web_api_usage', 'souffleur_web_api_usage_history',
  ];
  const LFS_DB = 'souffleur_fs_handles', LFS_STORE = 'handles', LFS_KEY = 'backupFile';
  const lfsStatusEl = $('lfsStatus');
  const lfsActionsNoneEl = $('lfsActionsNone');
  const lfsActionsConnectedEl = $('lfsActionsConnected');
  const lfsActionsPermissionEl = $('lfsActionsPermission');
  const lfsCreateBtn = $('lfsCreateBtn');
  const lfsOpenBtn = $('lfsOpenBtn');
  const lfsReloadBtn = $('lfsReloadBtn');
  const lfsForgetBtn = $('lfsForgetBtn');
  const lfsReconnectBtn = $('lfsReconnectBtn');
  let lfsFileHandle = null;
  let lfsSyncTimer = null;

  function lfsOpenDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(LFS_DB, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(LFS_STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function lfsSaveHandle(handle) {
    const db = await lfsOpenDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LFS_STORE, 'readwrite');
      tx.objectStore(LFS_STORE).put(handle, LFS_KEY);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  async function lfsLoadHandle() {
    const db = await lfsOpenDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LFS_STORE, 'readonly');
      const req = tx.objectStore(LFS_STORE).get(LFS_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  async function lfsClearHandle() {
    const db = await lfsOpenDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LFS_STORE, 'readwrite');
      tx.objectStore(LFS_STORE).delete(LFS_KEY);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  function lfsSetUi(state, extra) {
    lfsActionsNoneEl.classList.toggle('hidden', state !== 'none');
    lfsActionsConnectedEl.classList.toggle('hidden', state !== 'connected' && state !== 'error');
    lfsActionsPermissionEl.classList.toggle('hidden', state !== 'needs-permission');
    const name = lfsFileHandle ? lfsFileHandle.name : '';
    if (state === 'none') lfsStatusEl.textContent = 'Non configuré — aucune sauvegarde automatique sur fichier.';
    if (state === 'connected') lfsStatusEl.textContent = '✅ Connecté à "' + name + '" — dernière sauvegarde : ' + (extra || new Date()).toLocaleTimeString('fr-FR');
    if (state === 'needs-permission') lfsStatusEl.textContent = '🔒 Fichier "' + name + '" connu mais l\'accès doit être reconfirmé (sécurité du navigateur, une fois par session).';
    if (state === 'error') lfsStatusEl.textContent = '⚠️ Erreur de sauvegarde sur "' + name + '" : ' + (extra || '');
    renderGlobalStatusBar();
  }
  async function lfsWriteNow() {
    if (!lfsFileHandle) return;
    try {
      const perm = await lfsFileHandle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') { lfsSetUi('needs-permission'); return; }
      const data = {};
      LFS_KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) data[k] = v; });
      const writable = await lfsFileHandle.createWritable();
      await writable.write(JSON.stringify(data));
      await writable.close();
      lfsSetUi('connected');
    } catch (e) { lfsSetUi('error', e.message); }
  }
  function scheduleLocalFileSync() {
    if (!lfsFileHandle) return;
    clearTimeout(lfsSyncTimer);
    lfsSyncTimer = setTimeout(lfsWriteNow, 1500);
  }
  async function lfsReadAndApply() {
    if (!lfsFileHandle) return;
    try {
      const perm = await lfsFileHandle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') { lfsSetUi('needs-permission'); return; }
      const file = await lfsFileHandle.getFile();
      const text = await file.text();
      if (text && text.trim()) {
        const data = JSON.parse(text);
        Object.keys(data).forEach((k) => { if (LFS_KEYS.indexOf(k) !== -1) localStorage.setItem(k, data[k]); });
        loadConfig();
        renderDiscussionCards();
        renderStandardDiscussionCards();
        renderGlobalStatusBar(); // reflète tout de suite les compteurs d'usage restaurés
      }
      lfsSetUi('connected');
    } catch (e) { lfsSetUi('error', e.message); }
  }
  async function lfsConnect(handle) {
    lfsFileHandle = handle;
    try { await lfsSaveHandle(handle); } catch (e) {}
    await lfsReadAndApply();
  }
  if (!window.showSaveFilePicker || !window.showOpenFilePicker) {
    lfsActionsNoneEl.innerHTML = '';
    lfsStatusEl.textContent = 'Non disponible dans ce navigateur (nécessite Chrome ou Edge).';
  } else {
    lfsCreateBtn.addEventListener('click', async () => {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'souffleur-sauvegarde.json',
          types: [{ description: 'Sauvegarde Souffleur', accept: { 'application/json': ['.json'] } }],
        });
        await lfsConnect(handle);
        scheduleLocalFileSync();
      } catch (e) { /* annulé par l'utilisateur */ }
    });
    lfsOpenBtn.addEventListener('click', async () => {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [{ description: 'Sauvegarde Souffleur', accept: { 'application/json': ['.json'] } }],
        });
        await lfsConnect(handle);
      } catch (e) { /* annulé par l'utilisateur */ }
    });
    lfsReloadBtn.addEventListener('click', () => lfsReadAndApply());
    lfsForgetBtn.addEventListener('click', async () => {
      lfsFileHandle = null;
      try { await lfsClearHandle(); } catch (e) {}
      lfsSetUi('none');
    });
    lfsReconnectBtn.addEventListener('click', async () => {
      if (!lfsFileHandle) return;
      try {
        const perm = await lfsFileHandle.requestPermission({ mode: 'readwrite' });
        if (perm === 'granted') await lfsReadAndApply();
        else lfsSetUi('needs-permission');
      } catch (e) { lfsSetUi('error', e.message); }
    });
  }
  async function initLocalFileSync() {
    if (!window.showSaveFilePicker) return;
    try {
      const handle = await lfsLoadHandle();
      if (handle) { lfsFileHandle = handle; await lfsReadAndApply(); }
    } catch (e) { /* pas de fichier connecté précédemment */ }
  }

  // ---------------- Synchronisation unifiée Google Drive ----------------
  // Même principe que la sauvegarde locale sur fichier ci-dessus (mêmes
  // LFS_KEYS, donc y compris les clés API), mais vers un dossier Drive
  // partagé entre tous les appareils (PC, téléphone, navigateur neuf), via
  // la même passerelle Apps Script que driveUrl/driveToken. Permet à une
  // app ouverte pour la première fois sur un appareil de récupérer toute
  // la config sans tout ressaisir. L'audio passe par uploadAudioToDrive
  // (voir plus haut), déclenché séparément à la fin de chaque réunion.
  let unifiedSyncTimer = null;
  let unifiedSyncState = 'off'; // off | checking | ok | error
  let unifiedSyncLastError = '';
  function setUnifiedSyncState(state, extra) {
    unifiedSyncState = state;
    unifiedSyncLastError = extra || '';
    renderGlobalStatusBar();
  }
  function unifiedSyncData() {
    const data = {};
    LFS_KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) data[k] = v; });
    return data;
  }
  // Un envoi complet (34 tranches sur un gros config.json) peut prendre
  // plusieurs secondes. Si une autre modif locale redéclenche un envoi
  // pendant que le précédent tourne encore, les deux écrivaient en même
  // temps sur le même fichier Drive et le corrompaient (coupure en plein
  // milieu d'une chaîne JSON, à une position différente à chaque fois) :
  // bug réel trouvé le 28/12/2026. Un seul envoi à la fois désormais ; un
  // déclenchement pendant qu'un envoi tourne est simplement rejoué juste
  // après, jamais en parallèle.
  let unifiedPushInFlight = false;
  let unifiedPushPending = false;
  async function unifiedPushConfig() {
    const cfg = driveConfig();
    if (!cfg) { setUnifiedSyncState('off'); return; }
    if (unifiedPushInFlight) { unifiedPushPending = true; return; }
    unifiedPushInFlight = true;
    try {
      await uploadWholeToDrive('config.json', JSON.stringify(unifiedSyncData()), { folder: 'config_rag' });
      setUnifiedSyncState('ok');
    } catch (e) { setUnifiedSyncState('error', e.message); }
    unifiedPushInFlight = false;
    if (unifiedPushPending) { unifiedPushPending = false; unifiedPushConfig(); }
  }
  function scheduleUnifiedPush() {
    if (!driveConfig()) return;
    clearTimeout(unifiedSyncTimer);
    unifiedSyncTimer = setTimeout(unifiedPushConfig, 2000);
  }
  async function unifiedPullConfig() {
    const cfg = driveConfig();
    if (!cfg) { setUnifiedSyncState('off'); return; }
    setUnifiedSyncState('checking');
    try {
      const sep = cfg.url.includes('?') ? '&' : '?';
      const res = await fetch(cfg.url + sep + 'token=' + encodeURIComponent(cfg.token) + '&mode=config_read');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.exists && data.data) {
        const parsed = JSON.parse(data.data);
        Object.keys(parsed).forEach((k) => { if (LFS_KEYS.indexOf(k) !== -1) localStorage.setItem(k, parsed[k]); });
        loadConfig();
        renderDiscussionCards();
        renderStandardDiscussionCards();
        renderGlobalStatusBar(); // reflète tout de suite les compteurs d'usage restaurés
      }
      setUnifiedSyncState('ok');
    } catch (e) { setUnifiedSyncState('error', e.message); }
  }
  async function initUnifiedDriveSync() {
    if (!driveConfig()) { setUnifiedSyncState('off'); return; }
    await unifiedPullConfig(); // au premier chargement sur un appareil, récupère tout depuis le Drive
  }

  // Toute écriture souffleur_web_* dans localStorage déclenche une
  // sauvegarde (différée) sur le fichier connecté, s'il y en a un, et sur
  // le dossier Drive unifié s'il est configuré.
  (function () {
    const _setItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (key, value) {
      _setItem(key, value);
      if (typeof key === 'string' && key.indexOf('souffleur_web_') === 0) {
        scheduleLocalFileSync();
        scheduleUnifiedPush();
      }
    };
  })();

  loadDiscussionNotes();
  loadConfig();
  mergeDaijourDiscussions(SEED_DAIJOUR_DISCUSSIONS);
  mergeGlossary(SEED_GLOSSARY);
  renderStartChecklist();
  renderDashboardHome();
  showStep();
  initLocalFileSync();
  // Vérif crédit Deepgram automatique au chargement de l'app (affiche le
  // solde sans attendre un clic sur le bouton ni le démarrage d'une
  // réunion) ; reste silencieuse si rien n'est configuré.
  checkDeepgramBalance(true).catch(() => {});
  window.addEventListener('online', renderGlobalStatusBar);
  window.addEventListener('offline', renderGlobalStatusBar);
  renderGlobalStatusBar();
  // Synchronise automatiquement au chargement si Drive est déjà configuré,
  // pour que le glossaire soit prêt sans clic manuel à chaque session.
  if (driveConfig()) performDriveSync();
  // Récupère la config unifiée (clés API incluses) depuis le Drive, pour
  // qu'un appareil/navigateur neuf n'ait rien à ressaisir manuellement.
  initUnifiedDriveSync();
})();
