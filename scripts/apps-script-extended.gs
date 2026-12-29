// Souffleur de réunion — passerelle Google Drive (Apps Script)
// Renvoie à l'app la base du souffleur (dossier Daijour/Base)
// + tout ce qui a été modifié depuis dans Discussions, Audits et Documents.
// + gère les discussions "Standard" (hors Daijour) : lister les
// dossiers existants, en créer un nouveau, lire/écrire/supprimer son contenu.
// + synchro unifiée (dossier "Souffleur - Configuration" à la racine du Drive) :
//   config.json (réglages + clés API + glossaire + historique + discussions...),
//   rag-index.json (index sémantique), et un sous-dossier Audio (enregistrements).
// Accès protégé par un token secret : ne pas partager le lien.

const TOKEN = 'qLl7wHm_qnqUSgDvt3Ff2jTA8-bx3ev8';
const ROOT_ID = '1Q9L3VhCbgXiDdsutQYk3ltt3b516WWbW'; // dossier Daijour
const REUNIONS_ID = '1KJhtzIeXzb1iMPwRLh6NmJvUsJotaFSV'; // dossier Daijour/Réunions
const STANDARD_ROOT_ID = '1tX_w57yRmq2MPIqgQy5hb18fwbzjPOO7'; // dossier Standard (hors Daijour)
const CONFIG_FOLDER_NAME = 'Souffleur - Configuration'; // créé automatiquement à la racine du Drive

function doGet(e) {
  if (!e || !e.parameter || e.parameter.token !== TOKEN) {
    return json_({ error: 'forbidden' });
  }
  const mode = e.parameter.mode;

  if (mode === 'write') {
    return writeChunk_(e.parameter);
  }

  // ---- Statut / synchro unifiée ----
  if (mode === 'ping') {
    return json_({ ok: true, now: new Date().toISOString() });
  }
  if (mode === 'config_read') {
    return readConfigFile_('config.json');
  }
  if (mode === 'rag_read') {
    return readConfigFile_('rag-index.json');
  }
  if (mode === 'audio_list') {
    const folder = getConfigAudioFolder_();
    const files = folder.getFiles();
    const list = [];
    while (files.hasNext()) {
      const f = files.next();
      list.push({ name: f.getName(), id: f.getId(),
        modified: new Date(f.getLastUpdated()).toISOString(), size: f.getSize() });
    }
    return json_({ files: list });
  }
  if (mode === 'deepgram_balance') {
    return getDeepgramBalance_(String(e.parameter.dgKey || '').trim());
  }
  if (mode === 'audio_read') {
    const name = String(e.parameter.name || '').trim();
    if (!name) return json_({ error: 'bad request' });
    const folder = getConfigAudioFolder_();
    const existing = folder.getFilesByName(name);
    if (!existing.hasNext()) return json_({ exists: false });
    const file = existing.next();
    const bytes = file.getBlob().getBytes();
    return json_({ exists: true, mimeType: file.getMimeType(),
      dataBase64: Utilities.base64Encode(bytes), size: bytes.length });
  }

  // ---- Discussions "Standard" (hors Daijour) ----
  if (mode === 'list_standard') {
    return json_({ folders: listSubfolderNames_(STANDARD_ROOT_ID) });
  }
  if (mode === 'create_standard') {
    const name = String(e.parameter.name || '').trim();
    if (!name) return json_({ error: 'bad request' });
    const folder = getOrCreateSubfolder_(STANDARD_ROOT_ID, name);
    return json_({ ok: true, id: folder.getId(), name: name });
  }
  if (mode === 'read_standard') {
    const name = String(e.parameter.name || '').trim();
    if (!name) return json_({ error: 'bad request' });
    const parent = DriveApp.getFolderById(STANDARD_ROOT_ID);
    const existing = parent.getFoldersByName(name);
    if (!existing.hasNext()) return json_({ files: [] });
    const folder = existing.next();
    const all = [];
    walk_(folder, name, all);
    const files = all.map(function (f) {
      return { path: f.path, modified: new Date(f.updated).toISOString(),
        text: read_(f.file) };
    });
    return json_({ files: files });
  }
  if (mode === 'delete_standard') {
    const name = String(e.parameter.name || '').trim();
    if (!name) return json_({ error: 'bad request' });
    const parent = DriveApp.getFolderById(STANDARD_ROOT_ID);
    const existing = parent.getFoldersByName(name);
    if (!existing.hasNext()) return json_({ ok: true, deleted: false }); // déjà absent
    existing.next().setTrashed(true); // corbeille Drive (récupérable), pas une suppression définitive
    return json_({ ok: true, deleted: true, name: name });
  }

  // ---- Comportement existant : base de connaissance Daijour ----
  const root = DriveApp.getFolderById(ROOT_ID);
  const all = [];
  walk_(root, '', all);

  const base = all.filter(function (f) {
    return f.folder === 'Base' && f.name.indexOf('base-souffleur') === 0;
  });
  let baseTime = 0;
  base.forEach(function (f) { baseTime = Math.max(baseTime, f.updated); });

  const fresh = all.filter(function (f) {
    return f.folder.indexOf('Base') !== 0 && f.updated > baseTime;
  });

  const pick = function (list) {
    return list.map(function (f) {
      return { path: f.path, modified: new Date(f.updated).toISOString(),
        text: read_(f.file) };
    });
  };
  return json_({
    now: new Date().toISOString(),
    baseUpdated: baseTime ? new Date(baseTime).toISOString() : null,
    base: pick(base),
    fresh: pick(fresh),
  });
}

