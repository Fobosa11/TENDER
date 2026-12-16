const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const fs = require('fs');
const path = require('path');

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1520,
    height: 960,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#F4F7FA',
    title: 'Тендер-контур · расчёт закупок и HTML-отчёт',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.once('did-finish-load', () => {
    const idx = process.argv.indexOf('--open');
    if (idx > 0 && process.argv[idx + 1]) {
      const p = process.argv[idx + 1];
      try {
        win.webContents.send('open-file', {
          name: path.basename(p),
          data: new Uint8Array(fs.readFileSync(p)),
        });
      } catch (err) {
        console.error('cannot open', p, err);
      }
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

const menu = Menu.buildFromTemplate([
  {
    label: 'Файл',
    submenu: [
      { label: 'Открыть выгрузку…', accelerator: 'CmdOrCtrl+O', click: () => win && win.webContents.send('menu-open') },
      { label: 'Сохранить HTML-отчёт…', accelerator: 'CmdOrCtrl+S', click: () => win && win.webContents.send('menu-save') },
      { type: 'separator' },
      { role: 'quit', label: 'Выход' },
    ],
  },
  { label: 'Вид', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }] },
]);

ipcMain.handle('open-xlsx', async () => {
  const res = await dialog.showOpenDialog(win, {
    title: 'Выберите выгрузку РосТендер',
    filters: [{ name: 'Excel', extensions: ['xlsx', 'xlsm', 'xls'] }],
    properties: ['openFile'],
  });
  if (res.canceled || !res.filePaths.length) return null;
  const p = res.filePaths[0];
  return { path: p, name: path.basename(p), data: new Uint8Array(fs.readFileSync(p)) };
});

ipcMain.handle('save-html', async (event, { html, defaultName }) => {
  const res = await dialog.showSaveDialog(win, {
    title: 'Сохранить HTML-отчёт',
    defaultPath: path.join(app.getPath('documents'), defaultName || 'Тендер-отчёт.html'),
    filters: [{ name: 'HTML', extensions: ['html'] }],
  });
  if (res.canceled || !res.filePath) return null;
  fs.writeFileSync(res.filePath, html, 'utf8');
  return res.filePath;
});

ipcMain.handle('open-external', (event, url) => shell.openExternal(url));

ipcMain.handle('show-item', (event, filePath) => shell.showItemInFolder(filePath));

app.whenReady().then(() => {
  Menu.setApplicationMenu(menu);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
