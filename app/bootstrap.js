// Hub ValorIdle - inicializador com atualização automática
// Carrega o código mais novo (o que veio com o app ou o baixado de uma Release do GitHub)
// e, em segundo plano, procura versões novas.
const { app, net, ipcMain, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const REPO = 'massitacaio/hub-valoridle';
const FILES = ['main.js', 'index.html', 'preload.js', 'version.json'];
const CHECK_EVERY_MS = 3 * 60 * 60 * 1000; // a cada 3 horas

const bundledDir = path.join(__dirname, 'hub');
const updateDir = path.join(app.getPath('userData'), 'atualizacao');

function readVersion(dir) {
  try { return String(JSON.parse(fs.readFileSync(path.join(dir, 'version.json'), 'utf8')).version); }
  catch { return '0.0.0'; }
}
function cmp(a, b) {
  const x = String(a).split('.').map(n => parseInt(n, 10) || 0);
  const y = String(b).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
const complete = dir => FILES.every(f => fs.existsSync(path.join(dir, f)));

let codeDir = bundledDir;
if (complete(updateDir) && cmp(readVersion(updateDir), readVersion(bundledDir)) > 0) codeDir = updateDir;
const currentVersion = readVersion(codeDir);
let pendingVersion = null;

ipcMain.handle('hub-version', () => currentVersion);
ipcMain.handle('update-status', () => pendingVersion);
ipcMain.handle('restart-app', () => { app.relaunch(); app.exit(0); });

function notify() {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('update-ready', pendingVersion);
}

async function download(url) {
  const r = await net.fetch(url, { headers: { 'User-Agent': 'HubValorIdle' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

async function checkForUpdate() {
  try {
    const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { 'User-Agent': 'HubValorIdle', 'Accept': 'application/vnd.github+json' }
    });
    if (!r.ok) return;
    const rel = await r.json();
    const latest = String(rel.tag_name || '').replace(/^v/i, '');
    if (!latest || cmp(latest, currentVersion) <= 0) return;

    // Já baixada antes? Só avisa.
    if (complete(updateDir) && readVersion(updateDir) === latest) {
      pendingVersion = latest; notify(); return;
    }

    const tmp = updateDir + '-baixando';
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    for (const f of FILES) {
      const asset = (rel.assets || []).find(a => a.name === f);
      if (!asset) { fs.rmSync(tmp, { recursive: true, force: true }); return; }
      fs.writeFileSync(path.join(tmp, f), await download(asset.browser_download_url));
    }
    if (readVersion(tmp) !== latest) { fs.rmSync(tmp, { recursive: true, force: true }); return; }

    fs.rmSync(updateDir, { recursive: true, force: true });
    fs.renameSync(tmp, updateDir);
    pendingVersion = latest;
    notify();
  } catch { /* sem internet ou GitHub fora do ar: tenta de novo depois */ }
}

app.whenReady().then(() => {
  setTimeout(checkForUpdate, 5000);
  setInterval(checkForUpdate, CHECK_EVERY_MS);
});

// Se o código baixado der erro ao carregar, volta para o que veio com o app
try {
  require(path.join(codeDir, 'main.js'));
} catch (e) {
  if (codeDir !== bundledDir) {
    fs.rmSync(updateDir, { recursive: true, force: true });
    require(path.join(bundledDir, 'main.js'));
  } else {
    throw e;
  }
}
