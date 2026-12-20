// Vérifie la notification système ajoutée le 20/12/2026 : notifyDesktopIfHidden
// ne notifie QUE si le réglage est activé ET que l'onglet n'a pas le focus
// (document.hidden) — jamais en double de ce que le toast/badge montrent déjà
// quand l'onglet est visible.

const injectScript = `
  window.__TEST__ = { done: false };
  (async () => {
    try {
      let notifCalls = 0;
      window.Notification = function(title, opts) { notifCalls++; this.title = title; this.body = opts && opts.body; this.onclick = null; };
      window.Notification.permission = 'granted';
      window.Notification.requestPermission = async () => 'granted';

      desktopNotifEnabledCheckbox.checked = true;
      desktopNotifEnabledCheckbox.dispatchEvent(new Event('change'));
      await new Promise((r) => setTimeout(r, 10));

      // --- onglet visible (document.hidden = false) : pas de notification système ---
      notifyDesktopIfHidden('Question détectée', 'Quelle est ta disponibilité la semaine prochaine ?');
      const callsWhenVisible = notifCalls;

      // --- onglet caché : notification système envoyée ---
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      notifyDesktopIfHidden('Question détectée', 'Quelle est ta disponibilité la semaine prochaine ?');
      const callsWhenHidden = notifCalls;

      // --- réglage désactivé : jamais de notification, même onglet caché ---
      desktopNotifEnabledCheckbox.checked = false;
      desktopNotifEnabledCheckbox.dispatchEvent(new Event('change'));
      notifyDesktopIfHidden('Question détectée', 'test');
      const callsWhenDisabled = notifCalls;

      window.__TEST__ = { done: true, callsWhenVisible, callsWhenHidden, callsWhenDisabled };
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
  checks.push({ ok: result.callsWhenVisible === 0, label: 'aucune notification système quand l\'onglet est visible (toast/badge suffisent déjà)' });
  checks.push({ ok: result.callsWhenHidden === 1, label: 'une notification système est envoyée quand l\'onglet n\'a pas le focus' });
  checks.push({ ok: result.callsWhenDisabled === 1, label: 'aucune notification de plus une fois le réglage désactivé' });
  if (pageErrors && pageErrors.length) {
    checks.push({ ok: false, label: 'pas d\'erreur JS sur la page', detail: pageErrors.join('; ') });
  }
  return checks;
}

module.exports = { name: 'desktop-notification', patchEmbeddings: false, injectScript: injectScript, assert: assert };
