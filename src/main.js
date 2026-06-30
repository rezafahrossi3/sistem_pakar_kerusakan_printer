const path = require('path');
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const DatabaseService = require('./database');

let dbService = null;

function setupDatabaseIpc() {
  ipcMain.handle('db:getAllData', async () => {
    try {
      return { ok: true, data: await dbService.getAllData(), info: dbService.getDatabaseInfo() };
    } catch (error) {
      return { ok: false, error: error.message, info: dbService ? dbService.getDatabaseInfo() : null };
    }
  });

  ipcMain.handle('db:saveAllData', async (_event, data) => {
    try {
      const result = await dbService.saveAllData(data);
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: error.message, info: dbService ? dbService.getDatabaseInfo() : null };
    }
  });

  ipcMain.handle('db:resetDefault', async () => {
    try {
      const result = await dbService.resetDefault();
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: error.message, info: dbService ? dbService.getDatabaseInfo() : null };
    }
  });

  ipcMain.handle('db:testConnection', async () => {
    try {
      const result = await dbService.testConnection();
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: error.message, info: dbService ? dbService.getDatabaseInfo() : null };
    }
  });

  ipcMain.on('db:getPath', (event) => {
    try { event.returnValue = dbService.getDatabasePath(); }
    catch { event.returnValue = 'Database SQLite belum siap'; }
  });

  ipcMain.on('db:getInfo', (event) => {
    try { event.returnValue = { ok: true, ...dbService.getDatabaseInfo() }; }
    catch (error) { event.returnValue = { ok: false, error: error.message }; }
  });

  ipcMain.on('db:showPath', (event) => {
    try {
      const dbPath = dbService.getDatabasePath();
      dialog.showMessageBoxSync({
        type: 'info',
        title: 'Lokasi Database SQLite',
        message: 'Data aplikasi tersimpan di file SQLite lokal.',
        detail: `File database:\n${dbPath}\n\nFile ini bisa dibuka menggunakan DB Browser for SQLite.`
      });
      shell.showItemInFolder(dbPath);
      event.returnValue = true;
    } catch {
      event.returnValue = false;
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 980,
    minHeight: 640,
    title: 'Sistem Pakar Printer SQLite',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  dbService = new DatabaseService(app);
  setupDatabaseIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
