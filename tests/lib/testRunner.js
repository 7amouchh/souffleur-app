// Petit harnais de test pour docs/index.html (app Souffleur). Depuis le
// 20/12/2026, le CSS et le JS vivent dans des fichiers séparés
// (docs/style.css, docs/app.js), chargés par index.html via <link>/<script
// src>, plutôt que tout inliné dans un seul fichier. Principe inchangé : on
// prend le code source réel, on l'exécute dans un vrai navigateur headless
// (Chromium via Playwright), on injecte un script de vérification juste
// avant la fermeture de l'IIFE (`})();`) dans app.js (et non plus dans
// index.html) pour avoir accès aux fonctions/variables internes, et on lit
// le résultat déposé dans `window.__TEST__`.
//
// Rien de tout ça n'écrit dans docs/ : la copie (HTML + CSS + JS patché) vit
// dans un dossier temporaire du système (os.tmpdir()), servi par un petit
// serveur HTTP local, et supprimé après chaque test.
//
// Les appels réseau réels (Gemini, Google Drive) ne sont jamais faits ici :
// chaque spec choisit, dans son propre injectScript, ce qu'elle monkeypatch
// (voir patchDeterministicEmbeddings pour le cas RAG). Ça permet aux tests de
// tourner hors-ligne, de façon déterministe et reproductible, sans clé API.

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const PLAYWRIGHT_MODULE_PATH = '/home/claude/.npm-global/lib/node_modules/playwright';
const CHROME_PATH = '/usr/bin/google-chrome';
const DOCS_DIR = path.join(__dirname, '..', '..', 'docs');
const SOURCE_PATH = path.join(DOCS_DIR, 'index.html');
const JS_SOURCE_PATH = path.join(DOCS_DIR, 'app.js');
const CSS_SOURCE_PATH = path.join(DOCS_DIR, 'style.css');

function readJsSource() {
  return fs.readFileSync(JS_SOURCE_PATH, 'utf8');
}

function readSource() {
  return fs.readFileSync(SOURCE_PATH, 'utf8');
}

// Remplace les deux fonctions qui appellent l'API Gemini (embedContent /
// batchEmbedContents) par un hash déterministe local (sac-de-mots), pour que
// les specs RAG n'aient besoin ni de réseau ni de clé API. Si la forme du
// code source a changé (refactor de ragEmbedOne/ragEmbedBatch), cette
// fonction échoue bruyamment plutôt que de patcher silencieusement le mauvais
// bout de code — c'est volontaire : un test cassé par un refactor doit se
// voir, pas s'exécuter sur une base fausse.
function patchDeterministicEmbeddings(html) {
  const oldOne = `  async function ragEmbedOne(key, text, taskType) {
    return withRetry(async () => {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + RAG_EMBED_MODEL + ':embedContent?key=' + encodeURIComponent(key),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: { parts: [{ text: text.slice(0, RAG_CHUNK_CHAR_CAP) }] },
            taskType: taskType,
            outputDimensionality: RAG_EMBED_DIM,
          }),
        }
      );
      if (!res.ok) throw new Error('Gemini embed HTTP ' + res.status + ' : ' + (await safeErrText(res)));
      const data = await res.json();
      return (data.embedding && data.embedding.values) || null;
    });
  }`;
  if (html.indexOf(oldOne) === -1) {
    throw new Error('patchDeterministicEmbeddings: bloc ragEmbedOne introuvable — docs/app.js a changé de forme, met à jour tests/lib/testRunner.js');
  }
  const newOne = `  function __testHashVec__(text) {
    const dim = 48;
    const v = new Array(dim).fill(0);
    const tokens = (text || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').match(/[a-z0-9]+/g) || [];
    tokens.forEach((t) => {
      let h = 0;
      for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
      v[h % dim] += 1;
    });
    return v;
  }
  async function ragEmbedOne(key, text, taskType) {
    return __testHashVec__(text);
  }`;
  html = html.replace(oldOne, newOne);

  const oldBatch = `        const result = await withRetry(async () => {
          const res = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/' + RAG_EMBED_MODEL + ':batchEmbedContents?key=' + encodeURIComponent(key),
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                requests: slice.map((t) => ({
                  model: 'models/' + RAG_EMBED_MODEL,
                  content: { parts: [{ text: t.slice(0, RAG_CHUNK_CHAR_CAP) }] },
                  taskType: taskType,
                  outputDimensionality: RAG_EMBED_DIM,
                })),
              }),
            }
          );
          if (!res.ok) throw new Error('Gemini embed HTTP ' + res.status + ' : ' + (await safeErrText(res)));
          const data = await res.json();
          return data.embeddings || [];
        }, 4);
        result.forEach((e) => out.push((e && e.values) || null));`;
  if (html.indexOf(oldBatch) === -1) {
    throw new Error('patchDeterministicEmbeddings: bloc ragEmbedBatch introuvable — docs/app.js a changé de forme, met à jour tests/lib/testRunner.js');
  }
  const newBatch = `        const result = slice.map((t) => ({ values: __testHashVec__(t) }));
        result.forEach((e) => out.push((e && e.values) || null));`;
  return html.replace(oldBatch, newBatch);
}

