// Vérifie le correctif du 19/12/2026 (commit df9c15f) : uploader un fichier
// dans une discussion Standard/Entretien, via le bouton de l'app, doit
// déclencher une relecture Drive (donc un rafraîchissement du RAG) de cette
// discussion tout de suite après le dépôt réussi sur Drive — sans attendre
// qu'on resélectionne la discussion — sauf si la discussion affichée a
// changé entre temps (le dépôt Drive est en vol pendant que l'utilisateur
// bascule déjà sur une autre discussion) : là, pas de relecture erronée sur
// la mauvaise discussion.
//
// uploadTextToDrive est mocké avec une "porte" (gate) qu'on ouvre nous-mêmes
// au bon moment, pour pouvoir simuler précisément ce cas de course : changer
// selectedStandardDiscussion PENDANT que le dépôt Drive est encore en vol.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      driveConfig = () => true;

      function uploadWithGate() {
        let release;
        const gate = { opened: false };
        const promise = new Promise((resolve) => {
          release = () => { gate.opened = true; resolve(true); };
        });
        return { uploadFn: () => promise, release: release, gate: gate };
      }

      async function uploadScenario(fileName, switchDiscussionBeforeUploadResolves) {
        const refreshCalls = [];
        readStandardFolderFromDrive = async (name) => { refreshCalls.push(name); };
        const g = uploadWithGate();
        uploadTextToDrive = g.uploadFn;

        selectedStandardDiscussion = 'NAO / CV';
        const file = new File(['Compte rendu de test.'], fileName, { type: 'text/markdown' });
        const dt = new DataTransfer();
        dt.items.add(file);
        standardKbFileInput.files = dt.files;
        standardKbFileInput.dispatchEvent(new Event('change'));

        // Attend que le handler ait fini de lire le fichier et d'appeler
        // uploadTextToDrive (donc d'avoir capturé la discussion courante) —
        // repérable au fait que notre promesse "porte" existe déjà et est en
        // attente (elle est créée dès l'appel à g.uploadFn()).
        const captureDeadline = Date.now() + 5000;
        while (!g.gate.calledYet && Date.now() < captureDeadline) {
          await new Promise((r) => setTimeout(r, 10));
        }

        if (switchDiscussionBeforeUploadResolves) {
          selectedStandardDiscussion = 'Autre discussion';
        }
        g.release(); // le dépôt Drive "se termine" maintenant

        // Laisse le temps au .then() fire-and-forget de s'exécuter.
        await new Promise((r) => setTimeout(r, 300));
        return refreshCalls;
      }

      // uploadWithGate() ne sait pas tout seul quand g.uploadFn a été
      // appelée ; on le détecte en enveloppant uploadFn pour marquer gate.calledYet.
      const origUploadWithGate = uploadWithGate;
      uploadWithGate = function () {
        const g = origUploadWithGate();
        const wrapped = () => { g.gate.calledYet = true; return g.uploadFn(); };
        return { uploadFn: wrapped, release: g.release, gate: g.gate };
      };

      const callsSameDiscussion = await uploadScenario('a.md', false);
      const refreshCalledOnSameDiscussion = callsSameDiscussion.length > 0 && callsSameDiscussion[0] === 'NAO / CV';

      const callsSwitched = await uploadScenario('b.md', true);
      const refreshNotCalledWhenDiscussionChanged = callsSwitched.length === 0;

      window.__TEST__ = {
        done: true,
        refreshCalledOnSameDiscussion: refreshCalledOnSameDiscussion,
        refreshNotCalledWhenDiscussionChanged: refreshNotCalledWhenDiscussionChanged,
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
  checks.push({ ok: result.refreshCalledOnSameDiscussion === true, label: 'upload déclenche bien une relecture Drive de la discussion juste après' });
  checks.push({ ok: result.refreshNotCalledWhenDiscussionChanged === true, label: 'pas de relecture si la discussion affichée a changé pendant que le dépôt Drive était en vol' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'standard-upload-refresh', patchEmbeddings: false, injectScript: injectScript, assert: assert };
