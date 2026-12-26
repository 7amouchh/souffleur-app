#!/usr/bin/env node
// Lance toutes les suites de tests/specs/*.spec.js contre le vrai
// docs/index.html (jamais modifié sur disque — voir tests/lib/testRunner.js).
// Usage :
//   node tests/run.js            -> toutes les suites
//   node tests/run.js rag        -> seulement les suites dont le nom contient "rag"
//
// Nécessite Playwright (déjà installé dans cet environnement sous
// /home/claude/.npm-global) et Chrome (/usr/bin/google-chrome).

const fs = require('fs');
const path = require('path');
const { runPageTest } = require('./lib/testRunner');

async function main() {
  const specsDir = path.join(__dirname, 'specs');
  const filter = process.argv[2];
  const files = fs.readdirSync(specsDir).filter((f) => f.endsWith('.spec.js')).sort();

  if (!files.length) {
    console.log('Aucune suite trouvée dans tests/specs/.');
    process.exitCode = 1;
    return;
  }

  let anyFail = false;
  let ranCount = 0;

  for (const file of files) {
    const spec = require(path.join(specsDir, file));
    if (filter && spec.name.indexOf(filter) === -1) continue;
    ranCount++;
    process.stdout.write('\n== ' + spec.name + ' ==\n');
    let outcome;
    try {
      outcome = await runPageTest({
        injectScript: spec.injectScript,
        patchEmbeddings: !!spec.patchEmbeddings,
        presetLocalStorage: spec.presetLocalStorage || null,
        beforeLoadScript: spec.beforeLoadScript || null,
      });
    } catch (e) {
      console.log('  ERREUR FATALE : ' + e.message);
      anyFail = true;
      continue;
    }
    const checks = spec.assert(outcome.result, outcome.pageErrors);
    checks.forEach((c) => {
      const line = '  ' + (c.ok ? 'OK  ' : 'FAIL') + ' - ' + c.label + (c.detail ? ' (' + c.detail + ')' : '');
      console.log(line);
      if (!c.ok) anyFail = true;
    });
  }

  if (filter && ranCount === 0) {
    console.log('\nAucune suite ne correspond au filtre "' + filter + '".');
    process.exitCode = 1;
    return;
  }

  console.log('\n' + (anyFail ? 'ÉCHEC — au moins une vérification a échoué.' : 'OK — toutes les vérifications passent.'));
  process.exitCode = anyFail ? 1 : 0;
}

main();
