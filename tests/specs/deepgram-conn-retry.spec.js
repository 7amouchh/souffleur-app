// Vérifie la reconnexion auto ajoutée le 28/12/2026 : un socket Deepgram
// (micro ou son système) qui échoue à la connexion (onerror puis onclose,
// jamais l'inverse en pratique) est retenté seul quelques fois avec un
// backoff croissant (DG_RECONNECT_DELAYS_MS) avant d'afficher l'erreur
// définitive — voir openMicSocket()/openSysSocket() dans docs/app.js. Si la
// reconnexion réussit entre-temps, les compteurs sont remis à zéro
// (wsMic.onopen/wsSys.onopen) et plus aucune erreur n'est affichée.
//
// On remplace window.WebSocket par un faux constructeur contrôlable (jamais
// de vrai réseau), et DG_RECONNECT_DELAYS_MS par des délais courts pour que
// le test reste rapide.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      DG_RECONNECT_DELAYS_MS = [10, 10, 10];

      const statuses = [];
      const realSetStatus = setStatus;
      setStatus = function (msg, kind) { statuses.push(msg); return realSetStatus(msg, kind); };

      // reportDeepgramConnError() interroge le solde Deepgram (via Apps
      // Script) pour préciser la cause finale : on simule "clé et crédit OK"
      // pour rester hors-ligne et déterministe (déjà couvert en détail par
      // deepgram-balance-check.spec.js).
      checkDeepgramBalance = async function () { return { totalBalance: 12.3, units: 'usd' }; };
      deepgramBalanceThresholdEl.value = '1';

      // startSourceRecorder() construit un vrai MediaRecorder sur un vrai
      // MediaStream : hors-sujet ici (on teste la reconnexion, pas
      // l'enregistrement), et micStream est un faux objet minimal.
      startSourceRecorder = function () { return { stop: function () {} }; };

      let created = [];
      function FakeWS(url, protocols) {
        this.url = url; this.protocols = protocols; this.readyState = 0;
        created.push(this);
      }
      FakeWS.OPEN = 1; FakeWS.CLOSED = 3;
      FakeWS.prototype.close = function () { this.readyState = FakeWS.CLOSED; };
      window.WebSocket = FakeWS;

      liveView.classList.remove('hidden');
      micConnected = true;
      micStream = { getAudioTracks: () => [] };
      // revealLiveOnce() (déclenché par le 1er wsMic.onopen) construit aussi
      // le MediaRecorder combiné micro+système pour le fichier téléchargeable,
      // sur le flux mixé \`mediaStream\` (distinct de micStream/sysStream) :
      // MediaRecorder exige un flux avec au moins une piste réelle, d'où ce
      // flux de sortie d'un vrai AudioContext plutôt qu'un MediaStream vide.
      const testAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
      mediaStream = testAudioCtx.createMediaStreamDestination().stream;
      deepgramKeyEl.value = 'fake-key-test';

      // --- Échec puis réussite au 2e essai : 1 seule retentative, puis OK ---
      created = [];
      openMicSocket();
      const sawFirstAttempt = created.length === 1;
      created[0].onerror();
      created[0].onclose();
      await new Promise((r) => setTimeout(r, 60)); // laisse le setTimeout(10ms) relancer
      const retriedOnce = created.length === 2 && micReconnectAttempts === 1;
      created[1].readyState = FakeWS.OPEN;
      created[1].onopen();
      await new Promise((r) => setTimeout(r, 5));
      const resetAfterSuccess = micReconnectAttempts === 0 && micReconnecting === false;
      const noFinalErrorOnEventualSuccess = !statuses.some((m) => /crédit épuisé|réseau\\/Deepgram passager/.test(m));

      // --- Échec systématique : épuise les 3 tentatives puis affiche l'erreur finale ---
      created = [];
      statuses.length = 0;
      micReconnectAttempts = 0; micReconnecting = false;
      openMicSocket();
      for (let i = 0; i < 4 && i < 10; i++) {
        const sock = created[created.length - 1];
        sock.onerror();
        sock.onclose();
        await new Promise((r) => setTimeout(r, 60));
      }
      const totalAttempts = created.length; // 1 tentative initiale + 3 retentatives = 4 sockets créés
      const finalErrorShown = statuses.some((m) => /réseau\\/Deepgram passager/.test(m));
      const noMoreRetriesAfterGivingUp = micReconnecting === false;

      window.__TEST__ = {
        done: true,
        sawFirstAttempt: sawFirstAttempt,
        retriedOnce: retriedOnce,
        resetAfterSuccess: resetAfterSuccess,
        noFinalErrorOnEventualSuccess: noFinalErrorOnEventualSuccess,
        totalAttempts: totalAttempts,
        finalErrorShown: finalErrorShown,
        noMoreRetriesAfterGivingUp: noMoreRetriesAfterGivingUp,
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
  checks.push({ ok: result.sawFirstAttempt === true, label: 'openMicSocket() ouvre bien un 1er socket' });
  checks.push({ ok: result.retriedOnce === true, label: 'un échec relance automatiquement une 2e tentative (micReconnectAttempts=1)' });
  checks.push({ ok: result.resetAfterSuccess === true, label: 'une reconnexion réussie remet les compteurs à zéro' });
  checks.push({ ok: result.noFinalErrorOnEventualSuccess === true, label: 'aucune erreur définitive affichée si la reconnexion finit par réussir' });
  checks.push({ ok: result.totalAttempts === 4, label: '3 retentatives max après l\'échec initial (4 sockets créés au total)', detail: 'totalAttempts=' + result.totalAttempts });
  checks.push({ ok: result.finalErrorShown === true, label: 'l\'erreur définitive (cause précisée) s\'affiche une fois les retentatives épuisées' });
  checks.push({ ok: result.noMoreRetriesAfterGivingUp === true, label: 'plus aucune retentative en cours une fois les 3 épuisées' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'deepgram-conn-retry', patchEmbeddings: false, injectScript: injectScript, assert: assert };
