// Vérifie l'optimisation ajoutée le 24/12/2026 (seuil ramené à 15s le même
// jour, et généralisée au son système dans la foulée — voir
// sys-silence-pause.spec.js) : pause/reprise automatique du socket Deepgram
// micro pendant les silences prolongés, pour réduire le temps de connexion
// facturé (Deepgram facture au temps de connexion, pas au volume de parole
// réel — voir micSilenceTick()/pauseMicSocketForSilence()/
// resumeMicSocketFromSilence() dans docs/app.js).
//
// On pilote micSilenceTick() directement (un "tick" = un échantillon), sans
// attendre SILENCE_PAUSE_MS de vrai temps réel : un faux micAnalyser
// renvoie un niveau contrôlé (silence ou parole) à chaque appel.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // Simule une réunion en cours, avec micro connecté.
      liveView.classList.remove('hidden');
      micConnected = true;
      micStream = {}; // juste besoin d'être "truthy"

      // Faux analyser : son niveau est piloté par la variable fakeLevel
      // (0 = silence total, 1 = parole franche), en écrivant des échantillons
      // Uint8 cohérents avec le calcul RMS de currentMicLevel().
      let fakeLevel = 0;
      micAnalyser = {
        fftSize: 512,
        getByteTimeDomainData: (data) => {
          const deviation = Math.round(fakeLevel * 128);
          for (let i = 0; i < data.length; i++) {
            data[i] = 128 + (i % 2 === 0 ? deviation : -deviation);
          }
        },
      };

      // Faux socket micro Deepgram, déjà ouvert — avec un onclose qui, s'il
      // était encore appelé après coup (comme le ferait un vrai navigateur
      // fermant le socket), afficherait l'avertissement "fermée" : ça permet
      // de vérifier que pauseMicSocketForSilence() le désarme bien avant de
      // fermer, exactement comme le reste du code le fait déjà pour les
      // fermetures volontaires de wsSys/wsMic.
      let wsMicClosed = false;
      let micRecorderStopped = false;
      let warnStatusSeen = false;
      const realSetStatus = setStatus;
      setStatus = function (msg, kind) {
        if (kind === 'warn' && /Connexion Deepgram \\(micro\\) fermée/.test(msg)) warnStatusSeen = true;
        return realSetStatus(msg, kind);
      };
      const fakeWsMic = {
        readyState: WebSocket.OPEN,
        onclose: () => { setStatus('Connexion Deepgram (micro) fermée.', 'warn'); },
        close: () => { wsMicClosed = true; fakeWsMic.readyState = WebSocket.CLOSED; },
      };
      wsMic = fakeWsMic;
      micRecorder = { stop: () => { micRecorderStopped = true; } };

      // openMicSocket() ouvrirait un vrai WebSocket réseau (Deepgram) : on le
      // remplace par un espion pour rester hors-ligne et déterministe.
      let openMicSocketCalls = 0;
      openMicSocket = function () { openMicSocketCalls++; };

      // currentMicLevel() : vérifie que le faux analyser produit bien un
      // niveau cohérent avec fakeLevel (silence proche de 0, parole nette
      // au-dessus du seuil).
      fakeLevel = 0;
      const levelSilence = currentMicLevel();
      fakeLevel = 0.3;
      const levelSpeech = currentMicLevel();
      const levelComputationOk = levelSilence < SILENCE_THRESHOLD && levelSpeech >= SILENCE_THRESHOLD;

      // --- Silence prolongé : le socket micro doit se fermer, sans warning ---
      fakeLevel = 0;
      const ticksNeeded = Math.ceil(SILENCE_PAUSE_MS / SILENCE_CHECK_MS);
      for (let i = 0; i < ticksNeeded; i++) micSilenceTick();
      const pausedAfterSilence = micPausedForSilence === true && wsMic === null && wsMicClosed === true && micRecorderStopped === true;
      const oncloseWasDisarmed = fakeWsMic.onclose === null; // désarmé par pauseMicSocketForSilence() avant close()
      const noWarningShown = warnStatusSeen === false;

      // --- La parole reprend : il faut la rouvrir, après confirmation (pas sur 1 seul tick bruyant) ---
      fakeLevel = 0.3;
      micSilenceTick(); // 1er tick fort : pas encore assez pour SPEECH_CONFIRM_SAMPLES
      const notYetResumedOnFirstTick = openMicSocketCalls === 0;
      for (let i = 1; i < SPEECH_CONFIRM_SAMPLES; i++) micSilenceTick();
      const resumedAfterConfirm = openMicSocketCalls === 1 && micPausedForSilence === false;

      // --- Pas de pause si la réunion est terminée (liveView caché) ---
      liveView.classList.add('hidden');
      wsMic = { readyState: WebSocket.OPEN, onclose: null, close: () => { wsMicClosed = true; } };
      micRecorderStopped = false;
      fakeLevel = 0;
      for (let i = 0; i < ticksNeeded; i++) micSilenceTick();
      const ignoredWhenMeetingEnded = micRecorderStopped === false && wsMic !== null;

      window.__TEST__ = {
        done: true,
        levelComputationOk: levelComputationOk,
        pausedAfterSilence: pausedAfterSilence,
        oncloseWasDisarmed: oncloseWasDisarmed,
        noWarningShown: noWarningShown,
        notYetResumedOnFirstTick: notYetResumedOnFirstTick,
        resumedAfterConfirm: resumedAfterConfirm,
        ignoredWhenMeetingEnded: ignoredWhenMeetingEnded,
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
  checks.push({ ok: result.levelComputationOk === true, label: 'currentMicLevel() distingue silence et parole via le seuil SILENCE_THRESHOLD' });
  checks.push({ ok: result.pausedAfterSilence === true, label: 'un silence prolongé ferme le socket micro (wsMic) et arrête micRecorder' });
  checks.push({ ok: result.oncloseWasDisarmed === true, label: 'onclose est désarmé avant la fermeture volontaire (pas de résidu d\'avertissement)' });
  checks.push({ ok: result.noWarningShown === true, label: 'la fermeture volontaire pour silence n\'affiche pas l\'avertissement "Connexion Deepgram (micro) fermée"' });
  checks.push({ ok: result.notYetResumedOnFirstTick === true, label: 'un seul échantillon fort ne rouvre pas tout de suite le socket (évite le bruit bref)' });
  checks.push({ ok: result.resumedAfterConfirm === true, label: 'la parole confirmée (plusieurs échantillons) rouvre le socket micro et lève la pause' });
  checks.push({ ok: result.ignoredWhenMeetingEnded === true, label: 'aucune action si la réunion est déjà terminée (liveView caché)' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'mic-silence-pause', patchEmbeddings: false, injectScript: injectScript, assert: assert };
