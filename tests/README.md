# Tests — Souffleur (docs/index.html)

Suite de tests permanente pour l'app web Souffleur (fichier unique
`docs/index.html`). Avant cette suite, chaque vérification était un script
Playwright jetable recréé puis supprimé à chaque session de travail — rien ne
restait d'une session à l'autre. Ici, les suites restent dans le dépôt et se
relancent à tout moment.

## Lancer les tests

```sh
NODE_PATH=/home/claude/.npm-global/lib/node_modules node tests/run.js
```

Pour ne lancer qu'une suite (filtre sur le nom) :

```sh
NODE_PATH=/home/claude/.npm-global/lib/node_modules node tests/run.js rag
```

Code de sortie `0` si tout passe, `1` sinon (utilisable en CI/pre-commit).

## Comment ça marche

`tests/lib/testRunner.js` lit le vrai `docs/index.html`, injecte un petit
script de vérification juste avant la fermeture de l'IIFE (`})();`) — ce qui
lui donne accès direct aux fonctions et variables internes de l'app (pas
besoin de les exposer sur `window`) — puis exécute le tout dans un Chromium
headless (Playwright) et lit le résultat déposé dans `window.__TEST__`.

**Rien n'est jamais écrit dans `docs/`** : la copie patchée vit dans un
dossier temporaire du système, supprimé après chaque test.

**Aucun appel réseau réel** (Gemini, Google Drive) n'est fait : chaque suite
qui en a besoin mock/monkeypatch ce qu'il faut dans son propre
`injectScript` (ex. `patchEmbeddings: true` remplace les appels Gemini par un
hash déterministe local, voir `rag.spec.js`).

## Suites existantes

- `rag.spec.js` — chevauchement de chunks, recherche hybride (mots-clés +
  sémantique), top-K adaptatif, isolation de scope Daijour / Standard-Entretien.
- `theme.spec.js` — contraste visuel panneau / champ texte / bouton
  secondaire dans les deux thèmes (régression possible : "je ne vois pas de
  différence").
- `standard-upload-refresh.spec.js` — un upload de fichier dans une
  discussion Standard/Entretien doit rafraîchir son RAG tout de suite après
  le dépôt sur Drive, sans attendre une resélection de la discussion.

## Ajouter une suite

Créer `tests/specs/<nom>.spec.js` exportant :

```js
module.exports = {
  name: 'mon-test',           // utilisé pour le filtre de tests/run.js
  patchEmbeddings: false,     // true si la suite utilise buildRagIndex/ragRetrieveContext
  injectScript: `...`,        // doit se terminer par window.__TEST__ = { done: true, ... }
  assert(result, pageErrors) {
    // retourne un tableau de { ok: bool, label: string, detail?: string }
    return [...];
  },
};
```

`tests/run.js` le découvre automatiquement (tout fichier `*.spec.js` dans
`tests/specs/`).