// Le marqueur de fermeture d'IIFE (`})();`) vit maintenant dans app.js, plus
// dans index.html : on injecte donc le script de vérification dans le JS
// externe, pas dans la page. Le motif `})();` apparaît plusieurs fois dans le
// fichier (IIFE internes), donc on cible précisément la TOUTE DERNIÈRE
// occurrence — celle qui ferme l'IIFE englobant tout app.js — plutôt que
// d'exiger une occurrence unique comme avant la séparation CSS/JS.
function injectBeforeClose(js, script) {
  const marker = '})();';
  const lastIndex = js.lastIndexOf(marker);
  if (lastIndex === -1) {
    throw new Error('injectBeforeClose: marqueur de fermeture d\'IIFE introuvable dans app.js');
  }
  if (!js.slice(lastIndex).trim().match(/^\}\)\(\);\s*$/)) {
    throw new Error('injectBeforeClose: la dernière occurrence de "})();" n\'est pas en toute fin de fichier — app.js a peut-être changé de forme');
  }
  return js.slice(0, lastIndex) + script + '\n' + js.slice(lastIndex);
}

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent((req.url || '/').split('?')[0]);
      if (p === '/') p = '/index.html';
      const filePath = path.join(dir, p);
      fs.readFile(filePath, (err, data) => {
        if (err) { res.writeHead(404); res.end('not found'); return; }
        const ext = path.extname(filePath);
        const type = ext === '.html' ? 'text/html; charset=utf-8'
          : ext === '.js' ? 'application/javascript'
          : ext === '.css' ? 'text/css; charset=utf-8'
          : 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// injectScript : code JS (string) à insérer juste avant la fermeture de
//   l'IIFE. Doit, en fin de compte, affecter window.__TEST__ = { done: true, ... }
//   (ou { done: true, error, stack } en cas d'exception).
// patchEmbeddings : true pour les specs qui utilisent le RAG (voir plus haut).
// presetLocalStorage : objet { clé: valeur-string } posé dans localStorage
//   AVANT le tout premier chargement de la page (via page.addInitScript),
//   donc visible dès le code d'init de l'IIFE (loadConfig() au tout début).
//   Sert à tester un comportement qui se déclenche automatiquement au
//   chargement (ex. vérif crédit Deepgram), pour lequel injectScript arrive
//   trop tard (il s'exécute après l'init, à la toute fin de l'IIFE).
// beforeLoadScript : code JS (string) exécuté lui aussi avant le premier
//   chargement de page (via addInitScript), pour mocker window.fetch (ou
//   autre) avant que l'init de l'IIFE n'ait la moindre chance de l'appeler
//   avec le vrai fetch du navigateur.
async function runPageTest({ injectScript, patchEmbeddings = false, timeoutMs = 20000, presetLocalStorage = null, beforeLoadScript = null }) {
  const html = readSource();
  let js = readJsSource();
  if (patchEmbeddings) js = patchDeterministicEmbeddings(js);
  js = injectBeforeClose(js, injectScript);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'souffleur-test-'));
  fs.writeFileSync(path.join(tmpDir, 'index.html'), html);
  fs.writeFileSync(path.join(tmpDir, 'app.js'), js);
  fs.copyFileSync(CSS_SOURCE_PATH, path.join(tmpDir, 'style.css'));

  const server = await startStaticServer(tmpDir);
  const port = server.address().port;

  const { chromium } = require(PLAYWRIGHT_MODULE_PATH);
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    if (presetLocalStorage) {
      await page.addInitScript((entries) => {
        Object.keys(entries).forEach((k) => window.localStorage.setItem(k, entries[k]));
      }, presetLocalStorage);
    }
    if (beforeLoadScript) {
      await page.addInitScript(beforeLoadScript);
    }
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.goto('http://127.0.0.1:' + port + '/index.html');
    await page.waitForFunction(() => window.__TEST__ && window.__TEST__.done, { timeout: timeoutMs });
    const result = await page.evaluate(() => window.__TEST__);
    return { result: result, pageErrors: pageErrors };
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

module.exports = { runPageTest: runPageTest };
