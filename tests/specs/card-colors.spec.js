// Vérifie l'ajout du 20/12/2026 : chaque carte de sélection a sa propre
// teinte de fond au lieu du même fond gris pour toutes.
// - Les 3 cartes "Type de réunion" (Daijour/Standard/Entretien) portent
//   chacune une classe de couleur fixe différente.
// - Les cartes de discussion générées dynamiquement (renderDiscussionCards)
//   reçoivent une classe de la palette tournante (.card-rot-1 à 5), et deux
//   cartes consécutives n'ont jamais la même teinte de fond calculée.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      const daijourEl = document.getElementById('cardDaijour');
      const standardEl = document.getElementById('cardStandard');
      const entretienEl = document.getElementById('cardEntretien');
      const fixedClassesOk =
        daijourEl.classList.contains('card-daijour') &&
        standardEl.classList.contains('card-standard') &&
        entretienEl.classList.contains('card-entretien');

      // Les 3 cartes fixes doivent avoir des fonds calculés différents entre elles.
      const bgDaijour = getComputedStyle(daijourEl).backgroundImage;
      const bgEntretien = getComputedStyle(entretienEl).backgroundImage;
      const fixedCardsDistinct = !!(bgDaijour && bgEntretien && bgDaijour !== bgEntretien);

      // Génère 7 discussions (> 5, pour vérifier que la palette boucle bien)
      // et regarde les classes assignées à chaque carte dans l'ordre.
      daijourDiscussions = [];
      for (let i = 1; i <= 7; i++) {
        daijourDiscussions.push({ id: 'd' + i, name: 'Discussion ' + i, subject: 'Sujet ' + i });
      }
      renderDiscussionCards();
      const cards = Array.from(discussionCardsEl.querySelectorAll('.card'));
      const rotClasses = cards.map((c) => Array.from(c.classList).find((cl) => cl.indexOf('card-rot-') === 0));
      const allHaveRotClass = rotClasses.every((c) => !!c);
      const cyclesAfter5 = rotClasses[0] === rotClasses[5]; // carte 1 et carte 6 (index 0 et 5) même teinte
      // Deux cartes consécutives n'ont jamais la même teinte de fond.
      let consecutiveDistinct = true;
      for (let i = 1; i < cards.length; i++) {
        const prevBg = getComputedStyle(cards[i - 1]).backgroundImage;
        const curBg = getComputedStyle(cards[i]).backgroundImage;
        if (prevBg === curBg) { consecutiveDistinct = false; break; }
      }

      window.__TEST__ = {
        done: true,
        fixedClassesOk, fixedCardsDistinct,
        allHaveRotClass, cyclesAfter5, consecutiveDistinct,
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
  checks.push({ ok: result.fixedClassesOk === true, label: 'Daijour/Standard/Entretien portent chacune leur classe de couleur fixe' });
  checks.push({ ok: result.fixedCardsDistinct === true, label: 'Daijour et Entretien ont un fond calculé différent' });
  checks.push({ ok: result.allHaveRotClass === true, label: 'chaque carte de discussion a une classe card-rot-N' });
  checks.push({ ok: result.cyclesAfter5 === true, label: 'la palette tournante boucle bien après 5 cartes' });
  checks.push({ ok: result.consecutiveDistinct === true, label: 'deux cartes de discussion consécutives ont des fonds différents' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'card-colors', patchEmbeddings: false, injectScript: injectScript, assert: assert };
