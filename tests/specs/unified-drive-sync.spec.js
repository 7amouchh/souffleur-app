// Vérifie la synchro unifiée Google Drive ajoutée le 22/12/2026 : au
// chargement (ou après un changement local), toute la config (y compris les
// clés API, via LFS_KEYS) part/arrive via config.json dans le dossier Drive
// "Souffleur - Configuration" (mode=write&folder=config_rag côté script,
// mode=config_read pour relire), et l'indicateur visuel (chip vert/rouge
// dans la barre de statut globale) reflète l'état réel de cette synchro.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    const realFetch = window.fetch;
    try {
      // ---- Cas 1 : Drive non configuré -> chip rouge "non connecté" ----
      driveUrlEl.value = '';
      driveTokenEl.value = '';
      await initUnifiedDriveSync();
      const chipOff = globalStatusBarEl.innerHTML.indexOf('Drive non connecté') !== -1;
      const classOff = globalStatusBarEl.innerHTML.indexOf('class="status-chip err"') !== -1 && chipOff;

      // ---- Cas 2 : push -> on vérifie que les tranches envoyées, une fois
      // reconstituées, contiennent bien les clés API (pas seulement le
      // glossaire/historique). ----
      driveUrlEl.value = 'https://example.com/macros/exec';
      driveTokenEl.value = 'TEST-TOKEN';
      groqKeyEl.value = 'ma-cle-groq-secrete';
      saveConfig(); // remplit localStorage.souffleur_web_config (une des LFS_KEYS)
      glossary.length = 0;
      glossary.push({ term: 'SONDE', def: 'terme de test pour la synchro unifiée' });
      saveGlossary();
      clearTimeout(unifiedSyncTimer); // on pousse nous-mêmes, pas besoin du push différé

      let sentChunks = [];
      window.fetch = async (url) => {
        const u = new URL(String(url));
        if (u.searchParams.get('mode') === 'write' && u.searchParams.get('folder') === 'config_rag') {
          sentChunks[Number(u.searchParams.get('part'))] = u.searchParams.get('text');
          return { ok: true, json: async () => ({ ok: true }) };
        }
        throw new Error('URL inattendue (push) : ' + url);
      };
      await unifiedPushConfig();
      const pushedText = sentChunks.join('');
      const pushedData = JSON.parse(pushedText);
      const pushedConfig = JSON.parse(pushedData.souffleur_web_config);
      const apiKeyIncluded = pushedConfig.groq === 'ma-cle-groq-secrete';
      const glossaryIncluded = JSON.parse(pushedData.souffleur_web_glossary).some((g) => g.term === 'SONDE');
      const chipOkAfterPush = globalStatusBarEl.innerHTML.indexOf('class="status-chip ok" title="Synchro') !== -1 &&
        globalStatusBarEl.innerHTML.indexOf('🟢 Drive synchronisé') !== -1;

      // ---- Cas 3 : pull -> une config distante (avec un terme différent)
      // doit remplacer la config locale et re-rendre glossary. ----
      const remoteBundle = JSON.stringify({
        souffleur_web_glossary: JSON.stringify([{ term: 'DISTANT', def: 'vient du Drive' }]),
        souffleur_web_config: JSON.stringify({
          groq: 'cle-venue-du-drive',
          driveUrl: driveUrlEl.value, driveToken: driveTokenEl.value, // sinon loadConfig() les viderait
        }),
      });
      window.fetch = async (url) => {
        const u = new URL(String(url));
        if (u.searchParams.get('mode') === 'config_read') {
          return { ok: true, json: async () => ({ exists: true, data: remoteBundle }) };
        }
        throw new Error('URL inattendue (pull) : ' + url);
      };
      await unifiedPullConfig();
      clearTimeout(unifiedSyncTimer); // la relecture réécrit localStorage, ce qui reprogrammerait un push
      const glossaryReplaced = glossary.length === 1 && glossary[0].term === 'DISTANT';
      const configReplaced = groqKeyEl.value === 'cle-venue-du-drive';

      // ---- Cas 4 : erreur réseau -> chip rouge "erreur de synchro" ----
      window.fetch = async () => { throw new Error('panne réseau simulée'); };
      await unifiedPullConfig();
      clearTimeout(unifiedSyncTimer);
      const chipErrAfterFail = globalStatusBarEl.innerHTML.indexOf('class="status-chip err" title="panne réseau simulée"') !== -1 &&
        globalStatusBarEl.innerHTML.indexOf('🔴 Drive : erreur de synchro') !== -1;

      // ---- Cas 5 : upload audio (binaire, POST) ----
      window.fetch = async (url, opts) => {
        if (String(url) === driveUrlEl.value && opts && opts.method === 'POST') {
          const body = JSON.parse(opts.body);
          window.__AUDIO_POST_BODY__ = body;
          return { ok: true, json: async () => ({ ok: true }) };
        }
        throw new Error('URL/méthode inattendue (audio) : ' + url);
      };
      const fakeBlob = new Blob(['donnees-audio-de-test'], { type: 'audio/webm' });
      const audioRes = await uploadAudioToDrive('reunion-test.webm', fakeBlob);
      const audioOk = audioRes.ok === true;
      const audioBody = window.__AUDIO_POST_BODY__ || {};
      const audioModeCorrect = audioBody.mode === 'audio_upload' && audioBody.token === 'TEST-TOKEN' && audioBody.name === 'reunion-test.webm';
      let audioDecodedOk = false;
      try {
        audioDecodedOk = atob(audioBody.dataBase64) === 'donnees-audio-de-test';
      } catch (e) {}

      window.fetch = realFetch;

      window.__TEST__ = {
        done: true,
        chipOff, classOff,
        apiKeyIncluded, glossaryIncluded, chipOkAfterPush,
        glossaryReplaced, configReplaced,
        chipErrAfterFail,
        audioOk, audioModeCorrect, audioDecodedOk,
      };
    } catch (e) {
      window.fetch = realFetch;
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
  checks.push({ ok: result.chipOff, label: 'Drive non configuré : le texte "Drive non connecté" apparaît dans la barre de statut' });
  checks.push({ ok: result.classOff, label: 'Drive non configuré : le chip est bien en rouge (classe err)' });
  checks.push({ ok: result.apiKeyIncluded, label: 'unifiedPushConfig envoie bien la clé API (groq) vers Drive' });
  checks.push({ ok: result.glossaryIncluded, label: 'unifiedPushConfig envoie bien le glossaire vers Drive' });
  checks.push({ ok: result.chipOkAfterPush, label: 'après un push réussi, le chip passe au vert "Drive synchronisé"' });
  checks.push({ ok: result.glossaryReplaced, label: 'unifiedPullConfig remplace le glossaire local par celui du Drive' });
  checks.push({ ok: result.configReplaced, label: 'unifiedPullConfig remplace la config locale (dont la clé API) par celle du Drive' });
  checks.push({ ok: result.chipErrAfterFail, label: 'en cas d\'échec réseau, le chip passe au rouge "erreur de synchro"' });
  checks.push({ ok: result.audioOk, label: 'uploadAudioToDrive renvoie ok:true quand le script répond ok' });
  checks.push({ ok: result.audioModeCorrect, label: 'uploadAudioToDrive envoie bien mode=audio_upload avec le bon token et nom de fichier' });
  checks.push({ ok: result.audioDecodedOk, label: 'le contenu audio encodé en base64 se décode correctement' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'unified-drive-sync', patchEmbeddings: false, injectScript: injectScript, assert: assert };
