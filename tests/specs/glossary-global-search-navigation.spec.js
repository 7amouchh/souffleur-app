// Corrige le 21/12/2026 : cliquer sur un résultat "Glossaire" dans la
// recherche globale (🔍 Rechercher partout...) amenait bien sur l'onglet
// Réglages, mais SANS activer la catégorie "connaissances" — le panneau
// Glossaire personnel restait donc caché (display:none, mauvaise catégorie
// active) et le scrollIntoView() ne montrait rien : pour Mohamed, "le mode
// recherche ne fonctionne pas". De plus, avec l'ajout du champ de filtre du
// glossaire (210 entrées), il fallait aussi pré-remplir ce filtre avec le
// terme cherché pour le retrouver immédiatement dans la longue liste.
//
// Ce test vérifie que le clic sur un résultat "Glossaire" :
// - bascule bien la catégorie Réglages sur "connaissances" (panneau visible) ;
// - pré-remplit #glossaryFilter avec le terme trouvé ;
// - ne laisse affichée que la ligne correspondante dans #glossaryList.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      glossary.length = 0;
      glossary.push({ term: 'EDH', def: "Plateforme data d'Orange" });
      glossary.push({ term: 'DFE', def: 'Sigle non défini' });
      saveGlossary();

      setSettingsCat('essentiel'); // catégorie volontairement différente avant le clic
      globalSearchInput.value = 'EDH';
      runGlobalSearch('EDH');

      const glossBtn = globalSearchResultsEl.querySelector('[data-kind="gloss"]');
      if (!glossBtn) throw new Error('aucun résultat "gloss" trouvé dans la recherche globale');
      glossBtn.click();

      await new Promise((r) => setTimeout(r, 80));

      const glossaryPanel = document.querySelector('.settings-cat-panel[data-settings-cat="connaissances"]');

      window.__TEST__ = {
        done: true,
        glossaryPanelVisible: glossaryPanel && !glossaryPanel.classList.contains('hidden'),
        filterValue: glossaryFilterEl.value,
        visibleRowCount: glossaryListEl.querySelectorAll('.action-row').length,
        visibleRowText: glossaryListEl.textContent,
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
  checks.push({ ok: result.glossaryPanelVisible === true, label: 'cliquer un résultat Glossaire bascule bien la catégorie Réglages sur "connaissances" (panneau visible)' });
  checks.push({ ok: result.filterValue === 'EDH', label: 'le filtre du glossaire est pré-rempli avec le terme cherché (EDH)', detail: result.filterValue });
  checks.push({ ok: result.visibleRowCount === 1, label: 'une seule ligne (EDH) reste affichée grâce au filtre pré-rempli' });
  checks.push({ ok: result.visibleRowText.indexOf('EDH') !== -1 && result.visibleRowText.indexOf('DFE') === -1, label: 'la ligne affichée est bien EDH, pas DFE', detail: result.visibleRowText });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'glossary-global-search-navigation', patchEmbeddings: false, injectScript: injectScript, assert: assert };
