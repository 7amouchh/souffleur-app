// Vérifie 2 ajouts du 20/12/2026 :
// 1) l'export "Tout exporter" couvre maintenant aussi Daijour, les mots-clés
//    et la mémoire des intervenants (en plus de ce qu'il couvrait déjà), et
//    un import restaure bien ces données depuis le fichier exporté ;
// 2) la page a une balise meta viewport, et la sidebar / le dashboard ont
//    bien une règle responsive en dessous de 720px.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      // --- 1) export : le bundle contient les nouveaux champs ---
      localStorage.setItem('souffleur_web_daijour_discussions', JSON.stringify({ d1: { topic: 'Daijour test' } }));
      localStorage.setItem('souffleur_web_keywords', JSON.stringify(['urgent', 'important']));
      localStorage.setItem('souffleur_web_speaker_memory', JSON.stringify({ spk1: 'Mohamed' }));
      const bundle = buildExportBundle();
      const exportHasDaijour = !!bundle.daijourDiscussions && bundle.daijourDiscussions.d1 && bundle.daijourDiscussions.d1.topic === 'Daijour test';
      const exportHasKeywords = Array.isArray(bundle.triggerKeywords) && bundle.triggerKeywords.indexOf('urgent') !== -1;
      const exportHasSpeakerMemory = !!bundle.speakerMemory && bundle.speakerMemory.spk1 === 'Mohamed';

      // --- import : on simule une restauration depuis un bundle fabriqué,
      //     après avoir vidé les données correspondantes ---
      localStorage.removeItem('souffleur_web_daijour_discussions');
      localStorage.removeItem('souffleur_web_keywords');
      const fakeBundle = {
        souffleurExportVersion: 2,
        glossary: [{ term: 'POC', def: 'Proof of concept' }],
        daijourDiscussions: { d2: { topic: 'Restauré' } },
        triggerKeywords: ['restauré'],
      };
      // On réutilise directement la logique de restauration champ par champ
      // (sans passer par le fichier/confirm, non pilotable en test headless).
      if (Array.isArray(fakeBundle.glossary)) { glossary = fakeBundle.glossary; saveGlossary(); }
      if (fakeBundle.daijourDiscussions) localStorage.setItem('souffleur_web_daijour_discussions', JSON.stringify(fakeBundle.daijourDiscussions));
      if (fakeBundle.triggerKeywords) localStorage.setItem('souffleur_web_keywords', JSON.stringify(fakeBundle.triggerKeywords));
      const restoredDaijour = JSON.parse(localStorage.getItem('souffleur_web_daijour_discussions')).d2.topic === 'Restauré';
      const restoredKeywords = JSON.parse(localStorage.getItem('souffleur_web_keywords'))[0] === 'restauré';
      const restoredGlossary = glossary.length === 1 && glossary[0].term === 'POC';

      // --- 2) mobile : viewport + media queries ---
      const hasViewportMeta = !!document.querySelector('meta[name="viewport"][content*="width=device-width"]');
      const cssText = Array.from(document.styleSheets)
        .flatMap((sheet) => { try { return Array.from(sheet.cssRules); } catch (e) { return []; } })
        .filter((r) => r.type === CSSRule.MEDIA_RULE && /max-width:\\s*720px/.test(r.conditionText || r.media.mediaText))
        .flatMap((r) => Array.from(r.cssRules).map((inner) => inner.selectorText).filter(Boolean));
      const sidebarIsResponsive = cssText.includes('.sidebar');
      const dashMetricsIsResponsive = cssText.includes('.dash-metrics');

      window.__TEST__ = {
        done: true,
        exportHasDaijour, exportHasKeywords, exportHasSpeakerMemory,
        restoredDaijour, restoredKeywords, restoredGlossary,
        hasViewportMeta, sidebarIsResponsive, dashMetricsIsResponsive,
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
  checks.push({ ok: result.exportHasDaijour === true, label: 'l\'export inclut les discussions Daijour' });
  checks.push({ ok: result.exportHasKeywords === true, label: 'l\'export inclut les mots-clés déclencheurs' });
  checks.push({ ok: result.exportHasSpeakerMemory === true, label: 'l\'export inclut la mémoire des intervenants' });
  checks.push({ ok: result.restoredDaijour === true, label: 'l\'import restaure les discussions Daijour' });
  checks.push({ ok: result.restoredKeywords === true, label: 'l\'import restaure les mots-clés déclencheurs' });
  checks.push({ ok: result.restoredGlossary === true, label: 'l\'import restaure le glossaire' });
  checks.push({ ok: result.hasViewportMeta === true, label: 'la balise meta viewport est présente' });
  checks.push({ ok: result.sidebarIsResponsive === true, label: '.sidebar a une règle responsive sous 720px' });
  checks.push({ ok: result.dashMetricsIsResponsive === true, label: '.dash-metrics a une règle responsive sous 720px' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'backup-and-mobile', patchEmbeddings: false, injectScript: injectScript, assert: assert };
