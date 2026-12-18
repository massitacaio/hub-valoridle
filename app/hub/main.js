const { app, BrowserWindow, Menu, ipcMain, screen, webContents } = require('electron');
const path = require('path');
const fs = require('fs');

// Mantém o jogo rodando com a janela minimizada ou atrás de outras
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

// Se apresenta como um Chrome comum para o site
app.userAgentFallback = app.userAgentFallback
  .replace(/ Electron\/\S+/, '')
  .replace(/ hub-valoridle\/\S+/i, '');

Menu.setApplicationMenu(null);

const boundsFile = () => path.join(app.getPath('userData'), 'janela.json');

function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(boundsFile(), 'utf8'));
    // Só usa a posição salva se ela ainda cair dentro de algum monitor
    const ok = screen.getAllDisplays().some(d => {
      const a = d.workArea;
      return b.x < a.x + a.width - 100 && b.x + b.width > a.x + 100 &&
             b.y < a.y + a.height - 50 && b.y + 40 > a.y;
    });
    return ok ? b : null;
  } catch { return null; }
}

function saveBounds(win) {
  try {
    const b = win.isMaximized() || win.isMinimized() ? win.getNormalBounds() : win.getBounds();
    b.maximized = win.isMaximized();
    fs.writeFileSync(boundsFile(), JSON.stringify(b));
  } catch {}
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win;
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  // Atalhos (funcionam mesmo com o foco dentro do jogo) e foco de cada conta
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (ev, input) => {
      if (input.type !== 'keyDown' || !win) return;
      let cmd = null;
      if (input.control && !input.alt && /^[0-4]$/.test(input.key)) cmd = 'ctrl-' + input.key;
      else if (input.key === 'F5') cmd = input.control ? 'reload-all' : 'reload';
      if (cmd) { ev.preventDefault(); win.webContents.send('shortcut', cmd); }
    });
    if (wc.getType() === 'webview') {
      wc.on('focus', () => win && win.webContents.send('guest-focus', wc.id));
    }
  });

  // Modo economia: limita a CPU de uma conta pelo protocolo do Chromium
  ipcMain.handle('set-economy', async (_e, id, on) => {
    const wc = webContents.fromId(id);
    if (!wc || wc.isDestroyed()) return false;
    try {
      if (on) {
        if (!wc.debugger.isAttached()) wc.debugger.attach('1.3');
        await wc.debugger.sendCommand('Emulation.setCPUThrottlingRate', { rate: 4 });
      } else if (wc.debugger.isAttached()) {
        await wc.debugger.sendCommand('Emulation.setCPUThrottlingRate', { rate: 1 });
        wc.debugger.detach();
      }
      return true;
    } catch { return false; }
  });

  app.whenReady().then(() => {
    const saved = loadBounds();
    win = new BrowserWindow({
      width: saved ? saved.width : 1600,
      height: saved ? saved.height : 900,
      x: saved ? saved.x : undefined,
      y: saved ? saved.y : undefined,
      minWidth: 800,
      minHeight: 500,
      title: 'Hub ValorIdle',
      icon: path.join(process.resourcesPath, 'app', 'icone.ico'),
      backgroundColor: '#0b0f16',
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        webviewTag: true,
        contextIsolation: true,
        backgroundThrottling: false,
        spellcheck: false
      }
    });
    if (!saved || saved.maximized) win.maximize();
    win.once('ready-to-show', () => win.show());

    let t;
    const later = () => { clearTimeout(t); t = setTimeout(() => saveBounds(win), 500); };
    win.on('resize', later);
    win.on('move', later);
    win.on('maximize', later);
    win.on('unmaximize', later);
    win.on('close', () => saveBounds(win));

    win.loadFile(path.join(__dirname, 'index.html'));
  });

  app.on('window-all-closed', () => app.quit());
}