function doPost(e) {
  let body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ error: 'bad request' });
  }
  if (body.token !== TOKEN) return json_({ error: 'forbidden' });

  // ---- Synchro unifiée : audio (binaire, via POST) ----
  if (body.mode === 'audio_upload') return writeAudio_(body);

  // ---- Écriture générique en un seul POST (config.json, rag-index.json...) ----
  // Avant le 28/12/2026, config.json partait en ~34 petites tranches par GET
  // (voir writeChunk_), une par une. Si deux appareils synchronisaient en
  // même temps, leurs tranches s'entrelaçaient sur le même fichier et le
  // corrompaient (JSON coupé en plein milieu, à un endroit différent à
  // chaque fois). Désormais tout le texte part en un seul POST (plus de
  // découpage), et un verrou interdit à deux écritures de se chevaucher :
  // le fichier reste toujours entier, au pire la dernière écriture gagne.
  if (body.mode === 'write') {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      return writeChunk_(body);
    } finally {
      lock.releaseLock();
    }
  }

  // ---- Comportement existant : compte rendu de réunion Daijour ----
  const name = String(body.name || '').replace(/[\\/:*?"<>|]/g, '-').slice(0, 150);
  if (!name || typeof body.text !== 'string') return json_({ error: 'bad request' });
  const folder = DriveApp.getFolderById(REUNIONS_ID);
  const existing = folder.getFilesByName(name);
  let file;
  if (existing.hasNext()) {
    file = existing.next();
    file.setContent(body.text);
  } else {
    file = folder.createFile(name, body.text, 'text/markdown');
  }
  return json_({ ok: true, id: file.getId(), name: name });
}

function writeAudio_(body) {
  const name = String(body.name || '').replace(/[\\/:*?"<>|]/g, '-').slice(0, 150);
  if (!name || typeof body.dataBase64 !== 'string') return json_({ error: 'bad request' });
  const folder = getConfigAudioFolder_();
  const mime = body.mimeType || 'audio/webm';
  const bytes = Utilities.base64Decode(body.dataBase64);
  const blob = Utilities.newBlob(bytes, mime, name);
  const existing = folder.getFilesByName(name);
  if (existing.hasNext()) existing.next().setTrashed(true); // remplace (corbeille Drive, récupérable)
  const file = folder.createFile(blob);
  return json_({ ok: true, id: file.getId(), name: name, bytes: bytes.length });
}

function writeChunk_(p) {
  const name = String(p.name || '').replace(/[\\/:*?"<>|]/g, '-').slice(0, 150);
  const text = String(p.text || '');
  const part = parseInt(p.part || '0', 10) || 0;
  if (!name) return json_({ error: 'bad request' });

  let folder;
  if (p.folder === 'daijour') {
    folder = DriveApp.getFolderById(ROOT_ID);
  } else if (p.folder === 'standard') {
    const discussion = String(p.discussion || '').trim();
    if (!discussion) return json_({ error: 'bad request: discussion manquante' });
    folder = getOrCreateSubfolder_(STANDARD_ROOT_ID, discussion);
  } else if (p.folder === 'config_rag') {
    folder = getConfigFolder_();
  } else if (p.folder === 'souffleur_qa') {
    // Journal des questions-réponses du souffleur, séparé des notes de
    // réunion elles-mêmes (demande de Mohamed du 29/12) — sous-dossier créé
    // automatiquement au premier envoi, pas besoin de l'ID en dur.
    folder = getOrCreateSubfolder_(ROOT_ID, 'Souffleur - Questions-réponses');
  } else {
    folder = DriveApp.getFolderById(REUNIONS_ID);
  }

  const existing = folder.getFilesByName(name);
  let file;
  if (part === 0) {
    if (existing.hasNext()) {
      file = existing.next();
      file.setContent(text);
    } else {
      file = folder.createFile(name, text, 'text/markdown');
    }
  } else if (existing.hasNext()) {
    file = existing.next();
    file.setContent(file.getBlob().getDataAsString('UTF-8') + text);
  } else {
    file = folder.createFile(name, text, 'text/markdown');
  }
  return json_({ ok: true, id: file.getId(), name: name, part: part });
}

function readConfigFile_(fileName) {
  const folder = getConfigFolder_();
  const existing = folder.getFilesByName(fileName);
  if (!existing.hasNext()) return json_({ exists: false, data: null });
  const file = existing.next();
  return json_({ exists: true, modified: new Date(file.getLastUpdated()).toISOString(),
    data: read_(file) });
}

function getConfigFolder_() {
  return getOrCreateSubfolder_(DriveApp.getRootFolder().getId(), CONFIG_FOLDER_NAME);
}

function getConfigAudioFolder_() {
  return getOrCreateSubfolder_(getConfigFolder_().getId(), 'Audio');
}

function listSubfolderNames_(parentId) {
  const parent = DriveApp.getFolderById(parentId);
  const subs = parent.getFolders();
  const names = [];
  while (subs.hasNext()) names.push(subs.next().getName());
  return names.sort();
}

function getOrCreateSubfolder_(parentId, name) {
  const parent = DriveApp.getFolderById(parentId);
  const existing = parent.getFoldersByName(name);
  if (existing.hasNext()) return existing.next();
  return parent.createFolder(name);
}

function testAuth() {
  const folder = DriveApp.getFolderById(REUNIONS_ID);
  Logger.log('Réunions accessible, nom : ' + folder.getName());
  const f = folder.createFile('test-autorisation.md', 'ok', 'text/markdown');
  Logger.log('Écriture OK : ' + f.getId());
  const std = DriveApp.getFolderById(STANDARD_ROOT_ID);
  Logger.log('Standard accessible, nom : ' + std.getName());
  const cfg = getConfigFolder_();
  Logger.log('Configuration accessible, nom : ' + cfg.getName());
}

function walk_(folder, path, out) {
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    out.push({
      file: f,
      name: f.getName(),
      folder: path,
      path: (path ? path + '/' : '') + f.getName(),
      updated: f.getLastUpdated().getTime(),
    });
  }
  const subs = folder.getFolders();
  while (subs.hasNext()) {
    const s = subs.next();
    walk_(s, path ? path + '/' + s.getName() : s.getName(), out);
  }
}

function read_(f) {
  try {
    const type = f.getMimeType();
    if (type === MimeType.GOOGLE_DOCS) {
      return DocumentApp.openById(f.getId()).getBody().getText();
    }
    if (type.indexOf('text/') === 0 || /\.(md|txt|csv|json)$/i.test(f.getName())) {
      return f.getBlob().getDataAsString('UTF-8');
    }
  } catch (err) {}
  return '';
}

// Récupère le solde de crédit Deepgram pour la clé API fournie. Appelé
// côté serveur (Apps Script), car l'API Management/Balances de Deepgram
// bloque les appels CORS depuis un navigateur (vérifié : OPTIONS renvoie
// "Origin is not allowed to make this request") — impossible à interroger
// directement depuis l'app cliente, 100% statique sur GitHub Pages.
function getDeepgramBalance_(dgKey) {
  if (!dgKey) return json_({ error: 'clé Deepgram manquante' });
  const headers = { Authorization: 'Token ' + dgKey };
  try {
    const projRes = UrlFetchApp.fetch('https://api.deepgram.com/v1/projects', {
      headers: headers, muteHttpExceptions: true,
    });
    if (projRes.getResponseCode() !== 200) {
      return json_({ error: 'Deepgram HTTP ' + projRes.getResponseCode() + ' (projets)' });
    }
    const projects = JSON.parse(projRes.getContentText()).projects || [];
    if (!projects.length) return json_({ error: 'aucun projet Deepgram trouvé pour cette clé' });
    const projectId = projects[0].project_id;

    const balRes = UrlFetchApp.fetch(
      'https://api.deepgram.com/v1/projects/' + encodeURIComponent(projectId) + '/balances',
      { headers: headers, muteHttpExceptions: true }
    );
    if (balRes.getResponseCode() !== 200) {
      return json_({ error: 'Deepgram HTTP ' + balRes.getResponseCode() + ' (solde)' });
    }
    const balances = JSON.parse(balRes.getContentText()).balances || [];
    // On additionne tous les "packs" de crédit actifs (amount) pour obtenir
    // un solde total ; units est normalement "usd" pour un compte Deepgram
    // standard.
    let total = 0;
    let units = null;
    balances.forEach(function (b) {
      const amount = parseFloat(b.amount);
      if (!isNaN(amount)) total += amount;
      if (!units) units = b.units;
    });
    return json_({
      ok: true,
      projectId: projectId,
      totalBalance: total,
      units: units,
      balances: balances,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    return json_({ error: 'erreur réseau Deepgram : ' + err.message });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
