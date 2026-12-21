// Vérifie l'optimisation d'affichage du 21/12/2026 : avec un glossaire
// volumineux (plusieurs centaines de termes, cas réel de Mohamed), la liste
// "Glossaire personnel" doit :
// - rester contenue dans une zone scrollable (classe .scroll-list), pas
//   étaler toute la page des Réglages ;
// - pouvoir être filtrée par terme ou définition via #glossaryFilter ;
// - afficher un compteur (#glossaryCount) cohérent avec le filtre actif ;
// - continuer à supprimer le BON terme quand on clique sur ✕ alors qu'un
//   filtre masque une partie de la liste (l'index réel dans glossary[]
//   doit être préservé, pas l'index visuel dans la liste filtrée).

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      glossary.length = 0;
      for (let i = 0; i < 50; i++) {
        glossary.push({ term: 'Terme' + i, def: 'Définition numéro ' + i });
      }
      glossary.push({ term: 'EDH', def: 'Plateforme data Orange' });
      saveGlossary();
      renderGlossary();

      const hasScrollClass = glossaryListEl.classList.contains('scroll-list');
      const rowCountBefore = glossaryListEl.querySelectorAll('.action-row').length;
      const countTextBefore = glossaryCountEl.textContent;

      // Filtre sur "EDH" : un seul résultat doit rester affiché.
      glossaryFilterEl.value = 'edh';
      glossaryFilterEl.dispatchEvent(new Event('input'));
      const rowCountFiltered = glossaryListEl.querySelectorAll('.action-row').length;
      const countTextFiltered = glossaryCountEl.textContent;
      const totalBeforeDelete = glossary.length;

      // Supprime l'unique ligne visible (EDH) : doit retirer EDH, pas Terme0.
      const delBtn = glossaryListEl.querySelector('.action-row button');
      delBtn.click();
      const edhStillPresent = glossary.some((g) => g.term === 'EDH');
      const terme0StillPresent = glossary.some((g) => g.term === 'Terme0');

      // Reset du filtre : la liste complète doit revenir (moins EDH supprimé).
      glossaryFilterEl.value = '';
      glossaryFilterEl.dispatchEvent(new Event('input'));
      const rowCountAfterReset = glossaryListEl.querySelectorAll('.action-row').length;

      window.__TEST__ = {
        done: true,
        hasScrollClass,
        rowCountBefore,
        countTextBefore,
        rowCountFiltered,
        countTextFiltered,
        totalBeforeDelete,
        edhStillPresent,
        terme0StillPresent,
        rowCountAfterReset,
        totalAfterDelete: glossary.length,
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
  checks.push({ ok: result.hasScrollClass, label: '#glossaryList a bien la classe .scroll-list (hauteur limitée + scroll)' });
  checks.push({ ok: result.rowCountBefore === 51, label: 'sans filtre, les 51 termes sont affichés' });
  checks.push({ ok: result.countTextBefore.indexOf('51') !== -1, label: 'le compteur affiche bien 51 termes sans filtre', detail: result.countTextBefore });
  checks.push({ ok: result.rowCountFiltered === 1, label: 'le filtre "edh" ne laisse qu\'une seule ligne affichée' });
  checks.push({ ok: result.countTextFiltered.indexOf('1') !== -1 && result.countTextFiltered.indexOf('51') !== -1, label: 'le compteur filtré affiche "1 / 51"', detail: result.countTextFiltered });
  checks.push({ ok: result.totalBeforeDelete === 51, label: 'le filtre ne modifie pas le glossaire réel (toujours 51 termes en mémoire)' });
  checks.push({ ok: result.edhStillPresent === false, label: 'la suppression via la ligne filtrée retire bien EDH' });
  checks.push({ ok: result.terme0StillPresent === true, label: 'la suppression ne touche pas Terme0 (index réel préservé malgré le filtre)' });
  checks.push({ ok: result.totalAfterDelete === 50, label: 'il reste bien 50 termes après la suppression' });
  checks.push({ ok: result.rowCountAfterReset === 50, label: 'vider le filtre réaffiche tous les termes restants' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'glossary-list-filter-ui', patchEmbeddings: false, injectScript: injectScript, assert: assert };
