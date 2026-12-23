// Vérifie la généralisation (24/12/2026) de la pause/reprise auto sur
// silence prolongé au socket Deepgram du SON SYSTÈME (les autres
// participants), en plus du micro (voir mic-silence-pause.spec.js) : même
// logique, même seuil SILENCE_PAUSE_MS (15s), mais sur sysSilenceTick() /
// pauseSysSocketForSilence() / resumeSysSocketFromSilence(), indépendante du
// canal micro. Vérifie aussi que les deux canaux sont bien indépendants
// l'un de l'autre (un silence sur l'un ne touche pas l'autre) et que
// updateListeningIndicator() reflète correctement chaque combinaison.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      liveView.classList.remove('hidden');
      sysStream = {}; // juste besoin d'être "truthy"
      micConnected = false; // on isole le canal système dans ce test
      micStream = null;
      wsMic = null;

      let fakeSysLevel = 0;
      sysAnalyser = {
        fftSize: 512,
        getByteTimeDomainData: (data) => {
          const deviation = Math.round(fakeSysLevel * 128);
          for (let i = 0; i < data.length; i++) {
            data[i] = 128 + (i % 2 === 0 ? deviation : -deviation);
          }
        },
      };

      let wsSysClosed = false;
      let sysRecorderStopped = false;
      const fakeWsSys = {
        readyState: WebSocket.OPEN,
        onclose: () => { setStatus('Connexion Deepgram (son système) fermée.', 'warn'); },
        close: () => { wsSysClosed = true; fakeWsSys.readyState = WebSocket.CLOSED; },
      };
      wsSys = fakeWsSys;
      sysRecorder = { stop: () => { sysRecorderStopped = true; } };

      let openSysSocketCalls = 0;
      openSysSocket = function () { openSysSocketCalls++; };

      // --- Silence prolongé côté système : fermeture, onclose désarmé ---
      fakeSysLevel = 0;
      const ticksNeeded = Math.ceil(SILENCE_PAUSE_MS / SILENCE_CHECK_MS);
      for (let i = 0; i < ticksNeeded; i++) sysSilenceTick();
      const pausedAfterSilence = sysPausedForSilence === true && wsSys === null && wsSysClosed === true && sysRecorderStopped === true;
      const oncloseWasDisarmed = fakeWsSys.onclose === null;

      // --- La parole des autres reprend : réouverture après confirmation ---
      fakeSysLevel = 0.3;
      sysSilenceTick();
      const notYetResumedOnFirstTick = openSysSocketCalls === 0;
      for (let i = 1; i < SPEECH_CONFIRM_SAMPLES; i++) sysSilenceTick();
      const resumedAfterConfirm = openSysSocketCalls === 1 && sysPausedForSilence === false;

      // --- Le micro n'a jamais été touché par tout ça (canaux indépendants) ---
      const micUntouched = wsMic === null && micPausedForSilence === false;

      // --- Indicateur : système seul ouvert, micro absent -> "on", libellé dédié ---
      wsSys = { readyState: WebSocket.OPEN };
      wsMic = null;
      sysPausedForSilence = false;
      updateListeningIndicator();
      const indicatorSysOnlyOk = listeningIndicatorEl.classList.contains('on') &&
        listeningIndicatorEl.querySelector('.txt').textContent === 'À l\\'écoute (son système)';

      // --- Indicateur : système en pause silence, micro ouvert ---
      wsSys = null;
      sysPausedForSilence = true;
      wsMic = { readyState: WebSocket.OPEN };
      micPausedForSilence = false;
      updateListeningIndicator();
      const indicatorMicWithSysPausedOk = listeningIndicatorEl.classList.contains('on') &&
        listeningIndicatorEl.querySelector('.txt').textContent === 'À l\\'écoute (micro) — son système en pause (silence)';

      // --- Indicateur : les deux en pause silence -> toujours "on"-compatible mais libellé générique ---
      wsMic = null;
      micPausedForSilence = true;
      updateListeningIndicator();
      const indicatorBothPausedOk = !listeningIndicatorEl.classList.contains('on') &&
        listeningIndicatorEl.querySelector('.txt').textContent === 'En pause (silence) — reprend dès que quelqu\\'un parle';

      window.__TEST__ = {
        done: true,
        pausedAfterSilence: pausedAfterSilence,
        oncloseWasDisarmed: oncloseWasDisarmed,
        notYetResumedOnFirstTick: notYetResumedOnFirstTick,
        resumedAfterConfirm: resumedAfterConfirm,
        micUntouched: micUntouched,
        indicatorSysOnlyOk: indicatorSysOnlyOk,
        indicatorMicWithSysPausedOk: indicatorMicWithSysPausedOk,
        indicatorBothPausedOk: indicatorBothPausedOk,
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
  checks.push({ ok: result.pausedAfterSilence === true, label: 'un silence prolongé côté système ferme wsSys et arrête sysRecorder' });
  checks.push({ ok: result.oncloseWasDisarmed === true, label: 'onclose est désarmé avant la fermeture volontaire côté système' });
  checks.push({ ok: result.notYetResumedOnFirstTick === true, label: 'un seul échantillon fort ne rouvre pas tout de suite le socket système' });
  checks.push({ ok: result.resumedAfterConfirm === true, label: 'la parole confirmée rouvre le socket système et lève sa pause' });
  checks.push({ ok: result.micUntouched === true, label: 'le canal micro reste intact pendant tout le cycle silence/reprise du système (canaux indépendants)' });
  checks.push({ ok: result.indicatorSysOnlyOk === true, label: 'indicateur : système seul ouvert affiche "À l\'écoute (son système)" en vert' });
  checks.push({ ok: result.indicatorMicWithSysPausedOk === true, label: 'indicateur : micro ouvert + système en pause silence a un libellé dédié' });
  checks.push({ ok: result.indicatorBothPausedOk === true, label: 'indicateur : micro + système tous deux en pause silence a un libellé générique' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'sys-silence-pause', patchEmbeddings: false, injectScript: injectScript, assert: assert };
